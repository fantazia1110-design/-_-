#!/usr/bin/env node
/* =========================================================================
   import-voice-pack.mjs — استيراد حزمة الأصوات المرفوعة (386 ملف MP3)
   -------------------------------------------------------------------------
   المصدر:  <src>/youssef|layla|karim|mona/*.mp3 · orus/*.mp3 · zephyr/*.mp3
   الهدف :  public/audio/{characters/<c>,auctioneer,places/{eg,default}}/*.mp3
   ثم يولّد public/audio/characters/voice-index.json

   قواعد التحويل:
     • snake_case → kebab-case        (dice_roll_2 → dice-roll-2)
     • اللاحقة _1 = الأساس · _2 = ‑2 · _3 = ‑3
     • zephyr: place_<slug>_<n>  → places/eg/<tile>{,-2}
     • zephyr: general_<type>_<n> → places/default/<type>{,-2}   (district→region)
   لا يحذف المصدر ولا يعدّل أي ملف قديم.
   ========================================================================= */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ARG = process.argv.slice(2).find((a) => !a.startsWith('--'));
const SRC = ARG ? path.resolve(ARG) : path.join(ROOT, '_theirs/bank-elhaz-visual-design/public/audio');
const OUT = path.join(ROOT, 'public/audio');
const DRY = process.argv.includes('--dry');

/* ---------------- الخرائط ---------------- */
const CHARS = ['youssef', 'layla', 'karim', 'mona'];

/** أحداث الشخصيات: مفتاحنا (kebab) ← اسم ملفهم (snake) */
const CHAR_EVENTS = {
  'turn-start': 'turn_start',
  'dice-roll': 'dice_roll',
  'good-luck': 'good_luck',
  'bad-luck': 'bad_luck',
  buy: 'buy_property',
  refuse: 'decline_buy',
  'pay-rent': 'pay_rent',
  'collect-rent': 'collect_rent',
  'auction-enter': 'enter_auction',
  'auction-win': 'win_auction',
  'auction-lose': 'lose_auction',
  'jail-in': 'enter_jail',
  'jail-out': 'exit_jail',
  bankruptcy: 'bankruptcy',
  victory: 'win_game',
  tax: 'taxes',
  reward: 'bonus',
  build: 'build',
  insufficient: 'insufficient_funds',
  'owned-other': 'others_property',
  'card-draw': 'draw_card',
  salary: 'salary',
  doubles: 'doubles',
  installment: 'pay_installment',
  'sell-to-bank': 'sell_to_bank',
};

/** أحداث راجل المزاد */
const AUCTION_EVENTS = {
  'auction-start': 'auction_start',
  'lot-announce': 'announce_property',
  'open-bid': 'open_bidding',
  'raise-bid': 'raise_price',
  'no-bids': 'no_bidders',
  'going-once': 'first_call',
  'going-twice': 'second_call',
  sold: 'sold',
  'passed-in': 'unsold',
  'round-start': 'round_start',
};

/** أماكن مصر: رقم الخانة ← اسم ملفهم */
const EG_PLACES = {
  1: 'cairo', 2: 'giza', 4: 'alexandria', 6: 'suez', 7: 'portsaid', 8: 'ismailia',
  9: 'redsea', 11: 'sharqia', 12: 'qalyubia', 14: 'gharbia', 15: 'dakahlia',
  16: 'menoufia', 18: 'fayoum', 19: 'minya', 21: 'benisuef', 23: 'asyut',
  25: 'luxor', 26: 'sohag', 28: 'pyramids', 29: 'cairo_tower', 31: 'damietta',
  32: 'aswan', 33: 'kafrelsheikh',
};

/** الأنواع العامة (district عندهم = region عندنا) */
const GEN_TYPES = { governorate: 'governorate', city: 'city', region: 'district', landmark: 'landmark', default: 'default' };

/* ---------------- أدوات ---------------- */
const kebab = (s) => s.replace(/_/g, '-');
const variantSuffix = (n) => (n === 1 ? '' : `-${n}`);
const readList = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.mp3')) : []);

let copied = 0;
let skipped = [];
const indexPath = path.join(OUT, 'characters/voice-index.json');
const index = { version: 2, generatedAt: new Date().toISOString(), note: 'يتولّد بـ node scripts/import-voice-pack.mjs', clips: {}, auction: [], places: {} };

function placeFile(fromFile, toFile) {
  if (DRY) { copied++; return; }
  fs.mkdirSync(path.dirname(toFile), { recursive: true });
  fs.copyFileSync(fromFile, toFile);
  copied++;
}

/* ---------------- الشخصيات ---------------- */
for (const c of CHARS) {
  const dir = path.join(SRC, c);
  const files = readList(dir);
  if (!files.length) { skipped.push(`${c}: لا ملفات في ${dir}`); continue; }
  const byBase = new Map();
  for (const f of files) {
    const m = f.match(/^(.+)_([123])\.mp3$/i);
    if (!m) { skipped.push(`${c}/${f}: اسم غير متوافق`); continue; }
    const [, base, n] = m;
    if (!byBase.has(base)) byBase.set(base, []);
    byBase.get(base).push(Number(n));
  }
  /** اسم ملفهم ← مفتاحنا */
  const keyOf = new Map(Object.entries(CHAR_EVENTS).map(([k, v]) => [v, k]));
  const list = [];
  for (const [base, variants] of byBase) {
    const key = keyOf.get(base);
    if (!key) { skipped.push(`${c}/${base}: حدث غير معروف`); continue; }
    for (const n of variants.sort()) {
      const name = `${key}${variantSuffix(n)}`;
      placeFile(path.join(dir, `${base}_${n}.mp3`), path.join(OUT, 'characters', c, `${name}.mp3`));
      list.push(name);
    }
  }
  index.clips[c] = list;
  console.log(`  ${c}: ${list.length} ملف`);
}

/* ---------------- المزاد ---------------- */
{
  const dir = path.join(SRC, 'orus');
  const files = readList(dir);
  const keyOf = new Map(Object.entries(AUCTION_EVENTS).map(([k, v]) => [v, k]));
  const list = [];
  const seen = new Set();
  for (const f of files) {
    const m = f.match(/^(.+)_([123])\.mp3$/i);
    if (!m) { skipped.push(`orus/${f}: اسم غير متوافق`); continue; }
    const [, base, n] = m;
    const key = keyOf.get(base);
    if (!key) { skipped.push(`orus/${base}: حدث غير معروف`); continue; }
    const name = `${key}${variantSuffix(Number(n))}`;
    if (seen.has(name)) continue;
    seen.add(name);
    placeFile(path.join(dir, f), path.join(OUT, 'auctioneer', `${name}.mp3`));
    list.push(name);
  }
  index.auction = list;
  console.log(`  orus: ${list.length} ملف`);
}

/* ---------------- الأماكن ---------------- */
{
  const dir = path.join(SRC, 'zephyr');
  const files = readList(dir);
  const eg = [];
  const generic = [];
  const egSeen = new Set();
  const genSeen = new Set();

  for (const f of files) {
    const m = f.match(/^(.+)_([12])\.mp3$/i);
    if (!m) { skipped.push(`zephyr/${f}: اسم غير متوافق`); continue; }
    const [, base, n] = m;
    const suf = variantSuffix(Number(n));

    if (base.startsWith('place_')) {
      const slug = base.slice(6);
      const tile = Object.keys(EG_PLACES).find((t) => EG_PLACES[t] === slug);
      if (!tile) { skipped.push(`zephyr/${base}: مكان غير معروف`); continue; }
      const name = `${tile}${suf}`;
      if (egSeen.has(name)) continue;
      egSeen.add(name);
      placeFile(path.join(dir, f), path.join(OUT, 'places', 'eg', `${name}.mp3`));
      eg.push(name);
    } else if (base.startsWith('general_')) {
      const type = base.slice(8);
      const mapped = Object.keys(GEN_TYPES).find((k) => GEN_TYPES[k] === type);
      if (!mapped) { skipped.push(`zephyr/${base}: نوع غير معروف`); continue; }
      const name = `${mapped}${suf}`;
      if (genSeen.has(name)) continue;
      genSeen.add(name);
      placeFile(path.join(dir, f), path.join(OUT, 'places', 'default', `${name}.mp3`));
      generic.push(name);
    } else {
      skipped.push(`zephyr/${base}: بادئة غير معروفة`);
    }
  }
  index.places.eg = eg.sort((a, b) => parseInt(a, 10) - parseInt(b, 10) || a.localeCompare(b));
  index.places.default = generic.sort();
  console.log(`  zephyr: مصر ${eg.length} · عام ${generic.length}`);
}

/* ---------------- الفهرس ---------------- */
if (!DRY) {
  fs.mkdirSync(path.dirname(indexPath), { recursive: true });
  fs.writeFileSync(indexPath, JSON.stringify(index, null, 2) + '\n');
}

const total = Object.values(index.clips).reduce((n, l) => n + l.length, 0) + index.auction.length + Object.values(index.places).reduce((n, l) => n + l.length, 0);
console.log(`\n== الإجمالي: ${copied} ملف منسوخ · الفهرس: ${total} مدخل · متجاهَل: ${skipped.length}`);
if (skipped.length) for (const s of skipped.slice(0, 15)) console.log('   ⚠️ ' + s);
process.exit(skipped.length && copied === 0 ? 1 : 0);
