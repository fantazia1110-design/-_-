#!/usr/bin/env node
/** محاكاة إيقاع الاقتصاد: 4 بوتات، ألعاب كاملة، تتبع الكاش والإفلاس والقدرة على الشراء. node scripts/economy-sim.mjs [games] */
import { execFileSync } from 'child_process';
import fs from 'fs'; import os from 'os'; import path from 'path';
import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-'));
const bundle = (e, n) => { execFileSync('npx', ['esbuild', e, '--bundle', '--format=esm', '--platform=node', `--outfile=${path.join(out, n)}`, '--log-level=error'], { cwd: root, stdio: 'inherit' }); return path.join(out, n); };
const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
globalThis.document = { baseURI: 'http://localhost/' };
globalThis.Audio = class { play() { return Promise.resolve(); } pause() {} addEventListener() {} };
globalThis.fetch = async () => { throw new Error('offline'); };
globalThis.window = globalThis;
// ضغط مؤقتات المزاد (setInterval 250ms عدّاد 15 ثانية حقيقي) عشان المحاكاة متواقفش
const _si = globalThis.setInterval;
globalThis.setInterval = (fn, ms, ...a) => _si(fn, Math.min(ms, 5), ...a);
const { Engine } = await import(bundle('src/game/engine.ts', 'e.mjs'));
const GAMES = Number(process.argv[2] || 30);
const M = 1_000_000;
const waits=[], rounds=[], fin=[]; let bankrAt = [], cashSamples = [], declinesNoCash = 0, buys = 0, propsLeftEnd = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (let g = 0; g < GAMES; g++) {
  const e = new Engine({ humanId: 'youssef', rounds: Number(process.env.ROUNDS||30), endMode: process.env.END||'timed', startCash: 15 * M, installments: true, auctions: true, events: true, countryId: 'eg',
    seats: [{ id: 'youssef', kind: 'bot', level: 'medium' }, { id: 'layla', kind: 'bot', level: 'medium' }, { id: 'karim', kind: 'bot', level: 'medium' }, { id: 'mona', kind: 'bot', level: 'medium' }] });
  e.wait = async (ms) => { waitMs += (typeof ms==='number'?ms:0); }; e.later = (f) => setTimeout(f, 5); e.toast = () => {};
  if (process.env.SAL) e.economy.salary = Math.round(15*M*Number(process.env.SAL));
  if (process.env.RENT) for (const t of e.board) if (t.kind==='prop') t.rent = Math.round(t.rent*Number(process.env.RENT)/1000)*1000;
  if (process.env.GROWTH) e.settings.rentGrowthPct = Number(process.env.GROWTH);
  if (process.env.EXP) { const k = Number(process.env.EXP)/100; e.rentGrowth = () => Math.pow(1+k, Math.max(0, e.s.round-1)); }
  const seenBankr = new Set(); let waitMs = 0; let turns0=0;
  const p = e.run();
  const t0 = Date.now();
  while (e.s.phase !== 'over' && e.s.round < 150 && Date.now() - t0 < 60000) {
    e.s.players.forEach((pl) => { if (pl.bankrupt && !seenBankr.has(pl.idx)) { seenBankr.add(pl.idx); bankrAt.push(e.s.round); } });
    e.s.players.forEach((pl) => { if (!pl.bankrupt) cashSamples.push(pl.money); });
    await sleep(10);
  }
  if (e.s.phase !== 'over') console.log('   (لعبة ' + g + ' متتاش في جولة ' + e.s.round + ' — بتتحسب كما هي)');
  waits.push(waitMs); rounds.push(e.s.round); fin.push(e.s.phase==='over'); 
  propsLeftEnd += Object.values(e.s.props).filter((st) => st.owner === null).length;
  e.stop();
  void p.catch(() => {});
}
cashSamples.sort((a, b) => a - b);
const q = (p) => (cashSamples[Math.floor(cashSamples.length * p)] / M).toFixed(1);
console.log(`ألعاب: ${GAMES}`);
console.log(`إفلاس: ${bankrAt.length} (${(bankrAt.length / (GAMES * 4) * 100).toFixed(0)}%) متوسط جولة ${bankrAt.length ? (bankrAt.reduce((a, b) => a + b, 0) / bankrAt.length).toFixed(1) : '-'}`);
console.log(`كاش اللاعبين (عينات كل 8 خطوات): p10=${q(0.1)}م median=${q(0.5)}م p90=${q(0.9)}م`);
console.log(`عقارات بدون مالك في نهاية اللعبة: ${(propsLeftEnd / GAMES).toFixed(1)} من 23`);

const avg=(a)=>a.reduce((x,y)=>x+y,0)/a.length;
console.log(`متوسط جولات اللعبة: ${avg(rounds).toFixed(1)} | متوسط وقت الأنيميشن/الانتظار بالمحرك: ${(avg(waits)/60000).toFixed(1)} دقيقة (من غير تفكير بشري)`);

console.log('نهاية كل لعبة (جولة, خلصت؟):', rounds.map((r,i)=>r+(fin[i]?'':'*')).join(' '), '| خلصت:', fin.filter(Boolean).length+'/'+fin.length);
