import { useEffect, useState } from 'react';
/* =========================================================================
   رسّام وش الكارت (كانڤاس 2D بس، من غير ثري) — نفس الوش اللي بيترسم على
   الكروت ثلاثية الأبعاد، وبيترسم منه صورة الكارت في الديالوج بدقة الجهاز.
   ========================================================================= */
export const RAR = {
  blue:   { name: 'نادر',   a: '#3d9bff', b: '#0d3a9e', c: '#8fd0ff', hex: 0x3d9bff },
  epic:   { name: 'ملحمي',  a: '#b44dff', b: '#4a0fa8', c: '#e0b0ff', hex: 0xb44dff },
  red:    { name: 'عادي',   a: '#ff2d55', b: '#8f0e2e', c: '#ff9fb0', hex: 0xff2d55 },
  gold:   { name: 'أسطوري', a: '#ffca3a', b: '#9a5205', c: '#fff0a8', hex: 0xffca3a },
  /* كارت المحكمة: نفس فخامة الأسطوري بالياقوت الأحمر، بس علامة warn بتخلي القرص عاجي فاتح والأيقونة غامقة */
  ruby:   { name: 'تحذير', a: '#ff5a67', b: '#5c0710', c: '#ffd9dd', hex: 0xc41e3a, warn: true },
};


/* ---------------------------------------------------------------------------
   خط الإيموجي (Noto Color Emoji من Google Fonts) مقسوم على نطاقات unicode، وكل
   نطاق بيتحمّل أول مرة بيتطلب فيها الحرف. الرسم على الكانفس مش بيستنى تحميل الخط،
   فأول وش كارت بعد فتح الصفحة كان بيطلع مربع فاضي على أي جهاز من غير خط إيموجي
   مدمج. هنا بنطلب الحروف نفسها، ولما توصل بنفضّي كاش الوشوش ونبلّغ الواجهة ترسم تاني.
   --------------------------------------------------------------------------- */
let _faceVer = 0;
const _faceSubs = new Set();
const _iconP = {};
let _bumpT = 0;
export const faceVer = () => _faceVer;
export function onFacesReady(fn) { _faceSubs.add(fn); return () => _faceSubs.delete(fn); }
function bumpFaces() {
  for (const k of Object.keys(_urlCache)) delete _urlCache[k];
  _faceVer++;
  _faceSubs.forEach((f) => { try { f(); } catch (e) { } });
}
/* إعادة الرسم بتتجمّع شوية عشان لو عشرين حرف وصلوا مع بعض ميحصلش عشرين رندر */
function scheduleBump() {
  if (_bumpT) return;
  _bumpT = setTimeout(() => { _bumpT = 0; bumpFaces(); }, 120);
}
function loadChar(ch) {
  if (_iconP[ch]) return _iconP[ch];
  const p = Promise.resolve()
    .then(() => document.fonts.load('230px "Noto Color Emoji"', ch))
    .catch(() => [])
    .then(() => { scheduleBump(); });
  _iconP[ch] = p;
  return p;
}
/* بنطلب حروف الإيموجي الفعلية. أول ما حرف يوصل، الكاش بيتفضّى والواجهة بترسم تاني
   بالحرف الصح بدل المربع الفاضي. */
export function preloadIcons(text) {
  if (!text || typeof document === 'undefined' || !document.fonts) return Promise.resolve(0);
  const chars = [...new Set([...text])];
  return Promise.all(chars.map(loadChar)).then(() => _faceVer);
}

/* هوك للواجهة: بيرجّع نسخة الخط وبيعيد الرندر أول ما حروف الإيموجي توصل */
export function useFacesReady() {
  const [v, setV] = useState(_faceVer);
  useEffect(() => onFacesReady(() => setV(faceVer())), []);
  return v;
}

/* تلات نسخ لكارت المحكمة: نفس التخطيط بالظبط، عيلة اللون بس هي اللي بتتغير.
   بتتفتح من صفحة الفحص: ?p=card&deck=stamp&i=0&v=a|b|c */
/* كارت المحكمة — إعادة تركيب: لون حكم واحد + رمادي/أسود محايد بس.
   الفرق بين النسخ في التركيب والوزن، مش في اللون. */
export const COURT_ACCENT = '#c8102e';
/* النسخة اللي بتتشحن في اللعبة — ب (الوزن تحت الاسم + إطار شعرة) */
export const COURT_DEFAULT = 'b';
export const COURT_VARIANTS = {
  /* a: خط ثقيل — إطار مزدوج تقيل + أيقونة كبيرة silhouette + خط لون جنب الاسم */
  a: { frame: COURT_ACCENT, weight: 'heavy', frameLines: 2, frameW: 4, iconScale: 0.82, barRule: 6, descAlign: 'center' },
  /* b: رفيع — إطار شعرة + الأيقونة جوه حلقة رقيقة + الاسم بخط سفلي */
  b: { frame: COURT_ACCENT, weight: 'hair', frameLines: 1, frameW: 1.5, iconScale: 0.74, barRule: 0, descAlign: 'center', barUnderline: 2 },
  /* c: مختوم — قرص لون ممتلئ والأيقونة محفورة بلون الخلفية + إطار في الأركان بس */
  c: { frame: COURT_ACCENT, weight: 'stamp', frameLines: 0, frameW: 3, iconScale: 0.78, barRule: 0, descAlign: 'center', inverted: true },
};

/* نسخ كارت المحكمة القديمة (تلوين بس) — للمقارنة على صفحة الفحص: &legacy=1 */
export const COURT_VARIANTS_OLD = {
  a: { frame: '#8e1622', body: ['#1c0509', '#4e0c16', '#0b0205'], glow: '#a3142a', ring: '#c41e3a', ringStyle: 'ruby',
       disc: ['#3a0b14', '#20060c', '#0a0205'], title: '#ffffff', ticks: '#c41e3aaa', badge: ['#c41e3a', '#5c0710'] },
  b: { frame: '#c41e3a', body: ['#0e0508', '#24070d', '#040203'], glow: '#c41e3a', ring: '#ff3b4d', ringStyle: 'ruby',
       disc: ['#2c0a12', '#160409', '#060103'], title: '#ffd77a', ticks: '#ff6b7aaa', badge: ['#c41e3a', '#5c0710'] },
  c: { frame: '#5c0710', body: ['#140409', '#2c0a18', '#070104'], glow: '#7a0f22', ring: '#ffd9dd', ringStyle: 'gold',
       disc: ['#33101c', '#1a0610', '#080205'], title: '#ffffff', ticks: '#ffd9ddaa', badge: ['#8e1622', '#3d0509'] },
};

const GW = 768, GH = 1088;
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
export function wrap(c, text, maxW) { const words = text.split(' '); const lines = []; let cur = ''; for (const w of words) { const t = cur ? cur + ' ' + w : w; if (c.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur); return lines; }
let TEXS = 1; export const setTexScale = (v) => { TEXS = v; }; export const texScale = () => TEXS;

export function goldGrad(c, x0, y0, x1, y1) { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#fff3b8'); g.addColorStop(.25, '#e8b64a'); g.addColorStop(.5, '#8a5a12'); g.addColorStop(.72, '#f5d27a'); g.addColorStop(1, '#a8741c'); return g; }

/* تفتيح/تغميق لون هيكس بنسبة: موجب ناحية الأبيض، سالب ناحية الأسود */
function shade(hex, p) { const n = parseInt(hex.slice(1), 16); const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; const t = p < 0 ? 0 : 255, q = Math.abs(p); const f = (v) => Math.round(v + (t - v) * q); return `#${((1 << 24) | (f(r) << 16) | (f(g) << 8) | f(b)).toString(16).slice(1)}`; }
/* تدرج معدني بلون الندرة (نفس فكرة التدرج الدهبي بس بلون الندرة) */
function rarityGrad(c, F, x0, y0, x1, y1) { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, shade(F, .72)); g.addColorStop(.25, shade(F, .12)); g.addColorStop(.5, shade(F, -.52)); g.addColorStop(.72, shade(F, .38)); g.addColorStop(1, shade(F, -.22)); return g; }

/* مثلث تحذير مرسوم بالمسارات (بدل الإيموجي ⚠️ اللي بيطلع مربع فاضي على أجهزة ناقصة الخط) */
function warnTri(c, cx, cy, s) {
  const w = s, h = s * 0.92;
  c.save(); c.beginPath();
  c.moveTo(cx, cy - h / 2); c.lineTo(cx + w / 2, cy + h / 2); c.lineTo(cx - w / 2, cy + h / 2); c.closePath();
  c.fillStyle = '#fff3f4'; c.fill();
  c.lineWidth = 2.5; c.strokeStyle = '#7a0710'; c.lineJoin = 'round'; c.stroke();
  c.fillStyle = '#a50f1d';
  c.beginPath(); c.moveTo(cx - 3.6, cy - h * 0.22); c.lineTo(cx + 3.6, cy - h * 0.22); c.lineTo(cx + 2.1, cy + h * 0.14); c.lineTo(cx - 2.1, cy + h * 0.14); c.closePath(); c.fill();
  c.beginPath(); c.arc(cx, cy + h * 0.30, 3.1, 0, Math.PI * 2); c.fill();
  c.restore();
}

/* ============ كارت المحكمة (إعادة تركيب) ============
   لون واحد للحكم، والباقي رمادي/أسود محايد. مفيش أشعة ولا شبكة ولا معينات ولا شرطات ساعة. */
const CN = { ink0: '#070709', ink1: '#0d0d10', ink2: '#141418', ink3: '#1b1b21', line: '#2b2b33', text: '#f4f4f6', dim: '#a9a9b2' };

/* أرقام بعرض ثابت (tabular) — الكانفس مفيهاش font-variant-numeric، فبنرسم رقم رقم بعرض واحد */
function tabWidth(c, str) {
  const save = c.font; c.font = save;
  let w = 0; const dw = Math.max(...'0123456789'.split('').map((d) => c.measureText(d).width));
  for (const ch of str) w += /[0-9]/.test(ch) ? dw : c.measureText(ch).width;
  return w;
}
function drawTab(c, str, cx, y) {
  /* الكانفس بتوصل الحروف العربية صح بس لما السطر يتكتب مرة واحدة؛
     فالأرقام لوحدها بعرض ثابت، وأي سطر فيه كلام عربي بيتكتب كامل */
  if (!/^[0-9+\-\u066B\u066C\s.,%٪×÷]*$/.test(str)) { c.fillText(str, cx, y); return; }
  const dw = Math.max(...'0123456789'.split('').map((d) => c.measureText(d).width));
  const total = tabWidth(c, str);
  let x = cx - total / 2;
  const prevAlign = c.textAlign; c.textAlign = 'left';
  for (const ch of str) { const w = /[0-9]/.test(ch) ? dw : c.measureText(ch).width; c.fillText(ch, x, y); x += w; }
  c.textAlign = prevAlign;
}

export function makeCourtCanvas(card, scale = TEXS, V = COURT_VARIANTS[COURT_DEFAULT]) {
  const cv = document.createElement('canvas'); cv.width = Math.round(GW * scale); cv.height = Math.round(GH * scale);
  const c = cv.getContext('2d'); c.scale(scale, scale);
  const A = V.frame;
  c.clearRect(0, 0, GW, GH);
  rrect(c, 0, 0, GW, GH, 44); c.save(); c.clip();

  /* خلفية محايدة: تدرّج واحد بس، من غير أي تكستشر */
  let g = c.createLinearGradient(0, 0, 0, GH); g.addColorStop(0, CN.ink2); g.addColorStop(.55, CN.ink1); g.addColorStop(1, CN.ink0);
  c.fillStyle = g; c.fillRect(0, 0, GW, GH);

  /* pill علوي: عيلة اللون نفسها، من غير أيقونة صغيرة */
  c.save(); c.font = '800 30px Cairo'; c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const pill = 'تحذير · محكمة'; const pw = c.measureText(pill).width + 76;
  rrect(c, GW / 2 - pw / 2, 62, pw, 52, 26); c.fillStyle = CN.ink3; c.fill();
  c.lineWidth = 2; c.strokeStyle = A; c.stroke();
  c.fillStyle = '#ffb3bc'; c.fillText(pill, GW / 2, 90); c.restore();

  /* الميدالية: دايرتين بس */
  const CX = GW / 2, CY = 430, R1 = 212, R2 = 194;
  c.save();
  c.beginPath(); c.arc(CX, CY, R1, 0, 7); c.lineWidth = V.inverted ? 5 : 4; c.strokeStyle = A; c.stroke();
  c.beginPath(); c.arc(CX, CY, R2, 0, 7); c.fillStyle = V.inverted ? A : CN.ink2; c.fill();
  c.lineWidth = 1.5; c.strokeStyle = V.inverted ? 'rgba(255,255,255,.35)' : CN.line; c.stroke();
  c.restore();

  /* الأيقونة: silhouette بلون الحكم (أو محفورة في النسخة المختومة) */
  if (card.icon) {
    const S = 420, os = document.createElement('canvas'); os.width = os.height = S; const o = os.getContext('2d');
    o.font = '300px "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif'; o.textAlign = 'center'; o.textBaseline = 'middle';
    o.fillText(card.icon, S / 2, S / 2 + 10);
    o.globalCompositeOperation = 'source-in'; o.fillStyle = V.inverted ? CN.ink0 : A; o.fillRect(0, 0, S, S);
    const k = V.iconScale * 0.62;
    c.save(); c.beginPath(); c.arc(CX, CY, R2 - 6, 0, 7); c.clip();
    c.drawImage(os, CX - (S * k) / 2, CY - (S * k) / 2); c.restore();
  }

  /* شريط الاسم: محايد غامق بنفس نصف قطر الكارت */
  const BW = GW - 150, BX = 75, BY = 700, BH = 112;
  c.save(); rrect(c, BX, BY, BW, BH, 44); c.fillStyle = CN.ink3; c.fill();
  c.lineWidth = 1.5; c.strokeStyle = CN.line; c.stroke();
  if (V.barRule) { rrect(c, BX + 18, BY + BH / 2 - 26, V.barRule, 52, V.barRule / 2); c.fillStyle = A; c.fill(); }
  if (V.barUnderline) { c.fillStyle = A; c.fillRect(BX + 40, BY + BH - V.barUnderline - 2, BW - 80, V.barUnderline); }
  let tf = 58; c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'middle';
  do { c.font = `900 ${tf}px Cairo`; if (c.measureText(card.title).width <= BW - 90 || tf <= 34) break; tf -= 2; } while (true);
  c.fillStyle = CN.text; c.fillText(card.title, GW / 2, BY + BH / 2 + 2); c.restore();

  /* الوصف: سطرين بالكتير، من غير نقطة في الآخر، line-height ثابت */
  c.save(); c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = CN.dim;
  const DF = 34, LH = 51, MAXW = 600, ZT = 846, ZB = 948;
  c.font = `700 ${DF}px Cairo`;
  let txt = String(card.text || '').trim().replace(/[.。]+$/u, '').replace(/\s+/g, ' ');
  let lines = wrap(c, txt, MAXW);
  if (lines.length > 2) { lines = lines.slice(0, 2); lines[1] = lines[1].replace(/[\s،,]*$/u, '') + '…'; }
  const y0 = ZT + (ZB - ZT - lines.length * LH) / 2 + LH / 2;
  lines.forEach((l, i) => drawTab(c, l, GW / 2, y0 + i * LH)); c.restore();

  /* شارة القيمة: محايدة بإطار اللون */
  if (card.val) {
    c.save(); c.font = '900 40px Cairo'; c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const vw = tabWidth(c, card.val) + 80;
    rrect(c, GW / 2 - vw / 2, 958, vw, 64, 32); c.fillStyle = CN.ink3; c.fill(); c.lineWidth = 2.5; c.strokeStyle = A; c.stroke();
    c.fillStyle = '#ffb3bc'; drawTab(c, card.val, GW / 2, 992); c.restore();
  }

  /* الإطار: خط اللون الرفيع بس — والباقي محايد */
  c.restore();
  c.save();
  if (V.frameLines >= 1) { c.lineWidth = V.frameW; c.strokeStyle = A; rrect(c, 12, 12, GW - 24, GH - 24, 40); c.stroke(); }
  if (V.frameLines >= 2) { c.lineWidth = 1.5; c.strokeStyle = A + '99'; rrect(c, 24, 24, GW - 48, GH - 48, 34); c.stroke(); }
  if (V.weight === 'stamp') {
    /* مختوم: شرطة لون تقيلة فوق وتحت بس */
    c.lineWidth = V.frameW + 5; c.strokeStyle = A; c.lineCap = 'round';
    c.beginPath(); c.moveTo(120, 12); c.lineTo(GW - 120, 12); c.stroke();
    c.beginPath(); c.moveTo(120, GH - 12); c.lineTo(GW - 120, GH - 12); c.stroke();
  }
  c.lineWidth = 1; c.strokeStyle = CN.line; rrect(c, 30, 30, GW - 60, GH - 60, 32); c.stroke();
  c.restore();
  return cv;
}

export function makeFrontCanvas(card, scale = TEXS, frame = null) {
  /* لو الحرف لسه مش محمّل، الرسمة دي هتطلع مربع — بنطلب الحرف وبنعيد الرسم لما يوصل */
  if (card && card.icon) preloadIcons(card.icon);
  const cv = document.createElement('canvas'); cv.width = Math.round(GW * scale); cv.height = Math.round(GH * scale); const c = cv.getContext('2d'); c.scale(scale, scale);
  const R = RAR[card.r] || RAR.gold;
  /* كارت المحكمة ليه رسمة مبنية من جديد (تركيب مش تلوين) — legacy بيرجّع القديم للمقارنة بس */
  if (card.r === 'ruby' && !card.legacyCourt) return makeCourtCanvas(card, scale, COURT_VARIANTS[card.courtVar] || COURT_VARIANTS[COURT_DEFAULT]);
  const V = (card.r === 'ruby' && card.legacyCourt && card.courtVar && COURT_VARIANTS_OLD[card.courtVar]) ? COURT_VARIANTS_OLD[card.courtVar] : null;
  /* R.hex رقم للثري، والتدرج محتاج نص — بنحوّله مرة واحدة */
  const RH = typeof R.hex === 'string' ? R.hex : '#' + R.hex.toString(16).padStart(6, '0');
  c.clearRect(0, 0, GW, GH);
  rrect(c, 0, 0, GW, GH, 44); c.save(); c.clip();
  // base
  let g = c.createLinearGradient(0, 0, 0, GH); g.addColorStop(0, V ? V.body[0] : '#0a1128'); g.addColorStop(.45, V ? V.body[1] : R.b); g.addColorStop(1, V ? V.body[2] : '#03060f'); c.fillStyle = g; c.fillRect(0, 0, GW, GH);
  // rarity glow behind art
  g = c.createRadialGradient(GW / 2, 430, 20, GW / 2, 430, 520); g.addColorStop(0, (V ? V.glow : R.a) + 'dd'); g.addColorStop(.35, (V ? V.glow : R.a) + '55'); g.addColorStop(1, '#00000000'); c.fillStyle = g; c.fillRect(0, 0, GW, GH);
  // lattice
  c.save(); c.globalAlpha = .13; c.strokeStyle = R.c; c.lineWidth = 1.5;
  for (let i = -GH; i < GW + GH; i += 46) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + GH, GH); c.stroke(); c.beginPath(); c.moveTo(i + GH, 0); c.lineTo(i, GH); c.stroke(); }
  c.restore();
  // sunburst
  c.save(); c.translate(GW / 2, 430); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 28; i++) { c.rotate(Math.PI * 2 / 28); const gg = c.createLinearGradient(0, 0, 0, -480); gg.addColorStop(0, R.c + '66'); gg.addColorStop(1, '#00000000'); c.fillStyle = gg; c.beginPath(); c.moveTo(0, 0); c.lineTo(-26, -480); c.lineTo(26, -480); c.closePath(); if (i % 2 === 0) c.fill(); }
  c.restore();
  // medallion
  c.save(); c.translate(GW / 2, 430);
  c.shadowColor = '#000c'; c.shadowBlur = 40; c.shadowOffsetY = 14;
  c.beginPath(); c.arc(0, 0, 232, 0, 7); c.fillStyle = (V && V.ringStyle === 'gold') ? goldGrad(c, -200, -200, 200, 200) : R.warn ? rarityGrad(c, V ? V.ring : RH, -200, -200, 200, 200) : goldGrad(c, -200, -200, 200, 200); c.fill();
  c.shadowColor = 'transparent';
  c.beginPath(); c.arc(0, 0, 214, 0, 7); c.fillStyle = V ? V.disc[2] : R.warn ? '#3b0509' : '#0a0f20'; c.fill();
  g = c.createRadialGradient(-40, -70, 10, 0, 0, 214);
  if (V) { g.addColorStop(0, V.disc[0]); g.addColorStop(.55, V.disc[1]); g.addColorStop(1, V.disc[2]); }
  else if (R.warn) { g.addColorStop(0, '#fffdf8'); g.addColorStop(.55, '#f2e6d6'); g.addColorStop(1, '#cdbca9'); }
  else { g.addColorStop(0, R.a); g.addColorStop(.55, R.b); g.addColorStop(1, '#060a18'); }
  c.beginPath(); c.arc(0, 0, 204, 0, 7); c.fillStyle = g; c.fill();
  c.strokeStyle = '#ffffff44'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 196, Math.PI * 1.08, Math.PI * 1.75); c.stroke();
  c.strokeStyle = (V && V.ringStyle === 'gold') ? goldGrad(c, 200, 200, -200, -200) : R.warn ? rarityGrad(c, V ? V.ring : RH, 200, 200, -200, -200) : goldGrad(c, 200, 200, -200, -200); c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 178, 0, 7); c.stroke();
  // ticks
  c.strokeStyle = V ? V.ticks : R.warn ? '#8c1220aa' : '#ffe49a99'; c.lineWidth = 3; for (let i = 0; i < 48; i++) { c.rotate(Math.PI * 2 / 48); c.beginPath(); c.moveTo(0, -214); c.lineTo(0, -(i % 4 === 0 ? 198 : 206)); c.stroke(); }
  c.restore();
  // emoji
  c.save(); const oc = document.createElement('canvas'); oc.width = oc.height = 360; const o = oc.getContext('2d'); o.font = '230px "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif'; o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillText(card.icon, 180, 192); o.globalCompositeOperation = 'source-atop'; const og = o.createLinearGradient(0, 40, 0, 330); og.addColorStop(0, 'rgba(255,230,170,0.10)'); og.addColorStop(1, 'rgba(10,15,40,0.45)'); o.fillStyle = og; o.fillRect(0, 0, 360, 360);
c.shadowColor = '#000a'; c.shadowBlur = 26; c.shadowOffsetY = 16; c.drawImage(oc, GW / 2 - 180, 446 - 180 - 12); c.shadowColor = R.a; c.shadowBlur = 40; c.shadowOffsetY = 0; c.globalAlpha = .35; c.drawImage(oc, GW / 2 - 180, 446 - 180 - 12); c.restore();
  // deck chip
  c.save(); const warnChip = card.deck === 'stamp';
  const chipT = warnChip ? 'تحذير · محكمة' : card.deck === 'legend' ? 'أسطوري' : 'إشعار';
  c.font = '900 30px Cairo'; c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const chipTw = c.measureText(chipT).width, triS = 32, triGap = 12;
  const cw = chipTw + (warnChip ? triS + triGap + 92 : 70); rrect(c, GW / 2 - cw / 2, 62, cw, 52, 26);
  if (warnChip) {
    /* شارة تحذير: خلفية ياقوت متدرجة + إطار أحمر فاتح + شرطات تحذير على الجناب */
    const cg = c.createLinearGradient(GW / 2 - cw / 2, 62, GW / 2 + cw / 2, 114); cg.addColorStop(0, '#b0121f'); cg.addColorStop(.5, '#7a0710'); cg.addColorStop(1, '#b0121f');
    c.fillStyle = cg; c.fill(); c.strokeStyle = '#ff9aa2'; c.lineWidth = 4; c.stroke();
    c.save(); c.globalAlpha = .5; c.strokeStyle = '#ffe1e4'; c.lineWidth = 4;
    for (const sx of [-1, 1]) { const bx = GW / 2 + sx * (cw / 2 - 22); for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(bx + k * 9 - 7, 74); c.lineTo(bx + k * 9 + 5, 102); c.stroke(); } }
    c.restore();
    /* مثلث التحذير مرسوم بالمسارات (canvas مش بيعرض مكوّن SVG من React) — بديل الإيموجي */
    const tx = GW / 2 + (triS + triGap) / 2;
    c.fillStyle = '#fff3f4'; c.fillText(chipT, tx, 90);
    warnTri(c, tx - chipTw / 2 - triGap - triS / 2, 90, triS);
  } else {
    c.fillStyle = '#05091acc'; c.fill(); c.strokeStyle = goldGrad(c, 0, 0, GW, 0); c.lineWidth = 3; c.stroke(); c.fillStyle = '#ffdf80'; c.fillText(chipT, GW / 2, 90);
  }
  c.restore();
  // plaque (اترفع شوية عشان نسيب مساحة للوصف فوق شريط الديالوج)
  c.save(); const py = 676; c.shadowColor = '#000b'; c.shadowBlur = 24; c.shadowOffsetY = 10;
  c.beginPath(); c.moveTo(60, py); c.lineTo(GW - 60, py); c.lineTo(GW - 30, py + 52); c.lineTo(GW - 60, py + 104); c.lineTo(60, py + 104); c.lineTo(30, py + 52); c.closePath();
  g = c.createLinearGradient(0, py, 0, py + 104); g.addColorStop(0, '#1b2444'); g.addColorStop(1, '#070b18'); c.fillStyle = g; c.fill(); c.shadowColor = 'transparent';
  c.lineWidth = 5; c.strokeStyle = (V && V.ringStyle === 'gold') ? goldGrad(c, 0, py, GW, py + 104) : R.warn ? rarityGrad(c, V ? V.ring : RH, 0, py, GW, py + 104) : goldGrad(c, 0, py, GW, py + 104); c.stroke();
  c.globalAlpha = .18; c.fillStyle = '#fff'; c.fillRect(60, py + 4, GW - 120, 36); c.globalAlpha = 1;
  /* العنوان بيصغّر نفسه لو عدّى عرض اللوحة — ممنوع يتقص من الجناب */
  let tf = 62; c.direction = 'rtl';
  do { c.font = `900 ${tf}px Cairo`; if (c.measureText(card.title).width <= 560 || tf <= 40) break; tf -= 3; } while (true);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const tg = c.createLinearGradient(0, py + 20, 0, py + 84);
  /* كارت المحكمة: العنوان أبيض بالكامل. التدرج الأحمر القديم كان بيوصل 2.5:1 على الحامل */
  if (V) { tg.addColorStop(0, V.title); tg.addColorStop(.55, V.title); tg.addColorStop(1, V.title); }
  else if (R.warn) { tg.addColorStop(0, '#ffffff'); tg.addColorStop(.55, '#fffafb'); tg.addColorStop(1, '#fff2f4'); }
  else { tg.addColorStop(0, '#fffef0'); tg.addColorStop(.55, '#ffdd55'); tg.addColorStop(1, '#e8a412'); } c.fillStyle = tg; c.shadowColor = '#000'; c.shadowBlur = 8; c.shadowOffsetY = 4; c.fillText(card.title, GW / 2, py + 56); c.restore();
  /* الوصف: منطقة آمنة فوق شريط الديالوج (y 790..905) — الخط بيصغّر لحد ما النص كله يدخل، ومفيش قصّ أسطر أبدًا */
  c.save(); c.direction = 'rtl'; c.textAlign = 'center'; c.fillStyle = '#ffffff'; c.textBaseline = 'middle'; c.shadowColor = '#000'; c.shadowBlur = 9; c.shadowOffsetY = 2;
  const ZT = 776, ZB = 916;
  let df = 37, lines = [];
  for (const f of [46, 43, 40, 37, 34, 31, 28, 25, 22, 19]) { df = f; c.font = `800 ${f}px Cairo`; lines = wrap(c, card.text, 590); if (lines.length * Math.round(f * 1.25) <= ZB - ZT) break; }
  const lh = Math.round(df * 1.25);
  const y0 = ZT + (ZB - ZT - lines.length * lh) / 2 + lh / 2;
  lines.forEach((l, i) => c.fillText(l, GW / 2, y0 + i * lh)); c.restore();
  // value badge (اختياري: اللي مالوش قيمة متعرضش شارة)
  if (card.val) {
  c.save(); c.font = '900 40px Cairo'; c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'middle'; const vw = c.measureText(card.val).width + 80;
  rrect(c, GW / 2 - vw / 2, 986, vw, 62, 31); g = c.createLinearGradient(0, 986, 0, 1048); g.addColorStop(0, V ? V.badge[0] : R.a); g.addColorStop(1, V ? V.badge[1] : R.b); c.fillStyle = g; c.fill(); c.lineWidth = 3; c.strokeStyle = '#fff6'; c.stroke(); c.fillStyle = '#fff'; c.shadowColor = '#0008'; c.shadowBlur = 6; c.fillText(card.val, GW / 2, 1018); c.restore();
  }
  // rarity gems top corners
  for (const sx of [1, -1]) { c.save(); c.translate(GW / 2 + sx * 250, 92); c.rotate(Math.PI / 4); const gg = c.createLinearGradient(-16, -16, 16, 16); gg.addColorStop(0, '#fff'); gg.addColorStop(.4, R.a); gg.addColorStop(1, R.b); c.fillStyle = gg; c.fillRect(-16, -16, 32, 32); c.strokeStyle = goldGrad(c, -20, -20, 20, 20); c.lineWidth = 4; c.strokeRect(-16, -16, 32, 32); c.restore(); }
  // vignette
  g = c.createRadialGradient(GW / 2, GH / 2, 300, GW / 2, GH / 2, 800); g.addColorStop(0, '#00000000'); g.addColorStop(1, '#000000aa'); c.fillStyle = g; c.fillRect(0, 0, GW, GH);
  // top gloss
  c.save(); c.globalCompositeOperation = 'screen'; g = c.createLinearGradient(0, 0, GW, GH * .55); g.addColorStop(0, '#ffffff12'); g.addColorStop(.5, '#ffffff04'); g.addColorStop(1, '#00000000'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.lineTo(GW, 0); c.lineTo(0, GH * .6); c.fill(); c.restore();
  // grain
  const r = rng(card.id.length * 977 + card.icon.codePointAt(0)); c.save(); c.globalAlpha = .05; for (let i = 0; i < 5000; i++) { c.fillStyle = r() > .5 ? '#fff' : '#000'; c.fillRect(r() * GW, r() * GH, 2, 2); } c.restore();
  c.restore();
  // frame (on top, unclipped edges) — لو فيه لون ندرة، الإطار كله يترسم بيه من غير أي دهبي
  const FG = frame ? (x0, y0, x1, y1) => rarityGrad(c, frame, x0, y0, x1, y1) : (x0, y0, x1, y1) => goldGrad(c, x0, y0, x1, y1);
  c.lineWidth = 26; c.strokeStyle = FG(0, 0, GW, GH); rrect(c, 13, 13, GW - 26, GH - 26, 36); c.stroke();
  c.lineWidth = 3; c.strokeStyle = frame ? 'rgba(255,255,255,.7)' : '#fff7c9aa'; rrect(c, 4, 4, GW - 8, GH - 8, 42); c.stroke();
  c.lineWidth = 3; c.strokeStyle = frame ? shade(frame, -.62) + 'e6' : '#3a2204cc'; rrect(c, 28, 28, GW - 56, GH - 56, 26); c.stroke();
  c.lineWidth = 2; c.strokeStyle = frame ? shade(frame, .45) + 'b3' : R.c + '99'; rrect(c, 40, 40, GW - 80, GH - 80, 20); c.stroke();
  // corner studs
  for (const [x, y] of [[44, 44], [GW - 44, 44], [44, GH - 44], [GW - 44, GH - 44]]) { const gg = c.createRadialGradient(x - 4, y - 4, 1, x, y, 14); gg.addColorStop(0, frame ? shade(frame, .8) : '#fff'); gg.addColorStop(.5, frame ? shade(frame, .15) : '#f0c050'); gg.addColorStop(1, frame ? shade(frame, -.5) : '#6a4408'); c.fillStyle = gg; c.beginPath(); c.arc(x, y, 12, 0, 7); c.fill(); }
  /* تلوين موحّد: الكارت كله (أرت + إطار) بياخد هيو الندرة — نفس شكل الديالوج، لون واحد بس */
  if (frame && !V) { c.save(); c.globalCompositeOperation = 'hue'; c.fillStyle = frame; c.fillRect(0, 0, GW, GH); c.restore(); }
  return cv;
}

/* وش الكارت كرابط صورة جاهز للعرض في الديالوج — دقة عالية ثابتة + كاش */
const _urlCache = {};
export function cardFaceUrl(card, scale = 2, frame = null) {
  /* الكروت الأسطورية بتشارك كروت عادية في نفس الـ id، فالكاش لازم يفرّق بالديك والعنوان */
  const cvKey = card.r === 'ruby' && !card.legacyCourt ? (card.courtVar || COURT_DEFAULT) : '';
  const key = `${card.deck || ''}:${card.id}:${card.title || ''}@${scale}@${frame || ''}@${cvKey}@${card.legacyCourt ? 'old' : ''}`;
  if (!_urlCache[key]) _urlCache[key] = makeFrontCanvas(card, scale, frame).toDataURL('image/png');
  return _urlCache[key];
}
