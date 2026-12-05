#!/usr/bin/env node
/**
 * يفحص ملفات WAV الموجودة فعليًا في public/audio/characters/<charId>/
 * ويحدّث public/audio/characters/voice-index.json (اللي اللعبة بتقراه).
 *
 *   node scripts/voice-status.mjs          # فحص + تحديث الفهرس
 *   node scripts/voice-status.mjs --check  # فحص فقط بدون كتابة (exit 1 لو ناقص)
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { CHARACTERS, EVENTS } from './voice-data.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const baseDir = path.join(root, 'public', 'audio', 'characters');
const indexPath = path.join(baseDir, 'voice-index.json');
const checkOnly = process.argv.includes('--check');

const clips = {};
let missing = 0;
const rows = [];

/* يقرأ كل ملفات WAV الفعلية في المجلد (يشمل أحداثًا جديدة ونسخًا -2/-3) */
function scanWav(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter((f) => f.toLowerCase().endsWith('.wav'))
    .map((f) => f.slice(0, -4))
    .filter((base) => {
      try { return fs.statSync(path.join(dir, `${base}.wav`)).size > 1024; } catch { return false; }
    })
    .sort();
}

for (const ch of CHARACTERS) {
  const dir = path.join(baseDir, ch.id);
  const files = scanWav(dir);
  const found = files.filter((f) => EVENTS.includes(f));
  const extra = files.filter((f) => !EVENTS.includes(f));
  for (const ev of EVENTS) {
    if (!found.includes(ev)) { missing++; rows.push(`  ✗ ${ch.id}/${ev}.wav`); }
  }
  clips[ch.id] = files;
  if (!files.length) delete clips[ch.id];
  const pct = Math.round((found.length / EVENTS.length) * 100);
  console.log(`${found.length === EVENTS.length ? '✅' : found.length || extra.length ? '◐' : '✗'} ${ch.name.padEnd(8)} ${ch.id.padEnd(9)} ${found.length}/${EVENTS.length} (${pct}%)${extra.length ? ` · +${extra.length} إضافي` : ''}`);
}

/* ---------------------- راجل المزاد والتعليق على الأماكن ---------------------- */
const auction = scanWav(path.join(root, 'public', 'audio', 'auctioneer'));
const places = {};
const placesRoot = path.join(root, 'public', 'audio', 'places');
if (fs.existsSync(placesRoot)) {
  for (const d of fs.readdirSync(placesRoot)) {
    const dir = path.join(placesRoot, d);
    if (!fs.statSync(dir).isDirectory()) continue;
    const list = scanWav(dir);
    if (list.length) places[d] = list;
  }
}
const nPlaces = Object.values(places).reduce((n, l) => n + l.length, 0);
console.log(`\n🔨 راجل المزاد: ${auction.length} ملف` + (auction.length ? ` (${auction.join(', ')})` : ' — لسه متولّدش'));
console.log(`📍 تعليق الأماكن: ${nPlaces} ملف${Object.keys(places).length ? ` في ${Object.keys(places).length} دولة` : ' — لسه متولّدش'}`);

if (!checkOnly) {
  fs.mkdirSync(baseDir, { recursive: true });
  fs.writeFileSync(indexPath, JSON.stringify({
    version: 2,
    generatedAt: new Date().toISOString(),
    note: 'يتولّد بـ node scripts/voice-status.mjs — لا تعدّله يدويًا.',
    clips,
    auction,
    places,
  }, null, 2) + '\n', 'utf8');
  console.log(`\n📝 تم تحديث ${path.relative(root, indexPath)}`);
}

if (missing) {
  console.log(`\nناقص ${missing} ملف. أول 10:`);
  console.log(rows.slice(0, 10).join('\n'));
  if (checkOnly) process.exit(1);
} else {
  console.log('\n🎉 كل الملفات موجودة — اللعبة هتشغّل أصوات الشخصيات تلقائيًا.');
}
