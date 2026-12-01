#!/usr/bin/env node
/* =========================================================================
   أداة استبدال صور خانات اللوحة — بلا لمس كود اللعبة
   -------------------------------------------------------------------------
   مصدر الحقيقة: src/game/place-images.manifest.json
   الصور:        public/images/<folder>/

   الأوامر:
     --check                 يتحقق أن المجموعة النشطة مطابقة للمانيفست
     --stage <dir>           يفحص مجلد الصور الجديدة ويعرض الخطة (بلا كتابة)
     --stage <dir> --apply   نسخ احتياطي للقديم ثم الاستبدال وتحديث المانيفست
     --backup                نسخة احتياطية فقط للمجموعة النشطة
     --restore <dir>         استرجاع نسخة احتياطية سابقة

   أمثلة:
     node scripts/place-images-set.mjs --check
     node scripts/place-images-set.mjs --stage ../new-images --set island
     node scripts/place-images-set.mjs --stage ../new-images --set island --apply
   ========================================================================= */

import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST_PATH = path.join(ROOT, 'src/game/place-images.manifest.json');
const IMAGES_ROOT = path.join(ROOT, 'public/images');
const BACKUP_ROOT = path.join(ROOT, '.arena-bundle/legacy-images');

const args = process.argv.slice(2);
const has = (f) => args.includes(f);
const val = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : null; };

const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
const dir = path.join(IMAGES_ROOT, manifest.folder);

const pngInfo = (buf) => {
  const isPng = buf.length > 33 && buf.subarray(0, 8).toString('hex') === '89504e470d0a1a0a';
  if (!isPng) return { isPng: false };
  return { isPng: true, w: buf.readUInt32BE(16), h: buf.readUInt32BE(20), colorType: buf[25] };
};
const hasAlpha = (colorType) => colorType === 4 || colorType === 6;

/* ---------------- فكّ PNG وحساب صندوق المحتوى (Alpha Bounding Box) ---------------- */
function decodePng(buf) {
  let pos = 8, w = 0, h = 0, ct = 0; const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos); const type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); ct = data[9]; }
    else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    pos += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const bpp = ct === 2 ? 3 : 4, stride = w * bpp;
  const out = Buffer.alloc(h * stride); let prev = Buffer.alloc(stride); let p = 0;
  for (let y = 0; y < h; y++) {
    const filter = raw[p++]; const line = raw.subarray(p, p + stride); p += stride;
    const cur = Buffer.alloc(stride);
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? cur[x - bpp] : 0, b = prev[x], c = x >= bpp ? prev[x - bpp] : 0, v = line[x];
      let val;
      if (filter === 0) val = v; else if (filter === 1) val = v + a; else if (filter === 2) val = v + b;
      else if (filter === 3) val = v + ((a + b) >> 1);
      else { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); val = v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); }
      cur[x] = val & 255;
    }
    cur.copy(out, y * stride); prev = cur;
  }
  return { w, h, bpp, data: out };
}

/** صندوق المحتوى داخل الصورة كنِسَب (0..1) — عتبة شفافية 16/255 */
function contentRect(file) {
  const { w, h, bpp, data } = decodePng(fs.readFileSync(file));
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const a = bpp === 4 ? data[(y * w + x) * bpp + 3] : 255;
      if (a > 16) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
  }
  if (x1 < 0) return { x: 0, y: 0, w: 1, h: 1 };
  return {
    x: +(x0 / w).toFixed(4), y: +(y0 / h).toFixed(4),
    w: +((x1 - x0 + 1) / w).toFixed(4), h: +((y1 - y0 + 1) / h).toFixed(4),
  };
}

const stamp = () => new Date().toISOString().replace(/[-:]/g, '').replace(/\..+/, '').replace('T', '-');

/* ------------------------------ check ------------------------------ */
function check() {
  const problems = [];
  const { active, images, folder } = manifest;
  if (!fs.existsSync(dir)) problems.push(`المجلد غير موجود: public/images/${folder}`);
  const rows = [];
  for (const im of images) {
    const p = path.join(dir, im.file);
    if (!fs.existsSync(p)) { problems.push(`ملف مفقود: ${im.file} (خانة ${im.tile})`); continue; }
    const info = pngInfo(fs.readFileSync(p));
    const kb = Math.round(fs.statSync(p).size / 1024);
    if (!info.isPng) problems.push(`ليس PNG: ${im.file}`);
    if (info.w !== active.width || info.h !== active.height)
      problems.push(`أبعاد مخالفة: ${im.file} = ${info.w}×${info.h} (المتوقع ${active.width}×${active.height})`);
    if (active.alpha && !hasAlpha(info.colorType)) problems.push(`بلا شفافية: ${im.file}`);
    rows.push({ tile: im.tile, name: im.name, file: im.file, dims: `${info.w}×${info.h}`, kb });
  }
  const listed = new Set(images.map((i) => i.file));
  const extra = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.png') && !listed.has(f)) : [];
  if (extra.length) problems.push(`ملفات غير مسجَّلة: ${extra.join(', ')}`);

  console.log(`\n  المجموعة النشطة: «${active.set}» · ${images.length} صورة · ${active.width}×${active.height}${active.alpha ? ' · شفافية' : ''}`);
  console.log(`  المجلد: public/images/${folder}/`);
  console.log(`  الحجم الكلي: ${(rows.reduce((a, r) => a + r.kb, 0) / 1024).toFixed(1)}MB`);
  if (problems.length) { console.log('\n  ❌ مشاكل:'); problems.forEach((p) => console.log('     - ' + p)); return 1; }
  console.log('  ✅ المجموعة النشطة سليمة ومطابقة للمانيفست');
  return 0;
}

/* ------------------------------ stage ------------------------------ */
function stage(srcDir, apply) {
  const set = val('--set') || 'island';
  const { accept, images } = manifest;
  const problems = [];
  if (!fs.existsSync(srcDir)) { console.log(`  ❌ المجلد غير موجود: ${srcDir}`); return 1; }

  const files = fs.readdirSync(srcDir).filter((f) => f.toLowerCase().endsWith('.png'));
  const re = new RegExp('^gov_(.+)_' + set + '[.]png$');
  const bySlug = new Map();
  for (const f of files) {
    const m = f.match(re);
    if (!m) { problems.push(`اسم غير مطابق للنمط gov_{slug}_${set}.png: ${f}`); continue; }
    if (bySlug.has(m[1])) problems.push(`تكرار: ${m[1]}`);
    bySlug.set(m[1], f);
  }
  if (!accept.sets.includes(set)) problems.push(`مجموعة غير مسموحة: ${set} (المسموح: ${accept.sets.join(', ')})`);
  if (files.length !== accept.count) problems.push(`العدد ${files.length} ≠ ${accept.count}`);

  const rows = [];
  let maxKB = 0, totalKB = 0, dims = null;
  for (const im of images) {
    const f = bySlug.get(im.slug);
    if (!f) { problems.push(`صورة مفقودة للخانة ${im.tile} (${im.name}) — slug: ${im.slug}`); continue; }
    const buf = fs.readFileSync(path.join(srcDir, f));
    const info = pngInfo(buf);
    const kb = Math.round(buf.length / 1024);
    maxKB = Math.max(maxKB, kb); totalKB += kb;
    if (!info.isPng) { problems.push(`ليس PNG: ${f}`); continue; }
    if (info.w !== info.h) problems.push(`ليست مربعة: ${f} = ${info.w}×${info.h}`);
    if (Math.min(info.w, info.h) < accept.minSide || Math.max(info.w, info.h) > accept.maxSide)
      problems.push(`أبعاد خارج الحدود (${accept.minSide}–${accept.maxSide}): ${f} = ${info.w}×${info.h}`);
    if (kb > accept.maxKB) problems.push(`الحجم كبير: ${f} = ${kb}KB (الحد ${accept.maxKB}KB)`);
    if (accept.requireAlpha && !hasAlpha(info.colorType)) problems.push(`بلا شفافية: ${f}`);
    dims = dims || `${info.w}×${info.h}`;
    if (dims !== `${info.w}×${info.h}`) problems.push(`أبعاد غير موحّدة: ${f} = ${info.w}×${info.h} (المتوقع ${dims})`);
    rows.push({ tile: im.tile, name: im.name, slug: im.slug, file: f, old: im.file, dims: `${info.w}×${info.h}`, kb });
  }

  console.log(`\n  فحص مجموعة «${set}» من: ${path.relative(ROOT, srcDir) || srcDir}`);
  console.log(`  الصور: ${files.length} · ${dims ?? '—'} · متوسط ${(totalKB / Math.max(1, rows.length) / 1024).toFixed(2)}MB · أقصى ${(maxKB / 1024).toFixed(2)}MB`);
  if (problems.length) {
    console.log('\n  ❌ لا يمكن الاستبدال:'); problems.forEach((p) => console.log('     - ' + p));
    return 1;
  }
  console.log('\n  ✅ كل الصور صالحة. الخطة:');
  for (const r of rows) console.log(`     خانة ${String(r.tile).padStart(2)} · ${r.name.padEnd(12)} ${r.old.padEnd(26)} → ${r.file}`);
  const backupDir = path.join(BACKUP_ROOT, `set-${manifest.active.set}-${stamp()}`);
  console.log(`\n  نسخة احتياطية → ${path.relative(ROOT, backupDir)}/`);
  console.log(`  تحديث المانيفست: active.set = ${set} · الأبعاد ${dims}`);

  if (!apply) {
    console.log('\n  (تجربة فقط — لم يُكتب أي ملف. أضف --apply للتنفيذ)');
    return 0;
  }
  return applyPlan({ srcDir, rows, backupDir, set, dims });
}

function applyPlan({ srcDir, rows, backupDir, set, dims }) {
  fs.mkdirSync(backupDir, { recursive: true });
  for (const im of manifest.images) {
    const p = path.join(dir, im.file);
    if (fs.existsSync(p)) fs.copyFileSync(p, path.join(backupDir, im.file));
  }
  const backupCount = fs.readdirSync(backupDir).filter((f) => f.endsWith('.png')).length;
  if (backupCount !== manifest.images.length) {
    console.log(`  ❌ فشل النسخ الاحتياطي (${backupCount}/${manifest.images.length}) — أُلغي الاستبدال`);
    return 1;
  }
  console.log(`  ✅ نسخة احتياطية: ${backupCount} صورة → ${path.relative(ROOT, backupDir)}/`);

  for (const r of rows) fs.copyFileSync(path.join(srcDir, r.file), path.join(dir, r.file));

  /* صندوق المحتوى (Alpha Bounding Box) يُحسب من الصور نفسها — لا أرقام يدوية */
  const contents = {};
  for (const im of manifest.images) contents[im.slug] = contentRect(path.join(dir, `gov_${im.slug}_${set}.png`));

  const [w, h] = dims.split('×').map(Number);
  const fresh = {
    ...manifest,
    active: { ...manifest.active, set, width: w, height: h, alpha: true, filePattern: `gov_{slug}_${set}.png` },
    images: manifest.images.map((im) => ({ ...im, file: `gov_${im.slug}_${set}.png`, content: contents[im.slug] })),
  };
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(fresh, null, 2) + '\n');

  for (const im of manifest.images) {
    const old = path.join(dir, im.file);
    const stillUsed = fresh.images.some((x) => x.file === im.file);
    if (!stillUsed && fs.existsSync(old) && fs.existsSync(path.join(backupDir, im.file))) fs.unlinkSync(old);
  }
  console.log('  ✅ استُبدلت الصور وحُدِّث المانيفست (القديمة محفوظة في النسخة الاحتياطية)');
  console.log('  التالي: node scripts/egypt-images-test.mjs && npx tsc --noEmit && npx vite build');
  return 0;
}

/* ------------------------------ backup / restore ------------------------------ */
function backup() {
  const target = path.join(BACKUP_ROOT, `set-${manifest.active.set}-${stamp()}`);
  fs.mkdirSync(target, { recursive: true });
  let n = 0;
  for (const im of manifest.images) {
    const p = path.join(dir, im.file);
    if (fs.existsSync(p)) { fs.copyFileSync(p, path.join(target, im.file)); n++; }
  }
  console.log(`  ✅ ${n} صورة → ${path.relative(ROOT, target)}/`);
  return n === manifest.images.length ? 0 : 1;
}

function refreshContent() {
  let n = 0;
  for (const im of manifest.images) {
    const p = path.join(dir, im.file);
    if (fs.existsSync(p)) { im.content = contentRect(p); n++; }
  }
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n');
  const fills = manifest.images.map((i) => (i.content.w * i.content.h * 100).toFixed(1));
  console.log(`  ✅ حُسب صندوق المحتوى لـ ${n} صورة · الملء ${Math.min(...fills)}%–${Math.max(...fills)}%`);
  return 0;
}

function restore(from) {
  if (!fs.existsSync(from)) { console.log(`  ❌ مجلد غير موجود: ${from}`); return 1; }
  const files = fs.readdirSync(from).filter((f) => f.toLowerCase().endsWith('.png'));
  const missing = manifest.images.filter((im) => !files.includes(im.file));
  if (missing.length) { console.log(`  ❌ النسخة ناقصة: ${missing.map((m) => m.file).join(', ')}`); return 1; }
  for (const im of manifest.images) fs.copyFileSync(path.join(from, im.file), path.join(dir, im.file));
  console.log(`  ✅ استُرجعت ${manifest.images.length} صورة من ${path.relative(ROOT, from)}/`);
  return 0;
}

/* ------------------------------ main ------------------------------ */
const stageDir = val('--stage');
const restoreDir = val('--restore');
let code = 0;
if (has('--content')) code = refreshContent();
else if (restoreDir) code = restore(path.resolve(restoreDir));
else if (stageDir) code = stage(path.resolve(stageDir), has('--apply'));
else if (has('--backup')) code = backup();
else code = check();
process.exit(code);
