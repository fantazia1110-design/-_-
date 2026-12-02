import puppeteer from 'puppeteer-core';
const [,, mode, id, times] = process.argv;
const B = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const pg = await B.newPage(); await pg.setViewport({ width: 844, height: 390 });
pg.on('pageerror', e => console.log('[err]', e.message)); pg.on('console', m => { if (/error|warn/i.test(m.type())) console.log('[c]', m.text().slice(0,200)); });
await pg.goto(`http://127.0.0.1:7000/reeltest.html?m=${mode}&id=${id}`);
await pg.waitForFunction('window.ready===true', { timeout: 90000 });
for (const t of times.split(',').map(Number)) { await pg.evaluate(t => window.frame(t), t); await pg.screenshot({ path: `/tmp/rs-${mode}-${id}-${t}.png` }); console.log('still', t); }
await B.close();
