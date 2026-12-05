import puppeteer from 'puppeteer-core';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const B=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pg=await B.newPage();await pg.setViewport({width:390,height:842,deviceScaleFactor:2});
await pg.goto('http://127.0.0.1:4188/?theme=base',{waitUntil:'networkidle0'});
const click=(re)=>pg.evaluate((s)=>{const el=[...document.querySelectorAll('button')].find(e=>new RegExp(s).test(e.textContent)&&!e.disabled);if(!el)return false;el.click();return true},re);
await sleep(400);await click('ابدأ اللعب');await sleep(500);await click('ضد الكمبيوتر');await sleep(600);await click('ابدأ بـ');await sleep(500);await click('ابدأ المباراة');
await pg.waitForFunction(()=>document.querySelectorAll('button.a-tile').length>10,{timeout:30000});await sleep(2500);
console.log(await pg.evaluate(()=>{
  const ts=[...document.querySelectorAll('button.a-tile')];
  const dot=ts.filter(t=>/·/.test(t.getAttribute('title')||''));
  let cls=0,rects=0,sample=null;
  for(const t of dot){const spans=[...t.querySelectorAll('span')];
    const p=spans.find(s=>(s.className||'').includes('bottom-0')&&(s.className||'').includes('inset-x-0'));
    if(!p)continue;cls++;
    const r=p.getBoundingClientRect();
    if(r.width>=10&&r.height>=6){rects++;if(!sample)sample=[Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height),p.textContent.trim()];}}
  return JSON.stringify({total:ts.length,dot:dot.length,cls,rects,sample});
}));
await B.close();
