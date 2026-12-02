import puppeteer from 'puppeteer-core';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const URL=process.env.URL||'https://fantazia1110-design.github.io/-_-/';
const B=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox']});
const pg=await B.newPage(); await pg.setViewport({width:844,height:390,deviceScaleFactor:1,isMobile:true,hasTouch:true});
await pg.setUserAgent('Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36');
const log=[];
pg.on('console',m=>{const t=m.text(); if(/audio|play|sound|NotAllowed|media/i.test(t)) log.push('console: '+t.slice(0,200));});
pg.on('requestfailed',r=>{if(/audio|\.mp3|\.wav/.test(r.url())) log.push('REQFAIL '+r.url().slice(-60))});
pg.on('response',r=>{if(/\.(mp3|wav)|index\.json/.test(r.url())) log.push(r.status()+' '+r.url().slice(-70))});
await pg.evaluateOnNewDocument(()=>{
  window.__pl=[];
  const op=HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play=function(){const s=(this.currentSrc||this.src||'').slice(-50);const p=op.apply(this,arguments);if(p&&p.then)p.then(()=>window.__pl.push('ok '+s),e=>window.__pl.push('REJ '+e.name+' '+s));return p;};
  const AC=window.AudioContext; window.__ac=[];
  window.AudioContext=function(){const c=new AC();window.__ac.push(c);return c;};
});
await pg.goto(URL,{waitUntil:'networkidle0'});
const click=(re)=>pg.evaluate((s)=>{const el=[...document.querySelectorAll('button')].find(e=>new RegExp(s).test(e.textContent)&&!e.disabled);if(!el)return false;el.click();return true},re);
await sleep(800);await click('ابدأ اللعب');await sleep(600);await click('ضد الكمبيوتر');await sleep(800);await click('ابدأ بـ');await sleep(1000);await click('ابدأ المباراة');
for(let i=0;i<12;i++){await sleep(5000);await click('ارمي');await click('اشتري|شراء|تمام|موافق|ماشي');}
console.log(await pg.evaluate(()=>JSON.stringify({pl:window.__pl.slice(0,40),ac:window.__ac.map(c=>c.state)})));
console.log(log.slice(0,30).join('\n'));
await B.close();
