/* =========================================================================
   رسّام وش الكارت (كانڤاس 2D بس، من غير ثري) — نفس الوش اللي بيترسم على
   الكروت ثلاثية الأبعاد، وبيترسم منه صورة الكارت في الديالوج بدقة الجهاز.
   ========================================================================= */
import { GLYPH_SVG, glyphNameFor } from './glyph-svg.js';

export const RAR = {
  blue:   { name: 'نادر',   a: '#3d9bff', b: '#0d3a9e', c: '#8fd0ff', hex: 0x3d9bff },
  epic:   { name: 'ملحمي',  a: '#b44dff', b: '#4a0fa8', c: '#e0b0ff', hex: 0xb44dff },
  red:    { name: 'عادي',   a: '#ff2d55', b: '#8f0e2e', c: '#ff9fb0', hex: 0xff2d55 },
  gold:   { name: 'أسطوري', a: '#ffca3a', b: '#9a5205', c: '#fff0a8', hex: 0xffca3a },
  /* كارت المحكمة: نفس فخامة الأسطوري بالياقوت الأحمر، بس علامة warn بتخلي القرص عاجي فاتح والأيقونة غامقة */
  ruby:   { name: 'تحذير', a: '#ff5a67', b: '#5c0710', c: '#ffd9dd', hex: 0xc41e3a, warn: true },
};


const GW = 768, GH = 1088;

/* ===== أيقونة الكارت على الكانفس =====
   بنرسم مسارات الأيقونة (نفس أيقونات الواجهة) مباشرة بـPath2D:
   مفيش تحميل صور، فالأيقونة بتبان من أول رسم، وبتتلوّن بلون الكارت. */
const CAT_TINT = { money: '#63e58f', bills: '#ffa463', move: '#63bdff', family: '#ff8fd6', court: '#ff6b7a' };
function mixHex(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const f = (sh) => Math.round(((pa >> sh) & 255) + ((((pb >> sh) & 255) - ((pa >> sh) & 255)) * t));
  return `#${((1 << 24) | (f(16) << 16) | (f(8) << 8) | f(0)).toString(16).slice(1)}`;
}
/* لون الكارت: حسب نوع الكارت + اختلاف بسيط لكل كارت عشان كل واحد يبان مختلف */
/* تصنيف الكارت من الإيموجي بتاعه (بيانات الكروت في reel3d مش فيها cat) */
const EMOJI_CAT = {
  '💸': 'money', '💰': 'money', '📈': 'money', '💼': 'money', '🏦': 'money', '📉': 'money', '🪙': 'money',
  '🧾': 'bills', '📋': 'bills', '📑': 'bills', '📜': 'bills', '💡': 'bills', '🚔': 'bills', '🚓': 'bills', '🦷': 'bills', '📸': 'bills', '🧯': 'bills',
  '🚀': 'move', '🏁': 'move', '🚇': 'move', '✈': 'move', '🚪': 'move', '🗺': 'move', '⏪': 'move', '🎲': 'move',
  '🎂': 'family', '🍰': 'family', '🎁': 'family', '👶': 'family', '💒': 'family', '🤝': 'family', '🛋': 'family', '🏠': 'family', '🎓': 'family',
  '⚖': 'court', '🏛': 'court', '🔨': 'court', '🐍': 'court', '😈': 'court', '🗡': 'court', '🔒': 'court', '⛓': 'court', '🏆': 'court', '👑': 'court', '🛡': 'court',
};
function cardTint(card, R) {
  const emo = String(card.icon || '').replace(/\uFE0F/g, '');
  const cat = card.cat || EMOJI_CAT[emo] || (card.deck === 'stamp' ? 'court' : null);
  const base = CAT_TINT[cat] || (R && R.warn ? '#ff8a95' : (R && R.c) || '#ffe9a8');
  let h = 0; const key = String(card.id || '') + String(card.title || '');
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) % 997;
  const t = (h / 997) * 0.24 - 0.12;
  let col = t < 0 ? mixHex(base, '#0a0f20', -t) : mixHex(base, '#ffffff', t);
  /* لو الميدالية فاتحة، نغمّق الأيقونة عشان تبان؛ ولو غامقة نسيبها فاتحة */
  const lumOf = (hex) => { const n = parseInt(hex.slice(1), 16); const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
  const disc = lumOf(String((R && R.a) || '#000000').slice(0, 7));
  if (disc > 0.5) col = mixHex(col, '#2a0508', 0.38);
  return col;
}
const _glyphCache = new Map();
function glyphShapes(name) {
  if (_glyphCache.has(name)) return _glyphCache.get(name);
  const svg = GLYPH_SVG[name] || GLYPH_SVG.star;
  const out = [];
  const re = /<(path|circle|rect)([^>]*)\/>/g;
  let m;
  while ((m = re.exec(svg))) {
    const tag = m[1], a = m[2];
    const attr = (n) => { const r = new RegExp(n + '="([^"]*)"').exec(a); return r ? r[1] : null; };
    let d = attr('d');
    if (tag === 'circle') { const cx = +attr('cx'), cy = +attr('cy'), r = +attr('r'); d = `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`; }
    if (tag === 'rect') {
      const x = +attr('x'), y = +attr('y'), w = +attr('width'), h = +attr('height'), rx = +(attr('rx') || 0);
      d = rx
        ? `M${x + rx} ${y}h${w - 2 * rx}a${rx} ${rx} 0 0 1 ${rx} ${rx}v${h - 2 * rx}a${rx} ${rx} 0 0 1 ${-rx} ${rx}h${-(w - 2 * rx)}a${rx} ${rx} 0 0 1 ${-rx} ${-rx}v${-(h - 2 * rx)}a${rx} ${rx} 0 0 1 ${rx} ${-rx}z`
        : `M${x} ${y}h${w}v${h}h${-w}z`;
    }
    if (!d) continue;
    const fill = attr('fill'), stroke = attr('stroke'), lw = attr('stroke-width');
    out.push({
      p: new Path2D(d),
      fill: fill === 'none' ? null : (fill || 'CURRENT'),
      stroke: stroke ? (stroke === 'currentColor' ? 'CURRENT' : stroke) : null,
      lw: lw ? +lw : 0,
    });
  }
  _glyphCache.set(name, out);
  return out;
}
function drawGlyph(c, name, cx, cy, size, color) {
  c.save(); c.translate(cx, cy); c.scale(size / 24, size / 24); c.translate(-12, -12);
  for (const sh of glyphShapes(name)) {
    if (sh.fill) { c.fillStyle = sh.fill === 'CURRENT' ? color : sh.fill; c.fill(sh.p); }
    if (sh.stroke) { c.lineWidth = sh.lw || 2; c.strokeStyle = sh.stroke === 'CURRENT' ? color : sh.stroke; c.stroke(sh.p); }
  }
  c.restore();
}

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
export function makeFrontCanvas(card, scale = TEXS, frame = null) {
  const cv = document.createElement('canvas'); cv.width = Math.round(GW * scale); cv.height = Math.round(GH * scale); const c = cv.getContext('2d'); c.scale(scale, scale);
  const R = RAR[card.r] || RAR.gold;
  /* R.hex رقم للثري، والتدرج محتاج نص — بنحوّله مرة واحدة */
  const RH = typeof R.hex === 'string' ? R.hex : '#' + R.hex.toString(16).padStart(6, '0');
  c.clearRect(0, 0, GW, GH);
  rrect(c, 0, 0, GW, GH, 44); c.save(); c.clip();
  // base
  let g = c.createLinearGradient(0, 0, 0, GH); g.addColorStop(0, '#0a1128'); g.addColorStop(.45, R.b); g.addColorStop(1, '#03060f'); c.fillStyle = g; c.fillRect(0, 0, GW, GH);
  // rarity glow behind art
  g = c.createRadialGradient(GW / 2, 430, 20, GW / 2, 430, 520); g.addColorStop(0, R.a + 'dd'); g.addColorStop(.35, R.a + '55'); g.addColorStop(1, '#00000000'); c.fillStyle = g; c.fillRect(0, 0, GW, GH);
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
  c.beginPath(); c.arc(0, 0, 232, 0, 7); c.fillStyle = R.warn ? rarityGrad(c, RH, -200, -200, 200, 200) : goldGrad(c, -200, -200, 200, 200); c.fill();
  c.shadowColor = 'transparent';
  c.beginPath(); c.arc(0, 0, 214, 0, 7); c.fillStyle = R.warn ? '#3b0509' : '#0a0f20'; c.fill();
  g = c.createRadialGradient(-40, -70, 10, 0, 0, 214);
  if (R.warn) { g.addColorStop(0, '#fffdf8'); g.addColorStop(.55, '#f2e6d6'); g.addColorStop(1, '#cdbca9'); }
  else { g.addColorStop(0, R.a); g.addColorStop(.55, R.b); g.addColorStop(1, '#060a18'); }
  c.beginPath(); c.arc(0, 0, 204, 0, 7); c.fillStyle = g; c.fill();
  c.strokeStyle = '#ffffff44'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 196, Math.PI * 1.08, Math.PI * 1.75); c.stroke();
  c.strokeStyle = R.warn ? rarityGrad(c, RH, 200, 200, -200, -200) : goldGrad(c, 200, 200, -200, -200); c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 178, 0, 7); c.stroke();
  // ticks
  c.strokeStyle = R.warn ? '#8c1220aa' : '#ffe49a99'; c.lineWidth = 3; for (let i = 0; i < 48; i++) { c.rotate(Math.PI * 2 / 48); c.beginPath(); c.moveTo(0, -214); c.lineTo(0, -(i % 4 === 0 ? 198 : 206)); c.stroke(); }
  c.restore();
  /* أيقونة الكارت: مسارات SVG ملونة بلون الكارت، كبيرة وواضحة جوه الميدالية */
  {
    const iconName = glyphNameFor(card.icon);
    const tint = cardTint(card, R);
    const IX = GW / 2, IY = 430, IS = 258;
    c.save();
    /* قرص غامق خفيف ورا الأيقونة عشان لونها يبان على أي ميدالية */
    const bgG = c.createRadialGradient(IX, IY, 8, IX, IY, IS * 0.54);
    bgG.addColorStop(0, 'rgba(6,10,26,.58)'); bgG.addColorStop(.72, 'rgba(6,10,26,.34)'); bgG.addColorStop(1, 'rgba(6,10,26,0)');
    c.fillStyle = bgG; c.beginPath(); c.arc(IX, IY, IS * 0.54, 0, 7); c.fill();
    c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 16; c.shadowOffsetY = 8;
    drawGlyph(c, iconName, IX, IY, IS, tint);
    c.restore();
  }
  // deck chip
  c.save(); c.translate(0, 16); const warnChip = card.deck === 'stamp';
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
  c.lineWidth = 5; c.strokeStyle = R.warn ? rarityGrad(c, RH, 0, py, GW, py + 104) : goldGrad(c, 0, py, GW, py + 104); c.stroke();
  c.globalAlpha = .18; c.fillStyle = '#fff'; c.fillRect(60, py + 4, GW - 120, 36); c.globalAlpha = 1;
  /* العنوان بيصغّر نفسه لو عدّى عرض اللوحة — ممنوع يتقص من الجناب */
  let tf = 62; c.direction = 'rtl';
  do { c.font = `900 ${tf}px Cairo`; if (c.measureText(card.title).width <= 560 || tf <= 40) break; tf -= 3; } while (true);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const tg = c.createLinearGradient(0, py + 20, 0, py + 84);
  if (R.warn) { tg.addColorStop(0, '#fff2f3'); tg.addColorStop(.55, '#ff8f99'); tg.addColorStop(1, '#c4101f'); }
  else { tg.addColorStop(0, '#fffef0'); tg.addColorStop(.55, '#ffdd55'); tg.addColorStop(1, '#e8a412'); } c.fillStyle = tg; c.shadowColor = '#000'; c.shadowBlur = 8; c.shadowOffsetY = 4; c.fillText(card.title, GW / 2, py + 56); c.restore();
  /* الوصف: منطقة آمنة فوق شريط الديالوج (y 790..905) — الخط بيصغّر لحد ما النص كله يدخل، ومفيش قصّ أسطر أبدًا */
  c.save(); c.direction = 'rtl'; c.textAlign = 'center'; c.fillStyle = '#ffffff'; c.textBaseline = 'middle'; c.shadowColor = '#000'; c.shadowBlur = 9; c.shadowOffsetY = 2;
  /* الوصف: مسافة ثابتة من لوحة الاسم (GAP) مهما كان طول الاسم، وارتفاع سطر 1.5 للتشكيل */
  const TOP = 780, ZB = 916, GAP = 22;
  let df = 34, lines = [];
  for (const f of [42, 40, 37, 34, 31, 28, 25, 22, 20, 18]) { df = f; c.font = `800 ${f}px Cairo`; lines = wrap(c, card.text, 580); if (GAP + lines.length * Math.round(f * 1.5) <= ZB - TOP) break; }
  const lh = Math.round(df * 1.5);
  const y0 = TOP + GAP + lh / 2;
  lines.forEach((l, i) => c.fillText(l, GW / 2, y0 + i * lh)); c.restore();
  // value badge (اختياري: اللي مالوش قيمة متعرضش شارة)
  if (card.val) {
  c.save(); c.font = '900 40px Cairo'; c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'middle'; const vw = c.measureText(card.val).width + 80;
  rrect(c, GW / 2 - vw / 2, 986, vw, 62, 31); g = c.createLinearGradient(0, 986, 0, 1048); g.addColorStop(0, R.a); g.addColorStop(1, R.b); c.fillStyle = g; c.fill(); c.lineWidth = 3; c.strokeStyle = '#fff6'; c.stroke(); c.fillStyle = '#fff'; c.shadowColor = '#0008'; c.shadowBlur = 6; c.fillText(card.val, GW / 2, 1018); c.restore();
  }
  // rarity gems top corners
  for (const sx of [1, -1]) { c.save(); c.translate(GW / 2 + sx * 250, 92); c.rotate(Math.PI / 4); const gg = c.createLinearGradient(-16, -16, 16, 16); gg.addColorStop(0, '#fff'); gg.addColorStop(.4, R.a); gg.addColorStop(1, R.b); c.fillStyle = gg; c.fillRect(-16, -16, 32, 32); c.strokeStyle = goldGrad(c, -20, -20, 20, 20); c.lineWidth = 4; c.strokeRect(-16, -16, 32, 32); c.restore(); }
  // vignette
  g = c.createRadialGradient(GW / 2, GH / 2, 300, GW / 2, GH / 2, 800); g.addColorStop(0, '#00000000'); g.addColorStop(1, '#000000aa'); c.fillStyle = g; c.fillRect(0, 0, GW, GH);
  // top gloss
  c.save(); c.globalCompositeOperation = 'screen'; g = c.createLinearGradient(0, 0, GW, GH * .55); g.addColorStop(0, '#ffffff12'); g.addColorStop(.5, '#ffffff04'); g.addColorStop(1, '#00000000'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.lineTo(GW, 0); c.lineTo(0, GH * .6); c.fill(); c.restore();
  // grain
  const r = rng(String(card.id || '').length * 977 + (String(card.icon || card.title || 'x').codePointAt(0) || 0)); c.save(); c.globalAlpha = .05; for (let i = 0; i < 5000; i++) { c.fillStyle = r() > .5 ? '#fff' : '#000'; c.fillRect(r() * GW, r() * GH, 2, 2); } c.restore();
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
  if (frame) { c.save(); c.globalCompositeOperation = 'hue'; c.fillStyle = frame; c.fillRect(0, 0, GW, GH); c.restore(); }
  return cv;
}

/* وش الكارت كرابط صورة جاهز للعرض في الديالوج — دقة عالية ثابتة + كاش */
const _urlCache = {};
export function cardFaceUrl(card, scale = 2, frame = null) {
  /* الكروت الأسطورية بتشارك كروت عادية في نفس الـ id، فالكاش لازم يفرّق بالديك والعنوان */
  const key = `${card.deck || ''}:${card.id}:${card.title || ''}@${scale}@${frame || ''}`;
  if (!_urlCache[key]) _urlCache[key] = makeFrontCanvas(card, scale, frame).toDataURL('image/png');
  return _urlCache[key];
}
