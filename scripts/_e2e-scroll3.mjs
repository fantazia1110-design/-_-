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
await pg.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle0', timeout: 30000 });
await sleep(1200);
await clickRe('ابدأ اللعب'); await sleep(600);
await clickRe('نفس الجهاز'); await sleep(600);
await clickRe('ابدأ بـ'); await sleep(900);
// دلوقتي على شاشة تجهيز اللاعبين — قِس السكرول
const info = await pg.evaluate(() => {
  const doc = document.documentElement, body = document.body;
  const inner = [...document.querySelectorAll('*')]
    .filter(e => e.scrollHeight > e.clientHeight + 30 && e.clientHeight > 100)
    .map(e => ({ tag: e.tagName, cls: (e.className||'').toString().slice(0,50), sh: e.scrollHeight, ch: e.clientHeight, oy: getComputedStyle(e).overflowY }));
  return { docH: doc.scrollHeight, bodyH: body.scrollHeight, winH: innerHeight, inner };
});
console.log(JSON.stringify(info, null, 1));
// جرّب سكرول باللمس على أول عنصر قابل
const moved = await pg.evaluate(async () => {
  const el = [...document.querySelectorAll('*')].find(e => e.scrollHeight > e.clientHeight + 30 && e.clientHeight > 100);
  if (!el) return 'no-scrollable';
  el.scrollTop = el.scrollHeight;
  await new Promise(r=>setTimeout(r,300));
  return { tag: el.tagName, top: el.scrollTop };
});
console.log('scroll attempt:', JSON.stringify(moved));
await clickRe('ابدأ المباراة'); await sleep(3500);
await pg.screenshot({ path: '/tmp/scr-match-top.png' });
const mm = await pg.evaluate(() => {
  const el = [...document.querySelectorAll('*')].find(e => e.scrollHeight > e.clientHeight + 30 && e.clientHeight > 100);
  if (el) el.scrollTop = el.scrollHeight;
  return el ? { sh: el.scrollHeight, ch: el.clientHeight } : null;
});
await sleep(400);
console.log('match scroll:', JSON.stringify(mm));
await pg.screenshot({ path: '/tmp/scr-match-bottom.png' });
await B.close(); console.log('done');
