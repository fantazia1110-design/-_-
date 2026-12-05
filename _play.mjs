import puppeteer from 'puppeteer-core';import fs from 'fs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const B=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const pg=await B.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:2});
await pg.goto(process.env.URL,{waitUntil:'networkidle0'});
await pg.evaluate(()=>{localStorage.setItem('reel_noslow','1')});
const click=(re)=>pg.evaluate((s)=>{const el=[...document.querySelectorAll('button')].find(e=>new RegExp(s).test(e.textContent)&&!e.disabled);if(!el)return false;el.click();return true},re);
const btns=()=>pg.evaluate(()=>[...document.querySelectorAll('button')].map(b=>b.textContent.trim().slice(0,16)).filter(Boolean).slice(0,30));
await sleep(400);await click('ابدأ اللعب');await sleep(500);await click('ضد الكمبيوتر');await sleep(600);await click('ابدأ بـ');await sleep(500);await click('ابدأ المباراة');
await pg.waitForFunction(()=>document.querySelectorAll('button.a-tile').length>10,{timeout:30000});await sleep(2000);
console.log('B',JSON.stringify(await btns()));
for(let i=0;i<14;i++){
  await click('ارمي|رمي|🎲|➜');
  await sleep(2200);
  const bought=await pg.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(e=>/اشتري|شراء|ابني|بناء|طور/.test(e.textContent)&&!e.disabled);if(!b)return null;b.click();return b.textContent.trim().slice(0,20)});
  if(bought)console.log('act',i,bought);
  await sleep(1800);
  const owned=await pg.evaluate(()=>[...document.querySelectorAll('button.a-tile')].filter(t=>/—/.test(t.getAttribute('title')||'')).length);
  if(owned>0){console.log('owned',owned,'turn',i);break;}
}
await sleep(1500);
await sleep(4000);
await pg.evaluate(()=>{const d=[...document.querySelectorAll('div')].find(e=>/حظ سعيد/.test(e.textContent||'')&&e.getBoundingClientRect().width>200);if(d)d.click();});
await sleep(1500);
await pg.screenshot({path:process.env.OUT});
console.log('B2',JSON.stringify(await btns()));
await B.close();
