import puppeteer from 'puppeteer-core';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const [URL]=process.argv.slice(2);
const B=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pg=await B.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:2});
await pg.goto(URL,{waitUntil:'networkidle0'});
const click=(re)=>pg.evaluate((s)=>{const el=[...document.querySelectorAll('button')].find(e=>new RegExp(s).test(e.textContent)&&!e.disabled);if(!el)return false;el.click();return true},re);
await sleep(500);await click('ابدأ اللعب');await sleep(700);await click('ضد الكمبيوتر');await sleep(1200);
await pg.screenshot({path:'/tmp/color1.png'});
const info=await pg.evaluate(()=>{
  const bs=[...document.querySelectorAll('button')].filter(b=>{const r=b.getBoundingClientRect();return r.width>18&&r.width<50&&r.height>18&&r.height<50});
  return {count:bs.length,idx:bs.map(b=>b.getAttribute('style')||b.className.slice(0,30)).slice(0,8)};
});
console.log(JSON.stringify(info).slice(0,300));
const ok=await pg.evaluate(()=>{const bs=[...document.querySelectorAll('button')].filter(b=>{const r=b.getBoundingClientRect();return r.width>18&&r.width<50&&r.height>18&&r.height<50});if(bs.length<2)return false;bs[bs.length-1].click();return true;});
await sleep(900);
await pg.screenshot({path:'/tmp/color2.png'});
console.log('clicked',ok);
await B.close();
