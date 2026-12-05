import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise(r=>setTimeout(r,ms));
const B = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const pg = await B.newPage();
await pg.setViewport({ width: 844, height: 390 });
pg.on('pageerror', e => console.log('[err]', e.message)); pg.on('console', m => { const t = m.text(); if (/error|fail/i.test(t)) console.log('[c]', t.slice(0,200)); });
await pg.goto(`http://127.0.0.1:4174/`, { waitUntil: 'networkidle0', timeout: 30000 });
await pg.evaluate(() => localStorage.setItem('reel_noslow', '1'));
const clickRe = (re) => pg.evaluate((src) => { const el = [...document.querySelectorAll('button')].find((e) => new RegExp(src).test(e.textContent) && !e.disabled); if (!el) return false; el.click(); return true; }, re);
await sleep(700); await clickRe('ابدأ اللعب'); await sleep(400); await clickRe('ضد الكمبيوتر'); await sleep(400); await clickRe('ابدأ بـ'); await sleep(400); await clickRe('ابدأ المباراة'); await sleep(2000);
for (const id of (process.argv[2] || 'c3,c8').split(',')) {
  await pg.evaluate(() => { window.__eng.s.card = null; window.__eng.emit(); }); await sleep(200);
  await pg.evaluate((id) => { const e = window.__eng; const c = window.__cards.find(x => x.id === id); e.s.card = { card: c, id: e.uid++ }; e.s.phase = 'card'; e.emit(); }, id);
  const t0 = Date.now(); let n = 0;
  while (Date.now() - t0 < 30000) {
    const st = await pg.evaluate(() => ({ cv: !!document.querySelector('canvas.h-full.w-full'), dlg: !!document.querySelector('h3.font-display') }));
    const el = ((Date.now() - t0) / 1000).toFixed(1);
    if (st.cv) { await pg.screenshot({ path: `/tmp/reel-${id}-${n++}.png` }); console.log(id, 'canvas', el); }
    if (st.dlg) { console.log(id, 'dialog at', el); break; }
    await sleep(1200);
  }
}
await B.close();
