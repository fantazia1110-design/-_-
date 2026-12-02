import puppeteer from 'puppeteer-core';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const B=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-gpu']});
const pg=await B.newPage(); await pg.setViewport({width:844,height:390,deviceScaleFactor:1.5,isMobile:true,hasTouch:true});
await pg.goto('http://127.0.0.1:4174/',{waitUntil:'networkidle0'});
await sleep(1200); await pg.screenshot({path:'/tmp/tok-menu.png'});
const click=(re)=>pg.evaluate((s)=>{const el=[...document.querySelectorAll('button')].find(e=>new RegExp(s).test(e.textContent)&&!e.disabled);if(!el)return false;el.click();return true},re);
await click('ابدأ اللعب'); await sleep(700);
await pg.screenshot({path:'/tmp/tok-modes.png'});
await click('ضد الكمبيوتر'); await sleep(900);
await pg.screenshot({path:'/tmp/tok-setup.png'});
await click('ابدأ بـ'); await sleep(1200); await click('ابدأ المباراة'); await sleep(4000);
await pg.screenshot({path:'/tmp/tok-board.png'});
// svg var check
const svgCheck = await pg.evaluate(()=>{const el=document.querySelector('svg [fill^="var("]'); if(!el) return 'no-var-svg'; return getComputedStyle(el).fill;});
console.log('SVG var fill resolves to:', svgCheck);
await B.close();
