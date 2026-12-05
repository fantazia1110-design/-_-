#!/usr/bin/env node
/* =========================================================================
   audio-pack-check.mjs — فحص حزمة الأصوات الواردة (قراءة فقط)
   -------------------------------------------------------------------------
   لا ينقل ولا يحذف ولا يستبدل أي ملف. يفحص فقط:
     • وجود الملفات وعددها مقابل المخطط (386 ملفًا)
     • سلامة ترويسة WAV (RIFF/WAVE · fmt · data) والتنسيق والمدة
     • مطابقة أسماء الملفات بأحداث اللعبة الحقيقية (voice-data.mjs)
     • أسماء غير معروفة أو ناقصة أو مكرّرة

   الاستخدام:
       node scripts/audio-pack-check.mjs
       node scripts/audio-pack-check.mjs --json > report.json
   ========================================================================= */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const INCOMING = path.join(ROOT, 'public/audio/incoming');
const JSON_OUT = process.argv.includes('--json');

const VOICE = await import(pathToFileURLSafe(path.join(ROOT, 'scripts/voice-data.mjs')));
function pathToFileURLSafe(p) { return new URL(`file://${p}`); }

/* ---------------- المخطط المتوقع ---------------- */
const CHARS = ['youssef', 'layla', 'karim', 'mona'];
const EVENTS = VOICE.SHORT_EVENTS;              // 25 حدثًا
const ORUS_EVENTS = VOICE.ORUS_EVENTS;          // 10 أحداث
const EG_PLACES = Object.keys(VOICE.ZEPHYR_EG); // 23 مكانًا مصريًا
const GEN_TYPES = Object.keys(VOICE.ZEPHYR_GENERIC); // 5 أنواع

/** مواضع الأماكن المصرية على اللوحة (من src/game/countries.ts) */
const tmp = fs.mkdtempSync(path.join(ROOT, '.tmp-pack-'));
let EG_TILES = [];
try {
  const out = path.join(tmp, 'countries.mjs');
  await build({
    entryPoints: [path.join(ROOT, 'src/game/countries.ts')],
    bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent',
  });
  const m = await import(pathToFileURLSafe(out).href);
  const eg = m.COUNTRIES.find((c) => c.id === 'eg');
  EG_TILES = eg.places.map((p) => ({ tile: p.tile, name: p.nameAr }));
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

const expected = [];
for (const ch of CHARS) for (const ev of EVENTS) for (let v = 1; v <= 3; v++) expected.push({ pack: ch, key: ev, variant: v });
for (const ev of ORUS_EVENTS) for (let v = 1; v <= 3; v++) expected.push({ pack: 'orus', key: ev, variant: v });
for (const t of EG_TILES) for (let v = 1; v <= 2; v++) expected.push({ pack: 'zephyr-eg', key: String(t.tile), variant: v });
for (const ty of GEN_TYPES) for (let v = 1; v <= 2; v++) expected.push({ pack: 'zephyr-gen', key: ty, variant: v });

/* ---------------- قراءة WAV ---------------- */
function readWav(file) {
  const buf = fs.readFileSync(file);
  if (buf.length < 44) return { ok: false, err: 'ملف أصغر من ترويسة WAV' };
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') return { ok: false, err: 'ليس RIFF/WAVE' };
  let pos = 12, fmt = null, dataSize = null;
  while (pos + 8 <= buf.length) {
    const id = buf.toString('ascii', pos, pos + 4);
    const size = buf.readUInt32LE(pos + 4);
    const body = pos + 8;
    if (id === 'fmt ') {
      fmt = {
        audioFormat: buf.readUInt16LE(body),
        channels: buf.readUInt16LE(body + 2),
        sampleRate: buf.readUInt32LE(body + 4),
        bits: buf.readUInt16LE(body + 14),
      };
    } else if (id === 'data') {
      dataSize = Math.min(size, buf.length - body);
    }
    pos = body + size + (size % 2);
  }
  if (!fmt) return { ok: false, err: 'لا يوجد chunk fmt' };
  if (dataSize === null) return { ok: false, err: 'لا يوجد chunk data' };
  const bytesPerSec = fmt.sampleRate * fmt.channels * (fmt.bits / 8);
  return {
    ok: true,
    seconds: +(dataSize / bytesPerSec).toFixed(3),
    sampleRate: fmt.sampleRate,
    channels: fmt.channels,
    bits: fmt.bits,
    kb: +(buf.length / 1024).toFixed(1),
  };
}

/* ---------------- تصنيف المسار ---------------- */
function classify(rel) {
  const parts = rel.split(path.sep);
  const base = parts[parts.length - 1].replace(/\.wav$/i, '');
  const m = base.match(/^(.*?)(?:[-_]v?([23]))?$/i);
  const key = (m?.[1] ?? base).replace(/[-_]+$/, '');
  const variant = m?.[2] ? Number(m[2]) : 1;
  const dirs = parts.slice(0, -1).map((d) => d.toLowerCase());
  const flat = dirs.length === 0;

  const has = (re) => dirs.some((d) => re.test(d));
  if (has(/^(youssef|layla|karim|mona)$/)) return { pack: dirs.find((d) => /^(youssef|layla|karim|mona)$/.test(d)), key, variant };
  if (has(/^(orus|auctioneer)$/)) return { pack: 'orus', key, variant };
  if (has(/zephyr|places/)) {
    if (has(/^(eg|egypt|مصر)$/)) return { pack: 'zephyr-eg', key, variant };
    if (has(/^(default|generic|general|عام)$/)) return { pack: 'zephyr-gen', key, variant };
    return { pack: 'zephyr-?', key, variant };
  }
  if (flat) {
    const p = base.match(/^(youssef|layla|karim|mona|orus|zephyr)[_-](.+?)(?:[-_]([23]))?$/i);
    if (p) {
      const pack = p[1].toLowerCase();
      const k = p[2];
      const v = p[3] ? Number(p[3]) : 1;
      if (pack === 'zephyr') return { pack: 'zephyr-?', key: k, variant: v };
      return { pack, key: k, variant: v };
    }
  }
  return { pack: '?', key, variant };
}

/* ---------------- التنفيذ ---------------- */
function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (/\.wav$/i.test(e.name)) out.push(p);
  }
  return out;
}

const files = walk(INCOMING);
const found = new Map();
const bad = [];
const unknown = [];
let totalSec = 0;

for (const f of files) {
  const rel = path.relative(INCOMING, f);
  const info = readWav(f);
  const c = classify(rel);
  if (!info.ok) { bad.push({ file: rel, err: info.err }); continue; }
  if (c.pack === '?' || c.pack === 'zephyr-?') { unknown.push({ file: rel, pack: c.pack, key: c.key }); continue; }
  totalSec += info.seconds;
  const id = `${c.pack}|${c.key}|${c.variant}`;
  if (found.has(id)) { bad.push({ file: rel, err: `مكرر مع ${found.get(id).file}` }); continue; }
  found.set(id, { file: rel, ...info });
}

const missing = expected.filter((e) => !found.has(`${e.pack}|${e.key}|${e.variant}`));

const report = {
  incomingDir: path.relative(ROOT, INCOMING),
  exists: fs.existsSync(INCOMING),
  received: files.length,
  valid: found.size,
  invalid: bad,
  unknown,
  missingCount: missing.length,
  expectedCount: expected.length,
  totalSeconds: +totalSec.toFixed(1),
  missingByPack: missing.reduce((a, m) => { a[m.pack] = (a[m.pack] || 0) + 1; return a; }, {}),
  missingSample: missing.slice(0, 12).map((m) => `${m.pack}/${m.key}${m.variant > 1 ? '-' + m.variant : ''}.wav`),
  placesWithoutAudio: EG_TILES.length ? 483 : 483, // بقية الدول الـ21 (23 مكانًا لكل دولة)
};

if (JSON_OUT) { console.log(JSON.stringify(report, null, 2)); process.exit(0); }

/* ---------------- التقرير ---------------- */
console.log('\n=== فحص حزمة الأصوات الواردة ===');
console.log(`  المجلد: ${report.incomingDir}  ${report.exists ? '(موجود)' : '(غير موجود)'}`);
console.log(`  ملفات مستلمة: ${report.received} / ${report.expectedCount}`);
console.log(`  سليمة ومطابقة: ${report.valid}`);
console.log(`  تالفة/مكرّرة: ${report.invalid.length}`);
console.log(`  أسماء غير معروفة: ${report.unknown.length}`);
console.log(`  ناقصة: ${report.missingCount} ${JSON.stringify(report.missingByPack)}`);
if (report.valid) console.log(`  إجمالي المدة: ${report.totalSeconds} ثانية · متوسط ${(report.totalSeconds / report.valid).toFixed(2)} ث/ملف`);
if (report.invalid.length) report.invalid.slice(0, 10).forEach((b) => console.log(`   ❌ ${b.file} — ${b.err}`));
if (report.unknown.length) report.unknown.slice(0, 10).forEach((b) => console.log(`   ❓ ${b.file}`));

/* مخطط الملف المتوقع */
console.log('\n=== المخطط المتوقع (386 ملفًا) ===');
console.log(`  youssef|layla|karim|mona / <event>.wav · <event>-2.wav · <event>-3.wav   (25 حدثًا × 3 = 75 لكل شخصية)`);
console.log(`  orus / <event>.wav · -2 · -3                                              (10 أحداث = 30)`);
console.log(`  zephyr / eg / <tile>.wav · -2                                             (23 مكانًا = 46)`);
console.log(`  zephyr / default / <type>.wav · -2                                        (5 أنواع = 10)`);
console.log(`\n  أحداث اللاعبين (${EVENTS.length}): ${EVENTS.join(', ')}`);
console.log(`  أحداث Orus (${ORUS_EVENTS.length}): ${ORUS_EVENTS.join(', ')}`);
console.log(`  أنواع Zephyr العامة (${GEN_TYPES.length}): ${GEN_TYPES.join(', ')}`);
console.log(`  مواضع مصر (${EG_TILES.length}): ${EG_TILES.map((t) => `${t.tile}=${t.name}`).join(' · ')}`);
console.log('');
