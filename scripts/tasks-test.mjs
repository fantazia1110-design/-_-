#!/usr/bin/env node
/** اختبار منطق مهام اليوم (نقّي، من غير Firestore). node scripts/tasks-test.mjs */
import { execFileSync } from 'child_process';
import fs from 'fs'; import os from 'os'; import path from 'path';
import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'tasks-'));
execFileSync('npx', ['esbuild', 'src/online/rewards.ts', '--bundle', '--format=esm', '--platform=node', `--outfile=${path.join(out, 'r.mjs')}`, '--log-level=error'], { cwd: root, stdio: 'inherit' });
const R = await import(path.join(out, 'r.mjs'));

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('   ❌ ' + m); } };
const base = { uid: 'u', name: 'ن', photoURL: '', provider: 'guest', friendCode: 'X', charId: '', coins: 0, xp: 0, level: 1, wins: 3, games: 10, streak: 0, lastDailyMs: 0, claimedPrizes: [] };

const today = R.dayKey();
ok(/^\d{4}-\d{2}-\d{2}$/.test(today), 'dayKey بصيغة YYYY-MM-DD');

// أول مرة: الأساس = العدّادات الحالية
let st = R.taskStateFor({ ...base });
ok(st.day === today && st.games === 10 && st.wins === 3 && st.done.length === 0, 'أساس أول مرة من العدّادات');
// نفس اليوم: الأساس ثابت
st = R.taskStateFor({ ...base, games: 12, tasks: st });
ok(st.games === 10, 'الأساس ثابت جوه نفس اليوم');
// يوم قديم: بيتلف من جديد
st = R.taskStateFor({ ...base, games: 12, tasks: { day: '2020-01-01', games: 8, wins: 1, done: ['t-play'] } });
ok(st.day === today && st.games === 12 && st.wins === 3 && st.done.length === 0, 'اليوم الجديد بيلف الأساس');

// تقدم: مباراة بعد الأساس
let p = { ...base, games: 11, tasks: { day: today, games: 10, wins: 3, done: [] } };
let pr = R.taskProgress(p, p.tasks, 't-play');
ok(pr.have === 1 && !pr.claimed, 'مباراة واحدة بتكمل مهمة اللعب');
pr = R.taskProgress(p, p.tasks, 't-win');
ok(pr.have === 0, 'من غير فوز مهمة الفوز لسه');
// فوز
p = { ...p, wins: 4 };
ok(R.taskProgress(p, p.tasks, 't-win').have === 1, 'فوزة بتكمل مهمة الفوز');
// الهدية: lastDailyMs النهارده
p = { ...p, lastDailyMs: Date.now() };
ok(R.taskProgress(p, p.tasks, 't-gift').have === 1, 'هدية النهارده بتتحسب');
let p2 = { ...p, lastDailyMs: Date.now() - 30 * 3600 * 1000 };
ok(R.taskProgress(p2, p2.tasks, 't-gift').have === 0, 'هدية إمبارح مش بتتحسب');
// مستلمة مسبقًا
p = { ...p, tasks: { ...p.tasks, done: ['t-play'] } };
pr = R.taskProgress(p, p.tasks, 't-play');
ok(pr.claimed === true, 'المهمة المستلمة بتتعلّم');

// عدّاد أقل من الأساس (تصفير) ميضربش سالب
p = { ...base, games: 5, tasks: { day: today, games: 10, wins: 3, done: [] } };
ok(R.taskProgress(p, p.tasks, 't-play').have === 0, 'التقدم مبينزلش تحت الصفر');

console.log(`مهام اليوم — ${pass} ناجح · ${fail} فاشل`);
process.exit(fail ? 1 : 0);
