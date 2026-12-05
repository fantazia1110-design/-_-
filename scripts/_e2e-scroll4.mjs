import puppeteer from 'puppeteer-core';
const B = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox','--disable-gpu','--autoplay-policy=no-user-gesture-required'] });
const pg = await B.newPage();
await pg.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const sleep = (ms) => new Promise(r=>setTimeout(r,ms));
const errs = [];
pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
pg.on('requestfailed', (r) => errs.push('REQFAIL: ' + r.url().slice(0, 120) + ' :: ' + (r.failure()?.errorText || '')));
pg.on('response', (r) => { if (r.status() >= 400) errs.push('HTTP' + r.status() + ': ' + r.url().slice(0, 120)); });
pg.on('pageerror', (e) => errs.push('PAGEERROR: ' + String(e).slice(0, 400)));
const clickRe = async (re) => pg.evaluate((src) => {
  const r = new RegExp(src);
  const el = [...document.querySelectorAll('button')].find((e) => r.test(e.textContent) && !e.disabled);
  if (!el) return false; el.click(); return true;
}, re);
await pg.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle0', timeout: 30000 });
await sleep(1200);
await clickRe('ابدأ اللعب'); await sleep(600);
await clickRe('نفس الجهاز'); await sleep(600);
await clickRe('ابدأ بـ'); await sleep(900);
console.log('clicked start:', await clickRe('ابدأ المباراة'));
await sleep(4000);
const dom = await pg.evaluate(() => ({
  bodyLen: document.body.innerHTML.length,
  text: document.body.innerText.slice(0, 200),
  rootKids: document.getElementById('root')?.children.length,
}));
console.log('DOM:', JSON.stringify(dom));
console.log('errors:', JSON.stringify(errs.slice(0, 6), null, 1));
await B.close(); console.log('done');
