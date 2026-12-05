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
const drawLegend = async (id) => pg.evaluate(async (id) => {
  const e = window.__eng;
  e.s.legendBag = [id];
  const r = Math.random; Math.random = () => 0.01;
  window.__drawp = e.drawCard(0, 'chance', 0);
  Math.random = r;
  return true;
}, id);
const closeCard = async () => {
  for (let i = 0; i < 16; i++) {
    const ok = await pg.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find(e => /تمام ✔/.test(e.textContent) && !e.disabled);
      if (b) { b.click(); return true; } return null;
    });
    if (ok) return 'button';
    await sleep(700);
  }
  await pg.evaluate(() => window.__eng.closeCard());
  return 'forced';
};
const clickTarget = async (idx) => pg.evaluate((idx) => {
  const b = [...document.querySelectorAll('button')].find(e => (e.title||'').includes('كهدف للكارت') && e.textContent.includes(window.__eng.s.players[idx].name));
  if (!b) return false; b.click(); return true;
}, idx);
const st = () => pg.evaluate(() => {
  const e = window.__eng;
  return { targeting: e.s.targeting, court: e.s.players.map(p=>p.court??null), money: e.s.players.map(p=>p.money), pos: e.s.players.map(p=>p.pos), inJail: e.s.players.map(p=>p.inJail), skip: e.s.players.map(p=>p.skip) };
});
await pg.evaluate(() => { const e=window.__eng; e.s.players[0].money=4000000; e.s.players[1].money=3000000; e.emit(); });

// --- L8 الورقة السوداء ---
await drawLegend('L8'); await sleep(1200);
console.log('L8 close:', await closeCard()); await sleep(800);
console.log('L8 pick p1:', await clickTarget(1)); await sleep(2200);
let s = await st();
console.log('L8 court on p1 (expect creditor 0, amount ~4% net, left 3):', JSON.stringify(s.court));

// --- L9 تحدي الملوك ---
await pg.evaluate(() => { window.__eng.s.players[1].court = undefined; });
await drawLegend('L9'); await sleep(1200);
console.log('L9 close:', await closeCard()); await sleep(800);
const mBefore = (await st()).money.slice();
console.log('L9 pick p1:', await clickTarget(1));
console.log('L9 duel running (dice rolls)...'); await sleep(12000);
s = await st();
const d0 = s.money[0]-mBefore[0], d1 = s.money[1]-mBefore[1];
console.log('L9 money delta:', d0, d1, '(one positive = 2% net loser, sum 0) targeting:', JSON.stringify(s.targeting));

// --- L18 انتقال إجباري: منافس ثم خانة السجن ---
await drawLegend('L18'); await sleep(1200);
console.log('L18 close:', await closeCard()); await sleep(800);
console.log('L18 pick p1:', await clickTarget(1)); await sleep(1200);
s = await st();
console.log('L18 tile targeting (expect kind tile):', JSON.stringify(s.targeting));
await pg.screenshot({ path: '/tmp/leg44-tiletarget.png' });
const jailI = await pg.evaluate(() => window.__eng.board.find(t=>t.kind==='jail').i);
const clickedTile = await pg.evaluate((jailI) => {
  const e = window.__eng;
  // اضغط على خانة السجن عبر واجهة اللوحة
  const r = e.pickTile(jailI);
  return r;
}, jailI);
console.log('L18 pick jail tile:', clickedTile);
await sleep(9000);
s = await st();
console.log('L18 p1 pos/skip (expect 27/1):', s.pos[1], s.skip[1]);
await pg.screenshot({ path: '/tmp/leg44-jailed.png' });
await B.close();
console.log('done');
