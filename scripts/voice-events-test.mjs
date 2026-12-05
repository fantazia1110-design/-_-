#!/usr/bin/env node
/* =========================================================================
   اختبار أحداث اللعبة الحقيقية → الأصوات الصحيحة (بلا متصفح وبلا شبكة)
   -------------------------------------------------------------------------
   يبني محرك اللعبة الحقيقي (src/game/engine.ts) مع مدير الأصوات الحقيقي،
   ويشغّل الأحداث الستة للمرحلة الأولى ويتحقق من:
     - المقطع الصحيح يُطلب عند الحدث الصحيح فقط
     - لا تعليق عند المرور على الخانات دون توقف
     - عدم تداخل الأصوات (صوت واحد في كل لحظة)
       node scripts/voice-events-test.mjs
   ========================================================================= */
import { build } from 'esbuild';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'voice-events-'));
const out = path.join(tmp, 'engine.mjs');
/* مدخل واحد يضم المحرك + مدير الأصوات ⇒ نسخة واحدة مشتركة من voice */
await build({
  stdin: {
    contents: "export { Engine } from './src/game/engine';\nexport { voice } from './src/game/voice';\n",
    resolveDir: ROOT, loader: 'ts', sourcefile: 'voice-events-entry.ts',
  },
  bundle: true, format: 'esm', platform: 'neutral', outfile: out, logLevel: 'silent',
});

/* ------------------------------ بيئة وهمية ------------------------------ */
class FakeAudio {
  static instances = [];
  constructor(src) {
    this.src = src; this.paused = true; this.ended = false; this.volume = 1;
    FakeAudio.instances.push(this);
  }
  play() { this.paused = false; this.ended = false; return Promise.resolve(); }
  pause() { this.paused = true; }
  finish() { this.paused = true; this.ended = true; this.onended?.(); }
}
globalThis.Audio = FakeAudio;
globalThis.window = { localStorage: { getItem: () => null, setItem: () => {} } };
globalThis.document = { baseURI: 'http://localhost:7000/' };

/* نفس ملفات المرحلة الأولى الستة فقط */
const INDEX = {
  version: 2,
  clips: {
    youssef: ['dice-roll', 'bad-luck', 'jail-out', 'build', 'auction-win', 'auction-lose'],
    layla: ['pay-rent', 'auction-win', 'auction-lose'],
    karim: ['collect-rent', 'jail-out', 'auction-lose'],
    mona: ['auction-lose'],
  },
  auction: ['auction-start', 'lot-announce', 'open-bid', 'raise-bid'],
  places: { eg: ['1'] },
};
globalThis.fetch = async () => ({ ok: true, json: async () => INDEX });

const { Engine, voice } = await import(pathToFileURL(out).href);
await voice.loadIndex();

/* ------------------------------ تشغيل اللعبة ------------------------------ */
const g = new Engine({
  humanId: 'youssef',
  rounds: 3,
  installments: true,
  auctions: true,
  startCash: 20_000_000,
  countryId: 'eg',
  mode: 'bots',
  seats: [
    { id: 'youssef', kind: 'human' },
    { id: 'layla', kind: 'bot', level: 'medium' },
    { id: 'karim', kind: 'bot', level: 'medium' },
    { id: 'mona', kind: 'bot', level: 'medium' },
  ],
});
/* تعطيل الانتظار الحقيقي والتواريخ */
g.wait = async () => {};
g.later = () => {};

let pass = 0;
const fails = [];
const ok = (name, cond, detail) => {
  if (cond) { pass++; console.log(`✅ ${name}`); }
  else { fails.push(name); console.log(`❌ ${name}`, JSON.stringify(detail ?? null)); }
};
const cur = () => FakeAudio.instances.filter((a) => !a.paused && !a.ended).map((a) => a.src);
const playingNow = () => cur()[0] ?? '';
const since = () => FakeAudio.instances.length;

/* 1) رمي النرد → صوت يوسف */
{
  const before = since();
  g.s.turn = 0;
  await g.rollDice();
  const made = FakeAudio.instances.slice(before).map((a) => a.src);
  ok('1. رمي النرد → youssef/dice-roll', made.length >= 1 && made[0].includes('characters/youssef/dice-roll.mp3'), made);
}

/* 2) بدء المزاد → راجل المزاد (صوت مستقل) */
{
  voice.stop();
  const before = since();
  g.s.turn = 0;
  void g.runAuction(1, 0);           // لا ننتظر: النية هي فحص النداء الصوتي في بداية المزاد
  const made = FakeAudio.instances.slice(before).map((a) => a.src);
  ok('2. بدء المزاد → auctioneer/auction-start',
    made[0]?.includes('auctioneer/auction-start.mp3') && !made[0].includes('characters/'), made);
  ok('2ب. صوت المزاد ليس من أصوات اللاعبين',
    made.filter((s) => s.includes('auctioneer/')).length >= 1 && !made.some((s) => /auctioneer\/.*(Puck|Kore|Charon|Aoede)/.test(s)), made);
  if (g.auctionTimer) clearInterval(g.auctionTimer);
}

/* 3) طلب زيادة → نفس صوت المصادقة للمزاد */
{
  voice.stop();
  const a = g.s.auction;
  a.bids = 2; a.bidder = 1; a.timeLeft = 15;
  const before = since();
  g.placeBid(2, a.bid + 100_000);
  const made = FakeAudio.instances.slice(before).map((x) => x.src);
  ok('3. مزايدة → auctioneer/raise-bid', made.some((s) => s.includes('auctioneer/raise-bid.mp3')), made);
  g.s.auction = null;
}

/* 4) الوقوف على القاهرة (مصر) → تعليق المكان */
{
  voice.stop();
  const p = g.s.players[0];
  p.pos = 12;                                  // القاهرة في الترتيب الجغرافي الجديد (ملف تعليقها places/eg/1)
  g.s.props[12] = { owner: 3, level: 0, debt: null };   // مملوك لمنى ⇒ مسار الإيجار بلا نافذة شراء (ومنى بلا تسجيلات هنا)
  const before = since();
  await g.resolveTile(0, 0);
  const made = FakeAudio.instances.slice(before).map((x) => x.src);
  ok('4. الوقوف على القاهرة → places/eg/1.mp3', made.some((s) => s.includes('places/eg/1.mp3')), made);
}

/* 5) دفع واستلام الإيجار → ليلى تدفع ثم كريم يستلم (بلا تداخل) */
{
  voice.stop();
  g.s.turn = 1;                       // ليلى
  g.s.players[1].pos = 1;
  g.s.props[1] = { owner: 2, level: 0, debt: null };   // العقار لكريم
  const before = since();
  await g.resolveTile(1, 0);
  const made = FakeAudio.instances.slice(before).map((x) => x.src);
  const nowPlaying = playingNow();
  ok('5. دفع الإيجار → layla/pay-rent', made.some((s) => s.includes('characters/layla/pay-rent.mp3')), made);
  const queued = voice.queueLength();
  ok('5ب. استلام الإيجار في الطابور (لم يقطع الدافع)', queued === 1 && voice.currentKey() === 'layla:pay-rent', { queued, key: voice.currentKey() });
  ok('5ج. صوت واحد فقط في نفس اللحظة', cur().length === 1, { playing: cur() });
  ok('5د. الدافع يبدأ أولًا ثم المالك', nowPlaying.includes('layla/pay-rent'), { nowPlaying });
  /* إنهاء صوت الدافع ⇒ يبدأ صوت المالك تلقائيًا */
  FakeAudio.instances.filter((a) => !a.paused && !a.ended)[0].finish();
  ok('5هـ. ثم يستلم المالك (karim/collect-rent)', playingNow().includes('characters/karim/collect-rent.mp3') && voice.currentKey() === 'karim:collect-rent',
    { nowPlaying: playingNow(), key: voice.currentKey() });
}

/* 6) المرور على الخانات لا يشغّل تعليق المكان */
{
  voice.stop();
  const before = since();
  await g.moveBy(0, 3);
  const made = FakeAudio.instances.slice(before).map((x) => x.src);
  ok('6. لا تعليق أثناء المرور', made.filter((s) => s.includes('places/')).length === 0, made);
}

/* 7) حدث بلا ملف (مثل turn-start) لا يشغّل شيئًا ولا يعطّل اللعب */
{
  voice.stop();
  const before = since();
  const played = voice.play('karim', 'turn-start');
  ok('7. حدث بلا ملف = صمت', played === false && FakeAudio.instances.length === before, { played });
}

/* 8) F1: اللاعب لسه محجوز ⇒ لا صوت خروج (حظ سيئ فقط) */
{
  voice.stop();
  g.s.turn = 0;
  g.s.players[0].skip = 1;
  g.jailed.add(0);
  const before = since();
  await g.playTurn(0);
  const made = FakeAudio.instances.slice(before).map((x) => x.src);
  ok('8. استمرار الحجز ⇒ لا jail-out (bad-luck بدلًا منه)',
    !made.some((s2) => s2.includes('/jail-out.mp3')) && made.some((s2) => s2.includes('youssef/bad-luck.mp3')), made);
  ok('8ب. الحجز لم يُلغَ من المتتبِّع قبل الخروج', g.jailed.has(0) === true, { jailed: [...g.jailed] });
}

/* 9) F1: الخروج الفعلي ⇒ jail-out مرة واحدة */
{
  voice.stop();
  g.s.turn = 2;
  g.s.players[2].skip = 0;
  g.jailed.add(2);
  const before = since();
  try { await g.playTurn(2); } catch { /* يكفي ما شُغّل في بداية الدور */ }
  const made = FakeAudio.instances.slice(before).map((x) => x.src);
  ok('9. الخروج الفعلي ⇒ karim/jail-out مرة واحدة',
    made.filter((s2) => s2.includes('karim/jail-out.mp3')).length === 1, made);
  /* بعد الخروج قد يدخل حجزًا جديدًا في نفس الدور (3 دبل) — إذًا لا يبقى في المتتبِّع إلا بحجز جديد */
  ok('9ب. أُزيل من المتتبِّع بعد الخروج (إلا لو دخل حجزًا جديدًا)',
    g.jailed.has(2) === false || g.s.players[2].skip > 0, { jailed: [...g.jailed], skip: g.s.players[2].skip, made });
}

/* 10) F2: صوت البناء عند البناء الفعلي فقط */
{
  voice.stop();
  g.groupTiles(g.board[1].group).forEach((t) => { g.s.props[t.i] = { owner: 0, level: 0, debt: null }; });
  g.s.players[0].money = 20_000_000;
  const before = since();
  const built = g.doBuild(0, 1);
  const made = FakeAudio.instances.slice(before).map((x) => x.src);
  ok('10. البناء الفعلي ⇒ youssef/build', built === true && made.some((s2) => s2.includes('youssef/build.mp3')), { built, made });

  const before2 = since();
  const failed = g.doBuild(1, 1);           // ليست ملك ليلى ⇒ بناء غير صالح
  const made2 = FakeAudio.instances.slice(before2).map((x) => x.src);
  ok('10ب. مجرد ملكية/بناء غير صالح ⇒ لا صوت بناء', failed === false && !made2.some((s2) => s2.includes('/build.mp3')), { failed, made2 });
}

/* 11) F4: auction-lose لمن زايد فعلًا وخسر — ولا شيء لمن لم يزايد */
{
  voice.stop();
  const a = {
    tile: 1, trigger: 0, start: 100_000, bid: 100_000, bidder: null,
    withdrawn: [false, false, false, false], timeLeft: 5, maxTime: 15,
    status: 'live', message: '', bids: 0,
  };
  g.s.props[1] = { owner: null, level: 0, debt: null };
  g.s.players.forEach((p) => { p.money = 20_000_000; });
  g.s.auction = a;
  g.auctionBidders.clear();                 // مزاد جديد نظيف
  const before = since();
  g.placeBid(0, 100_000);                   // يوسف زايد
  g.placeBid(2, 200_000);                   // كريم زايد
  g.placeBid(1, 300_000);                   // ليلى زايدت (الفائزة)
  /* منى لم تزايد إطلاقًا */
  g.finishAuction(a);
  const queuedAfter = voice.queueLength();
  for (let i = 0; i < 10; i++) {
    const now = FakeAudio.instances.filter((x) => !x.paused && !x.ended)[0];
    if (!now) break;
    now.finish();
  }
  const made = FakeAudio.instances.slice(before).map((x) => x.src);
  ok('11. auction-lose للذين زايدوا وخسروا فقط (يوسف + كريم)',
    made.some((s2) => s2.includes('youssef/auction-lose.mp3'))
    && made.some((s2) => s2.includes('karim/auction-lose.mp3'))
    && made.some((s2) => s2.includes('layla/auction-win.mp3'))
    && !made.some((s2) => s2.includes('layla/auction-lose.mp3')),
    { made, queuedAfter });
  ok('11ب. من لم يزايد (منى) لا يسمع جملة خسارة',
    !made.some((s2) => s2.includes('mona/auction-lose.mp3')), { made });
  ok('11ج. صوت واحد في اللحظة أثناء تفريغ المزاد', cur().length <= 1, { playing: cur() });
  g.s.auction = null;
}

/* 12) F4: لاعب مفلس لا يشارك ولا يسمع خسارة، وعدم البيع = لا خسارة */
{
  voice.stop();
  const a = {
    tile: 1, trigger: 0, start: 100_000, bid: 100_000, bidder: null,
    withdrawn: [false, false, false, true], timeLeft: 5, maxTime: 15,
    status: 'live', message: '', bids: 0,
  };
  g.s.players[3].bankrupt = true;           // منى مفلسة
  g.s.props[1] = { owner: null, level: 0, debt: null };
  g.s.auction = a;
  g.auctionBidders.clear();
  const before = since();
  g.placeBid(0, 100_000);                   // يوسف زايد وفاز
  g.finishAuction(a);
  for (let i = 0; i < 6; i++) {
    const now = FakeAudio.instances.filter((x) => !x.paused && !x.ended)[0];
    if (!now) break;
    now.finish();
  }
  const made = FakeAudio.instances.slice(before).map((x) => x.src);
  ok('12. مفلس أو غير مزايد ⇒ لا auction-lose',
    !made.some((s2) => s2.includes('mona/auction-lose.mp3')) && made.some((s2) => s2.includes('youssef/auction-win.mp3')),
    { made });
  g.s.players[3].bankrupt = false;

  /* عدم البيع */
  const b = { ...a, bidder: null, status: 'live', bids: 0 };
  g.s.auction = b; g.auctionBidders.clear();
  const before2 = since();
  g.finishAuction(b);
  const made2 = FakeAudio.instances.slice(before2).map((x) => x.src);
  ok('12ب. عدم البيع ⇒ لا جملة خسارة لأحد',
    !made2.some((s2) => s2.includes('auction-lose')), { made2 });
  g.s.auction = null;
}

fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\nvoice-events-test — ${pass}/${pass + fails.length} ناجح`);
process.exit(fails.length ? 1 : 0);
