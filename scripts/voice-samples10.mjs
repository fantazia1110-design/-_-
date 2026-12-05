/**
 * voice-samples10.mjs — المرحلة الثانية: 10 مقاطع تجريبية تفاعلية فقط
 * ==================================================================
 * · ملف مستقل تمامًا: لا يلمس voice-data.mjs ولا voice.ts ولا voice-index.json
 * · لا يكتب داخل public/audio/characters (أصوات اللعبة القديمة تبقى كما هي)
 * · المخرجات: public/audio/samples10/<id>.wav + voice-reports/samples10.{json,md}
 * · عدد المقاطع مثبّت في الكود: 10 بالضبط (يتوقف بخطأ لو تغيّر العدد)
 *
 * متوافق مع النموذج الحديث Gemini 3.8 Flash-Lite TTS:
 *   · النص يُقرأ حرفيًا ⇒ الجملة وحدها في `text`، والتعليمات في `speech_metadata.style`
 *   · الرد الافتراضي WAV جاهز (RIFF) ⇒ يُكتب كما هو بدون أي تغليف مزدوج
 *   · إن رجع PCM خام (audio/l16) نغلّفه بأنفسنا
 *
 * الاستخدام:
 *   GEMINI_API_KEY=xxxx node scripts/voice-samples10.mjs            # توليد + فحص + استكمال
 *   node scripts/voice-samples10.mjs --dry-run                       # عرض الطلبات بلا شبكة
 *   node scripts/voice-samples10.mjs --selftest                      # اختبار المشفّر والمدقّق
 *   node scripts/voice-samples10.mjs --selftest-wav                  # اختبار قراءة/إصلاح ترويسة WAV بلا API
 *   node scripts/voice-samples10.mjs --selftest-http                 # اختبار retry/WAV بلا API
 *   ... --force                                                      # تجاهل الموجود وأعد التوليد
 *   ... --limit 1                                                    # أول مقطع فقط (اختبار آمن للحصة)
 *   ... --limit 3                                                    # أول ثلاثة بترتيب القائمة
 *   متغيّرات: TTS_MODEL · TTS_DELAY_MS (≥22000) · TTS_RETRY_MAX · TTS_PROMPT_MODE=legacy
 */
import fs from 'fs';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const OUT_DIR = path.join(ROOT, 'public', 'audio', 'samples10');
const REPORT_DIR = path.join(ROOT, 'voice-reports');

const API = 'https://generativelanguage.googleapis.com/v1beta';   // v1beta مطلوب لـ 3.8 TTS
/** النموذج الافتراضي: Gemini 3.8 Flash-Lite TTS (نفس مخطط الطلب + WAV افتراضيًا) */
const MODEL = process.env.TTS_MODEL || 'gemini-3.8-flash-lite-tts';
const apiKey = process.env.GEMINI_API_KEY || '';

const has = (f) => process.argv.includes(f);
const DRY = has('--dry-run');
const SELFTEST = has('--selftest');
const SELFTEST_HTTP = has('--selftest-http');
const SELFTEST_WAV = has('--selftest-wav');
const FORCE = has('--force');
const FAST = process.env.TTS_FAST === '1' || SELFTEST_HTTP;

/** --limit N : توليد أول N مقطع فقط بترتيب القائمة (افتراضيًا الكل) */
function readLimit() {
  const i = process.argv.findIndex((a) => a === '--limit' || a.startsWith('--limit='));
  if (i < 0) return { value: null, raw: null };
  const raw = process.argv[i].includes('=') ? process.argv[i].split('=')[1] : process.argv[i + 1];
  return { value: raw, raw };
}
const LIMIT_ARG = readLimit();

/** حد أدنى صارم لتأخير الطلبات: 22 ثانية (الحصة المجانية RPM=3) */
const MIN_DELAY_MS = 22_000;
const DELAY_MS = FAST ? 0 : Math.max(MIN_DELAY_MS, Number(process.env.TTS_DELAY_MS || 0) || MIN_DELAY_MS);
const RETRY_MAX = Number(process.env.TTS_RETRY_MAX || 3);
const RETRY_BASE_MS = Number(process.env.TTS_RETRY_BASE_MS || 30_000);
/** legacy = دمج التعليمات داخل النص (للموديلات القديمة). الافتراضي: verbatim + speech_metadata */
const PROMPT_MODE = process.env.TTS_PROMPT_MODE === 'legacy' ? 'legacy' : 'verbatim';

/* ---------------------------- هوية الأصوات ---------------------------- */
const VOICES = {
  youssef: {
    name: 'يوسف', voice: 'Puck',
    style: 'شاب مصري مرح وسريع البديهة، طبقة فاتحة دافئة، إيقاع سريع، ساخر بخفة، لهجة القاهرة العامية («ق» همزة)، بلا فصحى وبلا بطء.',
  },
  layla: {
    name: 'ليلى', voice: 'Kore',
    style: 'شابة مصرية هادية وواثقة، طبقة متوسطة منخفضة، إيقاع متمهل، سخرية باردة ذكية بلا صراخ، لهجة القاهرة («ج» مصرية)، نطق واضح.',
  },
  karim: {
    name: 'كريم', voice: 'Charon',
    style: 'رجل مصري في الأربعينيات، صوت عميق صدري واثق، إيقاع متوسط بوقفات محسوبة، هيبة وتهديد مهذّب، لهجة قاهرية رجولية.',
  },
  mona: {
    name: 'منى', voice: 'Aoede',
    style: 'سيدة مصرية مرحة وحيوية، طبقة متوسطة مرتفعة، إيقاع سريع بطاقة عالية، ضحك متقطع طبيعي، لهجة القاهرة الشعبية بجيم مصرية.',
  },
};

/* ------------------------- الـ10 مقاطع، جملة بجملة ------------------------- */
const CLIPS = [
  /* 1–4: أداء انفعالي + تعليق على خصم (مقطع واحد لكل شخصية) */
  {
    id: '01-youssef-buy-taunt', ch: 'youssef', kind: 'emotion+taunt', scene: 'buy',
    emotion: 'فرحة سريعة ثم استفزاز خفيف مرِح',
    line: 'استلمت المفتاح! يا معلم، جهز الإيجار بقه.',
  },
  {
    id: '02-layla-object-cold', ch: 'layla', kind: 'emotion+taunt', scene: 'refuse',
    emotion: 'اعتراض بارد واثق بلا انفعال عالٍ',
    line: 'لأ، الرقم ده مش داخل حساباتي… سيبها للمزاد وشوف مين هيدفع.',
  },
  {
    id: '03-karim-auction-warn', ch: 'karim', kind: 'emotion+taunt', scene: 'auction',
    emotion: 'تهديد مهذّب واثق، نبرة منخفضة',
    line: 'خلونا نحترم بعض… المزاد مفتوح، وأنا لسه عندي كلام كتير.',
  },
  {
    id: '04-mona-wow-laugh', ch: 'mona', kind: 'emotion', scene: 'dice',
    emotion: 'دهشة ثم ضحكة قصيرة طبيعية',
    line: 'يا نهار! ده إيه الحلاوة دي… هههه، حسبتها صح بقى!',
  },

  /* 5–6: مشهد 1 — شراء عقار (سؤال ورد) */
  {
    id: '05-scene-buy-youssef', ch: 'youssef', kind: 'dialog-a', scene: 'buy',
    emotion: 'حماس ملكية، تأكيد سريع',
    line: 'اشتريت المكان ده، ومش هسيبه غير بمكسب.',
  },
  {
    id: '06-scene-buy-karim', ch: 'karim', kind: 'dialog-b', scene: 'buy',
    emotion: 'ردّ هادئ فيه تحذير',
    line: 'مبروك… بس الجيران هنا بيدفعوا غالي، افتكر كلامي.',
  },

  /* 7–8: مشهد 2 — مزاد (سؤال ورد) */
  {
    id: '07-scene-auction-karim', ch: 'karim', kind: 'dialog-a', scene: 'auction',
    emotion: 'نداء مزاد واثق',
    line: 'العقار ده مش هيتساب بالسعر ده… حد يزود؟',
  },
  {
    id: '08-scene-auction-mona', ch: 'mona', kind: 'dialog-b', scene: 'auction',
    emotion: 'تحدّي مرِح سريع',
    line: 'ماشي يا باشا، بس أنا بحسب بالقرش… وأنا داخلة.',
  },

  /* 9–10: مشهد 3 — حجز/زحمة (سؤال ورد) */
  {
    id: '09-scene-jail-layla', ch: 'layla', kind: 'dialog-a', scene: 'jail',
    emotion: 'ضيق مكتوم وسخرية',
    line: 'معقولة الحجز؟! يعني أضيّع دور كامل.',
  },
  {
    id: '10-scene-jail-youssef', ch: 'youssef', kind: 'dialog-b', scene: 'jail',
    emotion: 'ضحك خفيف وتعليق',
    line: 'زحمة الدائري يا هانم… استني شوية وربنا يسهّل.',
  },
];

/* --------------------------- بناء الطلب (Gemini 3.8) ---------------------------
   الجديد يعتبر النص «تفريغًا حرفيًا»: أي تعليمة مكتوبة داخل النص تُنطق بصوت عالٍ.
   لذلك نضع الجملة وحدها في text، وكل توجيه الأداء في speech_metadata.style.
   (protobuf JSON يقبل الاسم الأصلي speech_metadata كما في وثائق الترحيل)
--------------------------------------------------------------------------- */
function styleFor(clip) {
  const v = VOICES[clip.ch];
  return [
    'اللهجة: عربية مصرية عامية (ar-EG) — لهجة القاهرة، وليست الفصحى.',
    v.style.replace(/\.$/, '') + '.',
    `الانفعال في هذا المقطع: ${clip.emotion}.`,
    'أداء طبيعي كأنه يتكلم مع صديقه، سريع وحيوي، بلا مبالغة تمثيلية، بلا موسيقى أو مؤثرات.',
  ].join(' ');
}

function legacyPromptFor(clip) {
  const v = VOICES[clip.ch];
  return [
    `أنت تؤدي صوت شخصية «${v.name}» في لعبة عربية مصرية (بنك الحظ 2027).`,
    `الشخصية والأداء: ${v.style}`,
    `اللهجة: عربية مصرية عامية (ar-EG) — لهجة القاهرة، وليست الفصحى إطلاقًا.`,
    `الانفعال المطلوب في هذا المقطع: ${clip.emotion}`,
    `السياق: ${clip.scene} — جملة واحدة قصيرة، طبيعية كأنك بتحكي مع صاحبك في اللعب.`,
    `المدة المستهدفة: من 1.5 إلى 3.5 ثانية. بدون موسيقى، بدون مؤثرات، بدون صدى.`,
    `الجملة (أدِّها كما هي بالمعنى، بنفس الروح):`,
    `«${clip.line}»`,
  ].join('\n');
}

function buildPart(clip) {
  if (PROMPT_MODE === 'legacy') return { text: legacyPromptFor(clip) };
  return { text: clip.line, speech_metadata: { style: styleFor(clip) } };
}

function buildBody(clip) {
  return {
    contents: [{ role: 'user', parts: [buildPart(clip)] }],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICES[clip.ch].voice } } },
    },
  };
}

/* ------------------------------ WAV ------------------------------ */
function pcmToWav(pcm, rate, channels = 1) {
  const bits = 16;
  const blockAlign = channels * 2;
  const byteRate = rate * blockAlign;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bits, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

const isRiff = (b) => b.length > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WAVE';

/* ------------------ قارئ RIFF حقيقي: يمشي على الـchunks ------------------ */
const printableId = (b, off) => {
  for (let i = 0; i < 4; i++) {
    const c = b[off + i];
    if (c < 0x20 || c > 0x7e) return false;
  }
  return true;
};

/** يمشي على chunks الملف (بدل إزاحات ثابتة 22/24/34/40/44) ويعيد PCM الحقيقي */
export function parseRiff(buf) {
  const out = {
    issues: [], chunks: [], trailing: [], fmt: null, data: null, pcm: null,
    headerStale: false, truncated: false, riffSize: null, trailingBytes: 0,
  };
  if (!Buffer.isBuffer(buf) || buf.length < 12) { out.issues.push('ملف أصغر من ترويسة RIFF'); return out; }
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') out.issues.push('ترويسة RIFF/WAVE غير صحيحة');
  out.riffSize = buf.readUInt32LE(4);

  let off = 12;
  while (off + 8 <= buf.length) {
    const id = buf.toString('ascii', off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    const dataStart = off + 8;
    if (size > buf.length - dataStart) {
      const short = { id, offset: off, size, dataStart, truncated: true };
      out.chunks.push(short);
      if (id === 'data' && !out.data) out.data = short;
      out.issues.push(`chunk «${id}» يعلن ${size} بايت والمتوفر ${buf.length - dataStart} فقط`);
      break;
    }
    const chunk = { id, offset: off, size, dataStart };
    out.chunks.push(chunk);
    if (id === 'fmt ' && !out.fmt) {
      out.fmt = {
        formatTag: buf.readUInt16LE(dataStart),
        channels: buf.readUInt16LE(dataStart + 2),
        rate: buf.readUInt32LE(dataStart + 4),
        byteRate: buf.readUInt32LE(dataStart + 8),
        blockAlign: buf.readUInt16LE(dataStart + 12),
        bits: buf.readUInt16LE(dataStart + 14),
        size,
      };
    }
    if (id === 'data') { out.data = chunk; break; }
    off = dataStart + size + (size % 2);
  }

  if (!out.fmt) out.issues.push('لا يوجد chunk من نوع «fmt »');
  if (!out.data) { out.issues.push('لا يوجد chunk من نوع «data»'); return out; }

  const d = out.data;
  const avail = buf.length - d.dataStart;
  if (d.size > avail) {
    out.truncated = true;
    out.issues.push(`بيانات PCM مقتطعة: الترويسة تعلن ${d.size} بايت والمتوفر ${avail} فقط`);
    out.pcm = buf.subarray(d.dataStart);
    return out;
  }

  let pcmEnd = d.dataStart + d.size;
  if (pcmEnd < buf.length) {
    const rest = buf.subarray(pcmEnd);
    const chunked = rest.length >= 8 && printableId(rest, 0) && rest.readUInt32LE(4) <= rest.length - 8;
    if (chunked) {
      /* chunks معلوماتية مشروعة بعد data (LIST/fact/ID3…) — ليست PCM */
      let o = 0;
      while (o + 8 <= rest.length) {
        const id = rest.toString('ascii', o, o + 4);
        const sz = rest.readUInt32LE(o + 4);
        if (!printableId(rest, o) || sz > rest.length - o - 8) break;
        out.trailing.push({ id, size: sz });
        out.trailingBytes += 8 + sz + (sz % 2);
        o += 8 + sz + (sz % 2);
      }
      if (o < rest.length) out.issues.push(`بايتات زائدة غير مفهومة بعد «data» (${rest.length - o} بايت)`);
    } else {
      /* الترويسة لم تُحدَّث: ما بعد data هو PCM أصلي — لا يُقتطع شيء */
      out.headerStale = true;
      pcmEnd = buf.length;
    }
  }
  out.pcm = buf.subarray(d.dataStart, pcmEnd);
  return out;
}

/** فحص فني كامل لملف WAV — يرجع قياسات + أخطاء + ملاحظات حاوية */
export function inspectWav(file) {
  const buf = fs.readFileSync(file);
  const rel = path.relative(ROOT, file);
  const errs = [];
  const notes = [];
  const r = parseRiff(buf);
  if (!r.fmt || !r.data || !r.pcm) {
    return { file: rel, bytes: buf.length, ok: false, errs: r.issues.length ? r.issues : ['WAV غير صالح'], notes };
  }
  if (r.issues.length) errs.push(...r.issues);

  const { channels, rate, bits } = r.fmt;
  const pcm = r.pcm;

  if (channels !== 1) errs.push(`عدد القنوات ${channels} بدل 1 (مونو)`);
  if (rate !== 24000) errs.push(`معدل العينة ${rate} بدل 24000`);
  if (bits !== 16) errs.push(`دقة العينة ${bits} بت بدل 16`);
  if (pcm.length % 2 !== 0) errs.push(`طول PCM فردي (${pcm.length}) — غير متوافق مع 16 بت`);

  const expectRiff = (r.data.dataStart - 8) + pcm.length + (r.trailingBytes || 0);
  if (r.headerStale) notes.push(`ترويسة «data» قديمة: تعلن ${r.data.size} والمتوفر ${pcm.length} — تُصحَّح عند الكتابة`);
  if (r.trailing.length) notes.push(`chunks بعد «data»: ${r.trailing.map((c) => c.id + '(' + c.size + ')').join(', ')}`);
  if (r.riffSize !== expectRiff) notes.push(`RIFF size ${r.riffSize} بدل ${expectRiff} — يُصحَّح عند الكتابة`);

  const samples = Math.floor(pcm.length / 2);
  let peak = 0, sumSq = 0, clipped = 0;
  for (let i = 0; i < samples; i++) {
    const s = pcm.readInt16LE(i * 2);
    const a = Math.abs(s);
    if (a > peak) peak = a;
    sumSq += s * s;
    if (a >= 32700) clipped++;
  }
  const rms = samples ? Math.sqrt(sumSq / samples) : 0;
  const durationSec = +(samples / rate).toFixed(2);
  const silenceRatio = peak === 0 ? 1 : 0;

  if (durationSec < 0.9) errs.push(`مدة قصيرة جدًا ${durationSec}s`);
  if (durationSec > 6) errs.push(`مدة طويلة ${durationSec}s (هدف 1.5–3.5)`);
  if (peak < 300) errs.push(`صوت شبه صامت (peak=${peak})`);
  if (rms < 60) errs.push(`مستوى منخفض جدًا (RMS=${rms.toFixed(1)})`);
  if (samples && clipped / samples > 0.005) errs.push(`تشبّع (clipping) في ${clipped} عينة`);

  return {
    file: rel,
    bytes: buf.length, channels, rate, bits, durationSec,
    peak, rms: +rms.toFixed(1), clippedSamples: clipped, silenceRatio,
    silent: peak < 300,
    ok: errs.length === 0, errs, notes,
    pcmBytes: pcm.length,
    declaredDataSize: r.data.size,
    headerStale: r.headerStale,
    trailingChunks: r.trailing.map((c) => c.id),
    chunks: r.chunks.map((c) => `${c.id}:${c.size}`),
  };
}

/** يعيد بناء غلاف WAV قانونيًا (RIFF+data sizes صحيحة) مع حفظ PCM بايتًا ببايت */
export function normalizeWav(buf) {
  const r = parseRiff(buf);
  if (!r.fmt || !r.data || !r.pcm) throw new Error(`WAV غير صالح: ${r.issues[0] || 'بنية غير معروفة'}`);
  if (r.truncated) throw new Error(`بيانات PCM مقتطعة — لا تُصلَّح بالترويسة: ${r.issues[0] || ''}`);
  if (r.fmt.bits !== 16) throw new Error(`دقة ${r.fmt.bits} بت غير مدعومة`);
  const pcm = Buffer.from(r.pcm);
  if (pcm.length % 2) throw new Error(`طول PCM فردي (${pcm.length})`);

  const expectRiff = (r.data.dataStart - 8) + pcm.length + (r.trailingBytes || 0);
  const fix = {
    action: 'none',
    declaredData: r.data.size,
    declaredRiff: r.riffSize,
    pcmBytes: pcm.length,
  };
  if (r.headerStale || r.trailing.length || r.riffSize !== expectRiff) fix.action = 'rewrite-header';
  if (r.trailing.length) fix.droppedChunks = r.trailing.map((c) => c.id);

  const bytes = pcmToWav(pcm, r.fmt.rate, r.fmt.channels);
  if (!bytes.subarray(44).equals(pcm)) throw new Error('فشل أمان: تغيّرت بيانات PCM أثناء إعادة التغليف');
  fix.newBytes = bytes.length;
  return { bytes, fix };
}

function existingOk(file) {
  try {
    if (!fs.existsSync(file)) return null;
    const info = inspectWav(file);
    return info.ok ? info : null;
  } catch { return null; }
}

/* --------------------------- نداء الموديل --------------------------- */
function extractAudio(json) {
  const parts = json?.candidates?.[0]?.content?.parts ?? [];
  const inline = parts.map((p) => p.inlineData).find(Boolean);
  if (!inline?.data) {
    const reason = json?.promptFeedback?.blockReason || json?.candidates?.[0]?.finishReason || 'بدون بيانات صوتية';
    throw new Error(`رد بلا صوت: ${reason}`);
  }
  const mime = inline.mimeType || '';
  const audio = Buffer.from(inline.data, 'base64');
  const rate = Number((mime.match(/rate=(\d+)/) || [])[1] || 24000);
  /* Gemini 3.8 يعيد WAV جاهزًا افتراضيًا — لا نغلّفه مرة ثانية */
  return { audio, rate, mime, isWav: isRiff(audio) };
}

function toWavBytes(pack) {
  if (!pack.isWav) {
    return { bytes: pcmToWav(pack.audio, pack.rate), fix: { action: 'wrap-raw-pcm', pcmBytes: pack.audio.length } };
  }
  const n = normalizeWav(pack.audio);
  return { bytes: n.bytes, fix: n.fix };
}

async function callOnce(body) {
  const res = await fetch(`${API}/models/${MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) {
    const err = new Error(`HTTP ${res.status}: ${text.slice(0, 260)}`);
    err.status = res.status;
    err.retryAfter = res.headers?.get ? res.headers.get('retry-after') : null;
    throw err;
  }
  return JSON.parse(text);
}

/** Retry-After: ثوانٍ أو تاريخ HTTP */
function parseRetryAfter(v) {
  if (!v) return null;
  const s = String(v).trim();
  if (/^\d+$/.test(s)) return Number(s) * 1000;
  const d = Date.parse(s);
  return Number.isNaN(d) ? null : Math.max(0, d - Date.now());
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** يعيد المحاولة عند 429/5xx فقط، وبعدد محدود، مع احترام Retry-After */
async function generateWithRetry(clip) {
  let attempt = 0;
  for (;;) {
    attempt++;
    try {
      const json = await callOnce(buildBody(clip));
      return { json, attempts: attempt };
    } catch (e) {
      const retryable = e.status === 429 || e.status === 500 || e.status === 503;
      if (!retryable || attempt > RETRY_MAX) {
        e.attempts = attempt;
        throw e;
      }
      const hinted = parseRetryAfter(e.retryAfter);
      const waitMs = Math.min(hinted ?? RETRY_BASE_MS * attempt, 180_000);
      console.log(`⏳ ${clip.id}: HTTP ${e.status} — محاولة ${attempt}/${RETRY_MAX} بعد ${(waitMs / 1000).toFixed(0)}s${hinted != null ? ' (Retry-After)' : ''}`);
      await sleep(FAST ? 0 : waitMs);
    }
  }
}

/* ------------------------- حفظ التقدم ------------------------- */
const PROGRESS_FILE = path.join(REPORT_DIR, 'samples10-progress.json');
function loadProgress() {
  try { return JSON.parse(fs.readFileSync(PROGRESS_FILE, 'utf8')); } catch { return { model: MODEL, clips: {} }; }
}
function saveProgress(p) {
  fs.mkdirSync(REPORT_DIR, { recursive: true });
  p.updatedAt = new Date().toISOString();
  p.model = MODEL;
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify(p, null, 2) + '\n', 'utf8');
}

/* ------------------------------ selftest ------------------------------ */
function selftest() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v10-'));
  const rate = 24000;
  const mk = (sec, amp) => {
    const n = Math.floor(rate * sec);
    const pcm = Buffer.alloc(n * 2);
    for (let i = 0; i < n; i++) pcm.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 220 * i) / rate) * amp), i * 2);
    return pcm;
  };
  const good = path.join(tmp, 'good.wav');
  const silent = path.join(tmp, 'silent.wav');
  fs.writeFileSync(good, pcmToWav(mk(2.0, 9000), rate));
  fs.writeFileSync(silent, pcmToWav(Buffer.alloc(rate * 2 * 2), rate));
  const a = inspectWav(good);
  const b = inspectWav(silent);
  const pass = a.ok === true && b.ok === false && b.errs.some((e) => e.includes('صامت'));
  console.log('selftest — ملف سليم :', JSON.stringify({ ok: a.ok, dur: a.durationSec, rms: a.rms, peak: a.peak }));
  console.log('selftest — ملف صامت:', JSON.stringify({ ok: b.ok, errs: b.errs }));
  console.log(pass ? '✅ المشفّر والمدقّق سليمان' : '❌ فشل الاختبار الذاتي');
  process.exit(pass ? 0 : 1);
}

/* ------------------- selftest-wav: حالات الترويسة الحقيقية ------------------- */
function selftestWav() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v10wav-'));
  const rate = 24000;
  const tone = (sec, amp = 8000) => {
    const n = Math.floor(rate * sec);
    const b = Buffer.alloc(n * 2);
    for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 220 * i) / rate) * amp), i * 2);
    return b;
  };
  const fmtChunk = (size = 16) => {
    const b = Buffer.alloc(8 + size);
    b.write('fmt ', 0, 'ascii'); b.writeUInt32LE(size, 4);
    b.writeUInt16LE(size === 16 ? 1 : 0xFFFE, 8);
    b.writeUInt16LE(1, 10); b.writeUInt32LE(rate, 12);
    b.writeUInt32LE(rate * 2, 16); b.writeUInt16LE(2, 20); b.writeUInt16LE(16, 22);
    if (size === 18) b.writeUInt16LE(22, 24);
    return b;
  };
  const chunk = (id, payload) => {
    const h = Buffer.alloc(8);
    h.write(id, 0, 'ascii'); h.writeUInt32LE(payload.length, 4);
    return Buffer.concat([h, payload, Buffer.alloc(payload.length % 2)]);
  };
  const riff = (parts, riffSizeOverride) => {
    const body = Buffer.concat(parts);
    const h = Buffer.alloc(12);
    h.write('RIFF', 0, 'ascii');
    h.writeUInt32LE(riffSizeOverride === undefined ? body.length + 4 : riffSizeOverride, 4);
    h.write('WAVE', 8, 'ascii');
    return Buffer.concat([h, body]);
  };
  /* ترويسة data بطول مُعلن مخالف للحقيقة */
  const dataChunk = (pcm, declared) => {
    const h = Buffer.alloc(8);
    h.write('data', 0, 'ascii'); h.writeUInt32LE(declared === undefined ? pcm.length : declared, 4);
    return Buffer.concat([h, pcm]);
  };
  const write = (name, buf) => { const f = path.join(tmp, name); fs.writeFileSync(f, buf); return f; };

  const results = [];
  const check = (name, cond, detail) => { results.push({ name, pass: !!cond, detail }); };

  /* 1) ملف قانوني 44 بايت */
  {
    const pcm = tone(1.5);
    const f = write('canon.wav', riff([fmtChunk(), dataChunk(pcm)]));
    const i = inspectWav(f);
    check('1. ترويسة قانونية', i.ok && i.pcmBytes === pcm.length && !i.headerStale, { ok: i.ok, pcmBytes: i.pcmBytes, errs: i.errs });
  }
  /* 2) chunk معلوماتي (LIST) بعد data — لا يجب اعتباره PCM */
  {
    const pcm = tone(1.5);
    const f = write('list-after.wav', riff([fmtChunk(), dataChunk(pcm), chunk('LIST', Buffer.alloc(120, 0x41))]));
    const i = inspectWav(f);
    check('2. LIST بعد data', i.ok && i.pcmBytes === pcm.length && i.trailingChunks.includes('LIST'), { ok: i.ok, pcmBytes: i.pcmBytes, trailing: i.trailingChunks, notes: i.notes });
  }
  /* 3) الحالة الحقيقية: 179024 بايت، data تعلن 171360، والباقي PCM (ترويسة لم تُحدَّث) */
  {
    const pcm = tone(3.75).subarray(0, 178980);   // 178980 بايت بالضبط (3.73 ث)
    const declared = 171360;
    const f = write('stale.wav', riff([fmtChunk(), dataChunk(pcm, declared)]));   // = 179024 بايت
    const i = inspectWav(f);
    const n = normalizeWav(fs.readFileSync(f));
    check('3. ترويسة data قديمة (179024/171360)',
      fs.statSync(f).size === 179024 && i.ok && i.headerStale && i.pcmBytes === pcm.length && n.bytes.length === 44 + pcm.length && n.bytes.subarray(44).equals(pcm),
      { bytes: fs.statSync(f).size, ok: i.ok, headerStale: i.headerStale, pcmBytes: i.pcmBytes, fixed: n.bytes.length, action: n.fix.action, notes: i.notes });
    /* 3ب) الكود القديم كان يعطي هذا الخطأ بالحرف */
    const oldDataLen = fs.readFileSync(f).readUInt32LE(40);
    const oldPcmLen = fs.readFileSync(f).length - 44;
    check('3ب. إعادة إنتاج رسالة الخطأ القديمة', oldDataLen === 171360 && oldPcmLen === 178980, { oldDataLen, oldPcmLen, oldMsg: `طول البيانات ${oldDataLen} لا يطابق الملف ${oldPcmLen}` });
  }
  /* 4) بيانات مقتطعة فعلًا: الترويسة تعلن أكثر من الموجود ⇒ لا تُعتبر سليمة */
  {
    const pcm = tone(3.75).subarray(0, 178980);
    const f = write('truncated.wav', riff([fmtChunk(), dataChunk(pcm.subarray(0, 171360), 178980)]));
    const i = inspectWav(f);
    let threw = false;
    try { normalizeWav(fs.readFileSync(f)); } catch { threw = true; }
    check('4. PCM مقتطع', i.ok === false && i.errs.some((e) => e.includes('مقتطعة')) && threw, { ok: i.ok, errs: i.errs, normalizeThrew: threw });
  }
  /* 5) chunk قبل data (إزاحات مزاحة) — الكود القديم كان يقرأ قيمًا خاطئة */
  {
    const pcm = tone(1.5);
    const f = write('list-before.wav', riff([fmtChunk(), chunk('LIST', Buffer.alloc(100, 0x42)), dataChunk(pcm)]));
    const i = inspectWav(f);
    check('5. LIST قبل data', i.ok && i.pcmBytes === pcm.length && i.durationSec === 1.5, { ok: i.ok, pcmBytes: i.pcmBytes, dur: i.durationSec, chunks: i.chunks });
  }
  /* 6) fmt بحجم 18 (WAVE_FORMAT_EXTENSIBLE) */
  {
    const pcm = tone(1.5);
    const f = write('fmt18.wav', riff([fmtChunk(18), dataChunk(pcm)]));
    const i = inspectWav(f);
    check('6. fmt=18', i.pcmBytes === pcm.length && i.channels === 1 && i.rate === 24000, { pcmBytes: i.pcmBytes, ok: i.ok, errs: i.errs });
  }
  /* 7) RIFF size خاطئ والباقي سليم ⇒ تصحيح بلا لمس PCM */
  {
    const pcm = tone(2.0);
    const f = write('riffsize.wav', riff([fmtChunk(), dataChunk(pcm)], 36 + pcm.length - 400));
    const i = inspectWav(f);
    const n = normalizeWav(fs.readFileSync(f));
    check('7. RIFF size خاطئ', i.ok && i.notes.some((x) => x.includes('RIFF size')) && n.fix.action === 'rewrite-header' && n.bytes.subarray(44).equals(pcm),
      { ok: i.ok, notes: i.notes, action: n.fix.action });
  }
  /* 8) صامت ⇒ يجب أن يفشل كما قبل */
  {
    const f = write('silent.wav', riff([fmtChunk(), dataChunk(Buffer.alloc(rate * 2 * 2))]));
    const i = inspectWav(f);
    check('8. صامت مرفوض', i.ok === false && i.errs.some((e) => e.includes('صامت')), { ok: i.ok, errs: i.errs });
  }
  /* 9) طول PCM فردي */
  {
    const pcm = Buffer.concat([tone(1.2), Buffer.from([0])]);
    const f = write('odd.wav', riff([fmtChunk(), dataChunk(pcm)]));
    const i = inspectWav(f);
    check('9. طول فردي مرفوض', i.ok === false && i.errs.some((e) => e.includes('فردي')), { ok: i.ok, errs: i.errs });
  }
  /* 10) بايتات عشوائية بعد data ⇒ ليست chunk مشروع ⇒ تُعامل PCM (لا اقتطاع) */
  {
    const pcm = tone(1.0);
    const junk = Buffer.from([0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0a]);
    const f = write('junk-after.wav', riff([fmtChunk(), dataChunk(pcm.subarray(0, pcm.length - junk.length), pcm.length - junk.length), junk]));
    const i = inspectWav(f);
    check('10. ذيل غير مفهوم ⇒ PCM', i.headerStale === true && i.pcmBytes === pcm.length, { headerStale: i.headerStale, pcmBytes: i.pcmBytes, ok: i.ok, errs: i.errs });
  }

  const failed = results.filter((r) => !r.pass);
  for (const r of results) console.log(`${r.pass ? '✅' : '❌'} ${r.name}`, JSON.stringify(r.detail));
  console.log(`\nselftest-wav — ${results.length - failed.length}/${results.length} ناجح`);
  fs.rmSync(tmp, { recursive: true, force: true });
  process.exit(failed.length ? 1 : 0);
}

if (SELFTEST_WAV) selftestWav();
if (SELFTEST) selftest();

/* ------------------- اختبار retry + WAV بلا أي استهلاك API ------------------- */
async function selftestHttp() {
  const rate = 24000;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v10http-'));
  const tone = (sec) => {
    const n = Math.floor(rate * sec);
    const b = Buffer.alloc(n * 2);
    for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 180 * i) / rate) * 8000), i * 2);
    return b;
  };
  const wavDirect = pcmToWav(tone(1.8), rate);         // كما يعيد 3.8 افتراضيًا
  const rawPcm = tone(1.6);                             // كما يعيد الموديل القديم

  let call = 0;
  globalThis.fetch = async () => {
    call++;
    if (call === 1) {
      return {
        ok: false, status: 429,
        headers: { get: (k) => (k.toLowerCase() === 'retry-after' ? '1' : null) },
        text: async () => '{"error":{"code":429,"status":"RESOURCE_EXHAUSTED"}}',
      };
    }
    const payload = call === 2
      ? { candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/wav', data: wavDirect.toString('base64') } }] } }] }
      : { candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/l16;rate=24000', data: rawPcm.toString('base64') } }] } }] };
    return { ok: true, status: 200, headers: { get: () => null }, text: async () => JSON.stringify(payload) };
  };

  const clip = CLIPS[0];
  const { json, attempts } = await generateWithRetry(clip);
  const pack = extractAudio(json);
  const f1 = path.join(tmp, 'passthrough.wav');
  const w1 = toWavBytes(pack);
  fs.writeFileSync(f1, w1.bytes);
  const i1 = inspectWav(f1);

  const json2 = JSON.parse(await (await globalThis.fetch()).text());
  const pack2 = extractAudio(json2);
  const f2 = path.join(tmp, 'wrapped.wav');
  const w2 = toWavBytes(pack2);
  fs.writeFileSync(f2, w2.bytes);
  const i2 = inspectWav(f2);

  const riffCount = (buf) => buf.toString('latin1').split('RIFF').length - 1;
  const noDoubleWrap = riffCount(fs.readFileSync(f1)) === 1;

  console.log('selftest-http — 429 ثم نجاح:', { attempts, expected: 2 });
  console.log('selftest-http — WAV جاهز (بلا تغليف مزدوج):', { riffHeaders: riffCount(fs.readFileSync(f1)), ok: i1.ok, dur: i1.durationSec, fix: w1.fix.action });
  console.log('selftest-http — PCM خام (تغليف تلقائي):', { ok: i2.ok, dur: i2.durationSec });

  const body = buildBody(clip);
  const part = body.contents[0].parts[0];
  const verbatim = part.text === clip.line && !!part.speech_metadata?.style && !part.text.includes('أنت تؤدي');
  console.log('selftest-http — صيغة الطلب 3.8:', { verbatim, styleLen: part.speech_metadata?.style?.length ?? 0, voice: body.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName });

  const pass = attempts === 2 && i1.ok && i2.ok && noDoubleWrap && verbatim;
  console.log(pass ? '✅ retry + WAV + صيغة الطلب سليمة' : '❌ فشل اختبار HTTP');
  process.exit(pass ? 0 : 1);
}
if (SELFTEST_HTTP) await selftestHttp();

/* ------------------------------ التشغيل ------------------------------ */
if (CLIPS.length !== 10) {
  console.error(`❌ العدد ${CLIPS.length} وليس 10 — إيقاف.`);
  process.exit(1);
}

/* --limit: تحقق صارم ثم خطة بترتيب القائمة الأصلي */
let LIMIT = CLIPS.length;
if (LIMIT_ARG.value !== null) {
  const n = Number(LIMIT_ARG.value);
  if (!Number.isInteger(n) || n < 1) {
    console.error(`❌ قيمة --limit غير صالحة: «${LIMIT_ARG.value ?? ''}» — لازم عدد صحيح ≥ 1.`);
    process.exit(1);
  }
  LIMIT = Math.min(n, CLIPS.length);
}
/** المقاطع المطلوبة فعلًا في هذه الجولة (بنفس الترتيب) */
const PLAN = CLIPS.slice(0, LIMIT);

if (DRY) {
  console.log(`🧪 عرض جاف — ${PLAN.length} من ${CLIPS.length} مقطعًا${LIMIT < CLIPS.length ? ` (--limit ${LIMIT})` : ''} · الموديل: ${MODEL} · الوضع: ${PROMPT_MODE}`);
  console.log(`   تأخير بين الطلبات: ${(DELAY_MS / 1000).toFixed(0)}s · إعادة محاولة عند 429: حتى ${RETRY_MAX}\n`);
  for (const c of PLAN) {
    const body = buildBody(c);
    const part = body.contents[0].parts[0];
    console.log(`— ${c.id}  [${VOICES[c.ch].name} · ${VOICES[c.ch].voice}]`);
    console.log(`  text: «${part.text}»`);
    console.log(`  speech_metadata.style: ${(part.speech_metadata?.style || '(legacy prompt)').slice(0, 90)}…\n`);
  }
  process.exit(0);
}

if (!apiKey) {
  console.error('❌ GEMINI_API_KEY غير موجود في البيئة — لا يمكن التوليد.');
  process.exit(1);
}

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(REPORT_DIR, { recursive: true });

const progress = loadProgress();
const results = [];
const failures = [];
let skipped = 0;

console.log(`الموديل: ${MODEL} · الوضع: ${PROMPT_MODE} · تأخير ${(DELAY_MS / 1000).toFixed(0)}s · استكمال: ${FORCE ? 'لا (--force)' : 'نعم'}\n`);

for (let i = 0; i < PLAN.length; i++) {
  const c = PLAN[i];
  const out = path.join(OUT_DIR, `${c.id}.wav`);

  /* استكمال: تخطّي أي ملف سليم موجود */
  const pre = FORCE ? null : existingOk(out);
  if (pre) {
    skipped++;
    results.push({ ...c, voice: VOICES[c.ch].voice, charName: VOICES[c.ch].name, ...pre, skipped: true });
    progress.clips[c.id] = { status: 'done', skipped: true, at: new Date().toISOString() };
    saveProgress(progress);
    console.log(`⏭️  ${c.id} — موجود وسليم (${pre.durationSec}s) — تخطّي`);
    continue;
  }

  try {
    const { json, attempts } = await generateWithRetry(c);
    const pack = extractAudio(json);
    const wav = toWavBytes(pack);
    fs.writeFileSync(out, wav.bytes);
    const info = inspectWav(out);
    results.push({ ...c, voice: VOICES[c.ch].voice, charName: VOICES[c.ch].name, attempts, wavPassthrough: pack.isWav, wavFix: wav.fix, ...info });
    progress.clips[c.id] = { status: info.ok ? 'done' : 'invalid', attempts, at: new Date().toISOString(), errs: info.errs };
    saveProgress(progress);
    console.log(`${info.ok ? '✅' : '⚠️'} ${c.id}  ${info.durationSec}s · ${(info.bytes / 1024).toFixed(0)}KB · ${VOICES[c.ch].voice}${info.ok ? '' : ' — ' + info.errs.join(' | ')}`);
  } catch (e) {
    failures.push({ id: c.id, error: String(e.message).slice(0, 300), attempts: e.attempts ?? 1 });
    progress.clips[c.id] = { status: 'failed', at: new Date().toISOString(), error: String(e.message).slice(0, 300) };
    saveProgress(progress);
    console.error(`❌ ${c.id}: ${e.message}`);
    if (e.status === 429) {
      console.error('   → الحصة مستهلكة. التوليد يتوقف هنا، وأعد التشغيل لاحقًا: سيكمل من حيث توقف ويتخطى الموجود.');
      break;
    }
  }

  if (i < PLAN.length - 1) await sleep(DELAY_MS);
}

const report = {
  generatedAt: new Date().toISOString(),
  model: MODEL,
  promptMode: PROMPT_MODE,
  delayMs: DELAY_MS,
  mode: 'samples10',
  limit: LIMIT,
  totalClips: CLIPS.length,
  requested: PLAN.length,
  produced: results.length,
  skipped,
  good: results.filter((r) => r.ok).length,
  files: results,
  failures,
};
fs.writeFileSync(path.join(REPORT_DIR, 'samples10.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');

const md = [
  '# تقرير فحص المقاطع العشرة',
  '',
  `- الموديل: \`${MODEL}\` · الوضع: ${PROMPT_MODE}`,
  `- الخطة: **${report.requested}** من ${report.totalClips}${report.limit < report.totalClips ? ` (--limit ${report.limit})` : ''}`,
  `- أُنتج فعلًا: **${report.produced}** · مُتخطّى (موجود سليم): **${skipped}** · فاشل: ${failures.length} · سليم: ${report.good}`,
  '',
  '| # | المقطع | الشخصية | الصوت | المدة | الحجم | Peak | RMS | WAV جاهز | النتيجة |',
  '|---|---|---|---|---|---|---|---|---|---|',
  ...results.map((r) => `| ${r.id} | «${r.line}» | ${r.charName} | ${r.voice} | ${r.durationSec}s | ${(r.bytes / 1024).toFixed(0)}KB | ${r.peak} | ${r.rms} | ${r.wavPassthrough === undefined ? '—' : r.wavPassthrough ? 'نعم' : 'لا (PCM)'}${r.wavFix && r.wavFix.action === 'rewrite-header' ? ' · صُحّحت الترويسة' : ''} | ${r.ok ? '✅' : '⚠️ ' + r.errs.join(' / ')} |`),
  ...(failures.length ? ['', '## فشل', ...failures.map((f) => `- ${f.id} (محاولات: ${f.attempts}): ${f.error}`)] : []),
].join('\n');
fs.writeFileSync(path.join(REPORT_DIR, 'samples10.md'), md + '\n', 'utf8');

console.log(`\nالنتيجة: ${results.filter((r) => r.ok).length}/${PLAN.length} سليم · ${skipped} مُتخطّى · تقرير: voice-reports/samples10.md`);
process.exit(failures.length || results.some((r) => !r.ok) ? 1 : 0);
