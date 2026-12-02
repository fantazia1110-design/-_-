import puppeteer from 'puppeteer-core';
const B = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
  args: ['--no-sandbox','--disable-gpu','--window-size=844,390','--autoplay-policy=no-user-gesture-required'] });
const pg = await B.newPage();
await pg.setViewport({ width: 844, height: 390 });
const sleep = (ms) => new Promise(r=>setTimeout(r,ms));
const clickText = async (t) => pg.evaluate((t) => {
  const el = [...document.querySelectorAll('button')].find((e) => e.textContent.includes(t) && !e.disabled);
  if (!el) return false; el.click(); return true;
}, t);
const hasEnabled = async (t) => pg.evaluate((t) =>
  [...document.querySelectorAll('button')].some((e) => e.textContent.includes(t) && !e.disabled), t);
await pg.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle0', timeout: 30000 });
await sleep(700);
await clickText('ابدأ اللعب'); await sleep(500);
await clickText('لاعبين على نفس الجهاز'); await sleep(500);
await pg.evaluate(() => { [...document.querySelectorAll('button')].find(e=>/ابدأ بـ/.test(e.textContent))?.click(); });
await sleep(400);
await pg.evaluate(() => { [...document.querySelectorAll('button')].find(e=>/ابدأ المباراة/.test(e.textContent))?.click(); });
await sleep(1800);
const eng = (code) => pg.evaluate(code);
const drawLegend = async (id) => pg.evaluate(async (id) => {
  const e = window.__eng;
  e.s.legendBag = [id];
  const r = Math.random; Math.random = () => 0.01;
  window.__drawp = e.drawCard(0, 'chance', 0);
  Math.random = r;
  return true;
}, id);
const closeCard = async () => {
  for (let i = 0; i < 16; i++) {
    const ok = await pg.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find(e => /تمام ✔/.test(e.textContent) && !e.disabled);
      if (b) { b.click(); return true; } return null;
    });
    if (ok) return 'button';
    await sleep(700);
  }
  await pg.evaluate(() => window.__eng.closeCard());
  return 'forced';
};
// لعب كارت من الجيب عبر الواجهة: يضبط الفيز، يفتح القايمة لو مقفولة، ويدوس «العب ▶»
const playViaUI = async () => {
  await eng(() => { const e = window.__eng; e.s.phase = 'awaitRoll'; e.emit(); });
  await sleep(300);
  if (!(await hasEnabled('العب ▶'))) { await clickText('🃏 كروتي'); await sleep(500); }
  const clicked = await clickText('العب ▶');
  await sleep(1400);
  return clicked;
};
// --- سحب L15 → يروح الجيب ---
await drawLegend('L15'); await sleep(1200);
console.log('L15 close:', await closeCard()); await sleep(2000);
console.log('L15 held (expect ["L15"]):', await eng(() => JSON.stringify(window.__eng.s.players[0].held)));
// جهّز عقار للاعب 1 لاختبار الحصانة
await eng(() => {
  const e = window.__eng;
  const k = e.board.find((t) => t.kind === 'prop' && e.s.props[t.i]?.owner === null).i;
  e.s.props[k] = { owner: 1, level: 1, debt: null };
  window.__k = k;
});
// العب L15 من زرار الواجهة (وخد سكرينشوت للقايمة مفتوحة)
await eng(() => { const e = window.__eng; e.s.phase = 'awaitRoll'; e.emit(); });
await sleep(300);
await clickText('🃏 كروتي'); await sleep(600);
await pg.screenshot({ path: '/tmp/leg46-hand.png' });
await clickText('العب ▶'); await sleep(1500);
console.log('L15 immune after play (expect 1):', await eng(() => window.__eng.s.players[0].immune), 'held:', await eng(() => JSON.stringify(window.__eng.s.players[0].held)));
const rentTest = await pg.evaluate(async () => {
  const e = window.__eng; const k = window.__k;
  const t = e.board[k];
  const m0 = e.s.players[0].money, m1 = e.s.players[1].money;
  await e.landProp(0, t);
  return { m0, m1, a0: e.s.players[0].money, a1: e.s.players[1].money };
});
console.log('L15 rent immunity (expect no change):', JSON.stringify(rentTest));
// --- L19 النرد الذهبي ---
await eng(() => { const e = window.__eng; e.s.players[0].held = ['L19']; e.emit(); });
console.log('L19 play clicked:', await playViaUI());
console.log('L19 extraTurn flag (expect true):', await eng(() => window.__eng.s.players[0].extraTurn), 'held:', await eng(() => JSON.stringify(window.__eng.s.players[0].held)));
// --- L17 مرة واحدة بس + نسخة واحدة بتتشال ---
await eng(() => { const e = window.__eng; e.s.players[0].extraTurn = false; e.s.players[0].held = ['L17','L17']; e.emit(); });
const before = await eng(() => window.__eng.s.players[0].money);
await playViaUI();
const mid = await eng(() => ({ m: window.__eng.s.players[0].money, held: window.__eng.s.players[0].held }));
console.log('L17 first play: gained', mid.m - before, 'held (expect ["L17"]):', JSON.stringify(mid.held));
await playViaUI();
const after = await eng(() => ({ m: window.__eng.s.players[0].money, held: window.__eng.s.players[0].held, rescued: window.__eng.s.players[0].rescued }));
console.log('L17 second blocked (expect no gain + held stays):', after.m - mid.m === 0, JSON.stringify(after.held), 'rescued:', after.rescued);
await pg.screenshot({ path: '/tmp/leg46-final.png' });
await B.close();
console.log('done');
