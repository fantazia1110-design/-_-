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
// pick 4 players so all four 3D avatars show
await pg.evaluate(() => { [...document.querySelectorAll('button')].find(e=>/ابدأ بـ/.test(e.textContent))?.click(); });
await new Promise(r=>setTimeout(r,400));
await pg.evaluate(() => {
  const btns = [...document.querySelectorAll('button')];
  const four = btns.find(e=>/^4$/.test(e.textContent.trim()) || /٤/.test(e.textContent));
  if (four) four.click();
});
await new Promise(r=>setTimeout(r,300));
await pg.evaluate(() => { [...document.querySelectorAll('button')].find(e=>/ابدأ المباراة/.test(e.textContent))?.click(); });
await new Promise(r=>setTimeout(r,1800));
await pg.screenshot({ path: '/tmp/chars-board.png' });
// force the auction dialog open with the dallal
console.log('auction:', await pg.evaluate(() => {
  const e = window.__eng; if (!e) return 'no eng';
  e.runAuction(1, 0); return 'ok';
}));
await new Promise(r=>setTimeout(r,1200));
await pg.screenshot({ path: '/tmp/chars-auction.png' });
await B.close();
console.log('done');
