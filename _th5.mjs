import puppeteer from 'puppeteer-core';import fs from 'fs';import {PNG} from 'pngjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const W=Number(process.env.W),PORT=process.env.PORT,TAG=process.env.TAG;
const THEMES=(process.env.THEMES||'base,desert,nile,sky,rose,neon,black,noir').split(',');
const B=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const lum=(r,g,b)=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(r)+.7152*f(g)+.0722*f(b)};
const ratio=(a,b)=>{const l1=Math.max(a,b),l2=Math.min(a,b);return (l1+.05)/(l2+.05)};
for(const T of THEMES){
  const pg=await B.newPage();await pg.setViewport({width:W,height:Math.round(W*2.16),deviceScaleFactor:2});
  try{
    await pg.goto(`http://127.0.0.1:${PORT}/?theme=${T}`,{waitUntil:'networkidle0'});
    const click=(re)=>pg.evaluate((s)=>{const el=[...document.querySelectorAll('button')].find(e=>new RegExp(s).test(e.textContent)&&!e.disabled);if(!el)return false;el.click();return true},re);
    await sleep(400);await click('ابدأ اللعب');await sleep(500);await click('ضد الكمبيوتر');await sleep(600);await click('ابدأ بـ');await sleep(500);await click('ابدأ المباراة');
    await pg.waitForFunction(()=>document.querySelectorAll('button.a-tile').length>10,{timeout:30000});await sleep(2000);
    const info=await pg.evaluate(()=>{const out=[];for(const t of document.querySelectorAll('button.a-tile')){const ti=t.getAttribute('title')||'';if(!/·/.test(ti))continue;const r=t.getBoundingClientRect();if(r.width<20||r.height<20)continue;
      const el=document.elementFromPoint(r.x+r.width/2, r.y+r.height-5);let p=el,found=null;for(let i=0;i<5&&p;i++){if(/^[\d.,]+\s*[مأ]/.test((p.textContent||'').trim())){found=p;break}p=p.parentElement}
      if(!found)continue;const pr=found.getBoundingClientRect();const cs=getComputedStyle(found);
      out.push({n:ti.split('·')[0].trim(),r:[pr.x,pr.y,pr.width,pr.height],bg:cs.backgroundImage.slice(0,90)});}return out;});
    const file=`/tmp/${TAG}-${T}.png`;await pg.screenshot({path:file});
    const png=PNG.sync.read(fs.readFileSync(file));const S=2;const rows=[];
    for(const it of info){
      const [x,y,w,h]=it.r;const X=Math.round(x*S)+4,Wd=Math.round(w*S)-8;const Yt=Math.round((y+h*0.35)*S),Yb=Math.round((y+h-2)*S);const px=[];
      for(let yy=Yt;yy<Yb;yy++)for(let xx=X;xx<X+Wd;xx++){const i=(yy*png.width+xx)<<2;px.push([png.data[i],png.data[i+1],png.data[i+2]]);}
      if(px.length<30)continue;
      const sorted=[...px].sort((a,b)=>lum(...a)-lum(...b));
      const bg=sorted[Math.floor(sorted.length*0.3)],tx=sorted[Math.floor(sorted.length*0.995)];
      rows.push({n:it.n,ratio:+ratio(lum(...tx),lum(...bg)).toFixed(2),bg:bg.join(','),tx:tx.join(','),h:Math.round(h)});
    }
    const min=rows.length?Math.min(...rows.map(r=>r.ratio)):0;
    console.log(JSON.stringify({w:W,theme:T,tiles:rows.length,min,worst:rows.sort((a,b)=>a.ratio-b.ratio).slice(0,2),css:info[0]&&info[0].bg}));
  }catch(e){console.log(JSON.stringify({w:W,theme:T,error:e.message.slice(0,90)}));}
  await pg.close();
}
await B.close();
