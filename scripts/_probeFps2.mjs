import puppeteer from 'puppeteer-core';
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const B=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const pg=await B.newPage(); await pg.setViewport({width:844,height:390});
if(process.argv[3]==='low') await pg.evaluateOnNewDocument(()=>{Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>2});Object.defineProperty(navigator,'deviceMemory',{get:()=>2});});
await pg.goto('http://127.0.0.1:4174/',{waitUntil:'networkidle0'});
await pg.evaluate(()=>{localStorage.setItem('reel_noslow','1');localStorage.setItem('reel_fps','1');});
const clickRe=(re)=>pg.evaluate((s)=>{const el=[...document.querySelectorAll('button')].find(e=>new RegExp(s).test(e.textContent)&&!e.disabled);if(!el)return false;el.click();return true},re);
await sleep(700);await clickRe('ابدأ اللعب');await sleep(400);await clickRe('ضد الكمبيوتر');await sleep(400);await clickRe('ابدأ بـ');await sleep(400);await clickRe('ابدأ المباراة');await sleep(2500);
await pg.evaluate((id)=>{const e=window.__eng;const c=window.__cards.find(x=>x.id===id);e.s.card={card:c,id:e.uid++};e.s.phase='card';e.emit();},process.argv[2]);
for(let i=0;i<45;i++){await sleep(1000);const d=await pg.evaluate(()=>!!document.querySelector('h3.font-display'));if(d)break;}
const fps=await pg.evaluate(()=>window.__fps||[]);
if(fps.length){const avg=fps.reduce((a,b)=>a+b,0)/fps.length;const mx=Math.max(...fps);
 console.log(process.argv[2],process.argv[3]||'default','frames:',fps.length,'avgFps:',(1000/avg).toFixed(1),'worstFps:',(1000/mx).toFixed(1),'longestMs:',mx.toFixed(0));}
else console.log(process.argv[2],process.argv[3]||'default','NO DATA');
await B.close();
