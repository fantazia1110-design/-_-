import puppeteer from 'puppeteer-core';
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const CARD=process.env.CARD||'s31', OUT=process.env.OUT||'/tmp/dlg.png';
const B=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-webgl','--autoplay-policy=no-user-gesture-required']});
const pg=await B.newPage(); await pg.setViewport({width:844,height:390,deviceScaleFactor:2});
await pg.goto('http://127.0.0.1:4175/',{waitUntil:'domcontentloaded',timeout:60000});
await pg.evaluate(()=>localStorage.setItem('reel_noslow','1'));
const clickRe=(re)=>pg.evaluate((s)=>{const el=[...document.querySelectorAll('button')].find(e=>new RegExp(s).test(e.textContent)&&!e.disabled);if(!el)return false;el.click();return true},re);
await sleep(4000);await clickRe('ابدأ اللعب');await sleep(400);await clickRe('ضد الكمبيوتر');await sleep(400);await clickRe('ابدأ بـ');await sleep(400);await clickRe('ابدأ المباراة');await sleep(2000);
await pg.evaluate((id)=>{const e=window.__eng;const all=[...window.__cards,...window.__legends];const c=all.find(x=>x.id===id);e.s.card={card:c,id:e.uid++};e.s.phase='card';e.emit();},CARD);
for(let i=0;i<16;i++){await sleep(500);const d=await pg.evaluate(()=>!!document.querySelector('h3.font-display,h2.font-display'));if(d)break;}
await sleep(1500);
await pg.screenshot({path:OUT});
console.log('saved',OUT);
await B.close();
