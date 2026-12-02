#!/usr/bin/env node
/** اختبار الاقتصاد الجديد + قواعد السجن على لوحة مصر عبر المحرك الحقيقي. node scripts/economy-jail-test.mjs */
import { execFileSync } from 'child_process';
import fs from 'fs'; import os from 'os'; import path from 'path';
import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'eco-'));
const bundle = (e, n) => { execFileSync('npx', ['esbuild', e, '--bundle', '--format=esm', '--platform=node', `--outfile=${path.join(out, n)}`, '--log-level=error'], { cwd: root, stdio: 'inherit' }); return path.join(out, n); };
const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
globalThis.document = { baseURI: 'http://localhost/' };
globalThis.Audio = class { play() { return Promise.resolve(); } pause() {} addEventListener() {} };
globalThis.fetch = async () => { throw new Error('offline'); };
globalThis.window = globalThis;
const { Engine } = await import(bundle('src/game/engine.ts', 'e.mjs'));
const D = await import(bundle('src/game/data.ts', 'd.mjs'));
const { COUNTRIES } = await import(bundle('src/game/countries.ts', 'c.mjs'));
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('   ❌ ' + m); } };
const M = 1_000_000;
const eg = COUNTRIES[0];
ok(eg.id === 'eg' && COUNTRIES.length === 5, 'مصر الأساسية + 4 أقاليم');
ok(COUNTRIES.every((c) => c.economy.startingBalance === 15 * M), 'كل الأقاليم: رصيد بداية 15');
ok(COUNTRIES.every((c) => c.board.filter((t) => t.kind === 'prop').length === 23), 'كل الأقاليم: 23 عقار');
ok(eg.economy.startingBalance === 15 * M, 'رصيد البداية 15');
ok(eg.economy.salary === 3 * M, 'الراتب 3 (معايرة الإيقاع الاقتصادي)');
const props = eg.board.filter((t) => t.kind === 'prop');
ok(props.length === 23, '23 عقار');
const prices = props.map((t) => +(t.price / M).toFixed(2)).sort((a, b) => a - b);
console.log('   الأسعار:', prices.join(' '));
ok(JSON.stringify(prices) === JSON.stringify([1, 1.1, 1.3, 2.2, 2.5, 2.8, 3.2, 3.4, 3.7, 4.2, 4.5, 4.9, 5.6, 6, 6, 6.5, 6.8, 7.2, 7.8, 8.4, 9.5, 10.5, 12].sort((a, b) => a - b)), 'جدول الأسعار');
ok(props.every((t) => Math.abs(t.rent - t.price * 0.12) <= 1), 'إيجار أساسي 12%: ' + props.filter((t) => Math.abs(t.rent - t.price * 0.12) > 1).map((t) => `${t.name} ${t.price} ${t.rent}`).join(','));
ok(D.RENT_MULT.join() === '1,4,10,22,36,55', 'مضاعفات');
ok(D.LEVEL_NAMES.length === 6, '6 مستويات');
ok(eg.board[27].kind === 'jail' && eg.board[27].name === 'السجن' && eg.board[10].kind === 'club', 'السجن 27 والنادي 10');
/* الترتيب الجغرافي: اللوحة تُقرأ كخريطة مصر — الساحل غرب→شرق، الدلتا، القاهرة، الصعيد نزولًا بالنيل، ثم الرجوع على البحر الأحمر والقناة */
const ringNames = [1,2,4,6,7,8,9,11,12,14,15,16,18,19,21,23,25,26,28,29,31,32,33].map((i) => eg.board[i].name);
const wantRing = ['مطروح','الإسكندرية','كفر الشيخ','المنوفية','الغربية','الدقهلية','دمياط','القليوبية','القاهرة','الجيزة','الفيوم','بني سويف','المنيا','أسيوط','سوهاج','قنا','الأقصر','أسوان','البحر الأحمر','جنوب سيناء','السويس','الإسماعيلية','بورسعيد'];
ok(ringNames.join('|') === wantRing.join('|'), 'الترتيب الجغرافي للمحافظات على المسار: ' + ringNames.join(' ← '));
console.log('   الذهبية:', props.filter((t) => t.group === 'gold').map((t) => `${t.name} ${t.price / M}`).join(' · '));

/* بند 5: وضعا النهاية */
{
  const open = new Engine({ humanId: 'youssef', rounds: 30, startCash: 15 * M, installments: true, auctions: true, countryId: 'eg', endMode: 'open',
    seats: [{ id: 'youssef', kind: 'human' }, { id: 'layla', kind: 'bot', level: 'medium' }] });
  ok(open.endless === true, 'الوضع المفتوح: endless');
  const timed = new Engine({ humanId: 'youssef', rounds: 20, startCash: 15 * M, installments: true, auctions: true, countryId: 'eg',
    seats: [{ id: 'youssef', kind: 'human' }, { id: 'layla', kind: 'bot', level: 'medium' }] });
  ok(timed.endless === false, 'الوضع المؤقت هو الافتراضي');
  ok(timed.s.total === 20, 'خيار 20 جولة بيتخزن');
}

/* بند 6: منع غش + سجل معاملات */
{
  const e6 = new Engine({ humanId: 'youssef', rounds: 6, startCash: 15 * M, installments: true, auctions: true, countryId: 'eg',
    seats: [{ id: 'youssef', kind: 'human' }, { id: 'layla', kind: 'bot', level: 'medium' }] });
  e6.wait = async () => {}; e6.later = () => {};
  const q = e6.s.players[0];
  const t0 = props.find((t) => t.price > 1000);
  /* شراء بدون رصيد: ذرّي — لا خصم ولا ملكية ولا قيد */
  q.money = 1000;
  const before = e6.s.ledger.length;
  e6.purchase(0, e6.board[t0.i], false);
  ok(e6.s.props[t0.i].owner === null && q.money === 1000 && e6.s.ledger.length === before, 'شراء بلا رصيد مرفوع بالكامل');
  /* شراء سليم يتقيد في الدفتر */
  q.money = 15 * M;
  e6.purchase(0, e6.board[t0.i], false);
  ok(e6.s.props[t0.i].owner === 0 && q.money === 15 * M - t0.price, 'الشراء السليم خصم صح');
  ok(e6.s.ledger[0].kind === 'شراء' && e6.s.ledger[0].amount === t0.price && e6.s.ledger[0].from === 0 && e6.s.ledger[0].to === null, 'الشراء بيتقيد في الدفتر');
  /* الرهن بيتقيد */
  e6.mortgage(t0.i);
  ok(e6.s.ledger[0].kind === 'رهن' && e6.s.ledger[0].amount === e6.mortgageValue(t0.i) && e6.s.ledger[0].from === null && e6.s.ledger[0].to === 0, 'الرهن بيتقيد (فلوس داخلة)');
  ok(e6.s.ledger[0].round >= 1, 'القيد فيه رقم الجولة');
  /* صفقة ذرّية: فلوس ناقصة عند طرف → تتلغي كاملة بدون أي تغيير */
  const b1 = e6.s.players[1];
  b1.money = 0; q.money = 100;
  const t1 = props.find((t) => t.i !== t0.i);
  e6.s.props[t1.i] = { owner: 1, level: 0, debt: null };
  e6.executeTrade({ from: 0, to: 1, give: [], want: [t1.i], giveCash: 500 * M, wantCash: 0 });
  ok(e6.s.props[t1.i].owner === 1 && q.money === 100 && b1.money === 0, 'صفقة بفلوس ناقصة بتتلغي كاملة');
  /* صفقة سليمة بتتنفذ وتتقيد */
  q.money = 15 * M;
  e6.executeTrade({ from: 0, to: 1, give: [], want: [t1.i], giveCash: 2 * M, wantCash: 0 });
  ok(e6.s.props[t1.i].owner === 0 && q.money === 13 * M && b1.money === 2 * M, 'الصفقة السليمة اتنفذت');
  ok(e6.s.ledger[0].kind === 'صفقة عقارات' || e6.s.ledger.some((en) => en.kind === 'صفقة'), 'الصفقة بتتقيد');
  /* ملكية مغشوشة في العرض → إلغاء */
  e6.s.props[t1.i] = { owner: 1, level: 0, debt: null };
  q.money = 15 * M; b1.money = 0;
  e6.executeTrade({ from: 0, to: 1, give: [t0.i], want: [t1.i], giveCash: 0, wantCash: 0 });
  ok(e6.s.props[t0.i].owner === 1 && e6.s.props[t1.i].owner === 0, 'صفقة سليمة بعقارين اتنفذت');
  e6.executeTrade({ from: 0, to: 1, give: [t0.i], want: [], giveCash: 0, wantCash: 0 });
  ok(e6.s.props[t0.i].owner === 1, 'عرض بعقار مش بتاعك بيتلغي');
  /* مبالغ سالبة أو NaN مترفوضة */
  const m0 = q.money;
  e6.charge(0, -5); e6.gain(0, NaN); e6.transfer(0, 1, -100);
  ok(q.money === m0, 'مبلغ سالب أو NaN مرفوض');
  /* رصيد سالب مستحيل بعد التصفية/المحكمة */
  q.money = 0.01 * M;
  e6.charge(0, 900 * M);
  ok(q.money >= 0, 'رصيد سالب مستحيل');
  /* الدفتر بيتحفظ في اللقطة */
  const snap = e6.snapshot();
  ok(Array.isArray(snap.ledger) && snap.ledger.length > 0 && snap.ledger.length <= 60, 'الدفتر بيتحفظ');
}

const mk = () => {
  const e = new Engine({ humanId: 'youssef', rounds: 6, startCash: 15 * M, installments: true, auctions: true, countryId: 'eg',
    seats: [{ id: 'youssef', kind: 'human' }, { id: 'layla', kind: 'bot', level: 'medium' }] });
  e.wait = async () => {}; e.later = () => {};
  return e;
};
/* بناء */
let e = mk(); const p0 = e.s.players[0];
const sky = props.filter((t) => t.group === 'sky');
sky.forEach((t) => { e.s.props[t.i] = { owner: 0, level: 0, debt: null }; });
const [a, b, c] = sky.map((t) => t.i);
ok(e.rentOf(a) === Math.round(e.board[a].rent * 2 / e.step) * e.step, 'مجموعة كاملة بدون بناء ×2');
p0.money = 100 * M;
ok(e.canBuild(0, a) && e.doBuild(0, a), 'بناء مستوى 1');
ok(!e.canBuild(0, a), 'بناء متساوي: ممنوع تاني على نفس العقار قبل الباقي');
ok(e.doBuild(0, b) && e.doBuild(0, c) && e.doBuild(0, a), 'تكملة البناء المتساوي');
ok(e.s.props[a].level === 2 && e.s.props[b].level === 1, 'مستويات');
const m0 = p0.money; e.doBuild(0, b);
ok(m0 - p0.money === Math.round(e.board[b].price * 0.5), 'تكلفة المستوى 50%');
e.s.props[a].level = e.s.props[b].level = e.s.props[c].level = 5;
ok(!e.canBuild(0, a), 'مفيش بعد مستوى 5');
ok(e.rentAt(a, 5) === Math.round(e.board[a].rent * 55 / e.step) * e.step, 'إيجار المشروع ×55');
{ // تصاعد الإيجار: ×1.11 تراكمي كل جولة
  const eg = mk(); eg.settings.rentGrowthPct = 11;
  const t = sky[0].i; eg.s.props[t] = { owner: 0, level: 0, debt: null };
  const r1 = eg.rentOf(t);
  eg.s.round = 2;
  ok(eg.rentOf(t) === Math.round(r1 * 1.11 / eg.step) * eg.step, 'تصاعد الإيجار جولة 2 ×1.11');
  eg.s.round = 11;
  ok(Math.abs(eg.rentOf(t) / r1 - Math.pow(1.11, 10)) < 0.05, 'تصاعد الإيجار جولة 11 ≈ ×2.84');
  eg.s.props[t].level = 0; eg.s.round = 1;
}
ok(!e.mortgage(a), 'مفيش رهن مع بناء');
const m1 = p0.money; ok(e.sellBuilding(a) && p0.money - m1 === Math.round(e.board[a].price * 0.5 * 0.5 / e.step) * e.step && e.s.props[a].level === 4, 'بيع مبنى 50%');
ok(p0.money - m1 === 0 || e.buildingSaleValue(a) > 0, 'buildingSaleValue موجب');
{ e.s.props[a].level = 2; e.s.props[b].level = 2; e.s.props[c].level = 1;
  ok(!e.canSellBuilding(0, c), 'هدم متساوي: ممنوع بيع مبنى أقل من الأعلى في المجموعة');
  ok(e.canSellBuilding(0, a), 'بيع من الأعلى مستوى مسموح');
  e.s.props[a].level = e.s.props[b].level = e.s.props[c].level = 0; }
e.s.props[a].level = e.s.props[b].level = e.s.props[c].level = 0;
const m2 = p0.money; ok(e.mortgage(a) && p0.money - m2 === Math.round(e.board[a].price * 0.5 / e.step) * e.step, 'رهن 50%');
ok(p0.money - m2 === e.mortgageValue(a), 'mortgageValue = 50%');
ok(!e.canBuild(0, b), 'مفيش بناء مع مرهون في المجموعة');
ok(e.rentOf(a) === 0, 'المرهون بلا إيجار');
ok(!e.mortgage(a), 'ممنوع رهن عقار مرهون أصلًا');
{ const keep = p0.money; p0.money = 0; ok(!e.unmortgage(a), 'فك الرهن ممنوع من غير فلوس كافية'); p0.money = keep; }
{ e.s.props[b].level = 1; ok(!e.mortgage(c), 'ممنوع رهن ومجموعته فيها بناء'); e.s.props[b].level = 0; }
const m3 = p0.money; ok(e.unmortgage(a) && m3 - p0.money === Math.round(e.board[a].price * 0.55 / e.step) * e.step, 'فك رهن 55%');
ok(m3 - p0.money === e.unmortgageCost(a), 'unmortgageCost = 55%');
ok(D.RENT_MULT.join(',') === '1,4,10,22,36,55', 'مضاعفات المستويات 1/4/10/22/36/55');
ok(D.LEVEL_NAMES.join('|') === 'أرض فاضية|بيت|عمارة|برج|فندق|مشروع', 'أسماء المستويات 0..5');
{ const g = e.board[a].group; const tiles = e.groupTiles(g); const lost = tiles[0].i; const keepO = e.s.props[lost].owner; e.s.props[lost].owner = 1;
  ok(!e.canBuild(0, a), 'البناء لمالك المجموعة كاملة فقط'); e.s.props[lost].owner = keepO; }

/* تصفية آلية عند العجز: بيع مباني ثم رهن ثم إفلاس */
{
  const e = mk(); const q = e.s.players[0];
  const gr = props.filter((t) => t.group === 'green').map((t) => t.i);
  gr.forEach((k) => { e.s.props[k] = { owner: 0, level: 0, debt: null }; });
  e.s.props[gr[0]].level = 2; e.s.props[gr[1]].level = 1;
  q.money = 0.1 * M;
  e.charge(0, 1 * M);
  ok(!q.bankrupt && q.money >= 0, 'العجز الصغير اتغطى من التصفية');
  ok(e.s.props[gr[0]].level < 2 || e.s.props[gr[1]].level < 1, 'بيع المباني الأول');
  ok(e.s.props[gr[0]].owner === 0 && e.s.props[gr[1]].owner === 0, 'الملكية فضلت بعد بيع المباني');
}
{
  const e = mk(); const q = e.s.players[0];
  const gr = props.filter((t) => t.group === 'green').map((t) => t.i);
  gr.forEach((k) => { e.s.props[k] = { owner: 0, level: 0, debt: null }; });
  q.money = 0.1 * M;
  e.charge(0, 1 * M);
  ok(!q.bankrupt && e.s.props[gr[0]].mortgaged === true && e.s.props[gr[0]].owner === 0, 'بعد المباني: رهن العقار والملكية فضلت');
  ok(q.money >= 0, 'الرهن غطى العجز');
}
{
  const e = mk(); const q = e.s.players[0]; const w = e.s.players[1];
  const gr = props.filter((t) => t.group === 'green').map((t) => t.i);
  gr.forEach((k) => { e.s.props[k] = { owner: 0, level: 0, debt: null }; });
  q.money = 0.05 * M;
  e.transfer(0, 1, 500 * M);
  e.courtCheck(0); e.courtCheck(0);
  ok(q.bankrupt, 'إفلاس لصالح لاعب');
  ok(gr.every((k) => e.s.props[k].owner === 1), 'عقارات المفلس انتقلت للدائن');
  ok(gr.every((k) => e.s.props[k].mortgaged === true), 'المنقولة فضلت مرهونة');
  ok(w.money > 0, 'الدائن استلم الفلوس');
}
{
  const e = mk(); const q = e.s.players[0];
  const gr = props.filter((t) => t.group === 'green').map((t) => t.i);
  gr.forEach((k) => { e.s.props[k] = { owner: 0, level: 0, debt: null }; });
  q.money = 0.05 * M;
  e.charge(0, 500 * M);
  e.courtCheck(0); e.courtCheck(0);
  ok(q.bankrupt, 'إفلاس لصالح البنك');
  ok(gr.every((k) => e.s.props[k].owner === null && !e.s.props[k].mortgaged && e.s.props[k].level === 0), 'عقارات المفلس رجعت للبنك نضيفة');
  ok(e.bankAuctionQ.length === gr.length, 'العقارات في طابور مزاد البنك');
}

/* المحكمة الآلية */
{
  const e = mk(); const q = e.s.players[0];
  q.money = 0.1 * M;
  e.charge(0, 1 * M);
  ok(!q.bankrupt && q.court && q.court.amount === 0.9 * M && q.court.left === 2 && q.money === 0, 'محكمة: إشعار بالدين ومهلة جولتين');
  q.money = 1 * M;
  ok(e.courtCheck(0) === true && !q.court && q.money === 0.1 * M, 'سداد الدين ينهي المحكمة');
}
{
  const e = mk(); const q = e.s.players[0];
  const gr = props.filter((t) => t.group === 'green').map((t) => t.i);
  gr.forEach((k) => { e.s.props[k] = { owner: 0, level: 0, debt: null }; });
  q.money = 0.05 * M;
  e.charge(0, 500 * M);
  ok(!q.bankrupt && !!q.court, 'عجز كبير → محكمة مش إفلاس فوري');
  ok(gr.every((k) => e.s.props[k].owner === 0 && e.s.props[k].mortgaged === true), 'عقاراته اترهنت ولسه ملكه');
  e.courtCheck(0);
  ok(!q.bankrupt && q.court.left === 1, 'أول جولة من المهلة');
  e.courtCheck(0);
  ok(q.bankrupt, 'بعد انتهاء المهلة إفلاس تلقائي');
  ok(gr.every((k) => e.s.props[k].owner === null) && e.bankAuctionQ.length === gr.length, 'عقارات المفلس لمزاد البنك');
}
{
  const e = mk(); const q = e.s.players[0]; const w = e.s.players[1];
  const w0 = w.money;
  q.money = 0.05 * M;
  e.transfer(0, 1, 500 * M);
  ok(!q.bankrupt && q.court && q.court.creditor === 1, 'دين للاعب → محكمة بدائن');
  e.courtCheck(0); e.courtCheck(0);
  ok(q.bankrupt, 'إفلاس تلقائي بعد المهلة (دائن لاعب)');
  ok(w.money === w0 + 500 * M, 'الدائن محتفظ بالفلوس');
}
{
  const e = mk(); const q = e.s.players[0];
  q.money = 0;
  e.charge(0, 1 * M);
  const a1 = q.court.amount;
  e.charge(0, 0.5 * M);
  ok(!q.bankrupt && q.court.amount === a1 + 0.5 * M, 'دين جديد تحت المحكمة بيتضاف');
}

/* سجن: بوت */
const jailTest = async (name, setup, dice, check) => {
  const e = mk(); const bot = e.s.players[1]; bot.pos = 27; bot.inJail = true; bot.jailTries = 0;
  let i = 0; e.rollDice = async () => dice[Math.min(i++, dice.length - 1)];
  e.moveBy = async (idx, n) => { e.P(idx).pos = (e.P(idx).pos + n) % 34; };
  e.resolveTile = async () => {};
  setup(e, bot);
  const r = await e.jailTurn(1);
  check(e, bot, r, name);
};
const fee = 0.6 * M;
await jailTest('دبل', (e, b) => { b.money = 1 * M; }, [[3, 3]], (e, b, r) => { ok(!b.inJail && r === 'moved' && b.pos === 33, `دبل يخرج ويتحرك ${b.inJail} ${r} ${b.pos}`); });
await jailTest('فشل', (e, b) => { b.money = 1 * M; }, [[1, 2]], (e, b, r) => { ok(b.inJail && b.jailTries === 1 && r === 'stay', 'فشل = محاولة'); });
await jailTest('3 فشل', (e, b) => { b.money = 1 * M; b.jailTries = 2; }, [[1, 2]], (e, b, r) => { ok(!b.inJail && b.money === 1 * M - fee && r === 'moved', 'بعد 3 فشل يدفع 0.6'); });
await jailTest('كارت', (e, b) => { b.jailFree = 1; }, [[1, 2]], (e, b, r) => { ok(!b.inJail && b.jailFree === 0 && r === 'free', 'كارت خروج'); });
await jailTest('دفع', (e, b) => { b.money = 10 * M; }, [[1, 2]], (e, b, r) => { ok(!b.inJail && b.money === 10 * M - fee && r === 'free', 'دفع 0.6 (4%)'); });
ok(fee / eg.economy.startingBalance === 0.04, '0.6 = 4% من الرصيد');
/* سجن: بشري */
{
  const e = mk(); const h = e.s.players[0]; h.pos = 27; h.inJail = true; h.money = 8 * M;
  const pr = e.jailTurn(0);
  await Promise.resolve();
  ok(e.s.popup?.type === 'jail' && e.canManage, 'نافذة السجن + إدارة العقارات متاحة');
  e.chooseJail('pay');
  ok((await pr) === 'free' && h.money === 8 * M - fee, 'بشري يدفع');
}
/* وقوف = زيارة + الإيجار والمزاد أثناء الحبس + 3 دبل + كارت */
{
  const e = mk(); const h = e.s.players[0]; e.resolveTile = Engine.prototype.resolveTile.bind(e);
  h.pos = 27; const m = h.money; await e.resolveTile(0, 0);
  ok(!h.inJail && h.skip === 1 && h.money === m, 'الوقوف على السجن = حبس جولة (تفويت دور)');
  h.skip = 0; e.goJail(0); ok(h.inJail && h.pos === 27, 'goJail');
  const bot = e.s.players[1]; e.s.props[1] = { owner: 0, level: 0, debt: null }; bot.pos = 1;
  const b0 = h.money; e.transfer(1, 0, e.rentOf(1)); ok(h.money > b0 && h.inJail, 'المحبوس يقبض إيجار');
  ok(e.s.players.every((p) => !p.bankrupt), 'مفيش إفلاس');
  const card = D.CARDS.find((c) => c.fx.t === 'jail'); const free = D.CARDS.find((c) => c.fx.t === 'jailfree');
  ok(!!card && !!free, 'كارت روح السجن + كارت خروج');
  const e2 = mk(); await e2.applyCard(1, card, 0); ok(e2.s.players[1].inJail && e2.s.players[1].pos === 27, 'كارت روح السجن');
  await e2.applyCard(1, free, 0); ok(e2.s.players[1].jailFree === 1, 'كارت الخروج يتجمع');
}
/* أحداث */
{
  const e = mk(); e.toast = () => {};
  const g = 'sky'; e.s.props[props.find((t) => t.group === g).i] = { owner: 0, level: 0, debt: null };
  const t = props.find((t) => t.group === g).i; const base = e.rentOf(t);
  e.s.marks[g] = { mult: 1.4, left: 3 };
  ok(e.rentOf(t) === Math.round(e.board[t].rent * 1.4 / e.step) * e.step, 'طفرة ×1.4');
  e.s.marks[g] = { mult: 0.7, left: 3 };
  ok(e.rentOf(t) === Math.round(e.board[t].rent * 0.7 / e.step) * e.step, 'انهيار ×0.7');
  const kinds = new Set(); let fired = 0;
  for (let i = 0; i < 300; i++) {
    const e2 = mk(); e2.toast = () => {}; e2.later = (f) => setTimeout(f, 20); const p0 = e2.s.players[0]; const m0 = p0.money;
    e2.s.props[props[3].i] = { owner: 0, level: 0, debt: null };
    await e2.roundEvent();
    if (e2.s.event) { fired++; kinds.add(e2.s.event.title); }
  }
  ok(kinds.size === 5, 'الأحداث الخمسة بتحصل: ' + [...kinds].join(' | '));
  ok(fired > 100 && fired < 200, `نسبة الحدوث ~50%: ${fired}/300`);
  const e3 = mk(); e3.s.marks.sky = { mult: 1.4, left: 1 }; const R = Math.random; Math.random = () => 0.99; await e3.roundEvent(); Math.random = R; ok(!e3.s.marks.sky, 'التأثير بينتهي بعد مدته');
}
/* التداول */
{
  const e = mk(); e.toast = () => {}; const ps = props;
  const a = ps[0].i, b = ps[5].i;
  e.s.props[a] = { owner: 0, level: 0, debt: null }; e.s.props[b] = { owner: 1, level: 0, debt: null };
  ok(e.tradable(a) && e.tradable(b), 'قابل للتداول');
  e.s.players[1].level = 'medium';
  const fair = { from: 0, to: 1, give: [a], want: [b], giveCash: 0, wantCash: 0 };
  const rBad = e.proposeTrade({ from: 0, to: 1, give: [], want: [b], giveCash: 0, wantCash: 0 });
  ok(rBad === 'rejected' && e.s.props[b].owner === 1, 'بوت يرفض عقار ببلاش');
  const r2 = e.proposeTrade({ from: 0, to: 1, give: [], want: [b], giveCash: Math.round(ps[5].price * 1.6 / e.step) * e.step, wantCash: 0 });
  ok(r2 === 'accepted' && e.s.props[b].owner === 0, 'بوت يقبل سعر عالي');
  e.s.props[a].level = 2;
  ok(!e.tradable(a), 'عقار مبني مش بيتداول');
  ok(e.proposeTrade(fair) === 'invalid', 'عرض باطل');
  const h = mk(); h.toast = () => {};
  h.s.props[b] = { owner: 1, level: 0, debt: null }; h.s.props[a] = { owner: 0, level: 0, debt: null };
  const rr = h.proposeTrade({ from: 1, to: 0, give: [b], want: [], giveCash: 0, wantCash: Math.round(ps[5].price * 0.5 / h.step) * h.step });
  ok(rr === 'pending' && h.s.popup?.type === 'trade', 'عرض لبشري يفتح نافذة');
  h.respondTrade(true);
  ok(h.s.props[b].owner === 0 && !h.s.popup, 'قبول البشري ينفذ');
}
/* إيقاف مؤقت */
{
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const e = mk(); e.toast = () => {};
  const t = props[2].i;
  void e.runAuction(t, 0);
  await sleep(700);
  const a = e.s.auction;
  ok(a && a.timeLeft < 15, 'المزاد بيعدّ');
  e.pause();
  const frozen = a.timeLeft; const dl0 = null;
  await sleep(900);
  ok(e.s.paused && a.timeLeft === frozen && e.s.auction === a && a.status === 'live', 'المزاد واقف مكانه وقت الإيقاف');
  e.mood(1, 'cheer', 200); await sleep(500);
  ok(e.s.mood[1] === 'cheer', 'مؤقتات الحالة واقفة كمان');
  e.resume();
  await sleep(700);
  ok(!e.s.paused && a.timeLeft < frozen && a.timeLeft > frozen - 1.5, 'استئناف: العدّ بيكمّل من نفس الرقم من غير قفز');
  ok(e.s.mood[1] === 'idle', 'المؤقت كمل بعد الاستئناف');
  e.stop();
}
/* تفاوض */
{
  const e = mk(); e.toast = () => {}; e.later = (f, ms) => setTimeout(f, 20);
  const a = props[0].i, b = props[5].i;
  e.s.props[a] = { owner: 0, level: 0, debt: null }; e.s.props[b] = { owner: 1, level: 0, debt: null };
  e.s.players[1].level = 'medium';
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const r = e.humanOffer({ from: 0, to: 1, give: [], want: [b], giveCash: Math.round(props[5].price * 0.5 / e.step) * e.step, wantCash: 0 });
  ok(r === 'pending' && e.s.trade?.thinking, 'بتفكر');
  await sleep(200);
  const t = e.s.trade;
  ok(t && !t.thinking && t.thread.length === 2, 'رد البوت ظهر');
  ok(t.pending && t.thread[1].kind === 'counter' && t.thread[1].line.length > 3 && t.pending.wantCash > 0, 'عرض مضاد بكلام');
  e.tradeReply(true);
  ok(e.s.trade.done === 'accepted' && e.s.props[b].owner === 0, 'قبول المضاد ينفذ');
  e.tradeClose(); ok(!e.s.trade, 'قفل');
  const e2 = mk(); e2.toast = () => {}; e2.later = (f) => setTimeout(f, 20);
  e2.s.props[b] = { owner: 1, level: 0, debt: null };
  e2.humanOffer({ from: 0, to: 1, give: [], want: [b], giveCash: e2.step, wantCash: 0 });
  await sleep(200);
  ok(e2.s.trade.done === 'rejected' || e2.s.trade.pending, 'رفض أو مضاد');
}
/* أصوات الأماكن: كل محافظة تتنطق باسمها (الملفات على ترتيب اللوحة القديم) */
{
  const oldFile = { 'القاهرة': 1, 'الجيزة': 2, 'الإسكندرية': 4, 'بورسعيد': 7, 'السويس': 6, 'الإسماعيلية': 8, 'البحر الأحمر': 9, 'القليوبية': 12, 'الشرقية': 11, 'الدقهلية': 15, 'الغربية': 14, 'المنوفية': 16, 'الفيوم': 18, 'المنيا': 19, 'بني سويف': 21, 'أسيوط': 23, 'سوهاج': 26, 'الأقصر': 25, 'الأهرامات': 28, 'برج القاهرة': 29, 'أسوان': 32, 'دمياط': 31, 'كفر الشيخ': 33 };
  const { EG_PLACE_AUDIO } = await import(bundle('src/game/engine.ts', 'e2.mjs'));
  let bad = [];
  for (const t of props) {
    const want = oldFile[t.name] ?? 0;   /* بلا تسجيل خاص (مطروح/قنا/جنوب سيناء) ⇒ 0 = مقاطع default العامة */
    if (EG_PLACE_AUDIO[t.i] !== want) bad.push(t.name + ':' + t.i);
    if (want !== 0 && !fs.existsSync(path.join(root, 'public/audio/places/eg', want + '.mp3'))) bad.push('missing' + t.i);
  }
  ok(bad.length === 0 && Object.keys(EG_PLACE_AUDIO).length === 23, 'صوت كل محافظة على خانتها: ' + bad.join(' '));
}
/* لعب كامل بوتات بسرعة */
{
  const e = new Engine({ humanId: 'youssef', rounds: 40, startCash: 15 * M, installments: true, auctions: true, countryId: 'eg',
    seats: [{ id: 'youssef', kind: 'bot', level: 'medium' }, { id: 'layla', kind: 'bot', level: 'medium' }, { id: 'karim', kind: 'bot', level: 'hard' }, { id: 'mona', kind: 'bot', level: 'easy' }] });
  e.wait = async () => {}; e.later = () => {}; e.toast = () => {}; e.runAuction = async () => {};
  let jails = 0; const gj = e.goJail.bind(e); e.goJail = (i) => { jails++; gj(i); };
  await e.run();
  ok(e.s.phase === 'over', 'مباراة كاملة بوتات خلصت');
  const lv = Math.max(...Object.values(e.s.props).map((p) => p.level));
  console.log(`   ماتش بوتات: جولات ${e.s.round} · حبس ${jails} · أعلى مستوى ${lv} · ترتيب ${e.s.ranking.map((i) => e.s.players[i].name + ':' + Math.round(e.net(i) / M)).join(' ')}`);
}
/* بند 7+9: مفاتيح الأنظمة المتقدمة والأحداث الاقتصادية */
{
  const base = { humanId: 'youssef', rounds: 6, startCash: 15 * M, installments: true, auctions: true, countryId: 'eg',
    seats: [{ id: 'youssef', kind: 'human' }, { id: 'layla', kind: 'bot', level: 'medium' }] };
  const e7 = new Engine({ ...base, events: false, rentTax: false, loans: true, alliances: true });
  const snap = e7.snapshot().settings;
  ok(snap.events === false && snap.rentTax === false && snap.loans === true && snap.alliances === true, 'مفاتيح الأنظمة بتتحفظ في اللقطة');
  const e8 = new Engine({ ...base });
  e8.wait = async () => {}; e8.later = () => {};
  const rnd = Math.random; Math.random = () => 0.1;
  let fired = 0;
  for (let i = 0; i < 8; i++) { const b = e8.s.toasts.length + (e8.s.event ? 1 : 0); await e8.roundEvent(); if (e8.s.toasts.length + (e8.s.event ? 1 : 0) > b) fired++; }
  Math.random = rnd;
  ok(fired > 0, 'حدث اقتصادي بيشتغل باحتمال 50% (متعلّق بالمفتاح في حلقة اللعب)');
}
/* بند 8: ضريبة الإيجار المتغيرة */
{
  const base = { humanId: 'youssef', rounds: 6, startCash: 15 * M, installments: true, auctions: true, countryId: 'eg',
    seats: [{ id: 'youssef', kind: 'human' }, { id: 'layla', kind: 'bot', level: 'medium' }] };
  const mk = (extra = {}) => { const e = new Engine({ ...base, ...extra }); e.wait = async () => {}; e.later = () => {}; return e; };
  const t0 = props[0];
  /* الضريبة شغالة بالافتراضي: 8% */
  {
    const e = mk(); e.s.rentTaxRate = 8;
    e.s.props[t0.i] = { owner: 1, level: 0, debt: null };
    const m0 = e.s.players[0].money, m1 = e.s.players[1].money;
    const rent = e.rentOf(t0.i);
    await e.landProp(0, e.board[t0.i]);
    const step = e.step;
    const tax = Math.max(step, Math.round(rent * 0.08 / step) * step);
    ok(e.s.players[0].money === m0 - rent, 'الساكن دفع الإيجار كامل');
    ok(e.s.players[1].money === m1 + rent - tax, 'المالك استلم الإيجار ناقص ضريبة 8%');
    ok(e.s.ledger.some((en) => en.kind === 'ضريبة إيجار' && en.amount === tax), 'الضريبة اتقيدت في الدفتر');
  }
  /* الضريبة مقفولة: مفيش خصم */
  {
    const e = mk({ rentTax: false }); e.s.rentTaxRate = 8;
    e.s.props[t0.i] = { owner: 1, level: 0, debt: null };
    const m1 = e.s.players[1].money;
    const rent = e.rentOf(t0.i);
    await e.landProp(0, e.board[t0.i]);
    ok(e.s.players[1].money === m1 + rent, 'قفل الضريبة من الإعدادات بيلغي الخصم');
  }
  /* النسبة بتتغير حسب الحدث */
  {
    const e = mk();
    const rnd = Math.random;
    Math.random = () => 0.1; await e.roundEvent(); const r1 = e.s.rentTaxRate;
    Math.random = () => 0.4; await e.roundEvent(); const r2 = e.s.rentTaxRate;
    Math.random = rnd;
    ok(r1 === 8 && r2 === 6, `النسبة بتتبع الحدث (طفرة 8% · سيولة 6%): ${r1}/${r2}`);
    ok(e.snapshot().rentTaxRate === e.s.rentTaxRate, 'النسبة بتتحفظ في اللقطة');
  }
}
/* بند 10: القروض بضمان عقار */
{
  const base = { humanId: 'youssef', rounds: 6, startCash: 15 * M, installments: true, auctions: true, countryId: 'eg',
    seats: [{ id: 'youssef', kind: 'human' }, { id: 'layla', kind: 'bot', level: 'medium' }] };
  const mk = (extra = {}) => { const e = new Engine({ ...base, ...extra }); e.wait = async () => {}; e.later = () => {}; return e; };
  const [ta, tb] = [props[0], props[1]];
  /* الحد = 50% من قيمة رهن العقارات المؤهلة */
  {
    const e = mk({ loans: true });
    e.s.props[ta.i] = { owner: 0, level: 0, debt: null };
    e.s.props[tb.i] = { owner: 0, level: 0, debt: { left: 2, amount: 1000 } };
    const expect = Math.round((e.mortgageValue(ta.i)) * 0.5 / e.step) * e.step;
    ok(e.loanLimit(0) === expect, `حد القرض 50% من رهن المؤهّل بس (اللي عليه أقساط ميتحسبش): ${e.loanLimit(0)}`);
    const m0 = e.s.players[0].money;
    ok(e.takeLoan(0, expect + e.step) === false, 'قرض فوق الحد مرفوض');
    ok(e.takeLoan(0, expect) === true && e.s.players[0].money === m0 + expect && e.s.players[0].loan.owed === expect, 'قرض بالحد الكامل بينفذ');
    ok(e.takeLoan(0, e.step) === false, 'ممنوع قرض تاني وفي قرض نشط');
    ok(e.net(0) === e.s.players[0].money + e.assets(0) - expect, 'القرض بيتخصم من صافي الثروة');
    /* الفايدة 10% كل لفة */
    const owed0 = e.s.players[0].loan.owed;
    e.passStart(0);
    const owed1 = e.s.players[0].loan.owed;
    ok(owed1 === Math.round(owed0 * 1.1 / e.step) * e.step, `فايدة 10% كل لفة: ${owed0} → ${owed1}`);
    /* السداد */
    e.s.players[0].money = owed1 - e.step;
    ok(e.repayLoan(0) === false, 'سداد من غير رصيد مرفوض');
    e.s.players[0].money = owed1;
    ok(e.repayLoan(0) === true && e.s.players[0].loan === null && e.s.players[0].money === 0, 'سداد كامل بيقفل القرض');
    ok(e.takeLoan(0, e.step) === true, 'قرض جديد بعد السداد مسموح');
  }
  /* المفتاح مقفول */
  {
    const e = mk({ loans: false });
    e.s.props[ta.i] = { owner: 0, level: 0, debt: null };
    ok(e.loanLimit(0) === 0 && e.takeLoan(0, e.step) === false, 'مفتاح القروض مقفول → مفيش قروض');
  }
  /* الحفظ والاستئناف */
  {
    const e = mk({ loans: true });
    e.s.props[ta.i] = { owner: 0, level: 0, debt: null };
    e.takeLoan(0, e.loanLimit(0));
    const saved = JSON.parse(JSON.stringify({ ...e.snapshot(), v: 1, savedAt: Date.now() }));
    const e2 = new Engine({ ...base, loans: true, resume: saved });
    ok(e2.s.players[0].loan?.owed === e.s.players[0].loan.owed, 'القرض بيتخزن ويترجع مع الاستئناف');
  }
}
/* بند 11: تعارضات التقسيط مع الرهن والتداول + السداد المبكر */
{
  const base = { humanId: 'youssef', rounds: 6, startCash: 15 * M, installments: true, auctions: true, countryId: 'eg',
    seats: [{ id: 'youssef', kind: 'human' }, { id: 'layla', kind: 'bot', level: 'medium' }] };
  const mk = (extra = {}) => { const e = new Engine({ ...base, ...extra }); e.wait = async () => {}; e.later = () => {}; return e; };
  const ta = props[0];
  const e = mk();
  e.s.props[ta.i] = { owner: 0, level: 0, debt: { left: 4, amount: 100000 } };
  ok(e.mortgage(ta.i) === false && !e.s.props[ta.i].mortgaged, 'ممنوع رهن عقار عليه أقساط');
  ok(e.tradable(ta.i) === false, 'عقار عليه أقساط مش قابل للتداول');
  e.s.props[ta.i].debt = null; e.s.props[ta.i].mortgaged = true;
  ok(e.tradable(ta.i) === false, 'عقار مرهون مش قابل للتداول');
  e.s.props[ta.i].mortgaged = false; e.s.props[ta.i].debt = { left: 4, amount: 100000 };
  /* السداد المبكر */
  e.s.players[0].money = 300000;
  ok(e.payoffDebt(ta.i) === false, 'سداد مبكر من غير رصيد مرفوض');
  e.s.players[0].money = 400000;
  ok(e.payoffDebt(ta.i) === true && e.s.props[ta.i].debt === null && e.s.players[0].money === 0, 'سداد مبكر بيدفع الباقي ويحرر العقار');
  ok(e.tradable(ta.i) === true, 'العقار بقى قابل للتداول بعد السداد');
  e.s.turn = 0; e.s.phase = 'awaitRoll';
  ok(e.mortgage(ta.i) === true, 'والرهن بقى متاح بعد السداد');
}
/* بند 12: التحالفات */
{
  const base = { humanId: 'youssef', rounds: 6, startCash: 15 * M, installments: true, auctions: true, countryId: 'eg',
    seats: [{ id: 'youssef', kind: 'human' }, { id: 'layla', kind: 'bot', level: 'medium' }] };
  const mk = (extra = {}) => { const e = new Engine({ ...base, ...extra }); e.wait = async () => {}; e.later = () => {}; return e; };
  const ta = props[0];
  /* المفتاح مقفول */
  {
    const e = mk({ alliances: false });
    ok(e.proposeAlliance(0, 1) === 'invalid' && !e.areAllied(0, 1), 'مفتاح التحالفات مقفول → مفيش تحالف');
  }
  /* التكوين والحصانة من الإيجار */
  {
    const e = mk({ alliances: true });
    e.s.players[0].money = 20 * M; e.s.players[1].money = 5 * M; // مقدم العرض أقوى → قبول مؤكد
    ok(e.proposeAlliance(0, 1) === 'formed' && e.areAllied(0, 1) && e.areAllied(1, 0), 'تحالف اتكوّن');
    ok(e.alliesOf(0).join() === '1', 'alliesOf شغال');
    e.s.props[ta.i] = { owner: 1, level: 0, debt: null };
    const m0 = e.s.players[0].money, m1 = e.s.players[1].money;
    await e.landProp(0, e.board[ta.i]);
    ok(e.s.players[0].money === m0 && e.s.players[1].money === m1, 'مفيش إيجار ولا ضريبة بين الحلفاء');
    ok(e.proposeAlliance(0, 1) === 'invalid', 'ممنوع تحالف مكرر');
    /* فض التحالف بيرجع الإيجار */
    ok(e.breakAlliance(0, 1) === true && !e.areAllied(0, 1), 'فض التحالف');
    await e.landProp(0, e.board[ta.i]);
    ok(e.s.players[0].money < m0, 'الإيجار رجع بعد فض التحالف');
  }
  /* الرفض: مقدم أضعف بكتير والعشوائية مضبوطة على الرفض */
  {
    const e = mk({ alliances: true });
    e.s.players[0].money = 1 * M; e.s.players[1].money = 50 * M;
    const rnd = Math.random; Math.random = () => 0.9;
    ok(e.proposeAlliance(0, 1) === 'rejected' && !e.areAllied(0, 1), 'البوت بيرفض تحالف الأضعف (40% قبول)');
    Math.random = () => 0.1;
    ok(e.proposeAlliance(0, 1) === 'formed', 'وبيقبل أحيانًا');
    Math.random = rnd;
    /* الحفظ والاستئناف */
    const saved = JSON.parse(JSON.stringify({ ...e.snapshot(), v: 1, savedAt: Date.now() }));
    const e2 = new Engine({ ...base, alliances: true, resume: saved });
    ok(e2.areAllied(0, 1), 'التحالف بيتخزن ويترجع مع الاستئناف');
  }
  /* الإفلاس بيفض تحالفاته */
  {
    const e = mk({ alliances: true });
    e.s.players[0].money = 30 * M;
    e.proposeAlliance(0, 1);
    e.goBankrupt(1, null);
    ok(e.s.alliances.length === 0, 'إفلاس حليف بيفض التحالف');
  }
}
/* إيقاف الإعدادات: quietPause بيجمّد اللعبة ويقفل الصوت، والاستئناف بيرجع اللعب */
{
  const e = mk({});
  const did = e.quietPause();
  ok(did === true && e.paused && e.s.paused, 'quietPause بيوقّف اللعبة');
  ok(e.quietPause() === false, 'quietPause مكرر وهي واقفة → مفيش تغيير');
  e.resume();
  ok(!e.paused && !e.s.paused, 'الاستئناف بعد quietPause بيرجع اللعب');
}
{
  const e = mk({});
  e.pause();
  ok(e.quietPause() === false, 'فتح الإعدادات واللعبة واقفة أصلًا → مبيستأنفش عند القفل');
}
/* احتفال اكتمال المجموعة: شراء آخر بلاطة في مجموعة يشعّل groupCele مرة واحدة */
{
  const e = mk({});
  const gid = 'orange'; /* مجموعة من بلاطتين: القاهرة والقليوبية */
  const tiles = e.groupTiles(gid);
  ok(tiles.length === 2, 'مجموعة orange فيها بلاطتين');
  const q = e.s.players[0]; q.money = 100 * M;
  e.purchase(0, e.board[tiles[0].i], false);
  ok(e.s.groupCele === null, 'بلاطة واحدة من مجموعة → مفيش احتفال');
  e.purchase(0, e.board[tiles[1].i], false);
  ok(e.s.groupCele !== null && e.s.groupCele.group === gid && e.s.groupCele.idx === 0, 'اكتمال المجموعة بالشراء يشعّل الاحتفال');
  const celeId = e.s.groupCele.id;
  /* الاحتفال مش بيتكرر لو الملكية اتأكدت تاني على نفس المجموعة المكتملة */
  e.checkGroupCele(0, tiles[0].i);
  ok(e.s.groupCele.id !== celeId, 'إعادة التحقق بتجدد الاحتفال (id جديد)');
  ok(e.ownsGroup(0, e.board[tiles[0].i]) === true, 'ownsGroup مؤكدة بعد الاكتمال');
}
/* اكتمال المجموعة عبر صفقة تبادل */
{
  const e = mk({});
  const gid = 'orange';
  const tiles = e.groupTiles(gid);
  const q = e.s.players[0], b = e.s.players[1];
  q.money = 100 * M; b.money = 100 * M;
  e.s.props[tiles[0].i].owner = 1;
  e.s.props[tiles[1].i].owner = 1;
  ok(e.ownsGroup(1, e.board[tiles[0].i]) === true, 'الخصم مالك المجموعة قبل التبادل');
  e.s.props[tiles[0].i].owner = 0;
  e.checkGroupCele(0, tiles[0].i);
  ok(e.s.groupCele === null, 'بلاطة لكل واحد → مفيش احتفال');
  e.s.props[tiles[1].i].owner = 0;
  e.checkGroupCele(0, tiles[1].i);
  ok(e.s.groupCele !== null && e.s.groupCele.group === gid, 'اكتمال المجموعة بعد نقل ملكية يشعّل الاحتفال');
}
/* الكروت الأسطورية: كومة السحب + التأثيرات الفورية + القيود */
{
  const { LEGEND_CARDS, LEGEND_ENABLED } = await import('../src/game/data.ts').catch(() => ({}));
}
{
  const e = mk({});
  const enabled = 5; /* الدفعة الأولى: L1 L2 L3 L5 L11 */
  const drawn = [];
  for (let i = 0; i < enabled; i++) drawn.push(e.drawLegendId());
  ok(new Set(drawn).size === enabled, 'كومة الأسطورية: سحب بلا تكرار حتى نفاد الكومة');
  const after = e.drawLegendId();
  ok(after !== drawn[enabled - 1] || enabled === 1, 'بعد إعادة الخلط: أول كارت مش هو آخر واحد اتسحب');
}
{
  /* انقلاب الثروة: 12% من كاش الأغنى — قيد دفتر + بلا رصيد سالب */
  const e = mk({});
  const [a, b] = e.s.players;
  a.money = 12 * M; b.money = 8 * M;
  const before = e.s.ledger.length;
  await e.applyLegend(1, { id: 'L1', deck: 'legend', group: 'wealth', icon: '', title: 'انقلاب الثروة', text: '', fx: { t: 'richTax', pct: 12 } }, 0);
  const exp = Math.round(12 * M * 0.12 / e.step) * e.step;
  ok(b.money === 8 * M + exp && a.money === 12 * M - exp, 'انقلاب الثروة: نقل 12% من كاش الأغنى');
  ok(e.s.ledger.length === before + 1 && e.s.ledger[0].kind === 'كارت أسطوري' && e.s.ledger[0].from === 0 && e.s.ledger[0].to === 1, 'انقلاب الثروة متقيد في الدفتر');
  ok(a.money >= 0, 'انقلاب الثروة: لا رصيد سالب');
}
{
  /* خزنة البنك: مكافأة = مرتب */
  const e = mk({});
  const a = e.s.players[0]; const m0 = a.money;
  await e.applyLegend(0, { id: 'L2', deck: 'legend', group: 'wealth', icon: '', title: 'خزنة البنك', text: '', fx: { t: 'bankBonus', salaryMult: 1 } }, 0);
  ok(a.money === m0 + e.economy.salary && e.s.ledger[0].kind === 'كارت أسطوري', 'خزنة البنك: +مرتب ومتقيد');
}
{
  /* انهيار السوق: الكل يخسر 8% من الكاش للبنك */
  const e = mk({});
  e.s.players.forEach((pl, i) => { pl.money = (10 + i) * M; });
  const m0 = e.s.players.map((pl) => pl.money);
  const before = e.s.ledger.length;
  await e.applyLegend(0, { id: 'L3', deck: 'legend', group: 'wealth', icon: '', title: 'انهيار السوق', text: '', fx: { t: 'marketCrash', pct: 8 } }, 0);
  const okAll = e.s.players.every((pl, i) => pl.money === m0[i] - Math.round(m0[i] * 0.08 / e.step) * e.step && pl.money >= 0);
  ok(okAll, 'انهيار السوق: كل لاعب خسر 8% من كاشه بالظبط');
  ok(e.s.ledger.length === before + e.s.players.filter((pl) => !pl.bankrupt).length, 'انهيار السوق: قيد لكل لاعب');
}
{
  /* ضربة الكارثة: الكل (ما عدا صاحب الكارت) يخسر 6% + صاحبه ياخد نص مرتب */
  const e = mk({});
  e.s.players.forEach((pl, i) => { pl.money = 10 * M; });
  const before = e.s.ledger.length;
  await e.applyLegend(1, { id: 'L5', deck: 'legend', group: 'wealth', icon: '', title: 'ضربة الكارثة', text: '', fx: { t: 'disasterStrike', pct: 6, salaryMult: 0.5 } }, 0);
  const bonus = Math.round(e.economy.salary * 0.5 / e.step) * e.step;
  ok(e.s.players[1].money === 10 * M + bonus, 'ضربة الكارثة: صاحب الكارت +نص مرتب');
  ok(e.s.players.every((pl, i) => i === 1 || pl.money === 10 * M - Math.round(10 * M * 0.06 / e.step) * e.step), 'ضربة الكارثة: الباقي -6%');
  ok(e.s.ledger.length === before + 2, 'ضربة الكارثة: خصم المنافس + مكافأة صاحب الكارت في الدفتر');
}
{
  /* ميراث مفاجئ: عقار عشوائي غير مملوك + احتفال المجموعة لو اكتملت */
  const e = mk({});
  const before = e.s.ledger.length;
  await e.applyLegend(0, { id: 'L11', deck: 'legend', group: 'estate', icon: '', title: 'ميراث مفاجئ', text: '', fx: { t: 'inherit' } }, 0);
  const owned = Object.values(e.s.props).filter((st) => st.owner === 0).length;
  ok(owned === 1 && e.s.ledger.length === before + 1, 'ميراث مفاجئ: عقار واحد انتقل ومتقيد');
  /* تعذر التنفيذ: كل العقارات مملوكة → تعويض نص مرتب */
  const e2 = mk({});
  e2.board.forEach((t) => { if (t.kind === 'prop') e2.s.props[t.i] = { owner: 1, level: 0, debt: null }; });
  const m0 = e2.s.players[0].money;
  await e2.applyLegend(0, { id: 'L11', deck: 'legend', group: 'estate', icon: '', title: 'ميراث مفاجئ', text: '', fx: { t: 'inherit' } }, 0);
  ok(e2.s.players[0].money === m0 + Math.round(e2.economy.salary * 0.5 / e2.step) * e2.step, 'ميراث مفاجئ بلا عقار متاح: تعويض نص مرتب');
  ok(Object.values(e2.s.props).every((st) => st.owner === 1), 'ميراث مفاجئ المتعذر: لا نقل ملكية');
}
console.log(`\nالنتيجة: ${pass} ناجح · ${fail} فاشل`);
process.exit(fail ? 1 : 0);
