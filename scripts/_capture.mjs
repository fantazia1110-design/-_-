import puppeteer from 'puppeteer-core';import fs from 'fs';
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const VW=+process.env.VW||844, VH=+process.env.VH||390, DSF=+process.env.DSF||1, LOW=process.env.LOW==='1', CARD=process.env.CARD||'c3', OUT=process.env.OUT||'/tmp/x';
const B=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const pg=await B.newPage(); await pg.setViewport({width:VW,height:VH,deviceScaleFactor:DSF});
pg.on('pageerror',e=>console.log('[PAGEERR]',e.message.slice(0,300)));
if(LOW) await pg.evaluateOnNewDocument(()=>{Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>4});Object.defineProperty(navigator,'deviceMemory',{get:()=>2});});
await pg.goto('http://127.0.0.1:4175/',{waitUntil:'networkidle0'});
await pg.evaluate((s)=>{localStorage.setItem('reel_noslow','1');localStorage.setItem('reel_shots','1');localStorage.setItem('reel_speed',s);},process.env.SPD||'0.5');
const clickRe=(re)=>pg.evaluate((s)=>{const el=[...document.querySelectorAll('button')].find(e=>new RegExp(s).test(e.textContent)&&!e.disabled);if(!el)return false;el.click();return true},re);
await sleep(700);await clickRe('ابدأ اللعب');await sleep(400);await clickRe('ضد الكمبيوتر');await sleep(400);await clickRe('ابدأ بـ');await sleep(400);await clickRe('ابدأ المباراة');await sleep(2500);
await pg.evaluate((id)=>{const e=window.__eng;const c=[...window.__cards,...window.__legends].find(x=>x.id===id);e.s.card={card:c,id:e.uid++};e.s.phase='card';e.emit();},CARD);
for(let i=0;i<40;i++){await sleep(1000);const d=await pg.evaluate(()=>!!document.querySelector('h2.font-display,h3.font-display'));if(d){console.log('dialog',i+1);break;}}
const shots=await pg.evaluate(()=>window.__shots||{});
for(const [k,v] of Object.entries(shots))fs.writeFileSync(`${OUT}-${k}.png`,Buffer.from(v.split(',')[1],'base64'));
console.log('shots:',Object.keys(shots).join(','));
console.log('tt:',JSON.stringify(await pg.evaluate(()=>window.__tt||{})));
await B.close();
