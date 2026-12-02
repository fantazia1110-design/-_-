import puppeteer from 'puppeteer-core';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const B=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-gpu','--autoplay-policy=no-user-gesture-required']});
const pg=await B.newPage(); await pg.setViewport({width:844,height:390,deviceScaleFactor:1.5,isMobile:true,hasTouch:true});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
await pg.goto('http://127.0.0.1:4174/',{waitUntil:'networkidle0'});
const click=(re)=>pg.evaluate((s)=>{const el=[...document.querySelectorAll('button')].find(e=>new RegExp(s).test(e.textContent)&&!e.disabled);if(!el)return false;el.click();return true},re);
await sleep(800);await click('ابدأ اللعب');await sleep(600);await click('ضد الكمبيوتر');await sleep(800);await click('ابدأ بـ');await sleep(1200);await click('ابدأ المباراة');await sleep(3500);
await pg.screenshot({path:'/tmp/integ-board.png'});
// online hub quick match button
await pg.goto('http://127.0.0.1:4174/',{waitUntil:'networkidle0'}); await sleep(800);
await click('أونلاين'); await sleep(1500);
const hasQuick = await pg.evaluate(()=>[...document.querySelectorAll('button')].some(b=>/سريع|عشوائ|غريب| strangers/i.test(b.textContent)));
await pg.screenshot({path:'/tmp/integ-online.png'});
console.log('quick-match button visible:', hasQuick, '| page errors:', errs.length?errs.slice(0,3):'none');
await B.close();
