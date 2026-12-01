#!/usr/bin/env node
/* يولّد نسخ WebP مصغّرة لصور الأماكن حتى لا تُحمَّل PNG الأصلية (≈1.3MB لكل صورة)
   في الواجهة:  thumbs/ 256px  ·  mids/ 512px
   التشغيل: npm i --no-save sharp && node scripts/make-place-thumbs.mjs */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..');
const IMG = path.join(ROOT, 'public/images');
const SIZES = [{ dir: 'thumbs', px: 256, q: 72 }, { dir: 'mids', px: 512, q: 78 }];

for (const folder of fs.readdirSync(IMG)) {
  const dir = path.join(IMG, folder);
  if (!fs.statSync(dir).isDirectory()) continue;
  const pngs = fs.readdirSync(dir).filter((f) => /\.png$/i.test(f));
  if (!pngs.length) continue;
  let total = 0;
  for (const { dir: sub, px, q } of SIZES) {
    fs.mkdirSync(path.join(dir, sub), { recursive: true });
    for (const f of pngs) {
      const out = path.join(dir, sub, f.replace(/\.png$/i, '.webp'));
      await sharp(path.join(dir, f))
        .resize(px, px, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: q, alphaQuality: 85, effort: 5 })
        .toFile(out);
      if (sub === 'thumbs') total += fs.statSync(out).size;
    }
  }
  console.log(`  ${folder}: ${pngs.length} صورة → thumbs ${(total / 1024).toFixed(0)} KB`);
}
