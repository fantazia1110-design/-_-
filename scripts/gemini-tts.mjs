#!/usr/bin/env node
/**
 * مولد أصوات الشخصيات عبر Google Gemini TTS (Generative Language API)
 * ---------------------------------------------------------------------
 * يحتاج: (1) إتاحة شبكة إلى generativelanguage.googleapis.com  (2) مفتاح API فعّال
 *         (3) تفعيل Generative Language API في مشروع Google Cloud.
 *
 * المفتاح يُقرأ من متغيّر البيئة فقط ولا يُكتب في أي ملف:
 *   GEMINI_API_KEY=xxxx node scripts/gemini-tts.mjs --samples
 *
 * الاستخدام:
 *   node scripts/gemini-tts.mjs --dry-run                # عرض الطلبات بدون شبكة
 *   node scripts/gemini-tts.mjs --samples                # عيّنة واحدة لكل شخصية (sampl/<id>.wav)
 *   node scripts/gemini-tts.mjs --only youssef --event buy
 *   node scripts/gemini-tts.mjs                          # الـ60 ملف كاملة
 *
 * بعد الانتهاء: node scripts/voice-status.mjs
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { CHARACTERS, EVENTS, EVENT_AR, voiceDesignPrompt } from './voice-data.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const API = 'https://generativelanguage.googleapis.com/v1beta';
/** نماذج TTS المرشّحة بالترتيب — يُستخدم الأول المتاح (يمكن تثبيته بـ GEMINI_TTS_MODEL) */
const MODEL_CANDIDATES = process.env.GEMINI_TTS_MODEL
  ? [process.env.GEMINI_TTS_MODEL]
  : ['gemini-2.5-flash-preview-tts', 'gemini-2.5-pro-preview-tts'];
let MODEL = MODEL_CANDIDATES[0];

/** الأصوات الجاهزة في Gemini TTS — كل شخصية بصوت مختلف ثابت */
const DEFAULT_VOICES = { youssef: 'Puck', layla: 'Kore', karim: 'Charon', mona: 'Aoede' };

const argv = process.argv.slice(2);
const has = (f) => argv.includes(f);
const val = (f) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] : undefined; };

const DRY = has('--dry-run');
const DOCTOR = has('--doctor');
const REPORT_PATH = val('--report') || path.join('voice-reports', 'tts-report.json');
const SAMPLES = has('--samples');
const only = val('--only');
const onlyEvent = val('--event');
const voiceOverride = val('--voice');

const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* --------------------------- WAV encoder --------------------------- */
/** يحوّل PCM 16-bit mono إلى WAV صحيح (يُستخدم لأن Gemini يرجّع PCM خام) */
export function pcmToWav(pcm, sampleRate = 24000, channels = 1, bits = 16) {
  const byteRate = (sampleRate * channels * bits) / 8;
  const blockAlign = (channels * bits) / 8;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);            // size of fmt chunk
  header.writeUInt16LE(1, 20);             // PCM
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bits, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

/* --------------------------- الطلبات --------------------------- */
function buildRequest(ch, event, voiceName) {
  const line = ch.lines[event];
  const style = [
    `أنت تؤدي صوت شخصية «${ch.name}» في لعبة مصرية.`,
    `الجنس: ${ch.voice.gender} · العمر الصوتي: ${ch.voice.age}`,
    `الطبقة: ${ch.voice.timbre} · الحدة: ${ch.voice.pitch}`,
    `السرعة: ${ch.voice.pace} · التعبير: ${ch.voice.expression}`,
    `اللهجة: عربية مصرية عامية (ar-EG) — لهجة القاهرة، وليست الفصحى.`,
    `النطق: ${ch.voice.egyptian}`,
    `تجنّب: ${ch.voice.avoid}.`,
    `أدِّ الجملة التالية بصوت هذه الشخصية فقط، بمدة 1.5–4 ثوانٍ، بدون موسيقى أو مؤثرات:`,
    `«${line}»`,
  ].join('\n');

  return {
    contents: [{ role: 'user', parts: [{ text: style }] }],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } },
    },
  };
}

function outPath(ch, event) {
  return path.join(root, 'public', 'audio', 'characters', ch.id, `${event}.wav`);
}
function samplePath(ch) {
  return path.join(root, 'public', 'audio', 'characters', ch.id, 'sample.wav');
}

/** إخفاء أي أثر لمفتاح API في أي نص قادم من الخادم أو من رسالة خطأ (لا يُطبع أي مفتاح) */
function redact(s) {
  return String(s == null ? '' : s)
    .replace(/([?&](?:key|x-goog-api-key)=)[^&\s"']+/gi, '$1***')
    .replace(/AIza[0-9A-Za-z_\-]{10,}/g, '***')
    .replace(/"(?:api_?key|key)"\s*:\s*"[^"]*"/gi, '"key":"***"');
}

async function callOnce(body, model = MODEL) {
  const res = await fetch(`${API}/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) {
    const detail = redact(text.slice(0, 300));
    const err = new Error(`HTTP ${res.status}: ${detail}`);
    err.status = res.status;
    err.detail = detail;
    throw err;
  }
  return JSON.parse(text);
}

function extractAudio(json) {
  const parts = json?.candidates?.[0]?.content?.parts ?? [];
  const inline = parts.map((p) => p.inlineData).find(Boolean);
  if (!inline?.data) {
    const reason = json?.promptFeedback?.blockReason || json?.candidates?.[0]?.finishReason || 'بدون بيانات صوتية';
    throw new Error(`الرد مشتوى صوت: ${reason}`);
  }
  const mime = inline.mimeType || '';
  const rate = Number((mime.match(/rate=(\d+)/) || [])[1] || 24000);
  return { pcm: Buffer.from(inline.data, 'base64'), rate };
}

async function generate(ch, event, voiceName) {
  const body = buildRequest(ch, event, voiceName);
  if (DRY) return { pcm: Buffer.alloc(0), rate: 24000 };
  const MAX_ATTEMPTS = 4;
  /** آخر خطأ قابل لإعادة المحاولة — نحتفظ بالحالة والرسالة لتشخيص الفشل النهائي */
  let last = null;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    try { return extractAudio(await callOnce(body)); }
    catch (e) {
      // 404 على الموديل → جرّب المرشّح التالي (أسماء المعاينة تتقاعد مع الوقت)
      if (e.status === 404) {
        const next = MODEL_CANDIDATES[MODEL_CANDIDATES.indexOf(MODEL) + 1];
        if (next) {
          console.log(`↪︎ الموديل ${MODEL} غير متاح — التحويل إلى ${next}`);
          MODEL = next;
          attempt = 0;
          continue;
        }
      }
      if (e.status === 429 || e.status >= 500) {
        last = { status: e.status, detail: redact(e.detail || e.message || '').slice(0, 240) };
        await sleep(1500 * (attempt + 1));
        continue;
      }
      throw e;
    }
  }
  const err = new Error(
    `فشل بعد ${MAX_ATTEMPTS} محاولات` +
    (last && last.status ? ` — آخر حالة HTTP ${last.status}` : ' — بدون حالة HTTP') +
    (last && last.detail ? `: ${last.detail}` : '')
  );
  err.status = last ? last.status : null;
  err.detail = last ? last.detail : '';
  throw err;
}

/* --------------------------- فحص الاتصال --------------------------- */
async function doctor() {
  console.log('🩺 فحص الاتصال بـ Gemini API (بدون طباعة أي مفتاح)\n');
  if (!apiKey) { console.error('❌ لا يوجد GEMINI_API_KEY في البيئة.'); process.exit(2); }
  try {
    const res = await fetch(`${API}/models?pageSize=200`, { headers: { 'x-goog-api-key': apiKey } });
    const text = await res.text();
    if (!res.ok) {
      console.error(`❌ فشل الاتصال — HTTP ${res.status}`);
      console.error(`   ${text.slice(0, 200)}`);
      console.error(res.status === 401 || res.status === 403
        ? '   → المفتاح غير صالح أو Generative Language API غير مفعّل لهذا المشروع.'
        : '   → راجع الحالة أعلاه.');
      process.exit(1);
    }
    const models = (JSON.parse(text).models || []).map((m) => String(m.name || '').replace(/^models\//, ''));
    const tts = models.filter((m) => /tts/i.test(m));
    console.log(`✅ الاتصال ناجح — ${models.length} موديل متاح، منها ${tts.length} موديل TTS:`);
    for (const m of tts) console.log(`   · ${m}`);
    const usable = MODEL_CANDIDATES.find((m) => tts.includes(m));
    if (usable) console.log(`\n▶︎ سيُستخدم: ${usable}`);
    else {
      console.log('\n⚠️ لا يوجد موديل من القائمة الافتراضية. حدّد واحدًا بـ GEMINI_TTS_MODEL=<name>');
      process.exit(1);
    }
  } catch (e) {
    console.error(`❌ فشل الاتصال بالشبكة: ${e.message}`);
    process.exit(1);
  }
}

/** مدة تقديرية من حجم ملف WAV mono/16bit */
const wavDuration = (bytes) => Math.max(0, (bytes - 44) / (24000 * 2));

/* --------------------------- التقرير --------------------------- */
/** يكتب تقرير JSON دائمًا — حتى في حالة الفشل — ليكون قابلاً للرفع كـ Artifact */
function writeReport(report) {
  const reportFile = path.resolve(root, REPORT_PATH);
  fs.mkdirSync(path.dirname(reportFile), { recursive: true });
  fs.writeFileSync(reportFile, JSON.stringify(report, null, 2) + '\n', 'utf8');
  return reportFile;
}

/* --------------------------- التشغيل --------------------------- */
async function main() {
  if (DOCTOR) return doctor();
  const chars = CHARACTERS.filter((c) => !only || c.id === only);
  const events = onlyEvent ? [onlyEvent] : EVENTS;
  if (!chars.length) { console.error(`شخصية غير معروفة: ${only}`); process.exit(1); }
  if (onlyEvent && !EVENTS.includes(onlyEvent)) { console.error(`حدث غير معروف: ${onlyEvent}`); process.exit(1); }

  if (!DRY && !apiKey) {
    console.error('❌ مش موجود GEMINI_API_KEY في متغيّرات البيئة.');
    console.error('   شغّل: GEMINI_API_KEY=... node scripts/gemini-tts.mjs --samples');
    try {
      writeReport({
        generatedAt: new Date().toISOString(), mode: SAMPLES ? 'samples' : 'full', model: MODEL,
        requested: 0, succeeded: 0, failed: 1, files: [],
        failures: [{ char: '-', event: '-', status: null, error: 'لا يوجد GEMINI_API_KEY في البيئة' }],
        fatal: true,
      });
      console.error(`📄 تقرير فشل: ${REPORT_PATH}`);
    } catch { /* لا نُفشل الخروج بسبب التقرير */ }
    process.exit(2);
  }

  const plan = [];
  if (SAMPLES) for (const ch of chars) plan.push({ ch, event: 'turn-start', file: samplePath(ch) });
  else for (const ch of chars) for (const ev of events) plan.push({ ch, event: ev, file: outPath(ch, ev) });

  console.log(`${DRY ? '🧪 وضع العرض (بدون شبكة)' : '🎙️ توليد فعلي'} — ${plan.length} ملف · الموديل: ${MODEL}`);
  console.log('تحذير: لم يتم التحقق من الوصول إلى Google من هذه البيئة تلقائيًا.\n');

  let done = 0;
  const results = [];
  const failures = [];
  for (const { ch, event, file } of plan) {
    const voiceName = voiceOverride || DEFAULT_VOICES[ch.id];
    try {
      if (DRY) {
        // وضع العرض: لا يكتب أي ملف صوتي — يطبع الخطة فقط
        console.log(`• ${ch.id}/${path.basename(file)}  ← ${path.relative(root, file)}  (صوت ${voiceName})`);
        done++;
        continue;
      }
      const { pcm, rate } = await generate(ch, event, voiceName);
      if (!pcm.length) throw new Error('رد فارغ من الموديل');
      const wav = pcmToWav(pcm, rate);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, wav);
      done++;
      results.push({
        char: ch.id, event: SAMPLES ? 'sample' : event, voice: voiceName, model: MODEL,
        path: path.relative(root, file), bytes: wav.length,
        durationSec: +((pcm.length / (rate * 2))).toFixed(2), sampleRate: rate,
      });
      console.log(`✅ ${ch.id}/${path.basename(file)}  (${(pcm.length / 1024).toFixed(0)}KB · ${(pcm.length / (rate * 2)).toFixed(1)}s · ${voiceName})`);
      await sleep(600);
    } catch (e) {
      const safeMsg = redact(String(e.message).slice(0, 300));
      failures.push({ char: ch.id, event: SAMPLES ? 'sample' : event, status: e.status ?? null, error: safeMsg });
      console.error(`❌ ${ch.id}/${event}: ${safeMsg}`);
      if (String(e.message).includes('401') || String(e.message).includes('403')) {
        console.error('   → المفتاح غير صالح أو الـ API مش مفعّل للمشروع.');
        break;
      }
      if (String(e.message).includes('fetch failed') || String(e.message).includes('ENOTFOUND')) {
        console.error('   → الشبكة مقفولة على هذا المضيف من البيئة الحالية.');
        break;
      }
    }
  }
  if (DRY) {
    console.log(`\n🧪 وضع العرض: تم التخطيط لـ ${done} ملف — **لم يُكتب أي ملف صوتي**.`);
    return;
  }
  const report = {
    generatedAt: new Date().toISOString(),
    mode: SAMPLES ? 'samples' : 'full',
    model: MODEL,
    requested: plan.length,
    succeeded: done,
    failed: failures.length,
    files: results,
    failures,
  };
  const reportFile = writeReport(report);

  console.log(`\nالنتيجة: ${done}/${plan.length} ملف في public/audio/characters/`);
  console.log(`📄 تقرير التوليد: ${path.relative(root, reportFile)}`);
  if (done && !SAMPLES) console.log('الخطوة التالية: node scripts/voice-verify.mjs --update-index');
  if (done && SAMPLES) console.log('راجع العيّنات (sample.wav) بـ node scripts/voice-verify.mjs --samples، وبعد الاعتماد شغّل بدون --samples.');

  if (failures.length) {
    console.error(`\n❌ فشل ${failures.length} طلب من ${plan.length} — إيقاف العملية.`);
    process.exit(1);
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) main().catch((e) => {
  console.error('فشل عام:', redact(e.message));
  try {
    writeReport({
      generatedAt: new Date().toISOString(), mode: SAMPLES ? 'samples' : 'full', model: MODEL,
      requested: 0, succeeded: 0, failed: 1, files: [],
      failures: [{ char: '-', event: '-', status: e.status ?? null, error: redact(String(e.message).slice(0, 300)) }],
      fatal: true,
    });
    console.error(`📄 تقرير فشل: ${REPORT_PATH}`);
  } catch { /* تجاهل */ }
  process.exit(1);
});
