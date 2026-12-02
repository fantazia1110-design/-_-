import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise(r=>setTimeout(r,ms));
const B = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-gpu'] });
const pg = await B.newPage();
await pg.setViewport({ width: 844, height: 390 });
await pg.goto(`http://127.0.0.1:4174/`, { waitUntil: 'networkidle0', timeout: 30000 });
const clickRe = (re) => pg.evaluate((src) => { const el = [...document.querySelectorAll('button')].find((e) => new RegExp(src).test(e.textContent) && !e.disabled); if (!el) return false; el.click(); return true; }, re);
await sleep(700); await clickRe('ابدأ اللعب'); await sleep(400); await clickRe('ضد الكمبيوتر'); await sleep(400); await clickRe('ابدأ بـ'); await sleep(400); await clickRe('ابدأ المباراة'); await sleep(2000);
const shots = [0, 7, 12, 18]; let bad = 0;
for (let i = 0; i < 20; i++) {
  await pg.evaluate((i) => { const e = window.__eng, L = window.__legends; e.s.card = null; e.emit(); }, i);
  await sleep(150);
  await pg.evaluate((i) => { const e = window.__eng, L = window.__legends; e.s.card = { card: L[i], id: e.uid++ }; e.s.phase='card'; e.emit(); }, i);
  await sleep(2600);
  const m = await pg.evaluate(() => {
    const h2 = document.querySelector('h2.font-display'); if (!h2) return { err: 'noh2' };
    const dlg = h2.closest('div[class*="rounded-[28px]"]'); const d = dlg.getBoundingClientRect();
    const col = h2.parentElement.parentElement; const c = col.getBoundingClientRect();
    const img = dlg.querySelector('img'); const im = img.getBoundingClientRect();
    let maxB = 0, clipped = [];
    for (const el of col.querySelectorAll('*')) { const r = el.getBoundingClientRect(); if (r.height) maxB = Math.max(maxB, r.bottom); if (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflow !== 'visible') clipped.push(el.textContent.slice(0, 20)); }
    const btn = [...col.querySelectorAll('button, [class*="bg-black/40"]')].pop();
    return { colBottomOverflow: Math.round(maxB - d.bottom), colRightVsImg: Math.round(c.right - im.left), top: Math.round(h2.getBoundingClientRect().top - d.top), clipped, textClipH: col.scrollHeight - col.clientHeight };
  });
  const ok = !m.err && m.colBottomOverflow <= -6 && m.colRightVsImg <= 0 && m.top >= 4 && m.clipped.length === 0;
  if (!ok) bad++;
  console.log(i + 1, ok ? 'OK' : 'FAIL', JSON.stringify(m));
  if (shots.includes(i)) await pg.screenshot({ path: `/tmp/legpanel-${i + 1}.png` });
}
console.log('bad:', bad);
await B.close();
