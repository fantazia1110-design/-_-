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
  await new Promise(r=>setTimeout(r,3800));
  const info = await pg.evaluate((cat) => {
    const els = [...document.querySelectorAll('div,span')];
    return {
      revAnim: els.some(d => d.style.animation.includes('rev-'+cat)),
      coins: els.filter(d => d.style.animation.includes('coin-pop')).length,
      hearts: els.filter(d => d.style.animation.includes('heart-rise')).length,
    };
  }, cat);
  console.log(cat, JSON.stringify(info));
  await pg.screenshot({ path: shot });
};
await showCat('money', '/tmp/fin-money.png');
await showCat('family', '/tmp/fin-family.png');
await showCat('health', '/tmp/fin-health.png');
await B.close();
console.log('done');
