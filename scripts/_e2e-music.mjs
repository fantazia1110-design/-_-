import puppeteer from 'puppeteer-core';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const B=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-gpu','--autoplay-policy=no-user-gesture-required']});
const pg=await B.newPage(); const errs=[];
pg.on('pageerror',e=>errs.push(String(e))); pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await pg.goto('http://127.0.0.1:4174/',{waitUntil:'networkidle0'});
await pg.mouse.click(400,300); await sleep(2500);
const st = await pg.evaluate(()=>{
  const AC = window.AudioContext; 
  return { hasAC: !!AC };
});
// poke into module state via a probe: check audio context running by creating one is not the app's; instead check settings toggle works
console.log('page errors:', errs.length? errs.slice(0,3) : 'none');
// open settings and toggle music row existence
const click=(re)=>pg.evaluate((s)=>{const el=[...document.querySelectorAll('button')].find(e=>new RegExp(s).test(e.textContent)&&!e.disabled);if(!el)return false;el.click();return true},re);
const opened = await click('الإعدادات|⚙'); await sleep(900);
const hasMusicRow = await pg.evaluate(()=>[...document.querySelectorAll('*')].some(e=>e.children.length===0&&/الموسيقى الخلفية/.test(e.textContent)));
console.log('settings music row present:', hasMusicRow);
await pg.screenshot({path:'/tmp/music-settings.png'});
await B.close();
