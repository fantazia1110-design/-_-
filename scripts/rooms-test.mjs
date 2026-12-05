#!/usr/bin/env node
/** اختبار منطق الغرف (إعدادات، شخصيات مش متكررة، غرف مفتوحة، بحث سريع) على Firestore emulator.
 *  firebase emulators:exec --only firestore --project demo-x "node scripts/rooms-test.mjs"  (من مجلد فيه firebase.json بقواعد مفتوحة) */
import { execFileSync } from 'child_process';
import fs from 'fs'; import os from 'os'; import path from 'path';
import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = fs.mkdtempSync(path.join(root, '.tmp-rooms-'));
process.on('exit', () => fs.rmSync(out, { recursive: true, force: true }));
fs.writeFileSync(path.join(out, 'shim.mjs'), `import { initializeApp } from 'firebase/app'; import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
const app = initializeApp({ projectId: 'demo-x', apiKey: 'x' }); export const db = getFirestore(app); connectFirestoreEmulator(db, '127.0.0.1', 8765);`);
fs.writeFileSync(path.join(out, 'entry.ts'), fs.readFileSync(path.join(root, 'src/online/rooms.ts'), 'utf8').replace("from './firebase'", "from './shim.mjs'").replace("'../game/palette'", `'${path.join(root, 'src/game/palette')}'`));
execFileSync('npx', ['esbuild', path.join(out, 'entry.ts'), '--bundle', '--format=esm', '--platform=node', '--packages=external', `--outfile=${path.join(out, 'r.mjs')}`, '--log-level=error'], { cwd: root, stdio: 'inherit' });
globalThis.window = globalThis;
const R = await import(path.join(out, 'r.mjs'));
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('   ❌ ' + m); } };
const P = (uid, name) => ({ uid, name, photoURL: '', provider: 'google', friendCode: 'X', charId: '', coins: 0, xp: 0, level: 1, wins: 0, games: 0, streak: 0, lastDailyMs: 0, claimedPrizes: [] });
const cfg = { countryId: 'giza', rounds: 20, endMode: 'timed', startCash: 1000, installments: false, auctions: true };
const rej = async (f) => { try { await f(); return false; } catch (e) { return e.message; } };
const get = (code) => new Promise((res) => { let last = null; const u = R.watchRoom(code, (r) => { last = r; }); setTimeout(() => { u(); res(last); }, 700); });

const code = await R.createRoom(P('a', 'سالم'), 'youssef', [], { maxPlayers: 3, cfg, public: true });
let r = await get(code);
ok(r.maxPlayers === 3 && r.cfg.countryId === 'giza' && r.public === true, 'الإعدادات اتخزنت من صاحب الغرفة');
ok(r.players[0].name === 'سالم', 'اسم اللاعب زي ما كتبه');
await R.joinRoom(P('b', 'بدر'), code, 'youssef'); r = await get(code);
ok(r.players.filter((x) => x.charId === 'youssef').length === 2, 'نفس الشخصية ممكن تتكرر');
ok(new Set(r.players.map((x) => x.color)).size === r.players.length, 'بس الألوان لازم تختلف');
await R.setRoomChar(code, 'b', 'layla'); r = await get(code);
ok(r.players.find((x) => x.uid === 'b').charId === 'layla', 'تغيير الشخصية جوه الغرفة');
await R.joinRoom(P('c', 'جمال'), code, 'karim', true);
ok(await rej(() => R.joinRoom(P('d', 'د'), code, 'mona')) === 'full', 'الغرفة المليانة (3) مرفوضة');
const aColor = r.players.find((x) => x.uid === 'a').color;
await R.setRoomColor(code, 'b', aColor); r = await get(code);
ok(r.players.find((x) => x.uid === 'b').color !== aColor, 'لون واخده لاعب تاني مرفوض');
await R.setRoomColor(code, 'b', '#20B8C4'); r = await get(code);
ok(r.players.find((x) => x.uid === 'b').color === '#20B8C4', 'لون فاضي بيتغير');
await R.setRoomChar(code, 'b', 'youssef'); r = await get(code);
ok(new Set(r.players.map((x) => x.color)).size === r.players.length, 'اختيار شخصية واخداها لاعب تاني بيحافظ على ألوان مختلفة');
await R.setRoomChar(code, 'b', 'layla');
// محادثة اللوبي
await R.sendChat(code, { uid: 'a', name: 'سالم' }, 'يلا نبدأ؟');
await R.sendChat(code, { uid: 'b', name: 'بدر' }, '  تمام  ');
const chat = await new Promise((res) => { let l = []; const u = R.watchChat(code, (m) => { l = m; }); setTimeout(() => { u(); res(l); }, 700); });
ok(chat.length === 2 && chat[0].t === 'يلا نبدأ؟' && chat[1].t === 'تمام' && chat[1].name === 'بدر', 'المحادثة بتوصل للكل بالترتيب');
await R.setReady(code, 'b', true);
await R.updateRoomSettings(code, 'b', { maxPlayers: 2 }); r = await get(code);
ok(r.maxPlayers === 3, 'غير المضيف مبيعدلش الإعدادات');
await R.updateRoomSettings(code, 'a', { maxPlayers: 2, cfg: { ...cfg, rounds: 45 } }); r = await get(code);
ok(r.maxPlayers === 3 && r.cfg.rounds === 45, 'المضيف بيعدّل، وعدد اللاعبين مبينزلش تحت الموجودين');
ok(r.players.filter((x) => x.uid !== 'a').every((x) => !x.ready), 'تغيير الإعدادات بيرجّع الباقيين «مش جاهز»');
// غرف مفتوحة + بحث سريع
const open = await new Promise((res) => { let last = []; const u = R.watchOpenRooms((l) => { last = l; }); setTimeout(() => { u(); res(last); }, 700); });
ok(open.length === 0, 'غرفة مليانة مبتظهرش في المتاحين')
const code2 = await R.createRoom(P('e', 'هاني'), 'youssef', [], { maxPlayers: 4, cfg, public: true });
const q = await R.quickMatch(P('f', 'فادي'), 'layla', { maxPlayers: 4, cfg });
ok(q.code === code2 && !q.created, 'البحث السريع بينضم لغرفة فيها مكان وشخصيته فاضية');
const q2 = await R.quickMatch(P('g', 'جاد'), 'layla', { maxPlayers: 2, cfg });
ok(!q2.created && q2.code === code2, 'شخصية واخداها لاعب تاني مش مانع: بينضم برضه');
r = await get(code2); ok(r.players.find((x) => x.uid === 'f').ready === true, 'منضم البحث السريع جاهز تلقائيًا');
ok(new Set(r.players.map((x) => x.color)).size === r.players.length, 'ألوان اللاعبين في غرفة البحث السريع مختلفة');
// بدء المباراة: كله جاهز ومحتاج 2+
await R.setReady(code2, 'e', true); await R.startRoom(code2, 'e'); r = await get(code2);
ok(r.status === 'playing', 'المضيف بيبدأ لما الكل جاهز');
await R.leaveRoom(code2, 'e'); await R.leaveRoom(code2, 'f');
// دمج بحثين متزامنين: غرفتين فاضيتين، اللي كوده أكبر ينتقل للتاني
const qa = await R.createRoom(P('m1', 'م١'), 'youssef', [], { maxPlayers: R.QUICK_MAX, cfg, public: true });
const qb = await R.createRoom(P('m2', 'م٢'), 'layla', [], { maxPlayers: R.QUICK_MAX, cfg, public: true });
const [lo, hi] = [qa, qb].sort(); const hiUser = hi === qa ? P('m1', 'م١') : P('m2', 'م٢'); const hiChar = hi === qa ? 'youssef' : 'layla';
const loUser = lo === qa ? 'm1' : 'm2';
ok(await R.mergeQuick(P(loUser, 'x'), lo, lo === qa ? 'youssef' : 'layla') === null, 'صاحب الكود الأصغر مبينتقلش');
ok(await R.mergeQuick(hiUser, hi, hiChar) === lo, 'صاحب الكود الأكبر بينتقل للغرفة التانية');
ok((await get(hi)) === null, 'غرفته الفاضية اتمسحت');
r = await get(lo); ok(r.players.length === 2 && r.players.every((x) => x.ready), 'الاتنين في غرفة واحدة وجاهزين');
await R.startRoom(lo, r.hostId); r = await get(lo); ok(r.status === 'playing', 'المباراة بتبدأ لما الغرفة تتملى');
console.log(`منطق الغرف — ${pass} ناجح · ${fail} فاشل`);
process.exit(fail ? 1 : 0);
