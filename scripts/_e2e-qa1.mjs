import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise(r=>setTimeout(r,ms));
const B = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-gpu','--autoplay-policy=no-user-gesture-required'] });
async function open(w,h,mobile=true){
  const pg = await B.newPage();
  await pg.setViewport({ width: w, height: h, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
  await pg.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle0', timeout: 30000 });
  await sleep(1000);
  return pg;
}
const clickRe = (pg, re) => pg.evaluate((src) => { const r = new RegExp(src); const el = [...document.querySelectorAll('button')].find((e) => r.test(e.textContent) && !e.disabled); if (!el) return false; el.click(); return true; }, re);
const out = {};
// 3: menu 844x390
{ const pg = await open(844,390);
  out.menu = await pg.evaluate(() => { const bs=[...document.querySelectorAll('button')].filter(b=>/الإعدادات|العناصر|طريقة اللعب|⚙/.test(b.textContent)); return bs.map(b=>({t:b.textContent.trim().slice(0,12), bottom: Math.round(b.getBoundingClientRect().bottom), vh: innerHeight})); });
  await pg.screenshot({path:'/tmp/qa-menu.png'}); await pg.close(); }
// 1: setup 844x390 and 1366x768
for (const [w,h] of [[844,390],[1366,768]]) {
  const pg = await open(w,h, w<900);
  await clickRe(pg,'ابدأ اللعب'); await sleep(500); await clickRe(pg,'ضد الكمبيوتر'); await sleep(500); await clickRe(pg,'ابدأ بـ'); await sleep(800);
  out['setup'+w] = await pg.evaluate(() => { const b=[...document.querySelectorAll('button')].find(b=>/ابدأ المباراة/.test(b.textContent)); if(!b) return 'nobtn'; const r=b.getBoundingClientRect(); return {top:Math.round(r.top), bottom:Math.round(r.bottom), vh: innerHeight}; });
  await pg.screenshot({path:`/tmp/qa-setup${w}.png`});
  if (w===844) {
    await clickRe(pg,'ابدأ المباراة'); await sleep(3500);
    out.match4 = await pg.evaluate(() => { const cards=[...document.querySelectorAll('button[title*="بلاد"]')]; const bd=document.querySelector('.bg-felt'); return {n:cards.length, cards: cards.map(c=>{const r=c.getBoundingClientRect(); return [Math.round(r.top),Math.round(r.bottom)]}), vh: innerHeight}; });
    await pg.screenshot({path:'/tmp/qa-match844.png'});
  }
  await pg.close();
}
// 4: portrait hint
{ const pg = await open(390,844);
  await clickRe(pg,'ابدأ اللعب'); await sleep(500); await clickRe(pg,'ضد الكمبيوتر'); await sleep(500); await clickRe(pg,'ابدأ بـ'); await sleep(800); await clickRe(pg,'ابدأ المباراة'); await sleep(2500);
  out.hint = await pg.evaluate(() => /لف الموبايل/.test(document.body.innerText));
  await pg.screenshot({path:'/tmp/qa-portrait.png'}); await sleep(4500);
  out.hintGone = await pg.evaluate(() => !/لف الموبايل/.test(document.body.innerText));
  await pg.close(); }
console.log(JSON.stringify(out,null,1));
await B.close();
