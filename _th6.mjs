import puppeteer from 'puppeteer-core';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const W=Number(process.env.W),PORT=process.env.PORT;
const THEMES=(process.env.THEMES||'base,desert,nile,sky,rose,neon,black,noir').split(',');
const B=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for(const T of THEMES){
  const pg=await B.newPage();await pg.setViewport({width:W,height:Math.round(W*2.16),deviceScaleFactor:1});
  try{
    await pg.goto(`http://127.0.0.1:${PORT}/?theme=${T}`,{waitUntil:'networkidle0'});
    const click=(re)=>pg.evaluate((s)=>{const el=[...document.querySelectorAll('button')].find(e=>new RegExp(s).test(e.textContent)&&!e.disabled);if(!el)return false;el.click();return true},re);
    await sleep(400);await click('ابدأ اللعب');await sleep(500);await click('ضد الكمبيوتر');await sleep(600);await click('ابدأ بـ');await sleep(500);await click('ابدأ المباراة');
    await pg.waitForFunction(()=>document.querySelectorAll('button.a-tile').length>10,{timeout:30000});await sleep(1500);
    const rows=await pg.evaluate(()=>{
      const lum=(r,g,b)=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(r)+.7152*f(g)+.0722*f(b)};
      const ratio=(a,b)=>{const l1=Math.max(a,b),l2=Math.min(a,b);return (l1+.05)/(l2+.05)};
      const parse=s=>{const m=s.match(/rgba?\(([^)]+)\)/g)||[];return m.map(x=>x.match(/[\d.]+/g).slice(0,3).map(Number))};
      const out=[];
      for(const t of document.querySelectorAll('button.a-tile')){
        const ti=t.getAttribute('title')||'';if(!/·/.test(ti))continue;
        const spans=[...t.querySelectorAll('span')];
        const p=spans.find(s=>(s.className||'').includes('bottom-0')&&(s.className||'').includes('inset-x-0'));
        if(!p)continue;
        const bg=getComputedStyle(p).backgroundImage;const cols=parse(bg);
        if(!cols.length)continue;
        const goldEl=[...p.querySelectorAll('span')].find(s=>/font-black/.test(s.className||''));
        const gc=goldEl?parse(getComputedStyle(goldEl).color)[0]:[255,226,122];
        const worst=Math.min(...cols.map(c=>ratio(lum(...gc),lum(...c))));
        out.push({n:ti.split('·')[0].trim(),ratio:+worst.toFixed(2),bg:cols.map(c=>c.join(',')).join(' | '),gold:gc.join(',')});
      }
      return out;
    });
    const min=rows.length?Math.min(...rows.map(r=>r.ratio)):0;
    console.log(JSON.stringify({theme:T,tiles:rows.length,min,worst:rows.sort((a,b)=>a.ratio-b.ratio).slice(0,2)}));
  }catch(e){console.log(JSON.stringify({theme:T,error:e.message.slice(0,80)}));}
  await pg.close();
}
await B.close();
