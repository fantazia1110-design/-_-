#!/usr/bin/env node
/**
 * ينسخ صور المحافظات من docs/images إلى www/images قبل تغليف Android.
 * السبب: public/images غير مرفوعة إلى المستودع (بقرار المالك)، والنسخة المرفوعة
 * من الصور موجودة داخل docs/ — فنعيد استخدامها بدل رفع 27MB مرة ثانية.
 * يفشل بوضوح لو كانت الصور غير موجودة (كي لا تُبنى حزمة ناقصة بصمت).
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'docs', 'images');
const dst = path.join(root, 'www', 'images');

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  let n = 0, bytes = 0;
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name), b = path.join(to, e.name);
    if (e.isDirectory()) { const r = copyDir(a, b); n += r.n; bytes += r.bytes; }
    else { fs.copyFileSync(a, b); n++; bytes += fs.statSync(b).size; }
  }
  return { n, bytes };
}

if (!fs.existsSync(src)) {
  console.error(`❌ مصدر الصور غير موجود: ${path.relative(root, src)} — لا يمكن بناء حزمة كاملة.`);
  process.exit(1);
}
if (!fs.existsSync(path.join(root, 'www'))) {
  console.error('❌ مجلد www غير موجود — شغّل npm run build:mobile أولًا.');
  process.exit(1);
}
const { n, bytes } = copyDir(src, dst);
console.log(`✅ نُسخت ${n} صورة (${(bytes / 1048576).toFixed(1)} MB) إلى ${path.relative(root, dst)}`);
if (n < 20) { console.error(`❌ عدد الصور ${n} أقل من المتوقع (20).`); process.exit(1); }
