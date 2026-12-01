#!/usr/bin/env node
/* =========================================================================
   اختبار مدير الأصوات (طابور + أولويات + منع التكرار) — بلا متصفح حقيقي
   -------------------------------------------------------------------------
   يستبدل Audio/window/fetch بأجسام وهمية، ويشغّل نفس الكود المستخدم في اللعبة.
       node scripts/voice-manager-test.mjs
   ========================================================================= */
import { build } from 'esbuild';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'voice-mgr-'));
const out = path.join(tmp, 'voice.mjs');
await build({
  entryPoints: [path.join(ROOT, 'src/game/voice.ts')],
  bundle: true, format: 'esm', platform: 'neutral', outfile: out, logLevel: 'silent',
});

/* ------------------------------ بيئة وهمية ------------------------------ */
class FakeAudio {
  static instances = [];
  constructor(src) {
    this.src = src;
    this.paused = true;
    this.ended = false;
    this.volume = 1;
    this.preload = '';
    FakeAudio.instances.push(this);
  }
  play() { this.paused = false; this.ended = false; this.started = true; return Promise.resolve(); }
  pause() { this.paused = true; }
  /** إنهاء التشغيل كأن الملف خلص */
  finish() { this.paused = true; this.ended = true; if (this.onended) this.onended(); }
  fail() { this.paused = true; this.ended = true; if (this.onerror) this.onerror(); }
}
globalThis.Audio = FakeAudio;
globalThis.window = { localStorage: { getItem: () => null, setItem: () => {} } };
globalThis.document = { baseURI: 'http://localhost:7000/' };

const INDEX = {
  version: 2,
  clips: {
    youssef: ['dice-roll', 'pay-rent', 'victory', 'turn-start'],
    layla: ['pay-rent'],
    karim: ['collect-rent'],
    mona: ['buy'],
  },
  auction: ['auction-start', 'lot-announce', 'open-bid', 'raise-bid', 'sold', 'no-bids', 'passed-in', 'going-once', 'going-twice'],
  places: { eg: ['1', 'default'], sa: ['default'] },
};
globalThis.fetch = async () => ({ ok: true, json: async () => INDEX });

const { voice } = await import(pathToFileURL(out).href);

let pass = 0;
const fails = [];
const ok = (name, cond, detail) => {
  if (cond) { pass++; console.log(`✅ ${name}`); }
  else { fails.push(name); console.log(`❌ ${name}`, JSON.stringify(detail ?? null)); }
};
const playing = () => FakeAudio.instances.filter((a) => a.started && !a.ended && !a.paused);
const cur = () => (playing()[0]?.src ?? '');

await voice.loadIndex();
const lib = voice.libraryState();

/* 1) تحميل الفهرس */
ok('1. تحميل الفهرس v2', lib.state === 'ready' && lib.count === 19 && lib.auction === 9 && lib.places === 3, lib);

/* 2) تشغيل مباشر */
const a1 = voice.play('layla', 'pay-rent');
ok('2. دفع الإيجار يبدأ فورًا', a1 === true && cur().includes('layla/pay-rent'), { cur: cur(), q: voice.queueLength() });

/* 3) استلام الإيجار يدخل الطابور ولا يقطع الدافع */
const a2 = voice.play('karim', 'collect-rent');
ok('3. استلام الإيجار في الطابور (لا قطع)', a2 === true && cur().includes('layla/pay-rent') && voice.queueLength() === 1, { cur: cur(), q: voice.queueLength() });

/* 4) بعد انتهاء الأول يبدأ الثاني تلقائيًا */
playing()[0].finish();
ok('4. تسلسل الطابور بعد الانتهاء', cur().includes('karim/collect-rent') && voice.queueLength() === 0, { cur: cur(), q: voice.queueLength() });

/* 5) إعادة رسم React: نفس الحدث 5 مرات لا يشغّل إلا واحدًا */
playing()[0].finish();
let accepted = 0;
for (let i = 0; i < 5; i++) if (voice.play('youssef', 'dice-roll')) accepted++;
const diceInstances = FakeAudio.instances.filter((a) => a.src.includes('youssef/dice-roll')).length;
ok('5. منع تكرار إعادة الرسم', accepted === 1 && diceInstances === 1, { accepted, diceInstances });

/* 6) تعليق المكان لا يقطع صوتًا أهم */
voice.stop();
voice.play('youssef', 'victory');           // critical
const place = voice.playPlace('eg', 1);
ok('6. المكان لا يقطع الصوت الشغال (بيستنى دوره)', place === true && voice.queueLength() === 1 && cur().includes('victory'), { place, cur: cur() });

/* 7) المكان يعمل عندما لا يوجد صوت */
voice.stop();
const place2 = voice.playPlace('eg', 1);
ok('7. المكان يعمل في الهدوء', place2 === true && cur().includes('places/eg/1.mp3'), { place2, cur: cur() });

/* 8) بديل المكان داخل الدولة */
voice.stop();
voice.playPlace('sa', 9);
ok('8. بديل المكان داخل الدولة', cur().includes('places/sa/default.mp3'), { cur: cur() });

/* 9) لا شيء عند غياب التعليق */
voice.stop();
const none = voice.playPlace('ma', 3);
ok('9. صمت عند عدم وجود ملف', none === false && cur() === '', { none, cur: cur() });

/* 10) راجل المزاد مستقل ولا يقطع نفسه */
voice.stop();
const au1 = voice.playAuction('auction-start');
const au2 = voice.playAuction('lot-announce');
ok('10. تسلسل راجل المزاد', au1 === true && au2 === true && cur().includes('auctioneer/auction-start.mp3') && voice.queueLength() === 1,
  { cur: cur(), q: voice.queueLength() });

/* 11) الأولوية العالية تقطع المنخفضة */
voice.stop();
voice.playPlace('sa', 1);                    // 20 → places/sa/default.wav
const lowCur = cur();
const high = voice.play('youssef', 'pay-rent'); // 60
ok('11. الأعلى أولوية ما يقطعش الشغال: بيتقال بعده بالترتيب', high === true && lowCur.includes('places/sa/default.mp3') && cur().includes('places/sa/default.mp3') && voice.queueLength() === 1, { lowCur, cur: cur(), q: voice.queueLength() });

/* 12) الكتم يوقف كل شيء */
voice.stop();
voice.setMuted(true);
const mutedPlay = voice.play('youssef', 'dice-roll');
const mutedAuction = voice.playAuction('sold');
ok('12. الكتم يمنع التشغيل', mutedPlay === false && mutedAuction === false && cur() === '', { mutedPlay, mutedAuction });
voice.setMuted(false);

/* 13) الملف التالف لا يعلّق اللعب ويُسحب من الفهرس */
voice.stop();
voice.play('mona', 'buy');
const broken = playing()[0];
broken.fail();
const afterBroken = voice.has('mona', 'buy');
ok('13. ملف تالف لا يعطّل النظام', afterBroken === false && cur() === '', { afterBroken, cur: cur() });

/* 14) مستوى الصوت يُطبَّق على العنصر الحالي */
voice.stop();
voice.setVolume(0.35);
voice.play('youssef', 'turn-start');
ok('14. مستوى الصوت مطبَّق', Math.abs((playing()[0]?.volume ?? 0) - 0.35) < 1e-6, { v: playing()[0]?.volume });
voice.setVolume(0.9);

/* 15) سيناريو مختلط: نرد + مكان + كارت + مزاد + معاينة: ملف واحد بس شغال في أي لحظة */
voice.stop();
voice.setVolume(0.9);
FakeAudio.instances.length = 0;
let maxConc = 0; const order = [];
const conc = () => FakeAudio.instances.filter((a) => a.started && !a.paused && !a.ended).length;
const t0 = Date.now();
voice.play('youssef', 'victory'); maxConc = Math.max(maxConc, conc());
voice.playPlace('sa', 3); maxConc = Math.max(maxConc, conc());
voice.play('youssef', 'pay-rent'); maxConc = Math.max(maxConc, conc());
voice.playAuction('sold'); maxConc = Math.max(maxConc, conc());
voice.play('karim', 'collect-rent'); maxConc = Math.max(maxConc, conc());
for (let i = 0; i < 12 && conc(); i++) { const a = FakeAudio.instances.find((x) => x.started && !x.paused && !x.ended); order.push(a.src.split('/').slice(-2).join('/')); a.finish(); maxConc = Math.max(maxConc, conc()); }
ok('15. صوت واحد بس في اللحظة ومفيش ضياع', maxConc === 1 && order.length >= 3 && voice.queueLength() === 0, { maxConc, order });

/* 16) المزاد اتقفل في النص: لا طابور ولا صوت مزاد يفضل (الجملة الشغالة بتكمّل بس) */
voice.stop(); FakeAudio.instances.length = 0;
await new Promise((r) => setTimeout(r, 1300));
voice.playAuction('open-bid'); voice.playAuction('raise-bid'); voice.playAuction('going-once'); voice.playAuction('going-twice');
const qBefore = voice.queueLength();
voice.endAuctionVoices(false);
const stillPlaying = conc();
ok('16. قفل المزاد بيفضّي طابور المزاد ومبيقطعش الشغال', qBefore >= 2 && voice.queueLength() === 0 && stillPlaying === 1, { qBefore, q: voice.queueLength(), stillPlaying });
FakeAudio.instances.find((x) => x.started && !x.paused && !x.ended)?.finish();
ok('16b. بعد ما الجملة تخلص مفيش حاجة تشتغل', conc() === 0 && voice.queueLength() === 0, { c: conc() });

/* 17) إيقاف مؤقت: السطر يقف مكانه، مفيش حاجة تبدأ، والاستئناف يكمّل نفس السطر */
voice.stop(); FakeAudio.instances.length = 0;
await new Promise((r) => setTimeout(r, 1300));
voice.playAuction('going-once'); voice.playAuction('going-twice');
const cur0 = FakeAudio.instances.find((x) => x.started && !x.paused && !x.ended);
voice.pause();
voice.playAuction('raise-bid');
ok('17. الإيقاف المؤقت بيوقف السطر مكانه ومفيش بداية جديدة', cur0 && cur0.paused && !cur0.ended && conc() === 0 && FakeAudio.instances.length === 1, { n: FakeAudio.instances.length });
voice.resume();
ok('17b. الاستئناف بيكمّل نفس الملف', cur0.paused === false && conc() === 1 && FakeAudio.instances.length === 1, { n: FakeAudio.instances.length });
voice.stop();

fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\nvoice-manager-test — ${pass}/${pass + fails.length} ناجح`);
process.exit(fails.length ? 1 : 0);
