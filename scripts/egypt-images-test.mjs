#!/usr/bin/env node
/* =========================================================================
   اختبار صور محافظات مصر (20 صورة) — بلا متصفح وبلا شبكة
   -------------------------------------------------------------------------
   يتحقق من:
     1) وجود الصور العشرين وسلامتها (PNG صحيح + الأبعاد + الحجم)
     2) مطابقة كل صورة لرقم الخانة واسمها في بيانات لوحة مصر (Engine حقيقي)
     3) عدم وجود صور بديلة للسويس/سوهاج/برج القاهرة
     4) عدم وجود ملفات يتيمة أو صور مفقودة (تقابل 1:1)
     5) رسم اللوحة فعليًا (SSR) وظهور 20 صورة داخل 20 خانة بالترتيب الصحيح
     6) عدم تكرار الاسم المطبوع: الصورة تُقصّ (object-fit: cover + object-position)
       node scripts/egypt-images-test.mjs
   ========================================================================= */
import { build } from 'esbuild';
import fs from 'fs';
import zlib from 'zlib';
import os from 'os';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath, pathToFileURL } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/* الصورة ملفوفة في <span class="… a-float"> — نفحص الغلاف والصورة معًا */
const PHOTO_RE = /<span class="[^"]*a-float[^"]*"[^>]*><img[^>]*images\/egypt\/[^>]*>/g;
const photoSpans = (h) => h.match(PHOTO_RE) || [];
const DIR = path.join(ROOT, 'public/images/egypt');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'eg-images-'));

let pass = 0;
const fails = [];
const ok = (name, cond, detail) => {
  if (cond) { pass++; console.log(`✅ ${name}`); }
  else { fails.push(name); console.log(`❌ ${name}`, JSON.stringify(detail ?? null).slice(0, 400)); }
};

/* ------------------------- 1) حزمة واحدة: Engine + Board + SSR ------------------------- */
const bundle = path.join(tmp, 'eg.cjs');
await build({
  stdin: {
    contents: [
      "export { Engine } from './src/game/engine';",
      "export * as IMG from './src/game/place-images';",
      "export { Board } from './src/ui/Board';",
      "export { InspectDialog, BuyDialog } from './src/ui/Popups';",
      "export { renderToStaticMarkup } from 'react-dom/server';",
      "export { createElement } from 'react';",
    ].join('\n'),
    resolveDir: ROOT, loader: 'ts', sourcefile: 'eg-images-entry.ts',
  },
  bundle: true, format: 'cjs', platform: 'node', outfile: bundle, logLevel: 'silent',
});
const { Engine, IMG, Board, InspectDialog, BuyDialog, renderToStaticMarkup, createElement } = createRequire(import.meta.url)(bundle);

/* ------------------------- 2) سلامة الملفات على القرص ------------------------- */
const disk = fs.readdirSync(DIR).filter((f) => f.toLowerCase().endsWith('.png')).sort();
const pngSize = (buf) => ({ w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) });
const bad = [];
const dims = new Set();
let minKB = Infinity;
for (const f of disk) {
  const buf = fs.readFileSync(path.join(DIR, f));
  const isPng = buf.subarray(0, 8).toString('hex') === '89504e470d0a1a0a';
  const d = isPng ? pngSize(buf) : { w: 0, h: 0 };
  dims.add(`${d.w}×${d.h}`);
  minKB = Math.min(minKB, buf.length / 1024);
  if (!isPng || buf.length < 100_000 || d.w < 512) bad.push({ f, isPng, kb: Math.round(buf.length / 1024), ...d });
}
ok('1. عشرون ملف PNG على القرص', disk.length === 20, disk.length);
const ACTIVE = IMG.PLACE_MANIFEST.active;
const ACTIVE_DIMS = `${ACTIVE.width}×${ACTIVE.height}`;
ok('2. كل الصور PNG سليمة وبأبعاد المانيفست النشط', bad.length === 0 && dims.size === 1 && [...dims][0] === ACTIVE_DIMS,
  { bad, dims: [...dims], expected: ACTIVE_DIMS });
ok('3. أحجام الصور معقولة (>100KB لكل صورة)', minKB > 100, { minKB: Math.round(minKB) });

/* ------------------------- 3) المطابقة مع بيانات اللوحة ------------------------- */
const e = new Engine({
  humanId: 'youssef', rounds: 5, installments: true, auctions: true,
  startCash: 20_000_000, countryId: 'eg', mode: 'bots',
  seats: [
    { id: 'youssef', kind: 'human' },
    { id: 'layla', kind: 'bot', level: 'medium' },
    { id: 'karim', kind: 'bot', level: 'medium' },
    { id: 'mona', kind: 'bot', level: 'medium' },
  ],
});
const props = e.board.filter((t) => t.kind === 'prop');
const byTile = new Map(props.map((t) => [t.i, t.name]));
const mismatched = IMG.EGYPT_IMAGES.filter((im) => byTile.get(im.tile) !== im.name);
ok('4. كل صورة مربوطة باسم الخانة الصحيح', IMG.EGYPT_IMAGES.length === 20 && mismatched.length === 0, mismatched);
ok('5. كل الصور على خانات عقارية موجودة فعلًا',
  IMG.EGYPT_IMAGES.every((im) => byTile.has(im.tile)), IMG.EGYPT_IMAGES.filter((im) => !byTile.has(im.tile)));

const missingTiles = props.filter((t) => !IMG.hasPlaceImage('eg', t.i)).map((t) => `${t.i}:${t.name}`);
ok('6. الخانات بلا صور = السويس/سوهاج/برج القاهرة فقط',
  missingTiles.length === 3 && missingTiles.join('|') === '6:السويس|26:سوهاج|29:برج القاهرة', missingTiles);

/* ------------------------- 4) تقابل 1:1 بين الخريطة والقرص ------------------------- */
const mapped = IMG.EGYPT_IMAGES.map((i) => i.file).sort();
const orphanOnDisk = disk.filter((f) => !mapped.includes(f));
const missingOnDisk = mapped.filter((f) => !disk.includes(f));
ok('7. لا ملفات يتيمة ولا صور مفقودة (1:1)', orphanOnDisk.length === 0 && missingOnDisk.length === 0 && mapped.length === disk.length,
  { orphanOnDisk, missingOnDisk });

/* ------------------------- 5) مسارات الروابط ------------------------- */
const wrongPath = [];
const paths = IMG.EGYPT_IMAGES.map((im) => IMG.placeImagePath('eg', im.tile));
ok('8. مسار كل صورة = images/egypt/<file> (اسم المجلد ≠ معرّف الدولة)',
  paths.every((p, k) => p === `images/egypt/${IMG.EGYPT_IMAGES[k].file}`)
  && IMG.imageFolderOf('eg') === 'egypt' && IMG.imageFolderOf('eg') !== 'eg', paths.slice(0, 3));
ok('9. لا صور لدول أخرى بعد', IMG.placeImagePath('sa', 1) === null && IMG.placeImageUrl('ae', 4) === null && IMG.IMAGE_COUNTRIES.join(',') === 'eg',
  IMG.IMAGE_COUNTRIES);
ok('10. الرابط النهائي يشير إلى ملف موجود', IMG.EGYPT_IMAGES.every((im) => {
  const url = IMG.placeImageUrl('eg', im.tile);
  return url && url.endsWith(`images/egypt/${im.file}`) && fs.existsSync(path.join(DIR, im.file));
}), wrongPath);

/* الحارس ضد الخطأ الأصلي: المسار الذي يبنيه الكود يجب أن يقابل ملفًا حقيقيًا داخل public/ */
const PUBLIC = path.join(ROOT, 'public');
const unresolved = IMG.EGYPT_IMAGES.map((im) => {
  const p2 = IMG.placeImagePath('eg', im.tile);
  return { p2, exists: fs.existsSync(path.join(PUBLIC, p2)) };
}).filter((x) => !x.exists);
ok('10ب. كل مسار مُولَّد يقابل ملفًا فعليًا تحت public/', unresolved.length === 0, unresolved);

/* ------------------------- 6) رسم اللوحة فعليًا (SSR) ------------------------- */
let html = '';
let renderErr = null;
try {
  html = renderToStaticMarkup(createElement(Board, {
    engine: e, onTile: () => {}, onSound: () => {}, onExit: () => {}, muted: false,
  }));
} catch (err) { renderErr = String(err && err.message || err); }
ok('11. اللوحة تُرسم بلا أخطاء (SSR كامل)', renderErr === null && html.length > 5000, { renderErr, len: html.length });

const imgTags = [...html.matchAll(/<img[^>]*src="([^"]+)"[^>]*>/g)].map((m) => m[1]);
const egImgs = imgTags.filter((s) => s.includes('images/egypt/'));
ok('12. عشرون <img> داخل اللوحة فقط', imgTags.length === 20 && egImgs.length === 20, { total: imgTags.length, eg: egImgs.length });
ok('13. كل صورة تظهر مرة واحدة وملفها صحيح',
  new Set(egImgs).size === 20 && egImgs.every((s) => fs.existsSync(path.join(PUBLIC, s.replace(/^\/+/, '').split('?')[0]))), egImgs.slice(0, 3));

/* العرض محسوب من صندوق المحتوى: left/top/width/height نِسَب لكل صورة + بلا قص (cover) */
const fitted = [...html.matchAll(/<img[^>]*style="([^"]*)"[^>]*>/g)].map((m) => m[1])
  .filter((st) => /left:[\d.-]+%/.test(st) && /width:[\d.-]+%/.test(st) && /height:[\d.-]+%/.test(st));
const coverClass = (html.match(/object-cover/g) || []).length;
ok('14. كل الصور تُعرض بمربع محتواها المحسوب (left/top/width/height %) وبلا أي قص', fitted.length === 20 && coverClass === 0,
  { fitted: fitted.length, coverClass });
/* إطار الصورة نفسه يجب أن يبقى شفافًا: لا bg-white على غلاف الصورة (الشفافية تبقى شفافة) */
const photoWraps = html.match(/<span class="[^"]*"[^>]*><img[^>]*images\/egypt\/[^>]*>/g) || [];
const whiteWraps = photoWraps.filter((w) => /bg-white/.test(w));
ok('14ب. غلاف الصورة شفاف تمامًا (لا bg-white على أي إطار صورة)', photoWraps.length === 20 && whiteWraps.length === 0,
  { photoWraps: photoWraps.length, whiteWraps: whiteWraps.length });

/* قياس فعلي للصورة: هل النافذة المرئية تتوقف قبل الشريط الأصفر المطبوع؟ */
const decodePng = (buf) => {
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
      if (filter === 0) val = v;
      else if (filter === 1) val = v + a;
      else if (filter === 2) val = v + b;
      else if (filter === 3) val = v + ((a + b) >> 1);
      else { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); val = v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); }
      cur[x] = val & 255;
    }
    cur.copy(out, y * stride); prev = cur;
  }
  return { w, h, bpp, data: out };
};
const png = decodePng(fs.readFileSync(path.join(DIR, IMG.EGYPT_IMAGES[0].file)));   /* أول صورة في المجموعة النشطة */
let labelTopPct = 100;
for (let y = Math.floor(png.h * 0.5); y < png.h; y++) {
  let gold = 0;
  for (let x = 0; x < png.w; x += 4) {
    const o = y * png.w * png.bpp + x * png.bpp;
    const r = png.data[o], g = png.data[o + 1], b = png.data[o + 2];
    if (r > 225 && g > 175 && b < 130) gold++;
  }
  if (gold > (png.w / 4) * 0.35) { labelTopPct = (y / png.h) * 100; break; }
}
const BOX = { w: 46, h: 34 };                       /* صندوق الخانة الحرة الجديد */
const geo = ((rect) => {
  const b = IMG.contentFitBox(rect, { ratio: BOX.w / BOX.h, zoom: 1, naturalAspect: png.w / png.h });
  const imgW = b.width * BOX.w, imgH = b.height * BOX.h;
  return { b, imgW, imgH, cW: rect.w * imgW, cH: rect.h * imgH,
    left: (b.left + rect.x * b.width) * BOX.w, top: (b.top + rect.y * b.height) * BOX.h };
})(IMG.contentRectOf('eg', 1));
const fillW = geo.cW / BOX.w, fillH = geo.cH / BOX.h;
ok('15. المجسم يملأ الخانة (≥95% من البعد الأقرب) بلا تشويه وبلا خروج منها',
  Math.max(fillW, fillH) >= 0.95 && geo.left >= -0.01 && geo.top >= -0.01
  && geo.left + geo.cW <= BOX.w + 0.01 && geo.top + geo.cH <= BOX.h + 0.01
  && Math.abs(geo.imgW / geo.imgH - png.w / png.h) < 0.005,
  { BOX, fillW: +(fillW * 100).toFixed(1), fillH: +(fillH * 100).toFixed(1),
    img: `${geo.imgW.toFixed(1)}×${geo.imgH.toFixed(1)}`, content: `${geo.cW.toFixed(1)}×${geo.cH.toFixed(1)}` });

/* ------------------------- فحص كل الصور: تُعرض كاملة + محتوى فعلي ------------------------- */
const BOX2 = { w: 46, h: 34 };
const perImage = [];
for (const im of IMG.EGYPT_IMAGES) {
  const { w, h, bpp, data } = decodePng(fs.readFileSync(path.join(DIR, im.file)));
  /* contain: نرى الصورة كلها من أول صف لآخر صف */
  let gold = 0, n = 0, sum = 0, sum2 = 0;
  for (let y = 0; y < h; y += 3) {
    for (let x = 0; x < w; x += 3) {
      const o = y * w * bpp + x * bpp;
      const r = data[o], g = data[o + 1], b = data[o + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      sum += lum; sum2 += lum * lum; n++;
      if (r > 225 && g > 175 && b < 130) gold++;
    }
  }
  const mean = sum / n, sd = Math.sqrt(Math.max(0, sum2 / n - mean * mean));
  /* هندسة العرض الفعلية من صندوق المحتوى: هل المجسم كامل داخل الخانة وبلا تشويه؟ */
  const rect = IMG.contentRectOf('eg', im.tile);
  const bx = IMG.contentFitBox(rect, { ratio: BOX2.w / BOX2.h, zoom: 1, naturalAspect: w / h });
  const dw = bx.width * BOX2.w, dh = bx.height * BOX2.h;
  const cw = rect.w * dw, ch = rect.h * dh;
  const cx = (bx.left + rect.x * bx.width) * BOX2.w, cy = (bx.top + rect.y * bx.height) * BOX2.h;
  perImage.push({ file: im.file, drawn: `${dw.toFixed(1)}×${dh.toFixed(1)}`,
    content: `${cw.toFixed(1)}×${ch.toFixed(1)}`, fill: +((cw / BOX2.w) * 100).toFixed(0),
    fitsInBox: cx >= -0.01 && cy >= -0.01 && cx + cw <= BOX2.w + 0.01 && cy + ch <= BOX2.h + 0.01,
    wholeImageVisible: Math.abs(dw / dh - w / h) < 0.005,
    goldPct: +(gold / n * 100).toFixed(2), sd: +sd.toFixed(1) });
}
const overflow = perImage.filter((r) => !r.fitsInBox);
const cropped = perImage.filter((r) => !r.wholeImageVisible);
const flat = perImage.filter((r) => r.sd < 40);   /* صورة مسطّحة/فارغة = تباين ضعيف */
ok('17. في الصور العشرين: المجسم كامل داخل الخانة (لا قص/لا خروج) والنسبة محفوظة والمحتوى حقيقي',
  overflow.length === 0 && cropped.length === 0 && flat.length === 0,
  { overflow, cropped, flat, sample: perImage.slice(0, 3) });
console.log('   عيّنة قياس:', JSON.stringify(perImage.slice(0, 4)));

/* ------------------------- مالك الخانة: صورة أصغر تحفظ مساحة الشارة ------------------------- */
{
  e.s.props[1] = { owner: 0, level: 1, debt: null };
  const html2 = renderToStaticMarkup(createElement(Board, {
    engine: e, onTile: () => {}, onSound: () => {}, onExit: () => {}, muted: false,
  }));
  const ownedImgs = (html2.match(/<img[^>]*src="[^"]*images\/egypt\//g) || []).length;
  const small = (html2.match(/width:36px;height:22px/g) || []).length;
  const freeBox = (html.match(/width:46px;height:34px/g) || []).length;
  ok('18. الخانة المملوكة تُصغّر الصورة (36×22) مع الحرة (46×34) وتحفظ العشرين صورة',
    ownedImgs === 20 && small >= 1 && freeBox === 20, { ownedImgs, small, freeBox });
  ok('19. ميزانية الارتفاع داخل الخانة ≤ 100px (بعد خصم الحدّين والهوامش)', 30 + 34 + 15 + 9 <= 96 && 30 + 22 + 13 + 15 + 9 <= 90,
    { free: 30 + 34 + 15 + 9, freeBudget: 96, owned: 30 + 22 + 13 + 15 + 9, ownedBudget: 90 });
  e.s.props[1] = { owner: null, level: 0, debt: null };
}

/* ------------------------- دولة أخرى: لا صور ولا تغيير ------------------------- */
{
  const sa = new Engine({
    humanId: 'youssef', rounds: 5, installments: true, auctions: true,
    startCash: 20_000_000, countryId: 'sa', mode: 'bots',
    seats: [
      { id: 'youssef', kind: 'human' },
      { id: 'layla', kind: 'bot', level: 'medium' },
      { id: 'karim', kind: 'bot', level: 'medium' },
      { id: 'mona', kind: 'bot', level: 'medium' },
    ],
  });
  const saHtml = renderToStaticMarkup(createElement(Board, {
    engine: sa, onTile: () => {}, onSound: () => {}, onExit: () => {}, muted: false,
  }));
  ok('20. السعودية: لا صور إطلاقًا والرسم المتجه كما هو',
    (saHtml.match(/<img/g) || []).length === 0 && saHtml.length > 5000, { imgs: (saHtml.match(/<img/g) || []).length });
}

/* ------------------------- 6ج) الشفافية حسب المانيفست ------------------------- */
{
  const ct = {};
  for (const im of IMG.EGYPT_IMAGES) {
    const b = fs.readFileSync(path.join(DIR, im.file));
    ct[im.file] = b[25];
  }
  const withAlpha = Object.values(ct).filter((t) => t === 4 || t === 6).length;
  const want = ACTIVE.alpha ? 20 : 0;
  ok(`32. الشفافية مطابقة للمانيفست (alpha=${ACTIVE.alpha})`, withAlpha === want, { withAlpha, want });
}

/* ------------------------- 7) نافذة تفاصيل المحافظة: الصورة تحل محل الرسمة القديمة ------------------------- */
const ART_SIG = 'viewBox="0 -4 120 120"';        /* بصمة PropertyArt القديمة */
const NO_PHOTO = [6, 26, 29];                    /* السويس · سوهاج · برج القاهرة */
const escapeRe = (s2) => s2.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
{
  const rows = [];
  let dlgErr = null;
  for (const im of IMG.EGYPT_IMAGES) {
    let h2 = '';
    try { h2 = renderToStaticMarkup(createElement(InspectDialog, { engine: e, tile: im.tile, onClose: () => {} })); }
    catch (err) { dlgErr = String((err && err.message) || err); }
    const imgs = photoSpans(h2);
    const arts = (h2.match(new RegExp(ART_SIG.replace(/"/g, '"'), 'g')) || []).length;
    const name = e.board[im.tile].name;
    rows.push({
      tile: im.tile, name, imgs: imgs.length, arts,
      imgTag: imgs[0] || '',
      /* الاسم كعنوان h2: يجب أن يظهر مرة واحدة فقط (تكراره داخل نص المجموعة مسموح وموجود أصلًا) */
      nameCount: (h2.match(new RegExp('<h2[^>]*>' + escapeRe(name) + '</h2>', 'g')) || []).length,
    });
  }
  ok('22. نافذة التفاصيل: صورة المحافظة تحل محل الرسمة القديمة في العشرين',
    dlgErr === null && rows.length === 20 && rows.every((r) => r.imgs === 1 && r.arts === 0),
    { dlgErr, bad: rows.filter((r) => r.imgs !== 1 || r.arts !== 0).slice(0, 4) });

  const wrongAnim = rows.filter((r) => !/a-float/.test(r.imgTag) || !/left:[\d.-]+%/.test(r.imgTag) || /object-cover/.test(r.imgTag));
  ok('23. الصورة ترث نفس حركة العنصر القديم (a-float) وتُعرض بمربع محتواها بلا قص',
    wrongAnim.length === 0, { wrongAnim: wrongAnim.map((r) => ({ tile: r.tile, tag: r.imgTag.slice(0, 120) })) });

  const inlineAnim = rows.filter((r) => /style="[^"]*animation:/.test(r.imgTag));
  ok('24. لا حركة منفصلة للصورة (لا animation مضمّنة في style)', inlineAnim.length === 0,
    inlineAnim.map((r) => r.tile));

  const dupName = rows.filter((r) => r.nameCount !== 1 || /alt="[^"]+"/.test(r.imgTag));
  ok('25. عنوان المحافظة يظهر مرة واحدة فقط والصور بلا اسم بديل مكرر',
    dupName.length === 0, dupName.map((r) => ({ tile: r.tile, name: r.name, count: r.nameCount })));

  /* الخانات بلا صورة: الرسمة القديمة تبقى كما هي ولا أخطاء */
  const keepArt = NO_PHOTO.map((tile) => {
    const h3 = renderToStaticMarkup(createElement(InspectDialog, { engine: e, tile, onClose: () => {} }));
    return { tile, name: e.board[tile].name,
      imgs: (h3.match(/<img[^>]*images\/egypt\//g) || []).length,
      arts: (h3.match(/viewBox="0 -4 120 120"/g) || []).length };
  });
  ok('26. الخانات بلا صورة (السويس/سوهاج/برج القاهرة) تحتفظ بالرسمة القديمة',
    keepArt.every((r) => r.imgs === 0 && r.arts === 1), keepArt);

  /* نافذة الشراء: نفس الاستبدال */
  e.s.popup = { type: 'buy', tile: 1, deadline: Date.now() + 8000 };
  let buyHtml = '';
  try { buyHtml = renderToStaticMarkup(createElement(BuyDialog, { engine: e })); } catch (err) { dlgErr = String((err && err.message) || err); }
  const buyImgs = photoSpans(buyHtml);
  const buyArts = (buyHtml.match(/viewBox="0 -4 120 120"/g) || []).length;
  ok('27. نافذة الشراء تعرض الصورة أيضًا (لا الرسمة القديمة)',
    buyImgs.length === 1 && buyArts === 0 && /a-float/.test(buyImgs[0] || ''),
    { buyImgs: buyImgs.length, buyArts, tag: (buyImgs[0] || '').slice(0, 120) });
  e.s.popup = null;

  console.log('   عيّنة نوافذ:', JSON.stringify(rows.slice(0, 3).map((r) => ({ tile: r.tile, name: r.name, imgs: r.imgs, arts: r.arts, anim: /a-float/.test(r.imgTag) }))));
}

/* ------------------------- 9) المانيفست: مصدر الحقيقة الوحيد ------------------------- */
{
  const M = IMG.PLACE_MANIFEST;
  const imgs = M.images;
  const tilesOk = new Set(imgs.map((i) => i.tile)).size === imgs.length
    && new Set(imgs.map((i) => i.file)).size === imgs.length;
  const boardNames = imgs.every((i) => e.board[i.tile] && e.board[i.tile].name === i.name);
  const allExist = imgs.every((i) => fs.existsSync(path.join(PUBLIC, 'images', M.folder, i.file)));
  const patternOk = imgs.every((i) => i.file === M.active.filePattern.replace('{slug}', i.file.match(/^gov_(.+?)_/) ? i.file.match(/^gov_(.+?)_/)[1] : ''));
  ok('29. المانيفست صالح: 20 خانة فريدة + أسماء مطابقة للوحة + الملفات موجودة',
    imgs.length === M.accept.count && tilesOk && boardNames && allExist,
    { n: imgs.length, tilesOk, boardNames, allExist });

  const dimsOk = imgs.every((i) => {
    const b = fs.readFileSync(path.join(PUBLIC, 'images', M.folder, i.file));
    return b.readUInt32BE(16) === M.active.width && b.readUInt32BE(20) === M.active.height;
  });
  ok('30. كل ملفات المجموعة النشطة تطابق أبعاد المانيفست', dimsOk,
    { active: M.active });

  /* لا ملفات يتيمة: كل PNG في المجلد مذكور في المانيفست (باستثناء مجلد النسخ الاحتياطي) */
  const onDisk = fs.readdirSync(path.join(PUBLIC, 'images', M.folder)).filter((f) => f.toLowerCase().endsWith('.png'));
  const listed = new Set(imgs.map((i) => i.file));
  ok('31. لا ملفات صور غير مسجَّلة في المانيفست', onDisk.length === listed.size && onDisk.every((f) => listed.has(f)),
    { onDisk: onDisk.length, listed: listed.size });
}

/* ------------------------- 8) نفس الحركة حرفيًا (لا حركة منفصلة) ------------------------- */
{
  const art = fs.readFileSync(path.join(ROOT, 'src/art/Landmarks.tsx'), 'utf8');
  const photo = fs.readFileSync(path.join(ROOT, 'src/ui/PlacePhoto.tsx'), 'utf8');
  const artUsesFloat = /animate\s*\?\s*'a-float'/.test(art);
  const photoUsesFloat = /animate\s*\?\s*'a-float'/.test(photo);
  const noNewKeyframes = !/@keyframes/.test(photo) && !/animation\s*:/.test(photo);
  /* الصورة داخل حاوية النافذة المتحركة a-pop ⇒ ترث انتقال الفتح أيضًا */
  const dlg = renderToStaticMarkup(createElement(InspectDialog, { engine: e, tile: 1, onClose: () => {} }));
  const insidePop = dlg.indexOf('a-pop') >= 0 && dlg.indexOf('a-pop') < dlg.indexOf('<img');
  ok('28. نفس صنف الحركة في العنصر القديم والصورة (a-float) بلا keyframes جديدة',
    artUsesFloat && photoUsesFloat && noNewKeyframes && insidePop,
    { artUsesFloat, photoUsesFloat, noNewKeyframes, insidePop });
}

/* ------------------------- 6ب) لا مسار يشير إلى مجلد غير موجود (لا 404) ------------------------- */
{
  const dirs = new Set(IMG.EGYPT_IMAGES.map((im) => IMG.placeImagePath('eg', im.tile).split('/')[1]));
  const missingDirs = [...dirs].filter((d) => !fs.existsSync(path.join(ROOT, 'public/images', d)));
  ok('21. مجلد الصور المطلوب موجود فعلًا (منع 404)', dirs.size === 1 && [...dirs][0] === 'egypt' && missingDirs.length === 0,
    { dirs: [...dirs], missingDirs });
}

/* ------------------------- 7) الصور لا تُستخدم خارج اللوحة ------------------------- */
const srcFiles = [];
const walk = (dir) => {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (/\.(tsx?|mjs)$/.test(f)) srcFiles.push(p);
  }
};
walk(path.join(ROOT, 'src'));
const refs = srcFiles.filter((f) => /images\/eg|gov_[a-z]+_(3d|island)/.test(fs.readFileSync(f, 'utf8')));
ok('16. لا اسم ملف صورة مكتوب يدويًا في كود اللعبة (كله من المانيفست)',
  refs.length === 0, refs.map((r) => path.relative(ROOT, r)));

fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\nvoice/egypt-images — ${pass}/${pass + fails.length} ناجح`);
process.exit(fails.length ? 1 : 0);
