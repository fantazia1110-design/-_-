import puppeteer from 'puppeteer-core';
const B = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox','--disable-gpu','--window-size=844,390'] });
const pg = await B.newPage();
await pg.setViewport({ width: 844, height: 390 });
await pg.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle0', timeout: 30000 });
await new Promise(r=>setTimeout(r,900));
await pg.screenshot({ path: '/tmp/menu-online.png' });
const clicked = await pg.evaluate(() => {
  const el = [...document.querySelectorAll('button')].find((e) => e.textContent.includes('أونلاين'));
  if (!el) return false; el.click(); return true;
});
console.log('hub-click:', clicked);
await new Promise(r=>setTimeout(r,1600));
await pg.screenshot({ path: '/tmp/hub.png' });
await B.close();
