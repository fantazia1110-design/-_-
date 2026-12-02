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
await new Promise(r=>setTimeout(r,500));
await pg.evaluate(() => { [...document.querySelectorAll('button')].find(e=>/ابدأ المباراة/.test(e.textContent))?.click(); });
await new Promise(r=>setTimeout(r,1500));
// seed ownership via engine hook
const seeded = await pg.evaluate(() => {
  const e = window.__eng; if (!e) return 'no eng';
  const props = Object.keys(e.s.props).map(Number);
  const mine = props.slice(0, 8), theirs = props.slice(8, 15);
  mine.forEach((k) => { e.s.props[k].owner = e.s.players[0].idx; });
  theirs.forEach((k) => { e.s.props[k].owner = e.s.players[1].idx; });
  e.s.props[props[3]].level = 2; // locked (buildings) to show the lock chip
  e.emit();
  return { mine: mine.length, theirs: theirs.length };
});
console.log('seeded:', JSON.stringify(seeded));
await new Promise(r=>setTimeout(r,300));
console.log('trade-btn:', await pg.evaluate(() => {
  const el = [...document.querySelectorAll('button')].find((e) => (e.title||'').includes('تداول'));
  if (!el) return false; el.click(); return true;
}));
await new Promise(r=>setTimeout(r,700));
await pg.screenshot({ path: '/tmp/trade.png' });
// pick two chips on each side
console.log('chips:', await pg.evaluate(() => {
  const chips = [...document.querySelectorAll('button')].filter(b => b.title && /^[0-9]/.test(b.title));
  if (chips.length < 4) return 'only ' + chips.length;
  chips[0].click(); chips[1].click();
  return chips.length;
}));
await new Promise(r=>setTimeout(r,300));
await pg.screenshot({ path: '/tmp/trade-picked.png' });
await B.close();
