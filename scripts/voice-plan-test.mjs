#!/usr/bin/env node
/* =========================================================================
   اختبار طبقة مخطط الأصوات (بلا متصفح، بلا شبكة، بلا Gemini)
   -------------------------------------------------------------------------
   يبني src/game/voice-plan.ts بواسطة esbuild ثم يشغّل الفحوص في Node.
       node scripts/voice-plan-test.mjs
   ========================================================================= */
import { build } from 'esbuild';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'voice-plan-'));
const out = path.join(tmp, 'voice-plan.mjs');

await build({
  entryPoints: [path.join(ROOT, 'src/game/voice-plan.ts')],
  bundle: true, format: 'esm', platform: 'neutral',
  outfile: out, logLevel: 'silent',
});

const P = await import(pathToFileURL(out).href);

let pass = 0;
const fails = [];
const ok = (name, cond, detail) => {
  if (cond) { pass++; console.log(`✅ ${name}`); }
  else { fails.push(name); console.log(`❌ ${name}`, JSON.stringify(detail ?? null)); }
};

/* 1) توافق خلفي: فهرس الإصدار القديم */
{
  const v1 = P.normalizeIndex({ clips: { youssef: ['dice-roll', 'pay-rent'], layla: [] } });
  ok('1. فهرس v1 مقروء كما هو', v1.clips.youssef.length === 2 && !v1.clips.layla, v1);
}
/* 2) فهرس v2: مزاد + أماكن */
{
  const v2 = P.normalizeIndex({
    clips: { karim: ['collect-rent', 'collect-rent-2'] },
    auction: ['auction-start', 'raise-bid'],
    places: { eg: ['1', '5', 'default'] },
  });
  ok('2. فهرس v2', v2.auction.length === 2 && v2.places.eg.includes('1'), v2);
}
/* 3) رفض الأسماء غير الصالحة (حماية مسارات) */
{
  const bad = P.normalizeIndex({ clips: { youssef: ['../../etc/passwd', 'ok-file', 'ok-file'] }, auction: [null, 7, 'sold'] });
  ok('3. تنقية الأسماء', bad.clips.youssef.length === 1 && bad.clips.youssef[0] === 'ok-file' && bad.auction.length === 1, bad);
}
/* 4) نسخ الجمل والترتيب */
{
  const idx = P.normalizeIndex({ clips: { youssef: ['dice-roll-3', 'dice-roll', 'dice-roll-2', 'buy'] } });
  const v = P.variantsOf(idx.clips.youssef, 'dice-roll');
  ok('4. ترتيب النسخ', v.join(',') === 'dice-roll,dice-roll-2,dice-roll-3', v);
}
/* 5) مسار الشخصية */
{
  const idx = P.normalizeIndex({ clips: { mona: ['buy'] } });
  const p = P.resolveChar(idx, 'mona', 'buy');
  ok('5. مسار شخصية', p.length === 1 && p[0] === 'audio/characters/mona/buy.wav', p);
}
/* 6) مسار راجل المزاد مستقل عن اللاعبين */
{
  const idx = P.normalizeIndex({ auction: ['sold'] });
  const p = P.resolveAuction(idx, 'sold');
  ok('6. مسار المزاد', p.length === 1 && p[0] === 'audio/auctioneer/sold.wav', p);
}
/* 7) تعليق المكان: الخانة نفسها */
{
  const idx = P.normalizeIndex({ places: { eg: ['1'] } });
  const r = P.resolvePlace(idx, 'eg', 1);
  ok('7. مكان محدد', r && r.path === 'audio/places/eg/1.wav', r);
}
/* 8) تعليق المكان: الافتراضي داخل الدولة */
{
  const idx = P.normalizeIndex({ places: { sa: ['default'] } });
  const r = P.resolvePlace(idx, 'sa', 9);
  ok('8. بديل داخل الدولة', r && r.path === 'audio/places/sa/default.wav', r);
}
/* 9) تعليق المكان: لا ملفات → صمت بلا خطأ */
{
  const idx = P.normalizeIndex({ clips: { youssef: ['buy'] } });
  const r = P.resolvePlace(idx, 'ma', 4);
  ok('9. صمت عند غياب الملف', r === null, r);
}
/* 10) الأولويات */
{
  ok('10. ترتيب الأولويات',
    P.priorityOfChar('victory') === P.PRIORITY.critical
    && P.priorityOfChar('pay-rent') === P.PRIORITY.high
    && P.priorityOfChar('dice-roll') === P.PRIORITY.normal
    && P.PRIORITY.place < P.PRIORITY.normal
    && P.priorityOfAuction('sold') === P.PRIORITY.high,
    { victory: P.priorityOfChar('victory'), place: P.PRIORITY.place });
}
/* 11) تنويع الجمل: لا يختار نفس آخر نسخة */
{
  let same = 0;
  for (let i = 0; i < 200; i++) if (P.pickVariant(['a', 'b', 'c'], 1) === 1) same++;
  ok('11. لا تكرار متتالٍ للنسخة', same === 0, { same });
}
/* 12) كل أحداث المزاد معرّفة */
{
  const need = ['auction-start', 'lot-announce', 'open-bid', 'raise-bid', 'no-bids', 'going-once', 'going-twice', 'sold', 'passed-in'];
  const missing = need.filter((e) => !P.AUCTION_EVENTS.includes(e));
  ok('12. أحداث المزاد التسعة', missing.length === 0, missing);
}
/* 13) المرحلة التجريبية: 6 مقاطع بأصوات صحيحة */
{
  const s = P.STAGE1;
  const byId = Object.fromEntries(s.map((c) => [c.id, c]));
  const checks = [
    s.length === 6,
    byId['s1-youssef-dice']?.voice === 'Puck' && byId['s1-youssef-dice'].path === 'audio/characters/youssef/dice-roll.wav',
    byId['s2-auction-start']?.path === 'audio/auctioneer/auction-start.wav',
    byId['s3-auction-raise']?.path === 'audio/auctioneer/raise-bid.wav',
    byId['s4-place-eg-1']?.path === 'audio/places/eg/1.wav',
    byId['s5-layla-pay-rent']?.voice === 'Kore' && byId['s5-layla-pay-rent'].path === 'audio/characters/layla/pay-rent.wav',
    byId['s6-karim-collect-rent']?.voice === 'Charon',
  ];
  ok('13. خطة المرحلة الأولى', checks.every(Boolean), { n: s.length, failed: checks.map((c, i) => (c ? null : i)).filter((x) => x !== null) });
}
/* 14) أصوات الشخصيات الأربعة محفوظة كما هي */
{
  const idx = P.normalizeIndex({ clips: { youssef: ['dice-roll'], layla: ['pay-rent'], karim: ['collect-rent'], mona: ['buy'] } });
  const all = ['youssef', 'layla', 'karim', 'mona'].every((c) => Object.keys(idx.clips).includes(c));
  ok('14. الشخصيات الأربعة', all, Object.keys(idx.clips));
}
/* 15) فهرس فارغ/تالف لا يكسر شيئًا */
{
  const a = P.normalizeIndex(null);
  const b = P.normalizeIndex({ clips: 'x' });
  ok('15. فهرس تالف آمن', a.clips && !Object.keys(a.clips).length && Object.keys(b.clips).length === 0 && a.auction.length === 0, { a, b });
}

/* 16) دلالات المزاد: كل مرحلة تُنتج جملها فقط */
{
  const start = P.auctionCues('start');
  const bid = P.auctionCues('bid');
  const first = P.auctionCues('bid', { first: true });
  const c3 = P.auctionCues('countdown', { sec: 3 });
  const c2 = P.auctionCues('countdown', { sec: 2 });
  const c1 = P.auctionCues('countdown', { sec: 1 });
  const sold = P.auctionCues('sold');
  const none = P.auctionCues('nosale');
  ok('16. دلالات المزاد التسعة',
    start.join(',') === 'auction-start,lot-announce,open-bid'
    && first.length === 0 && bid.join(',') === 'raise-bid'
    && c3.join(',') === 'going-once' && c2.join(',') === 'going-twice' && c1.length === 0
    && sold.join(',') === 'sold' && none.join(',') === 'no-bids,passed-in',
    { start, first, bid, c3, c2, c1, sold, none });
}
/* 17) تغطية 506 مكانًا: مسار فريد لكل (دولة، خانة) */
{
  const countries = Array.from({ length: 22 }, (_, i) => `c${i + 1}`);
  const places = Object.fromEntries(countries.map((c) => [c, Array.from({ length: 23 }, (_, i) => String(i + 1))]));
  const idx = P.normalizeIndex({ places });
  const paths = [];
  for (const c of countries) for (let t = 1; t <= 23; t++) {
    const r = P.resolvePlace(idx, c, t);
    if (r) paths.push(r.path);
  }
  const unique = new Set(paths);
  const bad = paths.filter((p) => !/audio\/places\/[a-z0-9]+\/\d+\.wav$/.test(p));
  ok('17. تغطية 506 مكانًا', paths.length === 506 && unique.size === 506 && bad.length === 0,
    { n: paths.length, unique: unique.size, bad: bad.slice(0, 2) });
}
/* 18) توافق v1 ↔ v2: نفس النتيجة */
{
  const v1 = P.normalizeIndex({ clips: { youssef: ['dice-roll', 'pay-rent'] } });
  const v2 = P.normalizeIndex({ version: 2, clips: { youssef: ['dice-roll', 'pay-rent'] }, auction: [], places: {} });
  const a = P.resolveChar(v1, 'youssef', 'pay-rent').join(',');
  const b = P.resolveChar(v2, 'youssef', 'pay-rent').join(',');
  ok('18. تكافؤ v1 و v2', a === b && a === 'audio/characters/youssef/pay-rent.wav', { a, b });
}
/* 19) البديل العام للمكان */
{
  const idx = P.normalizeIndex({ places: { default: ['default'] } });
  const r = P.resolvePlace(idx, 'tn', 5);
  ok('19. البديل العام', r && r.path === 'audio/places/default/default.wav', r);
}
/* 20) الملفات المستقبلية: شخصية جديدة بصيغة v2 تعمل بلا تعديل كود */
{
  const idx = P.normalizeIndex({ clips: { sara: ['intro', 'intro-2'] }, auction: ['sold-2'], places: { qa: ['7'] } });
  const c = P.resolveChar(idx, 'sara', 'intro');
  const a = P.resolveAuction(idx, 'sold');
  const p = P.resolvePlace(idx, 'qa', 7);
  ok('20. أصوات مستقبلية', c.length === 2 && a.length === 1 && !!p,
    { c, a, p });
}

fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\nvoice-plan-test — ${pass}/${pass + fails.length} ناجح`);
process.exit(fails.length ? 1 : 0);
