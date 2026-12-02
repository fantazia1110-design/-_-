import puppeteer from 'puppeteer-core';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const B=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-gpu','--autoplay-policy=no-user-gesture-required']});
const pg=await B.newPage(); await pg.setViewport({width:844,height:390,deviceScaleFactor:1.5,isMobile:true,hasTouch:true});
const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
await pg.goto('http://127.0.0.1:4174/',{waitUntil:'networkidle0'});
const click=(re)=>pg.evaluate((s)=>{const el=[...document.querySelectorAll('button')].find(e=>new RegExp(s).test(e.textContent)&&!e.disabled);if(!el)return false;el.click();return true},re);
await sleep(800);await click('ابدأ اللعب');await sleep(700);
await pg.screenshot({path:'/tmp/pub-modes.png'});
const modes = await pg.evaluate(()=>[...document.querySelectorAll('button')].map(b=>b.textContent.trim().slice(0,20)).filter(t=>t.length>2).slice(0,12));
await click('ضد الكمبيوتر');await sleep(800);await click('ابدأ بـ');await sleep(1200);await click('ابدأ المباراة');await sleep(4000);
// roll dice and advance a few turns to hit a card possibly
await click('ارمي النرد'); await sleep(6000);
await pg.screenshot({path:'/tmp/pub-board.png'});
console.log('modes buttons:',JSON.stringify(modes));
console.log('page errors:',errs.length?errs.slice(0,3):'none');
await B.close();
