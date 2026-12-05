#!/usr/bin/env node
/** اختبار تلقائية شكل الدلال حسب المنطقة + أولوية الاختيار اليدوي */
import { execFileSync } from 'child_process';
import fs from 'fs'; import os from 'os'; import path from 'path';
import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'dallal-'));
execFileSync('npx', ['esbuild', 'src/game/prefs.ts', '--bundle', '--format=esm', '--platform=node', `--outfile=${path.join(out, 'prefs.mjs')}`, '--log-level=error'], { cwd: root, stdio: 'inherit' });
const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
const { dallalForCountry } = await import(path.join(out, 'prefs.mjs'));
let ok = 0, bad = 0;
const t = (label, got, want) => { if (got === want) ok++; else { bad++; console.log(`FAIL ${label}: got ${got} want ${want}`); } };
t('cairo', dallalForCountry('cairo'), 'suit');
t('alex', dallalForCountry('alex'), 'bahary');
t('giza', dallalForCountry('giza'), 'saeedi');
t('saeed', dallalForCountry('saeed'), 'saeedi');
t('eg', dallalForCountry('eg'), 'beach');
t('undefined', dallalForCountry(undefined), 'beach');
// يدوي يكسب على التلقائي (إعادة استيراد بعد تخزين التفضيل — التفضيلات بتتقرا مرة عند التحميل)
mem.set('bank-elhaz-prefs', JSON.stringify({ dallal: 'suit' }));
const fresh = await import(path.join(out, 'prefs.mjs') + '?v=2');
t('override', fresh.dallalForCountry('saeed'), 'suit');
console.log(`dallal-map — ${ok} ناجح · ${bad} فاشل`);
process.exit(bad ? 1 : 0);
