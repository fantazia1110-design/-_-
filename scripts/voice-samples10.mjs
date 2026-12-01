/**
 * voice-samples10.mjs — المرحلة الثانية: 10 مقاطع تجريبية تفاعلية فقط
 * ==================================================================
 * · ملف مستقل تمامًا: لا يلمس voice-data.mjs ولا voice.ts ولا voice-index.json
 * · لا يكتب داخل public/audio/characters (أصوات اللعبة القديمة تبقى كما هي)
 * · المخرجات: public/audio/samples10/<id>.wav + voice-reports/samples10.{json,md}
 * · عدد المقاطع مثبّت في الكود: 10 بالضبط (يتوقف بخطأ لو تغيّر العدد)
 *
 * الاستخدام:
 *   GEMINI_API_KEY=xxxx node scripts/voice-samples10.mjs            # توليد + فحص
 *   node scripts/voice-samples10.mjs --dry-run                       # عرض الطلبات بلا شبكة
 *   node scripts/voice-samples10.mjs --selftest                      # اختبار المشفّر والمدقّق محليًا
 */
import fs from 'fs';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const OUT_DIR = path.join(ROOT, 'public', 'audio', 'samples10');
const REPORT_DIR = path.join(ROOT, 'voice-reports');

const API = 'https://generativelanguage.googleapis.com/v1beta';
const MODEL = process.env.TTS_MODEL || 'gemini-2.5-flash-preview-tts';
const apiKey = process.env.GEMINI_API_KEY || '';

const has = (f) => process.argv.includes(f);
const DRY = has('--dry-run');
const SELFTEST = has('--selftest');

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

/* --------------------------- بناء نص الطلب --------------------------- */
function promptFor(clip) {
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

/** فحص فني كامل لملف WAV — يرجع قياسات + أخطاء */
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

/* --------------------------- نداء الموديل --------------------------- */
function extractAudio(json) {
  const parts = json?.candidates?.[0]?.content?.parts ?? [];
  const inline = parts.map((p) => p.inlineData).find(Boolean);
  if (!inline?.data) {
    const reason = json?.promptFeedback?.blockReason || json?.candidates?.[0]?.finishReason || 'بدون بيانات صوتية';
    throw new Error(`رد بلا صوت: ${reason}`);
  }
  const mime = inline.mimeType || '';
  const rate = Number((mime.match(/rate=(\d+)/) || [])[1] || 24000);
  return { pcm: Buffer.from(inline.data, 'base64'), rate };
}

async function callOnce(body) {
  const res = await fetch(`${API}/models/${MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.slice(0, 300)}`);
  return JSON.parse(text);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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

/* ------------------------------ التشغيل ------------------------------ */
if (CLIPS.length !== 10) {
  console.error(`❌ العدد ${CLIPS.length} وليس 10 — إيقاف.`);
  process.exit(1);
}

if (DRY) {
  console.log(`🧪 عرض جاف — ${CLIPS.length} مقطعًا، بدون شبكة ولا كتابة ملفات\n`);
  for (const c of CLIPS) {
    console.log(`— ${c.id}  [${VOICES[c.ch].name} · ${VOICES[c.ch].voice} · ${c.kind}]`);
    console.log(`  «${c.line}»  (${c.emotion})\n`);
  }
  process.exit(0);
}

if (!apiKey) {
  console.error('❌ GEMINI_API_KEY غير موجود في البيئة — لا يمكن التوليد.');
  process.exit(1);
}

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(REPORT_DIR, { recursive: true });

const results = [];
const failures = [];
for (const c of CLIPS) {
  const out = path.join(OUT_DIR, `${c.id}.wav`);
  try {
    const body = {
      contents: [{ role: 'user', parts: [{ text: promptFor(c) }] }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICES[c.ch].voice } } },
      },
    };
    const json = await callOnce(body);
    const { pcm, rate } = extractAudio(json);
    fs.writeFileSync(out, pcmToWav(pcm, rate));
    const info = inspectWav(out);
    results.push({ ...c, voice: VOICES[c.ch].voice, charName: VOICES[c.ch].name, ...info });
    console.log(`${info.ok ? '✅' : '⚠️'} ${c.id}  ${info.durationSec}s · ${(info.bytes / 1024).toFixed(0)}KB · ${VOICES[c.ch].voice}${info.ok ? '' : ' — ' + info.errs.join(' | ')}`);
    await sleep(700);
  } catch (e) {
    failures.push({ id: c.id, error: String(e.message).slice(0, 300) });
    console.error(`❌ ${c.id}: ${e.message}`);
  }
}

const report = {
  generatedAt: new Date().toISOString(),
  model: MODEL,
  mode: 'samples10',
  requested: CLIPS.length,
  produced: results.length,
  good: results.filter((r) => r.ok).length,
  files: results,
  failures,
};
fs.writeFileSync(path.join(REPORT_DIR, 'samples10.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');

const md = [
  '# تقرير فحص المقاطع العشرة',
  '',
  `- الموديل: \`${MODEL}\``,
  `- طُلب: ${report.requested} · أُنتج: ${report.produced} · سليم: ${report.good}`,
  '',
  '| # | المقطع | الشخصية | الصوت | المدة | الحجم | Peak | RMS | النتيجة |',
  '|---|---|---|---|---|---|---|---|---|',
  ...results.map((r) => `| ${r.id} | «${r.line}» | ${r.charName} | ${r.voice} | ${r.durationSec}s | ${(r.bytes / 1024).toFixed(0)}KB | ${r.peak} | ${r.rms} | ${r.ok ? '✅' : '⚠️ ' + r.errs.join(' / ')} |`),
  ...(failures.length ? ['', '## فشل', ...failures.map((f) => `- ${f.id}: ${f.error}`)] : []),
].join('\n');
fs.writeFileSync(path.join(REPORT_DIR, 'samples10.md'), md + '\n', 'utf8');

console.log(`\nالنتيجة: ${results.filter((r) => r.ok).length}/${CLIPS.length} سليم · تقرير: voice-reports/samples10.md`);
process.exit(failures.length || results.some((r) => !r.ok) ? 1 : 0);
