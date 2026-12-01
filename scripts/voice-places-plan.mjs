#!/usr/bin/env node
/* =========================================================================
   خطة التعليق الصوتي على الأماكن — تُبنى من بيانات المشروع فقط
   -------------------------------------------------------------------------
   يقرأ src/game/countries.ts (22 دولة × 23 مكانًا = 506) ويبني لكل مكان:
     - مسار الملف الصوتي: public/audio/places/<countryId>/<tile>.wav
     - جملة تذكر اسم المكان + اسم الدولة (لا تُخمّن أي معلومة خارج البيانات)
   ثم يتحقق من صحة الجغرافيا (لا دولة أخرى داخل الجملة، لا تكرار، لا اسم فارغ).

       node scripts/voice-places-plan.mjs            # بناء + فحص + كتابة الخطة
       node scripts/voice-places-plan.mjs --check    # فحص فقط بدون كتابة

   لا يتصل بأي شبكة ولا يولّد أصواتًا.
   ========================================================================= */
import { build } from 'esbuild';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_JSON = path.join(ROOT, '.arena-bundle', 'places-plan.json');
const checkOnly = process.argv.includes('--check');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'places-plan-'));
const bundle = path.join(tmp, 'countries.mjs');
await build({
  entryPoints: [path.join(ROOT, 'src/game/countries.ts')],
  bundle: true, format: 'esm', platform: 'neutral', outfile: bundle, logLevel: 'silent',
});
const C = await import(pathToFileURL(bundle).href);
const { COUNTRIES, validateCountries, BOARD_PROPERTIES } = C;

/* ------------------------------ بناء الجمل ------------------------------ */
const entries = [];
for (const country of COUNTRIES) {
  for (const place of country.places) {
    if (typeof place.tile !== 'number') continue; // الأماكن الإضافية خارج اللوحة
    const info = place.note || C.PLACE_TYPE_AR[place.type];
    entries.push({
      countryId: country.id,
      country: country.nameAr,
      tile: place.tile,
      place: place.nameAr,
      type: C.PLACE_TYPE_AR[place.type],
      note: place.note ?? '',
      path: `public/audio/places/${country.id}/${place.tile}.wav`,
      asset: `audio/places/${country.id}/${place.tile}.wav`,
      line: place.nameAr === country.nameAr
        ? `${country.nameAr}: وصلنا ${place.nameAr}!`
        : `${place.nameAr}… ${info}، في ${country.nameAr}!`,
      alt: `${country.nameAr}: وصلنا ${place.nameAr}!`,
      voice: 'Zephyr (صوت مستقل للمعلّق)',
    });
  }
}

/* ------------------------------ الفحص ------------------------------ */
const errs = [];
const dataErrs = validateCountries();
if (dataErrs.length) errs.push(...dataErrs.map((e) => `بيانات الدول: ${e}`));

const expected = COUNTRIES.length * BOARD_PROPERTIES;
if (entries.length !== expected) errs.push(`عدد التعليقات ${entries.length} بدل ${expected}`);

const AR_WORD = '[\\u0621-\\u064A]';
const wordRe = (name) => new RegExp(`(^|[^${AR_WORD}])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^${AR_WORD}]|$)`);
const seenPath = new Set();
const seenSlot = new Set();
const otherNames = new Map(COUNTRIES.map((c) => [c.nameAr, c.id]));

for (const e of entries) {
  if (seenPath.has(e.asset)) errs.push(`مسار مكرر: ${e.asset}`);
  seenPath.add(e.asset);
  const slot = `${e.countryId}#${e.tile}`;
  if (seenSlot.has(slot)) errs.push(`خانة مكررة: ${slot}`);
  seenSlot.add(slot);
  if (!e.place.trim()) errs.push(`${e.countryId}#${e.tile}: اسم مكان فارغ`);
  if (!e.line.includes(e.place)) errs.push(`${e.countryId}#${e.tile}: الجملة لا تذكر المكان`);
  if (!e.line.includes(e.country)) errs.push(`${e.countryId}#${e.tile}: الجملة لا تذكر الدولة`);
  // كل دولة أخرى مذكورة داخل الجملة = خطأ جغرافي
  /* مطابقة على حدود الكلمة: «سقطرى» ليست «قطر» و«مصراتة» ليست «مصر» */
  for (const [name, id] of otherNames) {
    if (id !== e.countryId && wordRe(name).test(e.line)) {
      errs.push(`${e.countryId}#${e.tile}: تذكر دولة أخرى «${name}»`);
    }
  }
}

/* كل خانة عقار في لوحة الدولة لازم يكون لها تعليق بنفس رقم الخانة */
for (const country of COUNTRIES) {
  const propTiles = country.board.filter((t) => t.kind === 'prop').map((t) => t.i);
  for (const tile of propTiles) {
    if (!country.places.some((p) => p.tile === tile)) errs.push(`${country.id}: الخانة ${tile} ليس لها تعليق صوتي`);
  }
  if (propTiles.length !== BOARD_PROPERTIES) errs.push(`${country.id}: ${propTiles.length} خانة عقار بدل ${BOARD_PROPERTIES}`);
}

/* عيّنات تحقق: كل مكان في دولته الصحيحة فقط */
const placesOf = (id) => entries.filter((e) => e.countryId === id).map((e) => e.place);
const eg = placesOf('eg');
const ae = placesOf('ae');
if (!eg.includes('القاهرة')) errs.push('مصر: «القاهرة» غير موجودة في خانات مصر');
if (!ae.includes('دبي')) errs.push('الإمارات: «دبي» غير موجودة في خانات الإمارات');
if (eg.includes('دبي')) errs.push('خطأ جغرافي: «دبي» منسوبة لمصر');
if (ae.includes('القاهرة')) errs.push('خطأ جغرافي: «القاهرة» منسوبة للإمارات');
/* اسم المكان يجب أن يكون من بيانات الدولة نفسها */
for (const e of entries) {
  const c = COUNTRIES.find((x) => x.id === e.countryId);
  if (!c.places.some((p) => p.nameAr === e.place)) errs.push(`${e.countryId}#${e.tile}: «${e.place}» ليس من بيانات الدولة`);
}

/* ------------------------------ النتيجة ------------------------------ */
const perCountry = {};
for (const e of entries) perCountry[e.country] = (perCountry[e.country] ?? 0) + 1;

console.log(`الدول: ${COUNTRIES.length} · الأماكن: ${entries.length} · المسارات الفريدة: ${seenPath.size}`);
console.log(`لكل دولة: ${[...new Set(Object.values(perCountry))].join('/')} مكانًا`);
console.log('\nأمثلة:');
for (const e of [entries[0], entries[Math.floor(entries.length / 2)], entries[entries.length - 1]]) {
  console.log(`  ${e.asset}\n    «${e.line}»`);
}

if (errs.length) {
  console.log(`\n❌ ${errs.length} خطأ:`);
  errs.slice(0, 12).forEach((e) => console.log(`  - ${e}`));
} else {
  console.log('\n✅ كل الجمل سليمة جغرافيًا: اسم المكان + الدولة الصحيحة فقط');
}

if (!checkOnly && !errs.length) {
  fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true });
  fs.writeFileSync(OUT_JSON, JSON.stringify({ generatedAt: new Date().toISOString(), countries: COUNTRIES.length, places: entries.length, entries }, null, 2) + '\n', 'utf8');
  console.log(`📝 الخطة: ${path.relative(ROOT, OUT_JSON)}`);
}

fs.rmSync(tmp, { recursive: true, force: true });
process.exit(errs.length ? 1 : 0);
