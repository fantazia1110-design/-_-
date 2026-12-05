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
  await pg.evaluate((cat) => {
    const e = window.__eng;
    let c, tries = 0;
    do { c = e.drawNormalCard('chance'); tries++; } while (c.cat !== cat && tries < 300);
    e.s.card = { card: c, id: 9000 + tries }; e.s.phase = 'card'; e.emit();
  }, cat);
  await new Promise(r=>setTimeout(r,4200));
  const info = await pg.evaluate((cat) => ({
    rev: !!document.querySelector('[class*="rev-'+cat+'"]'),
    coins: document.querySelectorAll('.coin-pop').length,
    hearts: document.querySelectorAll('.heart-rise').length,
  }), cat);
  console.log(cat, JSON.stringify(info));
  await pg.screenshot({ path: shot });
};
await showCat('money', '/tmp/fin-money.png');
await showCat('family', '/tmp/fin-family.png');
await pg.evaluate(() => {
  const e = window.__eng;
  e.s.card = { card: { id: 'L1', deck: 'legend', group: 'wealth', icon: '👑', title: 'انقلاب الثروة', text: 'تاخد 12% من كاش أغنى منافس ليك.', fx: { t: 'richTax', pct: 12 } }, id: 9501 };
  e.s.phase = 'card'; e.emit();
});
await new Promise(r=>setTimeout(r,1900));
const pt = await pg.evaluate(() => {
  const el = [...document.querySelectorAll('div')].find(d => d.style.transform.includes('perspective'));
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: r.x + r.width * 0.9, y: r.y + r.height * 0.15 };
});
let tilt = null;
if (pt) {
  await pg.mouse.move(pt.x, pt.y); await new Promise(r=>setTimeout(r,600));
  tilt = await pg.evaluate(() => {
    const el = [...document.querySelectorAll('div')].find(d => d.style.transform.includes('perspective'));
    return el ? el.style.transform : null;
  });
}
console.log('tilt', JSON.stringify({ found: !!pt, tilt }));
await pg.screenshot({ path: '/tmp/fin-legend.png' });
await B.close();
console.log('done');
