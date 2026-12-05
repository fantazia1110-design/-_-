#!/usr/bin/env node
/**
 * اختبار نظام الدول الـ22 عبر المحرك الحقيقي (بدون متصفح) — 600+ تحقق.
 *   node scripts/countries-test.mjs
 * يبني حزمًا مؤقتة بـ esbuild (موجود ضمن تبعيات Vite) ثم يفحص كل دولة:
 * البيانات · العملة · اللوحة · الشراء · الإيجار · التطوير · الرهن · المزاد · الحفظ والاستعادة.
 */
import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'countries-test-'));
const bundle = (entry, name) => {
  execFileSync('npx', ['esbuild', entry, '--bundle', '--format=esm', '--platform=node', `--outfile=${path.join(out, name)}`, '--log-level=error'], { cwd: root, stdio: 'inherit' });
  return path.join(out, name);
};
const enginePath = bundle('src/game/engine.ts', 'engine.mjs');
const countriesPath = bundle('src/game/countries.ts', 'countries.mjs');
const savePath = bundle('src/game/save.ts', 'save.mjs');

/* ---------- بيئة بديلة ---------- */
const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
};
globalThis.document = { baseURI: 'http://localhost/' };
globalThis.Audio = class { play() { return Promise.resolve(); } pause() {} addEventListener() {} };
globalThis.fetch = async () => { throw new Error('offline'); };
globalThis.window = globalThis;

const { COUNTRIES, ENABLED_COUNTRY_IDS, validateCountries, GROUP_SLOTS, GROUP_ORDER } = await import(countriesPath);
const { Engine } = await import(enginePath);
const { readSave, clearSave, saveMatch } = await import(savePath);

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('   ❌ ' + m); } };

console.log('1) سلامة بيانات الدول');
ok(COUNTRIES.length === ENABLED_COUNTRY_IDS.length, `عدد الدول ${COUNTRIES.length}`);
const errs = validateCountries();
ok(errs.length === 0, 'validate: ' + errs.slice(0, 3).join(' | '));
console.log(`   ${COUNTRIES.length} دولة · ${errs.length} خطأ`);

console.log('2) مباراة كاملة لكل دولة (شراء · إيجار · بناء · رهن · مزاد · حفظ)');
const rows = [];
for (const c of COUNTRIES) {
  const before = fail;
  clearSave();
  const engine = new Engine({
    humanId: 'youssef', rounds: 6, startCash: c.economy.startingBalance,
    installments: true, auctions: true, countryId: c.id,
    seats: [{ id: 'youssef', kind: 'human' }, { id: 'layla', kind: 'bot', level: 'medium' }],
  });

  const props = engine.board.filter((t) => t.kind === 'prop');
  ok(engine.country.id === c.id, `${c.id}: الدولة`);
  ok(engine.country.currency.code === c.currency.code, `${c.id}: العملة`);
  ok(props.length === 23, `${c.id}: عدد العقارات`);
  ok(props.every((t) => t.name?.trim() && t.price > 0 && t.rent > 0), `${c.id}: عقار ناقص`);
  ok(new Set(props.map((t) => t.name)).size === 23, `${c.id}: أسماء مكررة`);
  ok(GROUP_ORDER.every((g) => props.filter((t) => t.group === g).length === GROUP_SLOTS[g]), `${c.id}: المجموعات`);

  const tile = props[5];
  const human = engine.s.players[0];
  const cash0 = human.money;
  engine.purchase(0, tile, false);
  ok(engine.s.props[tile.i].owner === 0, `${c.id}: الشراء`);
  ok(human.money === cash0 - tile.price, `${c.id}: خصم الشراء`);
  props.filter((t) => t.group === tile.group).forEach((t) => { engine.s.props[t.i] = { owner: 0, level: 0, debt: null }; });
  human.money = cash0 * 3;
  ok(engine.doBuild(0, tile.i) && engine.s.props[tile.i].level === 1, `${c.id}: البناء`);
  ok(engine.rentAt(tile.i, 1) > engine.rentAt(tile.i, 0), `${c.id}: تصاعد الإيجار`);

  const rentTile = props[8];
  engine.s.props[rentTile.i] = { owner: 1, level: 0, debt: null };
  const rent = engine.rentOf(rentTile.i);
  const bot0 = engine.s.players[1].money;
  engine.transfer(0, 1, rent);
  ok(rent > 0 && engine.s.players[1].money === bot0 + rent, `${c.id}: الإيجار`);

  const mTile = props[12];
  engine.s.props[mTile.i] = { owner: 0, level: 0, debt: null };
  const m0 = human.money;
  ok(engine.mortgage(mTile.i) && human.money > m0 && engine.rentOf(mTile.i) === 0, `${c.id}: الرهن`);
  ok(!engine.mortgage(mTile.i) && engine.unmortgage(mTile.i), `${c.id}: فك الرهن`);

  const aTile = props[15];
  const start = Math.max(engine.money(50_000), Math.round(aTile.price * 0.5));
  engine.s.auction = { tile: aTile.i, trigger: 0, start, bid: start, bidder: null, withdrawn: [false, false], timeLeft: 10, maxTime: 15, status: 'live', message: '', bids: 0 };
  ok(engine.placeBid(1, start), `${c.id}: المزايدة`);
  engine.finishAuction(engine.s.auction);
  ok(engine.s.props[aTile.i].owner === 1, `${c.id}: نتيجة المزاد`);
  engine.s.auction = null;

  engine.persist();
  const saved = readSave();
  ok(!!saved && saved.countryId === c.id, `${c.id}: الحفظ`);
  const back = new Engine({ ...saved.settings, countryId: saved.countryId, resume: saved });
  ok(back.country.id === c.id, `${c.id}: استعادة الدولة`);
  ok(back.s.players[0].money === engine.s.players[0].money, `${c.id}: استعادة الرصيد`);
  ok(back.s.props[tile.i].owner === 0 && back.s.props[tile.i].level === 1, `${c.id}: استعادة العقار`);

  rows.push({ ok: fail === before, name: `${c.flag} ${c.nameAr}`, cur: c.currency.code });
  engine.stop();
}

console.log('3) مباراة قديمة بدون دولة');
clearSave();
saveMatch({
  countryId: undefined, currencyCode: 'EGP',
  settings: { humanId: 'karim', rounds: 10, installments: true, auctions: true, startCash: 20_000_000 },
  players: [
    { idx: 0, id: 'karim', name: 'كريم', color: '#EF3E4A', human: true, money: 7_000_000, pos: 4, skip: 0, bankrupt: false },
    { idx: 1, id: 'mona', name: 'منى', color: '#3B82F6', human: false, money: 9_000_000, pos: 8, skip: 0, bankrupt: false },
  ],
  props: { 1: { owner: 1, level: 2, debt: null }, 33: { owner: 0, level: 0, debt: { left: 2, amount: 500_000 } } },
  round: 4, total: 10, turn: 0,
});
const legacy = readSave();
ok(!!legacy && legacy.countryId === 'eg', 'تحويل المباراة القديمة لمصر');
const le = new Engine({ ...legacy.settings, resume: legacy });
ok(le.s.props[1].owner === 1 && le.s.props[1].level === 2, 'ملكية قديمة');
ok(le.s.players[0].money === 7_000_000, 'رصيد قديم');
ok(le.s.props[33].debt?.left === 2, 'أقساط قديمة');

console.log('4) عدم تعارض المعرفات بين الدول');
const ids = new Set();
COUNTRIES.forEach((c) => c.board.filter((t) => t.kind === 'prop').forEach((t) => ids.add(`${c.id}:${t.i}`)));
ok(ids.size === COUNTRIES.length * 23, `تعارض معرفات: ${ids.size}`);

console.log('');
for (const r of rows) console.log(`   ${r.ok ? '✅' : '❌'} ${r.name.padEnd(14)} ${r.cur}`);
console.log('');
console.log(`النتيجة: ${pass} ناجح · ${fail} فاشل`);
fs.rmSync(out, { recursive: true, force: true });
process.exit(fail ? 1 : 0);
