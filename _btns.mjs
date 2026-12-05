import puppeteer from 'puppeteer-core';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const B=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pg=await B.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:1});
await pg.goto('http://127.0.0.1:4188/?theme=base',{waitUntil:'domcontentloaded'});
await pg.evaluate(()=>{localStorage.setItem('reel_noslow','1')});
const click=(re)=>pg.evaluate((s)=>{const el=[...document.querySelectorAll('button')].find(e=>new RegExp(s).test(e.textContent)&&!e.disabled);if(!el)return false;el.click();return true},re);
await sleep(500);await click('ابدأ اللعب');await sleep(600);await click('ضد الكمبيوتر');await sleep(700);await click('ابدأ بـ');await sleep(600);await click('ابدأ المباراة');
await pg.waitForFunction(()=>document.querySelectorAll('button.a-tile').length>10,{timeout:30000});await sleep(2500);
for(let i=0;i<4;i++){await click('ارمي|رمي|🎲|➜');await sleep(2200);await click('اشتري|شراء');await sleep(1500);
  const own=await pg.evaluate(()=>{const o=[...document.querySelectorAll('button.a-tile')].filter(t=>/—/.test(t.getAttribute('title')||''));return o.length?o[0].getAttribute('title'):null});
  if(own){console.log('own',own);
    await pg.evaluate(()=>{const o=[...document.querySelectorAll('button.a-tile')].filter(t=>/—/.test(t.getAttribute('title')||''));o[0].click()});
    await sleep(1500);
    console.log('BTNS',JSON.stringify(await pg.evaluate(()=>[...document.querySelectorAll('button')].map(b=>b.textContent.trim().slice(0,22)).filter(Boolean).slice(0,26))));
    break;}
}
await B.close();
