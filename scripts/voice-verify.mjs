#!/usr/bin/env node
/**
 * فاحص ملفات أصوات الشخصيات (WAV) — يتحقق من الصلاحية والصيغة والصمت والمدة
 * ويُخرج تقريرًا (JSON + Markdown) ويحدّث voice-index.json اختياريًا.
 *
 * الاستخدام:
 *   node scripts/voice-verify.mjs                 # فحص + تقرير (بدون تعديل الفهرس)
 *   node scripts/voice-verify.mjs --update-index  # فحص + تحديث voice-index.json
 *   node scripts/voice-verify.mjs --samples       # فحص عيّنات sample.wav فقط
 *   node scripts/voice-verify.mjs --dir <path>    # مجلد بديل للفحص
 *   node scripts/voice-verify.mjs --samples --allow-missing
 *                                                 # الملفات الناقصة = تحذير لا فشل
 *                                                 # (الملفات الموجودة تُفحص بالكامل وتُفشل عند الخلل)
 *
 * قواعد القبول:
 *   - WAV صالح (RIFF/WAVE + fmt + data)
 *   - Mono · 24 kHz · 16-bit  (صيغة src/game/voice.ts)
 *   - مدة 0.4 – 15 ثانية
 *   - غير صامت: قمة الإشارة > 0.02 (−34 dBFS) و RMS > 0.006
 *
 * أكواد الخروج: 0 = كل شيء سليم (أو ناقص فقط مع --allow-missing)
 *              1 = ملف موجود لكنه تالف/صامت/بصيغة خاطئة — أو ناقص بدون --allow-missing
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { CHARACTERS, EVENTS } from './voice-data.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const has = (f) => argv.includes(f);
const val = (f) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] : undefined; };

const SAMPLES = has('--samples');
const UPDATE_INDEX = has('--update-index');
/** الملفات الناقصة لا تُفشل الفحص — تُذكر كتحذير (الملفات الموجودة تُفحص دائمًا) */
const ALLOW_MISSING = has('--allow-missing');
const baseDir = val('--dir')
  ? path.resolve(root, val('--dir'))
  : path.join(root, 'public', 'audio', 'characters');
const reportDir = path.join(root, 'voice-reports');

const LIMITS = {
  channels: 1,
  sampleRate: 24000,
  bits: 16,
  minSec: 0.4,
  maxSec: 15,
  minPeak: 0.02,   // −34 dBFS
  minRms: 0.006,   // −44 dBFS
  minBytes: 1024,
};

/* ----------------------------- WAV parser ----------------------------- */
export function readWav(buf) {
  if (buf.length < 44) throw new Error('الملف أصغر من رأس WAV');
  if (buf.toString('ascii', 0, 4) !== 'RIFF') throw new Error('توقيع RIFF غير موجود');
  if (buf.toString('ascii', 8, 12) !== 'WAVE') throw new Error('توقيع WAVE غير موجود');

  let fmt = null;
  let data = null;
  let off = 12;
  while (off + 8 <= buf.length) {
    const id = buf.toString('ascii', off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    const start = off + 8;
    if (id === 'fmt ') {
      fmt = {
        format: buf.readUInt16LE(start),
        channels: buf.readUInt16LE(start + 2),
        sampleRate: buf.readUInt32LE(start + 4),
        bits: buf.readUInt16LE(start + 14),
      };
    } else if (id === 'data') {
      data = buf.subarray(start, Math.min(start + size, buf.length));
    }
    off = start + size + (size % 2); // padding
  }
  if (!fmt) throw new Error('لا يوجد chunk من نوع fmt');
  if (!data) throw new Error('لا يوجد chunk من نوع data');
  if (fmt.format !== 1) throw new Error(`ليس PCM (format=${fmt.format})`);
  if (fmt.bits !== 16) throw new Error(`عمق ${fmt.bits}bit بدل 16bit`);

  const frames = Math.floor(data.length / 2);
  const durationSec = frames / fmt.sampleRate;
  let peak = 0;
  let sumSq = 0;
  for (let i = 0; i < frames; i++) {
    const s = data.readInt16LE(i * 2) / 32768;
    const a = Math.abs(s);
    if (a > peak) peak = a;
    sumSq += s * s;
  }
  const rms = frames ? Math.sqrt(sumSq / frames) : 0;
  return { ...fmt, frames, durationSec, peak, rms, bytes: buf.length };
}

const dB = (x) => (x <= 0 ? -Infinity : +(20 * Math.log10(x)).toFixed(1));

/* ------------------------------ الفحص ------------------------------ */
function inspect(file) {
  const out = { file: path.relative(root, file), ok: false, problems: [] };
  try {
    const st = fs.statSync(file);
    out.bytes = st.size;
    if (st.size < LIMITS.minBytes) {
      out.problems.push(`حجم صغير جدًا (${st.size} بايت)`);
      return out;
    }
    const w = readWav(fs.readFileSync(file));
    Object.assign(out, {
      channels: w.channels, sampleRate: w.sampleRate, bits: w.bits,
      frames: w.frames, durationSec: +w.durationSec.toFixed(2),
      peakDbfs: dB(w.peak), rmsDbfs: dB(w.rms),
    });
    if (w.channels !== LIMITS.channels) out.problems.push(`channels=${w.channels} (المطلوب 1)`);
    if (w.sampleRate !== LIMITS.sampleRate) out.problems.push(`sampleRate=${w.sampleRate} (المطلوب 24000)`);
    if (w.bits !== LIMITS.bits) out.problems.push(`bits=${w.bits} (المطلوب 16)`);
    if (w.durationSec < LIMITS.minSec) out.problems.push(`مدة قصيرة جدًا ${w.durationSec.toFixed(2)}s`);
    if (w.durationSec > LIMITS.maxSec) out.problems.push(`مدة طويلة ${w.durationSec.toFixed(2)}s`);
    if (w.peak < LIMITS.minPeak) out.problems.push(`ملف صامت/ضعيف (peak ${dB(w.peak)} dBFS)`);
    if (w.rms < LIMITS.minRms) out.problems.push(`RMS منخفض (${dB(w.rms)} dBFS)`);
  } catch (e) {
    out.problems.push(`WAV غير صالح: ${e.message}`);
  }
  out.ok = out.problems.length === 0;
  return out;
}

/* ------------------------------ التشغيل ------------------------------ */
function main() {
  const targets = [];
  for (const ch of CHARACTERS) {
    if (SAMPLES) targets.push({ ch, name: 'sample', file: path.join(baseDir, ch.id, 'sample.wav') });
    else for (const ev of EVENTS) targets.push({ ch, name: ev, file: path.join(baseDir, ch.id, `${ev}.wav`) });
  }

  console.log(`🔎 فحص ${targets.length} ملف متوقع في ${path.relative(root, baseDir) || '.'}`);
  if (SAMPLES) console.log('   الوضع: عيّنات فقط (sample.wav)\n');
  else console.log('');

  const results = [];
  const missing = [];
  for (const t of targets) {
    if (!fs.existsSync(t.file)) {
      missing.push({ char: t.ch.id, event: t.name });
      results.push({ char: t.ch.id, event: t.name, ok: false, missing: true, problems: ['الملف غير موجود'], file: path.relative(root, t.file) });
      continue;
    }
    results.push({ char: t.ch.id, event: t.name, ...inspect(t.file) });
  }

  const byChar = {};
  for (const ch of CHARACTERS) byChar[ch.id] = { name: ch.name, total: 0, ok: 0 };
  for (const r of results) {
    byChar[r.char].total++;
    if (r.ok) byChar[r.char].ok++;
  }

  for (const ch of CHARACTERS) {
    const s = byChar[ch.id];
    const mark = s.ok === s.total ? '✅' : s.ok ? '◐' : '✗';
    console.log(`${mark} ${ch.name.padEnd(8)} ${ch.id.padEnd(9)} ${s.ok}/${s.total}`);
  }

  const okCount = results.filter((r) => r.ok).length;
  const bad = results.filter((r) => !r.ok);

  if (bad.length) {
    console.log('\n⚠️ ملفات تحتاج مراجعة:');
    for (const r of bad.slice(0, 12)) {
      console.log(`  ${r.char}/${r.event}: ${r.problems.join(' · ')}`);
    }
    if (bad.length > 12) console.log(`  … و${bad.length - 12} غيرها`);
  }

  const summary = {
    generatedAt: new Date().toISOString(),
    baseDir: path.relative(root, baseDir),
    mode: SAMPLES ? 'samples' : 'full',
    expected: targets.length,
    verified: okCount,
    missing: missing.length,
    invalid: bad.length - missing.length,
    allowMissing: ALLOW_MISSING,
    warnings: ALLOW_MISSING && missing.length
      ? missing.map((m) => `${m.char}/${m.event}.wav ناقص — لم يُولَّد بعد`)
      : [],
    characters: CHARACTERS.map((c) => ({
      id: c.id, name: c.name, ok: byChar[c.id].ok, total: byChar[c.id].total,
    })),
    files: results,
  };

  fs.mkdirSync(reportDir, { recursive: true });
  const stem = SAMPLES ? 'samples' : 'full';
  fs.writeFileSync(path.join(reportDir, `verify-${stem}.json`), JSON.stringify(summary, null, 2) + '\n', 'utf8');

  const md = [
    `# تقرير تحقق الأصوات — ${SAMPLES ? 'العيّنات' : 'التوليد الكامل'}`,
    '',
    `- التاريخ (UTC): ${summary.generatedAt}`,
    `- المجلد: \`${summary.baseDir}\``,
    `- المتوقع: **${summary.expected}** · سليم: **${okCount}** · ناقص: **${missing.length}** · تالف: **${summary.invalid}**`,
    '',
    '| الشخصية | ID | سليم/المتوقع |',
    '|---|---|---|',
    ...summary.characters.map((c) => `| ${c.name} | \`${c.id}\` | ${c.ok}/${c.total} |`),
    '',
    '| # | ملف | الحجم (KB) | المدة (ث) | Mono | Hz | bit | peak dBFS | RMS dBFS | الحالة |',
    '|---|---|---|---|---|---|---|---|---|---|',
    ...results.map((r, i) => {
      const kb = r.bytes ? (r.bytes / 1024).toFixed(0) : '—';
      const st = r.ok ? '✅ سليم' : (r.missing && ALLOW_MISSING ? '⚠️ ناقص (تحذير)' : `❌ ${r.problems[0]}`);
      return `| ${i + 1} | \`${r.char}/${r.event}.wav\` | ${kb} | ${r.durationSec ?? '—'} | ${r.channels ?? '—'} | ${r.sampleRate ?? '—'} | ${r.bits ?? '—'} | ${r.peakDbfs ?? '—'} | ${r.rmsDbfs ?? '—'} | ${st} |`;
    }),
    '',
  ].join('\n');
  fs.writeFileSync(path.join(reportDir, `verify-${stem}.md`), md, 'utf8');
  console.log(`\n📄 التقارير: voice-reports/verify-${stem}.json و verify-${stem}.md`);

  if (UPDATE_INDEX && !SAMPLES) {
    const clips = {};
    for (const ch of CHARACTERS) {
      const good = results.filter((r) => r.char === ch.id && r.ok).map((r) => r.event);
      if (good.length) clips[ch.id] = EVENTS.filter((e) => good.includes(e));
    }
    const indexPath = path.join(baseDir, 'voice-index.json');
    fs.writeFileSync(indexPath, JSON.stringify({
      version: 1,
      generatedAt: new Date().toISOString(),
      note: 'يتولّد بـ node scripts/voice-status.mjs — لا تعدّله يدويًا.',
      clips,
    }, null, 2) + '\n', 'utf8');
    console.log(`📝 تم تحديث ${path.relative(root, indexPath)} (${Object.values(clips).flat().length} مقطع)`);
  }

  const invalid = bad.filter((r) => !r.missing);
  const present = targets.length - missing.length;

  if (ALLOW_MISSING) {
    // العقد: الملف الموجود يجب أن يكون سليمًا — والناقص تحذير فقط
    if (invalid.length) {
      console.error(`\n❌ فشل التحقق: ${invalid.length} من ${present} ملف موجود غير سليم.`);
      for (const r of invalid) console.error(`   ${r.char}/${r.event}: ${r.problems.join(' · ')}`);
      process.exit(1);
    }
    if (missing.length) {
      console.log(`\n⚠️ تحذير (ليس فشلًا): ${missing.length} ملف ناقص — ${missing.map((m) => `${m.char}/${m.event}`).join(' · ')}`);
    }
    console.log(`\n✅ الملفات الموجودة سليمة: ${okCount}/${present} (متوقع كليًا: ${targets.length})`);
    return;
  }

  if (okCount !== targets.length) {
    console.error(`\n❌ فشل التحقق: ${okCount}/${targets.length}`);
    process.exit(1);
  }
  console.log(`\n🎉 كل الملفات سليمة: ${okCount}/${targets.length}`);
}

main();
