import puppeteer from 'puppeteer-core';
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
console.log('where:', await pg.evaluate(() => [...document.querySelectorAll('button')].map(b=>b.textContent.trim().slice(0,20)).filter(Boolean).slice(0,12).join(' | ')));
console.log('eng?', await pg.evaluate(() => typeof window.__eng));
console.log('reel:', await pg.evaluate(() => {
  const e = window.__eng, C = window.__cards; if (!e || !C) return 'no hook';
  const c = C.find((x) => x.deck === 'chance');
  e.s.card = { card: c, id: e.uid++ };
  e.emit();
  return c.title;
}));
for (const ms of [350, 900, 1250, 1600, 2200]) {
  await new Promise(r=>setTimeout(r, ms === 350 ? 350 : 350));
  await pg.screenshot({ path: `/tmp/reel-${ms}.png` });
  console.log(ms, await pg.evaluate(() => {
    const els=[...document.querySelectorAll('[class*=reel], [style*=reel-land]')];
    return document.title + ' :: ' + (document.body.textContent.includes('تحويل بنكي') ? 'title-visible' : 'no-title') + ' :: pop=' + !!document.querySelector('.a-pop');
  }));
}
await B.close();
