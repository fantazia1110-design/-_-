import puppeteer from 'puppeteer-core';
const B=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--allow-file-access-from-files']});
const pg=await B.newPage();await pg.setViewport({width:1600,height:900,deviceScaleFactor:1});
await pg.goto('file:///tmp/cmp3.html',{waitUntil:'networkidle0'});
await pg.screenshot({path:'/tmp/owned-cmp.png',fullPage:true});
await B.close();console.log('ok');
