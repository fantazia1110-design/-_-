import puppeteer from 'puppeteer-core';
const B = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox','--disable-gpu','--window-size=844,390','--autoplay-policy=no-user-gesture-required'] });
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
await pg.evaluate(() => {
  const e = window.__eng;
  e.s.card = { card: { id: 'L2', deck: 'legend', group: 'wealth', icon: '👑', title: 'انقلاب الثروة', text: 'تاخد 12% من كاش أغنى منافس ليك.', fx: { t: 'richTax', pct: 12 } }, id: 9701 };
  e.s.phase = 'card'; e.emit();
});
const btnState = async () => pg.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find(e => /تمام|بيتقرا/.test(e.textContent));
  return b ? { disabled: b.disabled, txt: b.textContent.trim().slice(0, 22) } : null;
});
await new Promise(r=>setTimeout(r,4200));
console.log('t+4.2s', JSON.stringify(await btnState()));
await pg.screenshot({ path: '/tmp/leg41-early.png' });
await new Promise(r=>setTimeout(r,2200));
console.log('t+6.4s', JSON.stringify(await btnState()));
await pg.screenshot({ path: '/tmp/leg41-late.png' });
await B.close();
console.log('done');
