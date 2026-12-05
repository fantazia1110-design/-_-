import puppeteer from 'puppeteer-core';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const B=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pg=await B.newPage();await pg.setViewport({width:390,height:842,deviceScaleFactor:1});
await pg.goto('http://127.0.0.1:4188/?theme=base',{waitUntil:'domcontentloaded'});
const click=(re)=>pg.evaluate((s)=>{const el=[...document.querySelectorAll('button')].find(e=>new RegExp(s).test(e.textContent)&&!e.disabled);if(!el)return false;el.click();return true},re);
await sleep(500);await click('ابدأ اللعب');await sleep(600);await click('ضد الكمبيوتر');await sleep(700);await click('ابدأ بـ');await sleep(600);await click('ابدأ المباراة');
await pg.waitForFunction(()=>document.querySelectorAll('button.a-tile').length>10,{timeout:30000});await sleep(1500);
const data=await pg.evaluate(()=>{
  const parse=s=>(s.match(/rgba?\(([^)]+)\)/g)||[]).map(x=>x.match(/[\d.]+/g).slice(0,3).map(Number));
  const pairs=[];let gold=null;
  for(const t of document.querySelectorAll('button.a-tile')){
    const ti=t.getAttribute('title')||'';if(!/·/.test(ti))continue;
    const spans=[...t.querySelectorAll('span')];
    const p=spans.find(s=>(s.className||'').includes('bottom-0')&&(s.className||'').includes('inset-x-0'));
    if(!p)continue;const cols=parse(getComputedStyle(p).backgroundImage);if(cols.length<2)continue;
    const gEl=[...p.querySelectorAll('span')].find(s=>/font-black/.test(s.className||''));
    if(!gold&&gEl)gold=parse(getComputedStyle(gEl).color)[0];
    pairs.push({n:ti.split('·')[0].trim(),a:cols[0],b:cols[1]});
  }
  return {pairs,gold};
});
await B.close();
const THEMES=[['base',0,1,1,0.55],['desert',118,1.05,1,0.55],['nile',-105,1.05,1,0.57],['sky',-55,1.1,1.03,0.58],['rose',52,1.08,1.03,0.55],['neon',-78,1.45,1.02,0.63],['black',0,1,1,0.55],['noir',0,0.5,0.96,0.55]];
const clamp=v=>Math.max(0,Math.min(255,v));
function hueRot(c,deg){const a=deg*Math.PI/180,s=Math.sin(a),co=Math.cos(a);
 const m=[[0.213+co*0.787-s*0.213,0.715-co*0.715-s*0.715,0.072-co*0.072+s*0.928],
          [0.213-co*0.213+s*0.143,0.715+co*0.285+s*0.140,0.072-co*0.072-s*0.283],
          [0.213-co*0.213-s*0.787,0.715-co*0.715+s*0.715,0.072+co*0.928+s*0.072]];
 return m.map(r=>clamp(r[0]*c[0]+r[1]*c[1]+r[2]*c[2]));}
function sat(c,s){const m=[[0.213+0.787*s,0.715-0.715*s,0.072-0.072*s],[0.213-0.213*s,0.715+0.285*s,0.072-0.072*s],[0.213-0.213*s,0.715-0.715*s,0.072+0.928*s]];
 return m.map(r=>clamp(r[0]*c[0]+r[1]*c[1]+r[2]*c[2]));}
const br=(c,b)=>c.map(v=>clamp(v*b));
const lum=(r,g,b)=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(r)+.7152*f(g)+.0722*f(b)};
const ratio=(a,b)=>{const l1=Math.max(a,b),l2=Math.min(a,b);return (l1+.05)/(l2+.05)};
const gold0=data.gold||[255,226,122];
console.log('pairs',data.pairs.length,'gold',gold0.join(','));
const need={};
for(const [id,h,s,b,k] of THEMES){
  const goldF=br(sat(hueRot(gold0,h),s),b);
  let min=99,worst=null;
  for(const p of data.pairs){for(const c0 of [p.a,p.b]){const orig=c0.map(v=>Math.min(255,v/0.45));const c=br(sat(hueRot(orig.map(v=>v*(1-k)),h),s),b);const r=ratio(lum(...goldF),lum(...c));if(r<min){min=r;worst=p.n;}}}
  // solve extra darkening for themes below 4.5
  let extra=null;
  if(min<4.5){
    for(let k=0.56;k<=0.95;k+=0.01){
      let m2=99;
      for(const p of data.pairs){for(const c0 of [p.a,p.b]){const orig=c0.map(v=>Math.min(255,v/0.45));const mixed=orig.map(v=>v*(1-k));const c=br(sat(hueRot(mixed,h),s),b);const r=ratio(lum(...goldF),lum(...c));if(r<m2)m2=r;}}
      if(m2>=4.5){extra={k:+k.toFixed(2),min:+m2.toFixed(2)};break;}
    }
  }
  console.log(JSON.stringify({theme:id,min:+min.toFixed(2),worst,extra}));
}
