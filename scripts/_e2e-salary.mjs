import puppeteer from 'puppeteer-core';
const B = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-gpu'] });
const pg = await B.newPage();
await pg.setViewport({ width: 844, height: 390 });
pg.on('pageerror', (e) => console.log('ERR:', String(e).slice(0,150)));
const clickRe = async (re) => { const ok = await pg.evaluate((re) => { const el = [...document.querySelectorAll('button')].find((e) => new RegExp(re).test(e.textContent) && !e.disabled); if (!el) return false; el.click(); return true; }, re); console.log('click', re, ok); return ok; };
await pg.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle0', timeout: 30000 });
await clickRe('ابدأ اللعب'); await new Promise(r=>setTimeout(r,400));
await clickRe('لاعبين على نفس الجهاز'); await new Promise(r=>setTimeout(r,400));
await clickRe('ابدأ بـ'); await new Promise(r=>setTimeout(r,400));
await clickRe('ابدأ المباراة'); await new Promise(r=>setTimeout(r,2000));
console.log('eng?', await pg.evaluate(() => !!window.__eng));
await pg.evaluate(() => { const e = window.__eng; e.s.players.forEach((pl, i) => { pl.pos = 29 + i; }); e.emit(); });
let found = false;
for (let i = 0; i < 90 && !found; i++) {
  await pg.evaluate(() => { const e = window.__eng; if (e.s.phase === 'awaitRoll' && !e.s.paused) { const b = [...document.querySelectorAll('button')].find((x) => /ارمي النرد/.test(x.textContent) && !x.disabled); if (b) b.click(); } });
  found = await pg.evaluate(() => (window.__eng.s.log || []).some((t) => /عدّى البداية/.test(t.text)));
  if (!found) await new Promise(r=>setTimeout(r,500));
}
console.log('found:', found);
console.log('log:', await pg.evaluate(() => (window.__eng.s.log || []).slice(0,4).map((t)=>t.text).join(' | ').slice(0, 250)));
// أعِد إظهار التوست لو انتهى: استخدم اللوج + لقطة الشاشة الحالية
await pg.screenshot({ path: '/tmp/salary-toast.png' });
await B.close();
