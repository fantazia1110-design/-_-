import puppeteer from 'puppeteer-core';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const B=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox']});
for (const id of ['eg']) {
const pg=await B.newPage(); await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
await pg.evaluateOnNewDocument((i)=>{localStorage.setItem('bank-elhaz-country',i)},id);
await pg.goto('https://fantazia1110-design.github.io/-_-/',{waitUntil:'networkidle0'});
const click=(re)=>pg.evaluate((s)=>{const el=[...document.querySelectorAll('button')].find(e=>new RegExp(s).test(e.textContent)&&!e.disabled);if(!el)return false;el.click();return true},re);
await sleep(800);await click('ابدأ اللعب');await sleep(600);await click('ضد الكمبيوتر');await sleep(900);
await sleep(300);await pg.screenshot({path:`/tmp/c-${id}.png`}); await pg.close();
}
await B.close();
