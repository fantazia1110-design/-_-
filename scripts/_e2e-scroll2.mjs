import puppeteer from 'puppeteer-core';
const B = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox','--disable-gpu','--autoplay-policy=no-user-gesture-required'] });
const pg = await B.newPage();
await pg.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const sleep = (ms) => new Promise(r=>setTimeout(r,ms));
const btns = async (tag) => console.log(tag, await pg.evaluate(() =>
  [...document.querySelectorAll('button')].map(b=>b.textContent.trim().slice(0,26)).filter(Boolean).slice(0,14).join(' | ')));
const clickRe = async (re) => pg.evaluate((src) => {
  const r = new RegExp(src);
  const el = [...document.querySelectorAll('button')].find((e) => r.test(e.textContent) && !e.disabled);
  if (!el) return false; el.click(); return true;
}, re);
await pg.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle0', timeout: 30000 });
await sleep(1200); await btns('menu:');
await clickRe('ابدأ اللعب'); await sleep(700); await btns('mode:');
await clickRe('نفس الجهاز'); await sleep(700); await btns('setup:');
await clickRe('ابدأ'); await sleep(900); await btns('after-start:');
await pg.screenshot({ path: '/tmp/scr-p1.png' });
await pg.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await sleep(400);
await pg.screenshot({ path: '/tmp/scr-setup-bottom.png' });
await btns('bottom:');
await clickRe('ابدأ المباراة|يلا|هات اللعب');
await sleep(3000);
await btns('match:');
await pg.screenshot({ path: '/tmp/scr-match1.png' });
const m = await pg.evaluate(() => ({ h: document.body.scrollHeight, scrollables: [...document.querySelectorAll('*')].filter(e => e.scrollHeight > e.clientHeight + 30 && e.clientHeight > 60).length }));
console.log('match metrics:', JSON.stringify(m));
await B.close(); console.log('done');
