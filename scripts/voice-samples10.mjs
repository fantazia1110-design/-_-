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

/** فحص فني كامل لملف WAV — يرجع قياسات + أخطاء (لم يتغيّر) */
export function inspectWav(file) {
  const buf = fs.readFileSync(file);
  const errs = [];
  if (buf.length < 44) return { file, errs: ['ملف أصغر من ترويسة WAV'], bytes: buf.length };
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') errs.push('ترويسة RIFF/WAVE غير صحيحة');

  const channels = buf.readUInt16LE(22);
  const rate = buf.readUInt32LE(24);
  const bits = buf.readUInt16LE(34);
  const dataLen = buf.readUInt32LE(40);
  const pcm = buf.subarray(44);

  if (channels !== 1) errs.push(`عدد القنوات ${channels} بدل 1 (مونو)`);
  if (rate !== 24000) errs.push(`معدل العينة ${rate} بدل 24000`);
  if (bits !== 16) errs.push(`دقة العينة ${bits} بت بدل 16`);
  if (dataLen !== pcm.length) errs.push(`طول البيانات ${dataLen} لا يطابق الملف ${pcm.length}`);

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
    file: path.relative(ROOT, file),
    bytes: buf.length, channels, rate, bits, durationSec,
    peak, rms: +rms.toFixed(1), clippedSamples: clipped, silenceRatio,
    silent: peak < 300,
    ok: errs.length === 0, errs,
  };
}

/** ملف موجود وسليم؟ (لاستكمال التوليد بدون إعادة استهلاك الحصة) */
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
  return pack.isWav ? pack.audio : pcmToWav(pack.audio, pack.rate);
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
  fs.writeFileSync(f1, toWavBytes(pack));
  const i1 = inspectWav(f1);

  const json2 = JSON.parse(await (await globalThis.fetch()).text());
  const pack2 = extractAudio(json2);
  const f2 = path.join(tmp, 'wrapped.wav');
  fs.writeFileSync(f2, toWavBytes(pack2));
  const i2 = inspectWav(f2);

  const riffCount = (buf) => buf.toString('latin1').split('RIFF').length - 1;
  const noDoubleWrap = riffCount(fs.readFileSync(f1)) === 1;

  console.log('selftest-http — 429 ثم نجاح:', { attempts, expected: 2 });
  console.log('selftest-http — WAV جاهز (بلا تغليف مزدوج):', { riffHeaders: riffCount(fs.readFileSync(f1)), ok: i1.ok, dur: i1.durationSec });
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
    fs.writeFileSync(out, toWavBytes(pack));
    const info = inspectWav(out);
    results.push({ ...c, voice: VOICES[c.ch].voice, charName: VOICES[c.ch].name, attempts, wavPassthrough: pack.isWav, ...info });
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
  ...results.map((r) => `| ${r.id} | «${r.line}» | ${r.charName} | ${r.voice} | ${r.durationSec}s | ${(r.bytes / 1024).toFixed(0)}KB | ${r.peak} | ${r.rms} | ${r.wavPassthrough === undefined ? '—' : r.wavPassthrough ? 'نعم' : 'لا (PCM)'} | ${r.ok ? '✅' : '⚠️ ' + r.errs.join(' / ')} |`),
  ...(failures.length ? ['', '## فشل', ...failures.map((f) => `- ${f.id} (محاولات: ${f.attempts}): ${f.error}`)] : []),
].join('\n');
fs.writeFileSync(path.join(REPORT_DIR, 'samples10.md'), md + '\n', 'utf8');

console.log(`\nالنتيجة: ${results.filter((r) => r.ok).length}/${PLAN.length} سليم · ${skipped} مُتخطّى · تقرير: voice-reports/samples10.md`);
process.exit(failures.length || results.some((r) => !r.ok) ? 1 : 0);
