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
const burst = async (tag, action) => {
  await pg.evaluate(action);
  for (let i = 0; i < 6; i++) { await pg.screenshot({ path: `/tmp/gl-${tag}-${i}.png` }); await new Promise(r=>setTimeout(r,70)); }
  // close any dialog
  await pg.evaluate(() => { [...document.querySelectorAll('button[aria-label="إغلاق"]')].forEach(b=>b.click()); });
  await new Promise(r=>setTimeout(r,400));
};
// 1. property window
await burst('prop', () => { [...document.querySelectorAll('button')].find(e=>e.textContent.includes('مطروح'))?.click(); });
// 2. auction
await burst('auc', () => { const e=window.__eng; e.s.auction = { tile: 1, bids: {}, turn: 0, high: 0, active: [0,1] }; e.emit(); });
// 3. toast
await burst('toast', () => { const e=window.__eng; e.toast('اختبار إشعار', 'good', { icon: '🏁', title: 'اختبار', reason: 'سبب الاختبار', who: 'يوسف' }); });
await B.close();
