import puppeteer from 'puppeteer-core';
const B = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox','--disable-gpu','--window-size=844,390'] });
const pg = await B.newPage();
await pg.setViewport({ width: 844, height: 390 });
const clickText = async (t) => pg.evaluate((t) => {
  const els = [...document.querySelectorAll('button, [role=button]')];
  const el = els.find((e) => e.textContent.includes(t));
  if (!el) return false; el.click(); return true;
}, t);
await pg.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle0', timeout: 30000 });
await new Promise(r=>setTimeout(r,800));
console.log('play:', await clickText('ابدأ اللعب'));
await new Promise(r=>setTimeout(r,600));
console.log('local:', await clickText('على نفس الجهاز'));
await new Promise(r=>setTimeout(r,600));
console.log('buttons:', await pg.evaluate(() => [...document.querySelectorAll('button')].map(b=>b.textContent.trim().slice(0,30)).join(' | ')));
console.log('confirm:', await pg.evaluate(() => {
  const els=[...document.querySelectorAll('button')];
  const el=els.find(e=>/يلا|نبدأ|ابدأ|تأكيد|اختار دي|كمّل/.test(e.textContent));
  if(!el) return false; el.click(); return el.textContent.trim().slice(0,30);
}));
await new Promise(r=>setTimeout(r,600));
await pg.screenshot({ path: '/tmp/setup-before.png' });
// type name in first input
console.log('typed:', await pg.evaluate(() => {
  const inp = document.querySelector('input[aria-label="اسم لاعب 1"]');
  if (!inp) return 'NO INPUT';
  const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  set.call(inp, 'حسام'); inp.dispatchEvent(new Event('input', { bubbles: true }));
  return inp.value;
}));
await new Promise(r=>setTimeout(r,400));
console.log('name-shown:', await pg.evaluate(() => {
  const el=[...document.querySelectorAll('span')].find(e=>e.textContent.trim()==='حسام');
  if(!el) return false; el.scrollIntoView({block:'center',inline:'center'}); return true;
}));
await new Promise(r=>setTimeout(r,300));
await pg.screenshot({ path: '/tmp/setup-after.png' });
console.log('done');
await B.close();
