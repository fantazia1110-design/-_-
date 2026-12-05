import puppeteer from 'puppeteer-core';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const [URL,OUT]=process.argv.slice(2);
const B=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const pg=await B.newPage();await pg.setViewport({width:390,height:844,deviceScaleFactor:2});
await pg.goto(URL,{waitUntil:'networkidle0'});
await pg.evaluate(()=>{localStorage.setItem('reel_noslow','1')});
const click=(re)=>pg.evaluate((s)=>{const el=[...document.querySelectorAll('button')].find(e=>new RegExp(s).test(e.textContent)&&!e.disabled);if(!el)return false;el.click();return true},re);
await sleep(400);await click('ابدأ اللعب');await sleep(500);await click('ضد الكمبيوتر');await sleep(600);await click('ابدأ بـ');await sleep(500);await click('ابدأ المباراة');
await pg.waitForFunction(()=>document.querySelectorAll('button.a-tile').length>10,{timeout:30000});await sleep(2000);
let built=0;
for(let i=0;i<7;i++){
  await click('ارمي|رمي|🎲|➜'); await sleep(2000);
  await click('اشتري|شراء'); await sleep(1200);
  // try building on owned tiles
  const res=await pg.evaluate(()=>{
    const own=[...document.querySelectorAll('button.a-tile')].filter(t=>/—/.test(t.getAttribute('title')||''));
    if(!own.length)return {owned:0};
    own[0].click();
    return {owned:own.length,title:own[0].getAttribute('title')};
  });
  await sleep(900);
  const b=await pg.evaluate(()=>{const el=[...document.querySelectorAll('button')].find(e=>/ابني|بناء|طور|ترقية/.test(e.textContent)&&!e.disabled);if(!el)return null;el.click();return el.textContent.trim().slice(0,18)});
  if(b){built++;console.log('build',i,b);}
  await sleep(900);
  await pg.evaluate(()=>{const c=document.querySelector('button[aria-label="إغلاق"],button:has(svg)');});
  if(built>=2)break;
}
await sleep(3000);
await pg.screenshot({path:OUT});
console.log('built',built);
await B.close();
