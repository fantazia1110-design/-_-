import puppeteer from 'puppeteer-core';import fs from 'fs';import {PNG} from 'pngjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const W=Number(process.env.W),PORT=process.env.PORT,TAG=process.env.TAG;
const THEMES=['base','desert','nile','sky','rose','neon','black','noir'];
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
    const rects=await pg.evaluate(()=>{const out=[];for(const t of document.querySelectorAll('button.a-tile')){const ti=t.getAttribute('title')||'';if(!/·/.test(ti))continue;const r=t.getBoundingClientRect();if(r.width<20||r.height<20)continue;out.push({n:ti.split('·')[0].trim(),r:[r.x,r.y,r.width,r.height]});}return out;});
    const file=`/tmp/${TAG}-${T}.png`;await pg.screenshot({path:file});
    const png=PNG.sync.read(fs.readFileSync(file));const S=2;const rows=[];
    for(const it of rects){
      const [x,y,w,h]=it.r;const X=Math.round(x*S)+5,Wd=Math.round(w*S)-10;
      const Yb=Math.round((y+h-7)*S),Yt=Math.round((y+h-16)*S);const px=[];
      for(let yy=Yt;yy<Yb;yy++)for(let xx=X;xx<X+Wd;xx++){const i=(yy*png.width+xx)<<2;px.push([png.data[i],png.data[i+1],png.data[i+2]]);}
      if(px.length<30)continue;
      const sorted=[...px].sort((a,b)=>lum(...a)-lum(...b));
      const bg=sorted[Math.floor(sorted.length*0.4)],tx=sorted[Math.floor(sorted.length*0.99)];
      rows.push({n:it.n,ratio:+ratio(lum(...tx),lum(...bg)).toFixed(2),bg:bg.join(',')});
    }
    const min=rows.length?Math.min(...rows.map(r=>r.ratio)):0;
    console.log(JSON.stringify({w:W,theme:T,tiles:rows.length,min,worst:rows.sort((a,b)=>a.ratio-b.ratio).slice(0,2)}));
  }catch(e){console.log(JSON.stringify({w:W,theme:T,error:e.message.slice(0,90)}));}
  await pg.close();
}
await B.close();
