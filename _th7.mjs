import puppeteer from 'puppeteer-core';import fs from 'fs';import {PNG} from 'pngjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const W=Number(process.env.W),PORT=process.env.PORT,TAG=process.env.TAG;
const THEMES=(process.env.THEMES||'base,desert,nile,sky,rose,neon,black,noir').split(',');
const B=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const lum=(r,g,b)=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(r)+.7152*f(g)+.0722*f(b)};
const ratio=(a,b)=>{const l1=Math.max(a,b),l2=Math.min(a,b);return (l1+.05)/(l2+.05)};
for(const T of THEMES){
  const pg=await B.newPage();await pg.setViewport({width:W,height:Math.round(W*2.16),deviceScaleFactor:2});
  try{
    await pg.goto(`http://127.0.0.1:${PORT}/?theme=${T}`,{waitUntil:'networkidle0'});
    const click=(re)=>pg.evaluate((s)=>{const el=[...document.querySelectorAll('button')].find(e=>new RegExp(s).test(e.textContent)&&!e.disabled);if(!el)return false;el.click();return true},re);
    await sleep(400);await click('ابدأ اللعب');await sleep(500);await click('ضد الكمبيوتر');await sleep(600);await click('ابدأ بـ');await sleep(500);await click('ابدأ المباراة');
    await pg.waitForFunction(()=>document.querySelectorAll('button.a-tile').length>10,{timeout:30000});await sleep(2000);
    const info=await pg.evaluate(()=>{
      const out=[];
      for(const t of document.querySelectorAll('button.a-tile')){
        const ti=t.getAttribute('title')||'';if(!/·/.test(ti))continue;
        const spans=[...t.querySelectorAll('span')];
        const p=spans.find(s=>(s.className||'').includes('bottom-0')&&(s.className||'').includes('inset-x-0'));
        if(!p)continue;const r=p.getBoundingClientRect();
        let a=p,ang=0;for(let i=0;i<8&&a;i++){const tr=getComputedStyle(a).transform;if(tr&&tr!=='none'){const m=new DOMMatrixReadOnly(tr);ang=Math.atan2(m.b,m.a);break}a=a.parentElement;}
        out.push({n:ti.split('·')[0].trim(),cx:r.x+r.width/2,cy:r.y+r.height/2,w:r.width,h:r.height,ang});
      }
      return out;
    });
    const file=`/tmp/${TAG}-${T}.png`;await pg.screenshot({path:file});
    const png=PNG.sync.read(fs.readFileSync(file));const S=2;
    const px=(x,y)=>{const i=(Math.round(y*S)*png.width+Math.round(x*S))<<2;return [png.data[i],png.data[i+1],png.data[i+2]]};
    const rows=[];
    for(const it of info){
      const ux=Math.cos(it.ang),uy=Math.sin(it.ang); // strip long axis
      const bgs=[];
      for(const f of [-0.42,-0.38,0.38,0.42]){const d=it.w*f;for(const o of [-0.15,0,0.15]){bgs.push(px(it.cx+ux*d-uy*o*it.h, it.cy+uy*d+ux*o*it.h));}}
      // gold: brightest pixels along the middle of the strip
      let best=null,bl=-1;
      for(let f=-0.3;f<=0.3;f+=0.03){const c=px(it.cx+ux*it.w*f, it.cy+uy*it.w*f);const l=lum(...c);if(l>bl){bl=l;best=c}}
      const bgm=[0,1,2].map(k=>Math.round(bgs.reduce((s,c)=>s+c[k],0)/bgs.length));
      rows.push({n:it.n,ratio:+ratio(lum(...best),lum(...bgm)).toFixed(2),bg:bgm.join(','),tx:best.join(',')});
    }
    const min=rows.length?Math.min(...rows.map(r=>r.ratio)):0;
    console.log(JSON.stringify({theme:T,tiles:rows.length,min,worst:rows.sort((a,b)=>a.ratio-b.ratio).slice(0,2)}));
  }catch(e){console.log(JSON.stringify({theme:T,error:e.message.slice(0,80)}));}
  await pg.close();
}
await B.close();
