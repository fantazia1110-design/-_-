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
// glitch re-verify: property window burst
await pg.evaluate(() => { [...document.querySelectorAll('button')].find(e=>e.textContent.includes('مطروح'))?.click(); });
for (let i = 0; i < 3; i++) { await pg.screenshot({ path: `/tmp/fix-prop-${i}.png` }); await new Promise(r=>setTimeout(r,60)); }
await pg.evaluate(() => { [...document.querySelectorAll('button[aria-label="إغلاق"]')].forEach(b=>b.click()); });
await new Promise(r=>setTimeout(r,500));
// reel video frames
console.log('reel:', await pg.evaluate(() => {
  const e = window.__eng, C = window.__cards;
  const c = C.find((x) => x.deck === 'chance');
  e.s.card = { card: c, id: e.uid++ };
  e.emit();
  return c.title;
}));
for (let i = 0; i < 34; i++) { await pg.screenshot({ path: `/tmp/reelframes/f${String(i).padStart(3,'0')}.png` }); }
await B.close();
