import puppeteer from 'puppeteer-core';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const url=process.argv[2]||'http://127.0.0.1:4174/';const tag=process.argv[3]||'run';const reduce=process.argv[4]==='reduce';
const B=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const pg=await B.newPage();await pg.setViewport({width:844,height:390});
if(reduce)await pg.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
const cdp=await pg.createCDPSession();await cdp.send('Performance.enable');
await pg.evaluateOnNewDocument(()=>{window.__ft=[];let l=0;const f=t=>{if(l)window.__ft.push(t-l);l=t;requestAnimationFrame(f)};requestAnimationFrame(f);window.__lt=[];try{new PerformanceObserver(l=>l.getEntries().forEach(e=>window.__lt.push(e.duration))).observe({entryTypes:['longtask']})}catch(e){}});
if(process.env.INJECT){const css=process.env.INJECT;await pg.evaluateOnNewDocument(c=>{document.addEventListener('DOMContentLoaded',()=>{const st=document.createElement('style');st.textContent=c;document.head.appendChild(st)})},css)}
await pg.goto(url,{waitUntil:'networkidle0'});
const click=re=>pg.evaluate(s=>{const el=[...document.querySelectorAll('button')].find(e=>new RegExp(s).test(e.textContent)&&!e.disabled);if(!el)return false;el.click();return true},re);
const m=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
const stats=(a)=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y);const q=p=>s[Math.min(s.length-1,Math.floor(p*s.length))];return {frames:a.length,avgMs:+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(1),p50:+q(.5).toFixed(1),p95:+q(.95).toFixed(1),p99:+q(.99).toFixed(1),maxMs:+s[s.length-1].toFixed(0),over50:a.filter(x=>x>50).length}};
async function phase(name,ms){await pg.evaluate(()=>{window.__ft.length=0;window.__lt.length=0});const a=await m();await sleep(ms);const b=await m();const ft=await pg.evaluate(()=>window.__ft.slice());const lt=await pg.evaluate(()=>window.__lt.slice());
 const d=k=>+(((b[k]||0)-(a[k]||0))*1000/ms*100).toFixed(1);
 console.log(JSON.stringify({tag,phase:name,...stats(ft),longTasks:lt.length,longTaskMs:+lt.reduce((x,y)=>x+y,0).toFixed(0),cpuScriptPct:d('ScriptDuration'),layoutPct:d('LayoutDuration'),stylePct:d('RecalcStyleDuration'),taskPct:d('TaskDuration')}))}
await sleep(1200);if(!process.env.MATCHONLY)await phase('menu-idle',5000);
await click('ابدأ اللعب');await sleep(500);await click('ضد الكمبيوتر');await sleep(500);await click('ابدأ بـ');await sleep(500);

await click('ابدأ المباراة');await sleep(2500);
await phase('match',+(process.env.DUR||8000));
await pg.screenshot({path:`/tmp/mp/${tag}.png`});
await B.close();
