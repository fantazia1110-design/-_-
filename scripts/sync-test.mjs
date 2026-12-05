#!/usr/bin/env node
/** اختبار خطافات مزامنة الأونلاين: syncSnapshot + applyRemote + RemoteEngine */
import { execFileSync } from 'child_process';
import fs from 'fs'; import os from 'os'; import path from 'path';
import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'sync-'));
const bundle = (e, n) => { execFileSync('npx', ['esbuild', e, '--bundle', '--format=esm', '--platform=node', `--outfile=${path.join(out, n)}`, '--log-level=error'], { cwd: root, stdio: 'inherit' }); return path.join(out, n); };
const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
globalThis.document = { baseURI: 'http://localhost/' };
globalThis.Audio = class { play() { return Promise.resolve(); } pause() {} addEventListener() {} };
globalThis.fetch = async () => { throw new Error('offline'); };
globalThis.window = globalThis;
const { Engine } = await import(bundle('src/game/engine.ts', 'e.mjs'));
const { RemoteEngine, diffSfx } = await import(bundle('src/game/remote.ts', 'r.mjs'));
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('   ❌ ' + m); } };
const seats = [
  { id: 'youssef', kind: 'human', label: 'هاني' },
  { id: 'layla', kind: 'human', label: 'دودو' },
];
const settings = { mode: 'online', humanId: 'youssef', rounds: 30, startCash: 15_000_000, installments: true, auctions: true, seats };

/* 1) اللقطة JSON نقية وكاملة */
{
  const e = new Engine(settings);
  const snap = e.syncSnapshot();
  const rt = JSON.parse(JSON.stringify(snap));
  ok(JSON.stringify(rt) === JSON.stringify(snap), 'syncSnapshot: JSON round-trip ثابت');
  ok(snap.players.length === 2 && snap.players[0].name === 'هاني' && snap.players[1].name === 'دودو', 'اللقطة فيها اللاعبين بأسمائهم المخصصة');
  ok(typeof snap.turn === 'number' && snap.phase && snap.props && Array.isArray(snap.ledger), 'اللقطة فيها كل الحقول الأساسية');
  e.stop();
}

/* 2) applyRemote: الدور والتحقق */
{
  const e = new Engine(settings);
  e.s.phase = 'awaitRoll'; e.s.turn = 0;
  ok(e.applyRemote(1, { type: 'roll' }) === false, 'رفض roll من غير صاحب الدور');
  e.s.players[0].human = false; /* نحاكي أن صاحب المقعد 0 بشري عن بُعد */
  ok(e.applyRemote(0, { type: 'roll' }) === true, 'قبول roll من صاحب الدور');
  ok(e.applyRemote(0, { type: 'manage', op: 'mortgage', tile: 1 }) === false, 'رفض رهن عقار غير مملوك');
  e.s.props[1].owner = 1;
  ok(e.applyRemote(0, { type: 'manage', op: 'mortgage', tile: 1 }) === false, 'رفض رهن عقار لاعب آخر');
  ok(e.applyRemote(1, { type: 'manage', op: 'mortgage', tile: 1 }) === true, 'قبول رهن المالك لعقاره');
  e.stop();
}

/* 2ب) قفل مقعد المضيف ما يمنعش أكشنات الضيف عبر applyRemote (باج الجهازين 56BXDE) —
    اختبار حي باللوب الحقيقي: المحرك شغال ومنتظر roll كل لاعب بشري */
{
  mem.set('bank-elhaz-prefs', JSON.stringify({ speed: 2, anim: false })); /* سرعة القصوى: أزمنة الانتظار والحركة أقصر */
  const e = new Engine({ ...settings, auctions: false });
  e.lockSeat(0);
  e.start();
  const until = async (cond, ms = 120000) => {
    const t0 = Date.now();
    while (!cond()) { if (Date.now() - t0 > ms) return false; await new Promise((r) => setTimeout(r, 60)); }
    return true;
  };
  /* سواق: يقفل أي حوار يظهر للمضيف عشان الدور يعدي للضيف */
  const driveHost = () => {
    if (e.s.turn !== 0) return;
    if (e.s.popup?.type === 'buy') e.applyRemote(0, { type: 'declineBuy' });
    else if (e.s.popup?.type === 'build') e.applyRemote(0, { type: 'declineBuild' });
    else if (e.s.popup?.type === 'jail') e.applyRemote(0, { type: 'jailRoll' });
    else if (e.s.card) e.applyRemote(0, { type: 'closeCard' });
  };
  ok(await until(() => e.s.phase === 'awaitRoll' && e.s.turn === 0), 'وصل دور المضيف awaitRoll');
  ok(e.applyRemote(0, { type: 'roll' }) === true, 'roll المضيف اتقبل');
  ok(await until(() => { driveHost(); return e.s.phase === 'awaitRoll' && e.s.turn === 1; }), 'وصل دور الضيف awaitRoll');
  const rid = e.s.rollId;
  ok(e.applyRemote(1, { type: 'roll' }) === true, 'roll الضيف اتقبل رغم قفل المضيف');
  ok(await until(() => e.s.rollId !== rid || e.s.phase !== 'awaitRoll'), 'اللعبة تحركت فعلًا بعد roll الضيف');
  e.stop();
}

/* 3) RemoteEngine: بعت بدل تنفيذ + human = مقعدي + تطبيق اللقطة */
{
  const sent = [];
  const re = new RemoteEngine(settings, { seat: 1, push: (a) => sent.push(a) });
  ok(re.human.idx === 1 && re.human.name === 'دودو', 'RemoteEngine.human = مقعد الضيف');
  re.roll(); re.chooseBuy('cash'); re.chooseJail('pay'); re.mortgage(4); re.raiseBid(50_000, 1);
  ok(JSON.stringify(sent.map((a) => a.type)) === JSON.stringify(['roll', 'buy', 'jailPay', 'manage', 'auctionBid']), 'الأكشنات بتتبعت للمضيف مش بتتنفذ محليًا');
  const host = new Engine(settings);
  host.s.players[0].money = 7_000_000;
  const snap = host.syncSnapshot(); host.stop();
  let emitted = 0; const un = re.subscribe(() => emitted++);
  re.applySnapshot(snap);
  ok(emitted === 1 && re.s.players[0].money === 7_000_000, 'applySnapshot بتستبدل الحالة وتُعلم المشتركين');
  un();
}

/* 4) diffSfx: صوت النرد من فرق اللقطات */
{
  let dice = 0, wins = 0;
  const sfx = { dice: () => dice++, win: () => wins++, click() {} };
  diffSfx(null, { rollId: 1 }, sfx);
  ok(dice === 0, 'أول لقطة بلا صوت');
  diffSfx({ rollId: 1, phase: 'awaitRoll' }, { rollId: 2, phase: 'rolling' }, sfx);
  ok(dice === 1, 'تغيّر rollId → صوت نرد');
  diffSfx({ rollId: 2, phase: 'decision' }, { rollId: 2, phase: 'over' }, sfx);
  ok(wins === 1, 'نهاية المباراة → صوت فوز');
}

console.log(`\nمزامنة الأونلاين — ${pass} ناجح · ${fail} فاشل`);
process.exit(fail ? 1 : 0);
