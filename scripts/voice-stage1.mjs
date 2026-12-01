#!/usr/bin/env node
/* =========================================================================
   المرحلة التجريبية الأولى — 6 تسجيلات فقط (طلب واحد في كل تشغيل)
   -------------------------------------------------------------------------
   لا يلمس أي صوت قديم (لا يوجد أصلًا)، ولا يولّد شيئًا بغير اختيار صريح:

       node scripts/voice-stage1.mjs --list                     # عرض الستة
       node scripts/voice-stage1.mjs --only s1-youssef-dice     # توليد مقطع واحد
       node scripts/voice-stage1.mjs --only … --dry-run         # الطلب بلا شبكة
       node scripts/voice-stage1.mjs --selftest                 # فحص بلا شبكة ولا مفتاح

   المتغيّرات: GEMINI_API_KEY (إلزامي للتوليد) · TTS_MODEL · TTS_PROMPT_MODE=legacy
   المخرجات: الملف الصوتي + voice-reports/stage1.json
   ========================================================================= */
import fs from 'fs';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const has = (f) => process.argv.includes(f);
const argOf = (flag) => {
  const i = process.argv.findIndex((a) => a === flag || a.startsWith(`${flag}=`));
  if (i < 0) return null;
  return process.argv[i].includes('=') ? process.argv[i].split('=').slice(1).join('=') : process.argv[i + 1] ?? null;
};

const API = 'https://generativelanguage.googleapis.com/v1beta';   // v1beta مطلوب لـ 3.8 TTS
const MODEL = process.env.TTS_MODEL || 'gemini-3.8-flash-lite-tts';
const apiKey = process.env.GEMINI_API_KEY || '';
const PROMPT_MODE = process.env.TTS_PROMPT_MODE === 'legacy' ? 'legacy' : 'verbatim';
const OUT_ROOT = path.resolve(ROOT, argOf('--out') || '.');
const REPORT_DIR = path.join(OUT_ROOT, 'voice-reports');
const FORCE = has('--force');
const DRY = has('--dry-run');
const SELFTEST = has('--selftest');
const DELAY_MS = Math.max(22_000, Number(process.env.TTS_DELAY_MS || 0) || 22_000);
const RETRY_MAX = Number(process.env.TTS_RETRY_MAX || 3);
const RETRY_BASE_MS = Number(process.env.TTS_RETRY_BASE_MS || 30_000);

/* ------------------------------- الستة ------------------------------- */
const STYLE = {
  youssef: 'شاب مصري مرح وسريع البديهة، طبقة فاتحة دافئة، إيقاع سريع، ساخر بخفة، لهجة القاهرة العامية («ق» همزة)، بلا فصحى وبلا بطء.',
  layla: 'بنت مصرية هادية وذكية، طبقة متوسطة ناعمة، كلام مرتب وواثق، لهجة القاهرة العامية، بلا فصحى.',
  karim: 'راجل مصري جريء وواثق، طبقة أعمق وحضور قوي، إيقاع متوسط، لهجة القاهرة العامية، بلا فصحى.',
  mona: 'بنت مصرية عملية وسريعة، طبقة فاتحة، إيقاع حيوي، لهجة القاهرة العامية، بلا فصحى.',
  auctioneer: 'منادي مزاد مصري محترف: صوت جهوري عريض، إيقاع سريع وحيوي كأنه في ساحة مزاد حقيقية، نفس طويل، مخارج حروف واضحة جدًا، بلا تكلّف تمثيلي.',
  narrator: 'معلّق صوتي محترف: نبرة هادئة واثقة وواضحة، نطق فصيح سليم لأسماء الأماكن ثم تعليق قصير، بلا مبالغة وبلا صراخ.',
};

const CLIPS = [
  {
    id: 's1-youssef-dice', speaker: 'يوسف', ch: 'youssef', voice: 'Puck',
    out: 'public/audio/characters/youssef/dice-roll.wav',
    line: 'يلا بينا… النرد في إيدي!',
    emotion: 'حَماس ومرح قبل الرمية',
  },
  {
    id: 's2-auction-start', speaker: 'راجل المزاد', ch: 'auctioneer', voice: 'Orus',
    out: 'public/audio/auctioneer/auction-start.wav',
    line: 'يلا نبدأ المزاد يا جماعة!',
    emotion: 'إعلان قوي وحيوي لبدء المزاد',
  },
  {
    id: 's3-auction-raise', speaker: 'راجل المزاد', ch: 'auctioneer', voice: 'Orus',
    out: 'public/audio/auctioneer/raise-bid.wav',
    line: 'في حد هيزود؟ آخر فرصة يا جماعة!',
    emotion: 'ضغط تشجيعي لطلب زيادة السعر',
  },
  {
    id: 's4-place-cairo', speaker: 'المعلّق', ch: 'narrator', voice: 'Zephyr',
    out: 'public/audio/places/eg/1.wav',
    line: 'القاهرة… محافظة، في مصر!',
    emotion: 'ترحيب واضح ومبهج بالوصول',
  },
  {
    id: 's5-layla-pay-rent', speaker: 'ليلى', ch: 'layla', voice: 'Kore',
    out: 'public/audio/characters/layla/pay-rent.wav',
    line: 'خد الإيجار… بس ده هيطلع من حسابي!',
    emotion: 'استسلام مقتصد بخفة',
  },
  {
    id: 's6-karim-collect-rent', speaker: 'كريم', ch: 'karim', voice: 'Charon',
    out: 'public/audio/characters/karim/collect-rent.wav',
    line: 'الإيجار وصل… ولو مفيش، برّه!',
    emotion: 'تفاخر واثق عند التحصيل',
  },
];

/* ------------------------------ بناء الطلب ------------------------------ */
function styleFor(clip) {
  return [
    'اللهجة: عربية مصرية عامية (ar-EG) — لهجة القاهرة، وليست الفصحى.',
    STYLE[clip.ch].replace(/\.$/, '') + '.',
    `الانفعال في هذا المقطع: ${clip.emotion}.`,
    'أداء طبيعي وواضح، بلا موسيقى أو مؤثرات أو صدى.',
  ].join(' ');
}
function legacyPromptFor(clip) {
  return [
    `أنت تؤدي صوت «${clip.speaker}» في لعبة عربية مصرية (بنك الحظ 2027).`,
    `الشخصية والأداء: ${STYLE[clip.ch]}`,
    'اللهجة: عربية مصرية عامية (ar-EG) — لهجة القاهرة، وليست الفصحى إطلاقًا.',
    `الانفعال المطلوب: ${clip.emotion}`,
    'المدة المستهدفة: من 1.5 إلى 3.5 ثانية. بدون موسيقى أو مؤثرات.',
    `الجملة: «${clip.line}»`,
  ].join('\n');
}
function buildBody(clip) {
  const part = PROMPT_MODE === 'legacy'
    ? { text: legacyPromptFor(clip) }
    : { text: clip.line, speech_metadata: { style: styleFor(clip) } };
  return {
    contents: [{ role: 'user', parts: [part] }],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: clip.voice } } },
    },
  };
}

/* ------------------------------- WAV ------------------------------- */
const isRiff = (b) => b.length > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WAVE';

function parseRiff(buf) {
  const out = { issues: [], fmt: null, data: null, pcm: null, headerStale: false, truncated: false, riffSize: null, trailing: [] };
  if (!isRiff(buf)) { out.issues.push('ليست ترويسة RIFF/WAVE'); return out; }
  out.riffSize = buf.readUInt32LE(4);
  let off = 12;
  while (off + 8 <= buf.length) {
    const id = buf.toString('ascii', off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    const ds = off + 8;
    if (size > buf.length - ds) { out.issues.push(`chunk «${id}» يعلن ${size} والمتوفر ${buf.length - ds}`); break; }
    if (id === 'fmt ') {
      out.fmt = {
        channels: buf.readUInt16LE(ds + 2), rate: buf.readUInt32LE(ds + 4), bits: buf.readUInt16LE(ds + 14),
      };
    }
    if (id === 'data') { out.data = { size, ds }; break; }
    off = ds + size + (size % 2);
  }
  if (!out.fmt) out.issues.push('لا يوجد fmt');
  if (!out.data) { out.issues.push('لا يوجد data'); return out; }
  const avail = buf.length - out.data.ds;
  if (out.data.size > avail) { out.truncated = true; out.issues.push(`PCM مقتطع: ${out.data.size} مطلوب / ${avail} موجود`); out.pcm = buf.subarray(out.data.ds); return out; }
  let end = out.data.ds + out.data.size;
  if (end < buf.length) { out.headerStale = true; end = buf.length; }   // ترويسة لم تُحدَّث ⇒ الباقي PCM
  out.pcm = buf.subarray(out.data.ds, end);
  return out;
}

function pcmToWav(pcm, rate, channels = 1) {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8);
  h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20);
  h.writeUInt16LE(channels, 22); h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * channels * 2, 28); h.writeUInt16LE(channels * 2, 32);
  h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

function normalizeWav(buf) {
  const r = parseRiff(buf);
  if (!r.fmt || !r.data || !r.pcm) throw new Error(`WAV غير صالح: ${r.issues[0] || 'بنية غير معروفة'}`);
  if (r.truncated) throw new Error(`بيانات مقتطعة: ${r.issues[0]}`);
  const pcm = Buffer.from(r.pcm);
  const bytes = pcmToWav(pcm, r.fmt.rate, r.fmt.channels);
  if (!bytes.subarray(44).equals(pcm)) throw new Error('تغيّرت بيانات PCM أثناء إعادة التغليف');
  return { bytes, action: r.headerStale ? 'rewrite-header' : 'none' };
}

function inspectWav(file) {
  const buf = fs.readFileSync(file);
  const r = parseRiff(buf);
  const errs = [...r.issues];
  if (!r.fmt || !r.pcm) return { bytes: buf.length, ok: false, errs };
  const { channels, rate, bits } = r.fmt;
  if (channels !== 1) errs.push(`قنوات ${channels} بدل 1`);
  if (rate !== 24000) errs.push(`معدل ${rate} بدل 24000`);
  if (bits !== 16) errs.push(`دقة ${bits} بدل 16`);
  const pcm = r.pcm;
  const samples = Math.floor(pcm.length / 2);
  let peak = 0, sumSq = 0;
  for (let i = 0; i < samples; i++) { const s = pcm.readInt16LE(i * 2); const a = Math.abs(s); if (a > peak) peak = a; sumSq += s * s; }
  const rms = samples ? Math.sqrt(sumSq / samples) : 0;
  const durationSec = +(samples / rate).toFixed(2);
  if (durationSec < 0.9) errs.push(`مدة قصيرة ${durationSec}s`);
  if (durationSec > 6) errs.push(`مدة طويلة ${durationSec}s`);
  if (peak < 300) errs.push(`شبه صامت (peak=${peak})`);
  if (rms < 60) errs.push(`مستوى منخفض (RMS=${rms.toFixed(1)})`);
  return { bytes: buf.length, channels, rate, bits, durationSec, peak, rms: +rms.toFixed(1), ok: errs.length === 0, errs };
}

/* ------------------------------ النداء ------------------------------ */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** يمنع ظهور أي مفتاح في رسالة خطأ (احتياطًا فوق add-mask) */
const scrub = (v) => String(v)
  .replace(/AIza[0-9A-Za-z_\-]{10,}/g, '***')
  .replace(/([?&](?:key|api_key)=)[^&\s"']+/gi, '$1***')
  .replace(/(x-goog-api-key\s*[:=]\s*)\S+/gi, '$1***');

function parseRetryAfter(v) {
  if (!v) return null;
  const n = Number(v);
  if (Number.isFinite(n)) return Math.max(0, Math.round(n * 1000));
  const d = Date.parse(v);
  return Number.isNaN(d) ? null : Math.max(0, d - Date.now());
}

async function callOnce(body) {
  const res = await fetch(`${API}/models/${MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) {
    const err = new Error(scrub(`HTTP ${res.status}: ${text.slice(0, 240)}`));
    err.status = res.status;
    err.retryAfter = res.headers?.get ? res.headers.get('retry-after') : null;
    throw err;
  }
  return JSON.parse(text);
}

function extractAudio(json) {
  const parts = json?.candidates?.[0]?.content?.parts ?? [];
  const inline = parts.map((p) => p.inlineData).find(Boolean);
  if (!inline?.data) {
    const reason = json?.promptFeedback?.blockReason || json?.candidates?.[0]?.finishReason || 'بدون بيانات صوتية';
    throw new Error(scrub(`رد بلا صوت: ${reason}`));
  }
  return { audio: Buffer.from(inline.data, 'base64'), rate: Number((String(inline.mimeType || '').match(/rate=(\d+)/) || [])[1] || 24000) };
}

async function generate(clip) {
  const body = buildBody(clip);
  for (let attempt = 1; attempt <= RETRY_MAX; attempt++) {
    try {
      const json = await callOnce(body);
      const pack = extractAudio(json);
      const raw = isRiff(pack.audio) ? pack.audio : pcmToWav(pack.audio, pack.rate);
      const norm = normalizeWav(raw);
      return { bytes: norm.bytes, fix: norm.action, attempts: attempt };
    } catch (e) {
      const last = attempt === RETRY_MAX;
      if (e.status !== 429 || last) throw e;
      const wait = parseRetryAfter(e.retryAfter) ?? RETRY_BASE_MS * attempt;
      console.log(`⏳ ${clip.id}: 429 — إعادة بعد ${Math.round(wait / 1000)}s (${attempt}/${RETRY_MAX})`);
      await sleep(Math.max(wait, 5000));
    }
  }
  throw new Error('unreachable');
}

/* ------------------------------ الأوضاع ------------------------------ */
if (has('--list')) {
  CLIPS.forEach((c, i) => console.log(`${i + 1}. ${c.id.padEnd(22)} ${c.voice.padEnd(8)} ${c.out}\n   «${c.line}»`));
  process.exit(0);
}

if (SELFTEST) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stage1-'));
  const clip = CLIPS[0];
  const body = buildBody(clip);
  const part = body.contents[0].parts[0];
  const verbatim = part.text === clip.line && !!part.speech_metadata?.style && !part.text.includes('أنت تؤدي');
  const rate = 24000, n = rate * 2;
  const pcm = Buffer.alloc(n * 2);
  for (let i = 0; i < n; i++) pcm.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 220 * i) / rate) * 8000), i * 2);
  const f = path.join(tmp, 'ok.wav');
  fs.writeFileSync(f, pcmToWav(pcm, rate));
  const okInfo = inspectWav(f);
  /* ترويسة قديمة (نفس عيب Gemini) */
  const stale = Buffer.concat([pcmToWav(pcm, rate).subarray(0, 44), pcm]);
  stale.writeUInt32LE(1000, 40);
  const n2 = normalizeWav(stale);
  fs.writeFileSync(f, n2.bytes);
  const fixedInfo = inspectWav(f);
  /* مقتطع ⇒ يجب أن يُرفض */
  let rejected = false;
  try { normalizeWav(Buffer.concat([pcmToWav(pcm, rate).subarray(0, 44), pcm.subarray(0, 1000)])); } catch { rejected = true; }
  const pass = verbatim && okInfo.ok && fixedInfo.ok && n2.action === 'rewrite-header' && rejected;
  console.log('selftest — صيغة الطلب:', { verbatim, styleLen: part.speech_metadata?.style?.length ?? 0, voice: body.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName });
  console.log('selftest — WAV سليم:', { ok: okInfo.ok, dur: okInfo.durationSec });
  console.log('selftest — تصحيح ترويسة قديمة:', { action: n2.action, ok: fixedInfo.ok });
  console.log('selftest — رفض المقتطع:', rejected);
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(pass ? '✅ stage1 سليم' : '❌ فشل');
  process.exit(pass ? 0 : 1);
}

const only = argOf('--only');
const clip = CLIPS.find((c) => c.id === only);
if (!clip) {
  console.error('❌ حدّد مقطعًا واحدًا بـ --only. المتاح:');
  CLIPS.forEach((c) => console.error(`   ${c.id}`));
  process.exit(1);
}
const outPath = path.join(OUT_ROOT, clip.out);

/* ملف سليم موجود ⇒ لا طلب ولا حاجة للمفتاح */
if (!DRY && !FORCE && fs.existsSync(outPath)) {
  const info = inspectWav(outPath);
  if (info.ok) {
    console.log(`⏭️  ${clip.id} — موجود وسليم (${info.durationSec}s) — لم يُولَّد شيء جديد.`);
    process.exit(0);
  }
}

if (!DRY && !apiKey) {
  console.error('❌ GEMINI_API_KEY غير موجود. (في GitHub: Settings → Secrets → Actions)');
  process.exit(1);
}

if (DRY) {
  const body = buildBody(clip);
  const part = body.contents[0].parts[0];
  console.log('🧪 عرض جاف — طلب واحد فقط:');
  console.log(JSON.stringify({
    model: MODEL, mode: PROMPT_MODE, clip: clip.id, speaker: clip.speaker, voice: clip.voice,
    out: clip.out, text: part.text, style: part.speech_metadata?.style,
    request: { voiceName: body.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName, modalities: body.generationConfig.responseModalities },
  }, null, 2));
  process.exit(0);
}

if (fs.existsSync(outPath) && !FORCE) {
  const info = inspectWav(outPath);
  if (info.ok) {
    console.log(`⏭️  ${clip.id} — موجود وسليم (${info.durationSec}s) — لم يُولَّد شيء جديد.`);
    process.exit(0);
  }
  console.log(`♻️  ${clip.id} — الملف الموجود غير سليم (${info.errs.join(' | ')}) — إعادة توليد.`);
}

console.log(`🎙️  ${clip.id} · ${clip.speaker} · ${clip.voice} · ${MODEL}`);
const { bytes, fix, attempts } = await generate(clip);
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, bytes);
const info = inspectWav(outPath);

fs.mkdirSync(REPORT_DIR, { recursive: true });
const report = {
  stage: 1, model: MODEL, mode: PROMPT_MODE, generatedAt: new Date().toISOString(),
  clip: { id: clip.id, speaker: clip.speaker, voice: clip.voice, line: clip.line, out: clip.out },
  wav: info, containerFix: fix, attempts, delayMs: DELAY_MS,
};
fs.writeFileSync(path.join(REPORT_DIR, 'stage1.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');

console.log(`${info.ok ? '✅' : '⚠️'} ${clip.id} · ${info.durationSec}s · ${(info.bytes / 1024).toFixed(0)}KB · peak ${info.peak} · RMS ${info.rms} · تحويل الترويسة: ${fix}${info.ok ? '' : ' — ' + info.errs.join(' | ')}`);
console.log(`📄 ${path.relative(ROOT, path.join(REPORT_DIR, 'stage1.json'))}`);
/* مخرج لخطوات GitHub (مسار الملف فقط — بلا أي بيانات حساسة) */
if (process.env.GITHUB_OUTPUT) {
  fs.appendFileSync(process.env.GITHUB_OUTPUT, `wav=${clip.out}\nstate=${info.ok ? 'ok' : 'invalid'}\n`);
}
if (!info.ok) process.exit(1);
