import puppeteer from 'puppeteer-core';
import fs from 'fs';
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const DEADLINE=Date.now()+98000;
const STATE='/tmp/live_state.json';
const st=fs.existsSync(STATE)?JSON.parse(fs.readFileSync(STATE,'utf8')):{started:false,shots:0,titles:[]};
const save=()=>fs.writeFileSync(STATE,JSON.stringify(st));
const B=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--mute-audio']});
const pg=await B.newPage();
await pg.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
pg.setDefaultTimeout(8000);
pg.on('console',m=>{const t=m.text();if(/error|Error|fail/i.test(t))console.log('CON:',t.slice(0,160))});
pg.on('pageerror',e=>console.log('PAGEERR:',String(e).slice(0,200)));
try{
await pg.goto('https://fantazia1110-design.github.io/-_-/',{waitUntil:'domcontentloaded',timeout:60000});
await sleep(6000);
const clickBtn=(re)=>pg.evaluate((s)=>{const el=[...document.querySelectorAll('button')].find(e=>new RegExp(s).test(e.textContent||'')&&!e.disabled);if(!el)return null;el.click();return (el.textContent||'').trim().slice(0,30)},re);
// fresh browser each run: if home screen is up, walk the menu
if(await pg.evaluate(()=>[...document.querySelectorAll('button')].some(e=>/ابدأ اللعب/.test(e.textContent||'')))){
  console.log('menu:', await clickBtn('ابدأ اللعب')); await sleep(1200);
  console.log('menu:', await clickBtn('ضد الكمبيوتر')); await sleep(1200);
  console.log('menu:', await clickBtn('ابدأ بـ')); await sleep(1200);
  console.log('menu:', await clickBtn('ابدأ المباراة'));
  for(let i=0;i<25;i++){ await sleep(1000); if(await pg.evaluate(()=>[...document.querySelectorAll('button')].some(e=>/ارمي النرد/.test(e.textContent||'')))) { console.log('match ready after',i+1,'s'); break; } }
}
let guard=0;
while(st.shots<3 && Date.now()<DEADLINE && guard++<200){
  await clickBtn('ارمي النرد');
  await sleep(1500);
  // wait for card dialog (button reads بيتقرا الكارت or تمام ✔)
  let card=false;
  for(let i=0;i<45 && Date.now()<DEADLINE;i++){
    const d=await pg.evaluate(()=>{
      const btns=[...document.querySelectorAll('button')];
      const cb=btns.find(b=>/بيتقرا الكارت|تمام ✔/.test(b.textContent||''));
      const h=document.querySelector('h3.font-display,h2.font-display');
      return {card:!!cb, ready: cb? !cb.disabled:false, title: h? h.textContent.trim():null,
              other: btns.filter(b=>!b.disabled&&/اشترِ|تخطّي|حسنًا|إنهاء|انهاء|ادفع|أنهِ|موافق|لا/.test(b.textContent||'')).map(b=>(b.textContent||'').trim().slice(0,20))};
    });
    if(d.card && d.ready){ // settle a beat, then shoot
      await sleep(1200);
      st.shots++;
      const out=`/tmp/live-card-${st.shots}.png`;
      await pg.screenshot({path:out});
      st.titles.push(d.title||'?'); save();
      console.log('SHOT',st.shots,d.title);
      await clickBtn('تمام ✔');
      await sleep(1500);
      card=true; break;
    }
    if(d.card){ await sleep(1000); continue; } // wait for voice to finish
    if(d.other.length){ await clickBtn(d.other[0].replace(/[.*+?^${}()|[\]\\]/g,'\\$&')); await sleep(1200); continue; }
    await sleep(1000);
  }
  await sleep(800);
}
}catch(e){ console.log('ERR', e.message); }
save();
await pg.screenshot({path:'/tmp/live-debug.png'});
console.log('DONE shots='+st.shots, JSON.stringify(st.titles));
await B.close();
