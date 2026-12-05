import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise(r=>setTimeout(r,ms));
const URL = process.argv[2] || 'https://fantazia1110-design.github.io/-_-/';
const B = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-gpu','--autoplay-policy=no-user-gesture-required'] });
const pg = await B.newPage();
await pg.setViewport({ width: 844, height: 390, isMobile: true, hasTouch: true });
await pg.evaluateOnNewDocument(() => {
  window.__plays = [];
  const op = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { window.__plays.push(String(this.src).split('/').slice(-3).join('/')); return op.call(this); };
  const OrigAudio = window.Audio;
});
const reqs = [];
pg.on('response', r => { const u = r.url(); if (/audio\//.test(u)) reqs.push(r.status() + ' ' + u.split('/audio/')[1]); });
await pg.goto(URL, { waitUntil: 'networkidle0', timeout: 40000 });
const clickRe = (re) => pg.evaluate((src) => { const r = new RegExp(src); const el = [...document.querySelectorAll('button')].find((e) => r.test(e.textContent) && !e.disabled); if (!el) return false; el.click(); return true; }, re);
await sleep(800); await clickRe('ابدأ اللعب'); await sleep(500); await clickRe('ضد الكمبيوتر'); await sleep(500); await clickRe('ابدأ بـ'); await sleep(800); await clickRe('ابدأ المباراة'); await sleep(3000);
for (let i = 0; i < 12; i++) { await clickRe('ارمي النرد'); await clickRe('تمام'); await clickRe('اشتري|شراء'); await sleep(2500); }
const plays = await pg.evaluate(() => window.__plays);
console.log('media.play calls:', plays.length, JSON.stringify(plays.slice(0,15)));
console.log('audio requests:', reqs.length, JSON.stringify(reqs.slice(0,12)));
await B.close();
