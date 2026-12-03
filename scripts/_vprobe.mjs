import puppeteer from 'puppeteer-core';
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const B=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-webgl','--autoplay-policy=no-user-gesture-required']});
const pg=await B.newPage(); await pg.setViewport({width:844,height:390});
pg.on('pageerror',e=>console.log('[PAGEERR]',e.message.slice(0,200)));
const reqLog=[];
pg.on('response',r=>{if(/audio\/cards\/[^/]+\.mp3/.test(r.url())) reqLog.push(r.status()+' '+r.url().split('/').pop());});
await pg.evaluateOnNewDocument(()=>{
  window.__pl=[];
  const op=HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play=function(){const s=(this.currentSrc||this.src||'').split('/').pop();const p=op.apply(this,arguments);if(p&&p.then)p.then(()=>window.__pl.push('ok '+s),e=>window.__pl.push('REJ '+e.name+' '+s));return p;};
});
console.log('goto...');await pg.goto('http://127.0.0.1:4175/',{waitUntil:'domcontentloaded',timeout:60000});console.log('loaded');
await pg.evaluate(()=>{localStorage.setItem('reel_noslow','1');localStorage.setItem('reel_speed','8');});
const clickRe=(re)=>pg.evaluate((s)=>{const el=[...document.querySelectorAll('button')].find(e=>new RegExp(s).test(e.textContent)&&!e.disabled);if(!el)return false;el.click();return true},re);
await sleep(4000);console.log('start',await clickRe('ابدأ اللعب'));await sleep(400);console.log('vs',await clickRe('ضد الكمبيوتر'));await sleep(400);console.log('cnt',await clickRe('ابدأ بـ'));await sleep(400);console.log('go',await clickRe('ابدأ المباراة'));await sleep(2000);console.log('in match');
for(const id of ['c3','s1','L2']){
  await pg.evaluate((id)=>{const e=window.__eng;const all=[...window.__cards,...window.__legends];const c=all.find(x=>x.id===id);e.s.card={card:c,id:e.uid++};e.s.phase='card';e.emit();},id);
  for(let i=0;i<16;i++){await sleep(500);const d=await pg.evaluate(()=>!!document.querySelector('h3.font-display'));if(d)break;}
  await sleep(1800);
  const r=await pg.evaluate(()=>({src:window.__cvs?window.__cvs():'nohook',dlg:!!document.querySelector('h3.font-display')}));
  console.log(id,'->',JSON.stringify(r));
  await pg.evaluate(()=>{const e=window.__eng;e.s.card=null;e.emit();});
  await sleep(400);
}
console.log('REQ:',reqLog.join(' | '));
console.log('PLAY:',(await pg.evaluate(()=>window.__pl)).join(' | '));
await B.close();
