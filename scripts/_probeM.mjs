import puppeteer from 'puppeteer-core';import fs from 'fs';
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const B=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const pg=await B.newPage(); await pg.setViewport({width:844,height:390});
pg.on('pageerror',e=>console.log('[PAGEERR]',e.message.slice(0,300)));
await pg.goto('http://127.0.0.1:4174/',{waitUntil:'networkidle0'});
await pg.evaluate(()=>{localStorage.setItem('reel_noslow','1');localStorage.setItem('reel_shots','1');localStorage.setItem('reel_speed','0.25');});
const clickRe=(re)=>pg.evaluate((s)=>{const el=[...document.querySelectorAll('button')].find(e=>new RegExp(s).test(e.textContent)&&!e.disabled);if(!el)return false;el.click();return true},re);
await sleep(700);await clickRe('ابدأ اللعب');await sleep(400);await clickRe('ضد الكمبيوتر');await sleep(400);await clickRe('ابدأ بـ');await sleep(400);await clickRe('ابدأ المباراة');await sleep(2500);
await pg.evaluate((id)=>{const e=window.__eng;const c=window.__cards.find(x=>x.id===id);e.s.card={card:c,id:e.uid++};e.s.phase='card';e.emit();},'c5');
for(let i=0;i<35;i++){await sleep(1000);const d=await pg.evaluate(()=>!!document.querySelector('h3.font-display'));if(d){console.log('dialog',i+1);break;}}
console.log('tt:',JSON.stringify(await pg.evaluate(()=>window.__tt||{})));
const shots=await pg.evaluate(()=>window.__shots||{});
for(const [k,v] of Object.entries(shots))fs.writeFileSync(`/tmp/move-${k}.png`,Buffer.from(v.split(',')[1],'base64'));
console.log('shots:',Object.keys(shots).join(','));
await B.close();
