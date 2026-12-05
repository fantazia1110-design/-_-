import puppeteer from 'puppeteer-core';
import fs from 'fs';
const N = process.argv[2] || '1';
const B = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox','--disable-gpu','--window-size=844,390','--font-render-hinting=none'] });
const pg = await B.newPage();
await pg.setViewport({ width: 844, height: 390 });
pg.on('pageerror', (e) => console.log('ERR:', String(e).slice(0,200)));
fs.mkdirSync('/tmp/labframes', { recursive: true });
fs.readdirSync('/tmp/labframes').forEach((f) => fs.unlinkSync('/tmp/labframes/' + f));
await pg.goto(`http://127.0.0.1:4173/lab/reels/index.html?c=${N}`, { waitUntil: 'networkidle0', timeout: 20000 });
await new Promise(r=>setTimeout(r,300));
const cdp = await pg.createCDPSession();
let n = 0;
cdp.on('Page.screencastFrame', async (ev) => {
  fs.writeFileSync(`/tmp/labframes/f${String(n++).padStart(3,'0')}.jpg`, Buffer.from(ev.data, 'base64'));
  await cdp.send('Page.screencastFrameAck', { sessionId: ev.sessionId }).catch(()=>{});
});
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 85, everyNthFrame: 2 });
for (let i = 0; i < 110; i++) {
  const done = await pg.evaluate(() => !!window.__done);
  if (done) break;
  await new Promise(r=>setTimeout(r,50));
}
await new Promise(r=>setTimeout(r,200));
await cdp.send('Page.stopScreencast');
console.log('frames:', n);
await B.close();
