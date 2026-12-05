import puppeteer from 'puppeteer-core';
const B = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox','--disable-gpu','--window-size=430,860'] });
const pg = await B.newPage();
await pg.setViewport({ width: 430, height: 860 });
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
// seed: player 0 owns 3 tiles (levels 1,3,5), player 1 owns 2 (levels 2,4)
const seeded = await pg.evaluate(() => {
  const e = window.__eng;
  const props = e.s.props;
  const propTiles = e.board.filter(t => t.kind === 'prop').map(t => t.i);
  const give = (i, owner, level) => { props[i].owner = owner; props[i].level = level; };
  give(propTiles[0], 0, 1); give(propTiles[1], 0, 3); give(propTiles[2], 0, 5);
  give(propTiles[4], 1, 2); give(propTiles[5], 1, 4);
  e.emit();
  return propTiles.slice(0, 6).join(',');
});
console.log('seeded', seeded);
await new Promise(r=>setTimeout(r,900));
await pg.screenshot({ path: '/tmp/focus-before.png' });
// click second standings row (player 1, a bot) -> focus mode
const clicked = await pg.evaluate(() => {
  const rows = [...document.querySelectorAll('button')].filter(b => /الثروة/.test(b.textContent) && /كاش/.test(b.textContent) && /بلد/.test(b.textContent));
  if (rows.length < 2) return 'rows=' + rows.length;
  rows[1].click();
  return 'clicked row2 of ' + rows.length;
});
console.log(clicked);
await new Promise(r=>setTimeout(r,700));
await pg.screenshot({ path: '/tmp/focus-after.png' });
// verify focus chip + dimming applied
const state = await pg.evaluate(() => {
  const chip = [...document.querySelectorAll('button')].find(b => /بلاد /.test(b.textContent));
  const tiles = [...document.querySelectorAll('button.a-tile')];
  const dimmed = tiles.filter(t => t.style.opacity === '0.32').length;
  const lit = tiles.filter(t => (t.style.boxShadow || '').includes('0 0 30px')).length;
  return { chip: !!chip, dimmed, lit, total: tiles.length };
});
console.log('focus state', JSON.stringify(state));
await B.close();
console.log('done');
