import puppeteer from 'puppeteer-core';import fs from 'fs';
const [MODE,DURMS,OUT]=process.argv.slice(2);const D=Number(DURMS);
fs.mkdirSync(OUT,{recursive:true});
const B=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const pg=await B.newPage();await pg.setViewport({width:300,height:560});
await pg.evaluateOnNewDocument(()=>{window.__vt=0;const q=[];performance.now=()=>window.__vt;window.requestAnimationFrame=cb=>{q.push(cb);return q.length};window.cancelAnimationFrame=()=>{};window.__step=dt=>{window.__vt+=dt;const c=q.splice(0);c.forEach(cb=>{try{cb(window.__vt)}catch(e){}})}});
await pg.goto(`http://localhost:5199/harness.html?x=1&mode=${MODE}`,{waitUntil:'domcontentloaded'});
await pg.waitForFunction('window.__ready===true',{timeout:40000});
await pg.evaluate(()=>window.__play());
const cdp=await pg.createCDPSession();
const fr=[.06,.2,.4,.6,.8,.94];
for(let k=0;k<6;k++){
  const target=Math.round(D*fr[k]);
  await pg.evaluate(t=>{let g=0;while(window.__vt<t&&g<4000){window.__step(16.67);g++}},target);
  const s=await cdp.send('Page.captureScreenshot',{format:'png'});
  fs.writeFileSync(`${OUT}/${k+1}.png`,Buffer.from(s.data,'base64'));
  console.log(MODE,k+1,'vt',target);
}
await B.close();
