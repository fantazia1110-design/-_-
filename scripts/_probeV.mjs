import puppeteer from 'puppeteer-core';
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const B=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const pg=await B.newPage(); await pg.setViewport({width:844,height:390});
pg.on('pageerror',e=>console.log('[PAGEERR]',e.message.slice(0,300)));
await pg.goto('http://127.0.0.1:4174/',{waitUntil:'networkidle0'});
await pg.evaluate(()=>localStorage.setItem('reel_noslow','1'));
const clickRe=(re)=>pg.evaluate((s)=>{const el=[...document.querySelectorAll('button')].find(e=>new RegExp(s).test(e.textContent)&&!e.disabled);if(!el)return false;el.click();return true},re);
await sleep(700);await clickRe('ابدأ اللعب');await sleep(400);await clickRe('ضد الكمبيوتر');await sleep(400);await clickRe('ابدأ بـ');await sleep(400);await clickRe('ابدأ المباراة');await sleep(2500);
// board tile names present?
console.log('tiles:',await pg.evaluate(()=>{const t=document.body.innerText;return {court:(t.match(/المحكمة/g)||[]).length, eagle:/النسر/.test(t)};}));
// 1) 2D popup for a court card (deck=stamp -> Reel3D handles non-move! so test move-cat court? court cards are money/bills -> 3D strip. For 2D popup evidence use spectator? Instead trigger 3D strip with new court card s31 and capture frames)
await pg.evaluate((id)=>{const e=window.__eng;const c=window.__cards.find(x=>x.id===id);e.s.card={card:c,id:e.uid++};e.s.phase='card';e.emit();},'s31');
await sleep(2500);
// loading overlay visible?
console.log('overlay:',await pg.evaluate(()=>document.body.innerText.includes('بنجهّز الكشف')));
await pg.screenshot({path:'/tmp/v-loading.png'});
let dlg=null;const t0=Date.now();
for(let i=0;i<40;i++){await sleep(1000);const d=await pg.evaluate(()=>!!document.querySelector('h3.font-display'));if(d){dlg=(Date.now()-t0)/1000;break;}}
console.log('s31 3D strip dialog at',dlg&&dlg.toFixed(1));
await pg.screenshot({path:'/tmp/v-s31-dialog.png'});
// chip text on dialog
console.log('chip:',await pg.evaluate(()=>{const el=document.querySelector('h3.font-display');return el?el.closest('div').parentElement.innerText.slice(0,120):null;}));
await B.close();
