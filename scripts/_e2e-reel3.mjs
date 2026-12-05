import puppeteer from 'puppeteer-core';
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const B=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const pg=await B.newPage(); await pg.setViewport({width:844,height:390,deviceScaleFactor:1});
pg.on('pageerror',e=>console.log('[err]',e.message)); pg.on('console',m=>{if(m.type()==='error')console.log('[console]',m.text())});
await pg.evaluateOnNewDocument(()=>localStorage.setItem('reel_noslow','1'));
await pg.goto('http://127.0.0.1:4174/',{waitUntil:'networkidle0'});
const click=(re)=>pg.evaluate((s)=>{const el=[...document.querySelectorAll('button')].find(e=>new RegExp(s).test(e.textContent)&&!e.disabled);if(!el)return false;el.click();return true},re);
await sleep(700);await click('ابدأ اللعب');await sleep(400);await click('ضد الكمبيوتر');await sleep(400);await click('ابدأ بـ');await sleep(400);await click('ابدأ المباراة');await sleep(2500);
for (const id of (process.env.IDS||'c1,c17').split(',')) {
  await pg.evaluate((id)=>{const e=window.__eng;const c=window.__cards.find(x=>x.id===id);e.s.card={card:c,id:e.uid++};e.s.phase='card';e.emit();},id);
  for (const t of [800,800,800,800]) { await sleep(t); await pg.screenshot({path:`/tmp/reel-${id}-${Date.now()%100000}.png`}); }
  await pg.evaluate(()=>{const e=window.__eng;e.s.card=null;e.s.phase='awaitRoll';e.emit();}); await sleep(500);
}
await B.close();
