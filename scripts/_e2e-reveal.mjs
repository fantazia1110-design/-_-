import puppeteer from 'puppeteer-core';
const B = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox','--disable-gpu','--window-size=844,390'] });
const pg = await B.newPage();
await pg.setViewport({ width: 844, height: 390 });
const clickText = async (t) => pg.evaluate((t) => {
  const el = [...document.querySelectorAll('button')].find((e) => e.textContent.includes(t) && !e.disabled);
  if (!el) return false; el.click(); return true;
}, t);
await pg.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle0', timeout: 30000 });
await new Promise(r=>setTimeout(r,700));
await clickText('ابدأ اللعب'); await new Promise(r=>setTimeout(r,500));
await clickText('لاعبين على نفس الجهاز'); await new Promise(r=>setTimeout(r,500));
await pg.evaluate(() => { [...document.querySelectorAll('button')].find(e=>/ابدأ بـ/.test(e.textContent))?.click(); });
await new Promise(r=>setTimeout(r,400));
await pg.evaluate(() => { [...document.querySelectorAll('button')].find(e=>/ابدأ المباراة/.test(e.textContent))?.click(); });
await new Promise(r=>setTimeout(r,1800));
const showCat = async (cat, shot) => {
  console.log(cat, await pg.evaluate((cat) => {
    const e = window.__eng; if (!e) return 'no eng';
    let c, tries = 0;
    do { c = e.drawNormalCard('chance'); tries++; } while (c.cat !== cat && tries < 300);
    if (c.cat !== cat) return 'cat not found';
    e.s.card = { card: c, id: 9000 + tries }; e.s.phase = 'card'; e.emit();
    return c.id + ' ' + c.title;
  }, cat));
  await new Promise(r=>setTimeout(r,3450));
  await pg.screenshot({ path: shot });
};
await showCat('money', '/tmp/rev-money.png');
await showCat('bills', '/tmp/rev-bills.png');
await showCat('move', '/tmp/rev-move.png');
// legend art + tilt: hover the card center-right
console.log('legend', await pg.evaluate(() => {
  const e = window.__eng;
  const cards = e.drawLegendId ? null : null;
  // force L1 legend card
  const L = (window.__eng.s, null);
  e.s.card = { card: { id: 'L1', deck: 'legend', group: 'wealth', icon: '👑', title: 'انقلاب الثروة', text: 'تاخد 12% من كاش أغنى منافس ليك.', fx: { t: 'richTax', pct: 12 } }, id: 9501 };
  e.s.phase = 'card'; e.emit();
  return 'L1 set';
}));
await new Promise(r=>setTimeout(r,1900));
// hover to trigger tilt + shine
const card = await pg.evaluate(() => {
  const img = [...document.querySelectorAll('img')].find((i) => i.src.includes('L1.webp'));
  if (!img) return null;
  const r = img.getBoundingClientRect();
  return { x: r.x + r.width * 0.75, y: r.y + r.height * 0.3 };
});
if (card) { await pg.mouse.move(card.x, card.y); await new Promise(r=>setTimeout(r,500)); }
await pg.screenshot({ path: '/tmp/rev-legend.png' });
await B.close();
console.log('done');
