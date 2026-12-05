import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise(r=>setTimeout(r,ms));
const B = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-gpu'] });
const pg = await B.newPage();
await pg.setViewport({ width: 844, height: 390 });
await pg.goto(`http://127.0.0.1:4174/`, { waitUntil: 'networkidle0', timeout: 30000 });
const clickRe = (re) => pg.evaluate((src) => { const el = [...document.querySelectorAll('button')].find((e) => new RegExp(src).test(e.textContent) && !e.disabled); if (!el) return false; el.click(); return true; }, re);
await sleep(700); await clickRe('ابدأ اللعب'); await sleep(400); await clickRe('ضد الكمبيوتر'); await sleep(400); await clickRe('ابدأ بـ'); await sleep(400); await clickRe('ابدأ المباراة'); await sleep(2000);
const ids = ["c3","c8","c57"];
console.log('sample', ids.length, ids.join(','));
let bad = 0; const shot = { c3: 1, c8: 1 }; const _=0;
for (const id of ids) {
  await pg.evaluate(() => { window.__eng.s.card = null; window.__eng.emit(); }); await sleep(150);
  await pg.evaluate((id) => { const e = window.__eng; const c = window.__cards.find(x => x.id === id); e.s.card = { card: c, id: e.uid++ }; e.s.phase = 'card'; e.emit(); }, id);
  let m = null;
  for (let t = 0; t < 40 && !m; t++) { await sleep(500); const has = await pg.evaluate(() => !!document.querySelector("h3.font-display")); if (!has) continue; await sleep(1500); m = await pg.evaluate(() => { const h3 = document.querySelector('h3.font-display'); if (!h3) return null; const card = h3.closest('div[class*="rounded-[30px]"]'); const dlg = card.parentElement; const d = dlg.getBoundingClientRect(), c = card.getBoundingClientRect(); const foot = [...dlg.children].pop().getBoundingClientRect(); const ol = card.querySelector('ol'); return { cardBottom: Math.round(c.bottom), footTop: Math.round(foot.top), footBottom: Math.round(foot.bottom), cardOverflow: card.scrollHeight - card.clientHeight, clip: [...card.querySelectorAll('li span:last-child')].filter(x => x.scrollWidth > x.clientWidth + 1).length, title: h3.textContent }; }); }
  await sleep(800);
  const ok = m && m.cardBottom <= m.footTop + 2 && m.cardOverflow <= 1 && m.clip === 0;
  if (!ok) bad++;
  console.log(id, ok ? 'OK' : 'FAIL', JSON.stringify(m));
  if (shot[id]) await pg.screenshot({ path: `/tmp/cardpanel-${id}.png` });
}
console.log('bad', bad);
await B.close();
