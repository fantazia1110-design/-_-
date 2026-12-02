import puppeteer from 'puppeteer-core';
const B = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox','--disable-gpu','--window-size=844,390','--autoplay-policy=no-user-gesture-required'] });
const pg = await B.newPage();
await pg.setViewport({ width: 844, height: 390 });
const sleep = (ms) => new Promise(r=>setTimeout(r,ms));
const clickText = async (t) => pg.evaluate((t) => {
  const el = [...document.querySelectorAll('button')].find((e) => e.textContent.includes(t) && !e.disabled);
  if (!el) return false; el.click(); return true;
}, t);
await pg.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle0', timeout: 30000 });
await sleep(700);
await clickText('ابدأ اللعب'); await sleep(500);
await clickText('لاعبين على نفس الجهاز'); await sleep(500);
await pg.evaluate(() => { [...document.querySelectorAll('button')].find(e=>/ابدأ بـ/.test(e.textContent))?.click(); });
await sleep(400);
await pg.evaluate(() => { [...document.querySelectorAll('button')].find(e=>/ابدأ المباراة/.test(e.textContent))?.click(); });
await sleep(1800);

// بطاقة أسطورية من الكومة مباشرة: نجهّز الكومة ونستدعي drawCard للاعب 0 (بشري)
const drawLegend = async (id) => pg.evaluate(async (id) => {
  const e = window.__eng;
  e.s.legendBag = [id];
  const oldRand = Math.random; Math.random = () => 0.01;
  const p = e.drawCard(0, 'chance', 0);
  Math.random = oldRand;
  window.__drawp = p;
  return true;
}, id);
const closeCard = async () => {
  for (let i = 0; i < 16; i++) {
    const ok = await pg.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find(e => /تمام ✔/.test(e.textContent) && !e.disabled);
      if (b) { b.click(); return 'clicked'; }
      return null;
    });
    if (ok) return 'button';
    await sleep(700);
  }
  await pg.evaluate(() => window.__eng.closeCard());
  return 'forced';
};
const st = () => pg.evaluate(() => {
  const e = window.__eng;
  return { targeting: e.s.targeting, frozen: e.s.players.map(p=>p.frozen??0), seize: e.s.players.map(p=>p.seizeTo??null), money: e.s.players.map(p=>p.money), phase: e.s.phase };
});
const clickTarget = async (idx) => pg.evaluate((idx) => {
  const b = [...document.querySelectorAll('button')].find(e => (e.title||'').includes('كهدف للكارت') && e.textContent.includes(window.__eng.s.players[idx].name));
  if (!b) return false; b.click(); return true;
}, idx);

// --- L6 تجميد الثروة ---
await drawLegend('L6'); await sleep(1200);
console.log('L6 dialog phase:', JSON.stringify((await st()).phase));
console.log('L6 close:', await closeCard()); await sleep(800);
let s1 = await st();
console.log('L6 targeting:', JSON.stringify(s1.targeting));
await pg.screenshot({ path: '/tmp/leg43-targeting.png' });
console.log('L6 pick p1:', await clickTarget(1)); await sleep(2200);
s1 = await st();
console.log('L6 frozen after pick:', JSON.stringify(s1.frozen), 'targeting:', JSON.stringify(s1.targeting));

// --- التجميد يمنع الشراء: نوقّع اللاعب 1 على عقار فاضي ---
const buyBlock = await pg.evaluate(async () => {
  const e = window.__eng;
  const free = e.board.find((t) => t.kind === 'prop' && e.s.props[t.i]?.owner === null);
  if (!free) return 'no-free-tile';
  await e.landProp(1, free);
  return { owner: e.s.props[free.i].owner, popup: e.s.popup?.type ?? null };
});
console.log('L6 frozen buy attempt:', JSON.stringify(buyBlock));
// --- التجميد يمنع البناء ---
const buildBlock = await pg.evaluate(() => {
  const e = window.__eng;
  const free = e.board.find((t) => t.kind === 'prop' && e.s.props[t.i]?.owner === null);
  e.s.props[free.i] = { owner: 1, level: 0, debt: null };
  // خلّي المجموعة كلها للاعب 1 عشان canBuild تعدي لو التجميد مش شغال
  const grp = free.group ? e.groupTiles(free.group) : [free];
  grp.forEach((g) => { e.s.props[g.i] = { owner: 1, level: 0, debt: null }; });
  e.s.players[1].money = 999999;
  return e.doBuild(1, free.i);
});
console.log('L6 frozen build attempt (expect false):', buildBlock);

// --- L4 الملك الجديد: تبادل الكاش ---
await pg.evaluate(() => { const e = window.__eng; e.s.players[0].money = 5000; e.s.players[1].money = 2000; e.s.players[1].frozen = 0; e.emit(); });
await drawLegend('L4'); await sleep(1200);
console.log('L4 close:', await closeCard()); await sleep(800);
console.log('L4 pick p1:', await clickTarget(1)); await sleep(2200);
s1 = await st();
console.log('L4 money after swap (expect 2000/5000):', JSON.stringify(s1.money));

// --- L7 مصادرة الأرباح ---
await drawLegend('L7'); await sleep(1200);
console.log('L7 close:', await closeCard()); await sleep(800);
console.log('L7 pick p1:', await clickTarget(1)); await sleep(2200);
s1 = await st();
console.log('L7 seizeTo on p1 (expect to:0,left:1):', JSON.stringify(s1.seize));
await pg.screenshot({ path: '/tmp/leg43-after.png' });

// --- L10 محكمة الطوارئ ---
const before = (await st()).money[1];
await drawLegend('L10'); await sleep(1200);
console.log('L10 close:', await closeCard()); await sleep(800);
console.log('L10 pick p1:', await clickTarget(1)); await sleep(2200);
s1 = await st();
console.log('L10 fine paid (expect ~6% of', before, '):', before - s1.money[1]);

// --- L20 قعدة الباشا (بدون هدف) ---
await drawLegend('L20'); await sleep(1200);
const m0 = (await st()).money[0];
console.log('L20 close:', await closeCard()); await sleep(2500);
s1 = await st();
console.log('L20 bonus gained:', s1.money[0] - m0, '(expect 2 salaries)');
await pg.screenshot({ path: '/tmp/leg43-final.png' });
await B.close();
console.log('done');
