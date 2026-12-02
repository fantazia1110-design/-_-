import puppeteer from 'puppeteer-core';
const B = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox','--disable-gpu','--autoplay-policy=no-user-gesture-required'] });
const pg = await B.newPage();
await pg.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const sleep = (ms) => new Promise(r=>setTimeout(r,ms));
const clickRe = async (re) => pg.evaluate((src) => {
  const r = new RegExp(src);
  const el = [...document.querySelectorAll('button')].find((e) => r.test(e.textContent) && !e.disabled);
  if (!el) return false; el.click(); return true;
}, re);
await pg.goto('https://fantazia1110-design.github.io/-_-/?v=fix1', { waitUntil: 'domcontentloaded', timeout: 30000 });
// امسح أي سيرفس ووركر/كاش قديم وارجع حمّل
await pg.evaluate(async () => {
  const regs = await navigator.serviceWorker?.getRegistrations?.() || [];
  await Promise.all(regs.map(r => r.unregister()));
  if (window.caches) await Promise.all((await caches.keys()).map(k => caches.delete(k)));
});
await pg.reload({ waitUntil: 'networkidle0' });
await sleep(1200);
await clickRe('ابدأ اللعب'); await sleep(500);
await clickRe('نفس الجهاز'); await sleep(500);
await clickRe('ابدأ بـ'); await sleep(800);
await clickRe('ابدأ المباراة'); await sleep(3500);
const dom = await pg.evaluate(() => ({ len: document.body.innerHTML.length, txt: document.body.innerText.slice(0, 60) }));
console.log('match DOM:', JSON.stringify(dom));
await pg.screenshot({ path: '/tmp/scr-live.png' });
await B.close(); console.log('done');
