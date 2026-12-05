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

// جهّز عقار مملوك للاعب 1 قابل للتداول
const tile = await pg.evaluate(() => {
  const e = window.__eng;
  const k = e.board.find((t) => t.kind === 'prop' && e.s.props[t.i]?.owner === null).i;
  e.s.props[k] = { owner: 1, level: 0, debt: null };
  e.s.players[0].money = 50000000; e.emit();
  return k;
});
console.log('victim prop tile:', tile);

// --- L13 مفتاح الاستحواذ: عرض بالسعر الأساسي + المالك (بشري) يقبل ---
await drawLegend('L13'); await sleep(1200);
console.log('L13 close:', await closeCard()); await sleep(800);
console.log('L13 pick p1:', await clickTarget(1)); await sleep(1200);
console.log('L13 tile mode:', await pg.evaluate(() => JSON.stringify(window.__eng.s.targeting)));
await pg.screenshot({ path: '/tmp/leg45-props.png' });
console.log('L13 pick tile:', await pg.evaluate((k) => window.__eng.pickTile(k), tile));
await sleep(1500);
// نافذة قبول/رفض عند المالك
await pg.screenshot({ path: '/tmp/leg45-offer.png' });
const accepted = await pg.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find(e => /اقبل|موافق|أوافق/.test(e.textContent) && !e.disabled);
  if (b) { b.click(); return b.textContent.trim().slice(0,20); } return null;
});
console.log('L13 owner clicked:', accepted);
await sleep(2500);
let r = await pg.evaluate((k) => { const e = window.__eng; return { owner: e.s.props[k].owner, m0: e.s.players[0].money, m1: e.s.players[1].money, price: e.board[k].price }; }, tile);
console.log('L13 after accept (expect owner 0, cash moved by price):', JSON.stringify(r));

await B.close(); process.exit(0);
await pg.evaluate((k) => { const e = window.__eng; e.s.props[k] = { owner: 1, level: 0, debt: null }; e.emit(); }, tile);

// --- L12 مزاد إجباري: مفيش بشري هيزايد → لا بيع → المالك يحتفظ ---
await drawLegend('L12'); await sleep(1200);
console.log('L12 close:', await closeCard()); await sleep(800);
console.log('L12 pick p1:', await clickTarget(1)); await sleep(1200);
console.log('L12 pick tile:', await pg.evaluate((k) => window.__eng.pickTile(k), tile));
await sleep(3000);
console.log('L12 auction live:', await pg.evaluate(() => window.__eng.s.auction?.status ?? 'none'));
await pg.screenshot({ path: '/tmp/leg45-auction.png' });
// استنى المزاد يقفل من غير مزايدات (15 ثانية + عرض النتيجة)
await sleep(16000);
r = await pg.evaluate((k) => { const e = window.__eng; return { owner: e.s.props[k].owner, msg: e.s.auction?.message ?? 'closed' }; }, tile);
console.log('L12 after nosale (expect owner 1):', JSON.stringify(r));
await B.close();
console.log('done');
