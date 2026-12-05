import puppeteer from 'puppeteer-core';
import fs from 'fs';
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
const cdp = await pg.createCDPSession();
let n = 0;
cdp.on('Page.screencastFrame', async (ev) => {
  fs.writeFileSync(`/tmp/reelframes/f${String(n++).padStart(3,'0')}.jpg`, Buffer.from(ev.data, 'base64'));
  await cdp.send('Page.screencastFrameAck', { sessionId: ev.sessionId }).catch(()=>{});
});
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 82, everyNthFrame: 2 });
await pg.evaluate(() => {
  const e = window.__eng, C = window.__cards;
  const c = C.find((x) => x.deck === 'chance');
  e.s.card = { card: c, id: e.uid++ };
  e.emit();
});
await new Promise(r=>setTimeout(r,4300));
await cdp.send('Page.stopScreencast');
console.log('frames:', n);
await B.close();
