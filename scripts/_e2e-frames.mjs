import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise(r=>setTimeout(r,ms));
const B = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-gpu'] });
const idx = Number(process.argv[2] || 0);
for (const lf of [1,2,3,4]) {
  const pg = await B.newPage();
  await pg.setViewport({ width: 844, height: 390 });
  await pg.goto(`http://127.0.0.1:4174/?lf=${lf}`, { waitUntil: 'networkidle0', timeout: 30000 });
  const clickRe = (re) => pg.evaluate((src) => { const el = [...document.querySelectorAll('button')].find((e) => new RegExp(src).test(e.textContent) && !e.disabled); if (!el) return false; el.click(); return true; }, re);
  await sleep(700); await clickRe('ابدأ اللعب'); await sleep(400); await clickRe('ضد الكمبيوتر'); await sleep(400); await clickRe('ابدأ بـ'); await sleep(400); await clickRe('ابدأ المباراة'); await sleep(2000);
  const t = await pg.evaluate((i) => { const e = window.__eng, L = window.__legends; const c = L[i]; e.s.card = { card: c, id: e.uid++ }; e.s.phase='card'; e.emit(); return c.title; }, idx);
  await sleep(3200);
  // overlap check: frame element vs text column
  const m = await pg.evaluate(() => {
    const img = [...document.querySelectorAll('img')].find(i => i.naturalWidth > 300 && /legend|cards/.test(i.src) || i.className.includes('w-[218px]'));
    const h2 = document.querySelector('h2.font-display');
    if (!img || !h2) return { err: 'missing', img: !!img, h2: !!h2 };
    const fr = img.parentElement.parentElement.getBoundingClientRect();
    const tx = h2.parentElement.parentElement.getBoundingClientRect();
    const dlg = document.querySelector('h2.font-display').closest('div[class*="rounded-[28px]"]').getBoundingClientRect();
    return { frameRight: Math.round(fr.right), frameLeft: Math.round(fr.left), frameTop: Math.round(fr.top), frameBottom: Math.round(fr.bottom), textLeft: Math.round(tx.left), textRight: Math.round(tx.right), dlg: [Math.round(dlg.top), Math.round(dlg.bottom), Math.round(dlg.left), Math.round(dlg.right)] };
  });
  console.log(lf, t, JSON.stringify(m));
  await pg.screenshot({ path: `/tmp/frame-${lf}.png` });
  await pg.close();
}
await B.close();
