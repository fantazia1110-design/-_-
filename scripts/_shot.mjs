import puppeteer from 'puppeteer-core';
const B=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox']});
const pg=await B.newPage(); await pg.setViewport({width:1700,height:560,deviceScaleFactor:1});
await pg.goto('file:///tmp/comp/index.html',{waitUntil:'networkidle0'});
await new Promise(r=>setTimeout(r,1500));
await pg.screenshot({path:'/tmp/comp/composite.png'});
await B.close();
