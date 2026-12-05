import puppeteer from 'puppeteer-core';
const B = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox','--disable-gpu','--window-size=844,390'] });
const pg = await B.newPage();
await pg.setViewport({ width: 844, height: 390 });
const clickRe = async (re) => pg.evaluate((re) => {
  const el = [...document.querySelectorAll('button')].find((e) => new RegExp(re).test(e.textContent) && !e.disabled);
  if (!el) return false; el.click(); return true;
}, re);
await pg.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle0', timeout: 30000 });
await new Promise(r=>setTimeout(r,700));
await clickRe('ابدأ اللعب'); await new Promise(r=>setTimeout(r,400));
await clickRe('لاعبين على نفس الجهاز'); await new Promise(r=>setTimeout(r,400));
await clickRe('ابدأ بـ'); await new Promise(r=>setTimeout(r,400));
await clickRe('ابدأ المباراة'); await new Promise(r=>setTimeout(r,1800));
console.log('legend:', await pg.evaluate(() => {
  const e = window.__eng, L = window.__legends;
  const c = L[0];
  e.s.card = { card: c, id: e.uid++ };
  e.emit();
  return c.title;
}));
await new Promise(r=>setTimeout(r,2600));
await pg.screenshot({ path: '/tmp/legend-new.png' });
await B.close();
