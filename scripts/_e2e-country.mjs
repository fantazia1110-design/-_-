import puppeteer from 'puppeteer-core';
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const B=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox']});
const pg=await B.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2});
await pg.goto('http://127.0.0.1:4174/',{waitUntil:'networkidle0'});
const click=(re)=>pg.evaluate((s)=>{const el=[...document.querySelectorAll('button')].find(e=>new RegExp(s).test(e.textContent)&&!e.disabled);if(!el)return false;el.click();return true},re);
await sleep(700);console.log(await click('ابدأ اللعب'));await sleep(500);console.log(await click('ضد الكمبيوتر'));await sleep(700);
await pg.screenshot({path:process.env.OUT});
await B.close();
