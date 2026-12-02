import puppeteer from 'puppeteer-core';
const B = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox','--disable-gpu','--autoplay-policy=no-user-gesture-required'] });
const sleep = (ms) => new Promise(r=>setTimeout(r,ms));
async function run(label, vp) {
  const pg = await B.newPage();
  await pg.setViewport(vp);
  const errs = [];
  pg.on('pageerror', (e) => errs.push(String(e).slice(0,300)));
  const clickRe = async (re) => pg.evaluate((src) => {
    const r = new RegExp(src);
    const el = [...document.querySelectorAll('button')].find((e) => r.test(e.textContent) && !e.disabled);
    if (!el) return false; el.click(); return true;
  }, re);
  await pg.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle0', timeout: 30000 });
  await sleep(1000);
  await clickRe('ابدأ اللعب'); await sleep(500);
  await clickRe('نفس الجهاز'); await sleep(500);
  await clickRe('ابدأ بـ'); await sleep(800);
  await clickRe('ابدأ المباراة'); await sleep(3000);
  const dom = await pg.evaluate(() => ({
    len: document.body.innerHTML.length,
    txt: document.body.innerText.slice(0,80),
    child: document.getElementById('root')?.firstElementChild?.outerHTML?.slice(0,300),
  }));
  console.log(label, JSON.stringify({ len: dom.len, txt: dom.txt, errs: errs.slice(0,2) }));
  console.log(label, 'child:', dom.child);
  await pg.close();
}
await run('A-portrait-mobile:', { width: 390, height: 844, isMobile: true, hasTouch: true });
await run('B-portrait-desktop:', { width: 390, height: 844 });
await run('C-landscape-mobile:', { width: 844, height: 390, isMobile: true, hasTouch: true });
await B.close(); console.log('done');
