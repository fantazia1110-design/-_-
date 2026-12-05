import puppeteer from 'puppeteer-core';
const B = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox','--disable-gpu','--window-size=844,390','--autoplay-policy=no-user-gesture-required'] });
const pg = await B.newPage(); await pg.setViewport({ width: 844, height: 390 });
const sleep = (ms) => new Promise(r=>setTimeout(r,ms));
const clickText = async (t) => pg.evaluate((t) => {
  const el = [...document.querySelectorAll('button')].find((e) => e.textContent.includes(t) && !e.disabled);
  if (!el) return false; el.click(); return true; }, t);
await pg.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle0', timeout: 30000 });
await sleep(700); await clickText('ابدأ اللعب'); await sleep(400);
await clickText('لاعبين على نفس الجهاز'); await sleep(400);
await pg.evaluate(() => { [...document.querySelectorAll('button')].find(e=>/ابدأ بـ/.test(e.textContent))?.click(); });
await sleep(300);
await pg.evaluate(() => { [...document.querySelectorAll('button')].find(e=>/ابدأ المباراة/.test(e.textContent))?.click(); });
await sleep(1800);
await pg.evaluate(() => { const e = window.__eng; e.s.players[1].money = 3000000; e.s.legendBag=['L10']; const r=Math.random; Math.random=()=>0.01; window.__p=e.drawCard(0,'chance',0); Math.random=r; });
await sleep(1200);
for (let i=0;i<16;i++){ const ok = await pg.evaluate(() => { const b=[...document.querySelectorAll('button')].find(e=>/تمام ✔/.test(e.textContent)&&!e.disabled); if(b){b.click();return true;} return null; }); if(ok) break; await sleep(700); }
await sleep(800);
await pg.evaluate(() => { const b=[...document.querySelectorAll('button')].find(e=>(e.title||'').includes('كهدف للكارت')&&e.textContent.includes(window.__eng.s.players[1].name)); b?.click(); });
await sleep(2200);
const r = await pg.evaluate(() => { const e=window.__eng; return { m1: e.s.players[1].money, ledger: e.s.ledger[0]?.note, toast: e.s.toasts[0]?.text }; });
console.log('L10 realistic: money', r.m1, '(expect 2820000) ledger:', r.ledger, 'toast:', r.toast);
await pg.screenshot({ path: '/tmp/leg43-court.png' });
await B.close(); console.log('done');
