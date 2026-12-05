import puppeteer from 'puppeteer-core';
const B = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox','--disable-gpu','--autoplay-policy=no-user-gesture-required'] });
const pg = await B.newPage();
await pg.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const sleep = (ms) => new Promise(r=>setTimeout(r,ms));
const clickText = async (t) => pg.evaluate((t) => {
  const el = [...document.querySelectorAll('button')].find((e) => e.textContent.includes(t) && !e.disabled);
  if (!el) return false; el.click(); return true;
}, t);
await pg.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle0', timeout: 45000 });
await sleep(1500);
await pg.screenshot({ path: '/tmp/scr-menu.png' });
await clickText('ابدأ اللعب'); await sleep(700);
await pg.screenshot({ path: '/tmp/scr-mode.png' });
await clickText('لاعبين على نفس الجهاز'); await sleep(700);
await pg.screenshot({ path: '/tmp/scr-setup.png' });
await pg.evaluate(() => { [...document.querySelectorAll('button')].find(e=>/ابدأ بـ/.test(e.textContent))?.click(); });
await sleep(500);
await pg.evaluate(() => { [...document.querySelectorAll('button')].find(e=>/ابدأ المباراة/.test(e.textContent))?.click(); });
await sleep(2500);
await pg.screenshot({ path: '/tmp/scr-match1.png' });
// جرّب سكرول الصفحة كلها
const scrolls = await pg.evaluate(async () => {
  const out = [];
  const s = (ms) => new Promise(r=>setTimeout(r,ms));
  window.scrollTo(0, 0);
  for (let y = 0; y <= document.body.scrollHeight; y += 400) { window.scrollTo(0, y); await s(120); out.push(y); }
  window.scrollTo(0, 0);
  return { h: document.body.scrollHeight, w: document.body.scrollWidth, iw: innerWidth, steps: out.length };
});
console.log('page metrics:', JSON.stringify(scrolls));
await pg.screenshot({ path: '/tmp/scr-match2.png' });
// سكرول داخل اللوحة/الجوانب
const boxScroll = await pg.evaluate(() => {
  const els = [...document.querySelectorAll('*')].filter(e => e.scrollHeight > e.clientHeight + 30 && e.clientHeight > 60);
  return els.slice(0, 10).map(e => ({ cls: (e.className||'').toString().slice(0,40), sh: e.scrollHeight, ch: e.clientHeight }));
});
console.log('scrollable boxes:', JSON.stringify(boxScroll, null, 1));
await B.close();
console.log('done');
