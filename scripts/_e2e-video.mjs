import puppeteer from 'puppeteer-core'; import fs from 'fs';
const sleep = (ms) => new Promise(r=>setTimeout(r,ms));
const B = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const pg = await B.newPage(); await pg.setViewport({ width: 844, height: 390, deviceScaleFactor: +process.env.DSF||1 });
pg.on('pageerror', e => console.log('[err]', e.message));
await pg.goto(`http://127.0.0.1:4174/`, { waitUntil: 'networkidle0', timeout: 30000 });
const clickRe = (re) => pg.evaluate((src) => { const el = [...document.querySelectorAll('button')].find((e) => new RegExp(src).test(e.textContent) && !e.disabled); if (!el) return false; el.click(); return true; }, re);
await pg.evaluate((l)=>{window.__lid=l}, process.env.LID || 'L1'); await sleep(700); await clickRe('ابدأ اللعب'); await sleep(400); await clickRe('ضد الكمبيوتر'); await sleep(400); await clickRe('ابدأ بـ'); await sleep(400); await clickRe('ابدأ المباراة'); await sleep(2500);
const ST=+process.env.ST||0; if(!ST){fs.rmSync('/tmp/vid', { recursive: true, force: true }); fs.mkdirSync('/tmp/vid');}
let n = ST; const FPS = 15;
const step = async (t) => { await pg.evaluate((t) => { window.__fireT = t / 1000; document.getAnimations().forEach(a => { try { a.pause(); a.currentTime = t; } catch (e) {} }); document.querySelectorAll('svg').forEach(s => { try { s.pauseAnimations(); s.setCurrentTime(t / 1000); } catch (e) {} }); }, t);
  await pg.evaluate((t) => window.__fireSeek(t / 1000), t);
  await pg.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  await pg.screenshot({ clip: process.env.CLIP ? { x: 565, y: 31, width: 230, height: 340 } : undefined, path: `/tmp/vid/f${String(n++).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 88 }); };
// part 1: in-game legendary dialog
await pg.evaluate(() => { const e = window.__eng; const c = window.__legends.find(x => x.id === (window.__lid || 'L1')); e.s.card = { card: c, id: e.uid++ }; e.s.phase = 'card'; e.emit(); });
await sleep(150);
const MAXF=+process.env.MAXF||1e9; const T0=+process.env.T0||150; for (let i = 0; i < 100 && n<MAXF; i++) await step(T0 + (n-ST) * 1000 / FPS);
if (MAXF<1e9){console.log('t',Date.now()); await B.close(); process.exit(0);}
// close dialog, part 2: drawer
await pg.evaluate(() => { const e = window.__eng; e.s.card = null; e.s.phase = 'awaitRoll'; e.emit(); }); await sleep(600);
await pg.evaluate(() => document.querySelector('button[title="لاعبك · عقاراتي · الأحداث"]').click()); await sleep(500); await clickRe('^الكروت الأسطورية'); await sleep(700);
for (let i = 0; i < 45; i++) await step(2000 + i * 1000 / FPS);
await pg.evaluate(() => document.querySelector('div.z-50 button[class*="active:scale-95"]').click()); await sleep(400);
for (let i = 0; i < 90; i++) await step(2500 + i * 1000 / FPS);
console.log('frames', n);
await B.close();
