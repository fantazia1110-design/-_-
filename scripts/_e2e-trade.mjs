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
console.log('setup:', await pg.evaluate(() => {
  const e = window.__eng; if (!e) return 'no eng';
  // alliances on to cover the tallest layout
  e.settings.alliances = true;
  const props = e.board.filter((t) => t.kind === 'prop').map((t) => t.i);
  props.slice(0, 9).forEach((k) => { e.s.props[k].owner = 0; });
  props.slice(9, 18).forEach((k) => { e.s.props[k].owner = 1; });
  e.emit();
  return 'props set ' + props.length;
}));
await new Promise(r=>setTimeout(r,300));
console.log('trade btn:', await clickText('تداول'));
await new Promise(r=>setTimeout(r,900));
await pg.screenshot({ path: '/tmp/trade-compose.png' });
// scroll the middle down to prove the pinned buttons stay
console.log('scrolltest:', await pg.evaluate(() => {
  const dlgs = [...document.querySelectorAll('div')].filter((d) => d.className.includes('overflow-y-auto') && d.className.includes('flex-1'));
  const m = dlgs[dlgs.length-1]; if (!m) return 'no scroller';
  m.scrollTop = m.scrollHeight; return 'scrolled to ' + m.scrollTop + '/' + m.scrollHeight;
}));
await new Promise(r=>setTimeout(r,400));
await pg.screenshot({ path: '/tmp/trade-scrolled.png' });
await B.close();
console.log('done');
