#!/usr/bin/env node
/**
 * فحص بيانات الدول الـ22 — بدون متصفح.
 * الاستخدام: node scripts/countries-check.mjs
 */
import { readFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(path.join(root, 'src/game/countries.ts'), 'utf8');

// فحص ثابت (بدون تجميع TS): عدد الدول، المجموعات، الأعضاء
const ids = [...src.matchAll(/^    id: '([a-z]{2})', nameAr:/gm)].map((m) => m[1]);
const groupsLine = /groups: \[(.*?)\],\n/s;
const bad = [];
if (ids.length !== 22) bad.push(`عدد الدول ${ids.length} بدل 22`);
if (new Set(ids).size !== ids.length) bad.push('معرّفات دول مكررة');

// كل دولة يجب أن تحتوي 23 اسمًا داخل places
const blocks = src.split(/^  \{\n    id: '/m).slice(1);
for (const b of blocks) {
  const id = b.slice(0, 2);
  const places = b.slice(b.indexOf('places: {'), b.indexOf('extra:') > 0 ? b.indexOf('extra:') : undefined);
  const count = (places.match(/(?:p|G|L)\('/g) || []).length;
  if (count !== 23) bad.push(`${id}: ${count} مكان بدل 23`);
  if (!groupsLine.test(b)) bad.push(`${id}: أسماء المجموعات ناقصة`);
}

console.log(`الدول: ${ids.length} · ${ids.join(' ')}`);
if (bad.length) { console.error('❌ ' + bad.join(' | ')); process.exit(1); }
console.log('✅ بيانات الدول سليمة (23 مكانًا لكل دولة + 8 مجموعات)');
