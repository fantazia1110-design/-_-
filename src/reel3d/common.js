import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
export { THREE };

import { LIVE } from './cards.js';
export const byId = id => LIVE.find(c => c.id === id);
export const CARDS_OLD = [
  { id: 'c1', deck: 'chance', icon: '💸', title: 'تحويل بنكي', text: 'وصلك إشعار تحويل من عميل قديم: 1.5 مليون.', val: '+1.5 مليون', r: 'epic' },
  { id: 'c2', deck: 'chance', icon: '📈', title: 'أسهمك طلعت!', text: 'اشتريت أسهم صح في الوقت الصح: +2 مليون.', val: '+2 مليون', r: 'gold' },
  { id: 'c3', deck: 'chance', icon: '💡', title: 'فاتورة الكهرباء', text: 'الفاتورة جت نار الشهر ده: ادفع 600 ألف.', val: '-600 ألف', r: 'red' },
  { id: 'c4', deck: 'chance', icon: '📸', title: 'رادار الدائري', text: 'غرامة سرعة على الدائري: ادفع 800 ألف.', val: '-800 ألف', r: 'red' },
  { id: 'c5', deck: 'chance', icon: '⏪', title: 'رجّع 3 خطوات', text: 'سكتك اتغيّرت! ارجع 3 خانات لورا.', val: '3 خانات', r: 'blue' },
  { id: 'c6', deck: 'chance', icon: '🚀', title: 'اتقدّم 4 خطوات', text: 'مواصلة سريعة: اتقدم 4 خانات.', val: '+4 خانات', r: 'blue' },
  { id: 'c7', deck: 'chance', icon: '🏁', title: 'ارجع البداية', text: 'روح للبداية واقبض مرتبك.', val: 'البداية', r: 'epic' },
  { id: 'c8', deck: 'chance', icon: '🎂', title: 'عيد ميلادك', text: 'كل لاعب يديك 300 ألف هدية!', val: '+300 ألف', r: 'epic' },
  { id: 's1', deck: 'stamp', icon: '🦅', title: 'رد ضرايب', text: 'المحكمة: استرديت ضرايب 1 مليون.', val: '+1 مليون', r: 'epic' },
  { id: 's3', deck: 'stamp', icon: '🏅', title: 'مكافأة حكومية', text: 'المحكمة: مكافأة استثمار 2.5 مليون.', val: '+2.5 مليون', r: 'gold' },
  { id: 's6', deck: 'stamp', icon: '🚝', title: 'تذكرة مونوريل', text: 'اركب المونوريل: روح لمحطة المونوريل.', val: 'مونوريل', r: 'blue' },
  { id: 's8', deck: 'stamp', icon: '🤝', title: 'مناقصة ناجحة', text: 'كل لاعب يدفعلك 250 ألف.', val: '+250 ألف', r: 'epic' },
];
export const CARDS = LIVE;
export const RAR = {
  blue:   { name: 'نادر',   a: '#2e8bff', b: '#0a2a66', c: '#7fc0ff', hex: 0x3a96ff },
  epic:   { name: 'ملحمي',  a: '#a455ff', b: '#2c0f63', c: '#d6a8ff', hex: 0xa85cff },
  red:    { name: 'عادي',   a: '#ff4d6a', b: '#5a0f22', c: '#ff9fb0', hex: 0xff4d6a },
  gold:   { name: 'أسطوري', a: '#ffc233', b: '#6a3a05', c: '#fff0a8', hex: 0xffc233 },
};

export const W = 1080, H = 1920;
export const CW = 1.0, CH = 1.42, CD = 0.035;

export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const eOut3 = t => 1 - Math.pow(1 - clamp(t), 3);
export const eOut4 = t => 1 - Math.pow(1 - clamp(t), 4);
export const eOut5 = t => 1 - Math.pow(1 - clamp(t), 5);
export const eIn3 = t => Math.pow(clamp(t), 3);
export const eIO3 = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const eBack = t => { t = clamp(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
export const eElastic = t => { t = clamp(t); if (t === 0 || t === 1) return t; return Math.pow(2, -10 * t) * Math.sin((t * 10 - .75) * (2 * Math.PI / 3)) + 1; };

export const VIEW = { W: 1080, H: 1920 };
export async function loadFonts() { try { await Promise.all([document.fonts.load('900 30px Cairo'), document.fonts.load('600 30px Cairo'), document.fonts.load('40px "Noto Color Emoji"')]); await document.fonts.ready; } catch (e) {} }

function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function wrap(c, text, maxW) { const words = text.split(' '); const lines = []; let cur = ''; for (const w of words) { const t = cur ? cur + ' ' + w : w; if (c.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur); return lines; }
let TEXS = 1; export const setTexScale = (v) => { TEXS = v; };
const GW = 768, GH = 1088;

function goldGrad(c, x0, y0, x1, y1) { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#fff3b8'); g.addColorStop(.25, '#e8b64a'); g.addColorStop(.5, '#8a5a12'); g.addColorStop(.72, '#f5d27a'); g.addColorStop(1, '#a8741c'); return g; }

export function makeFrontCanvas(card, scale = TEXS) {
  const cv = document.createElement('canvas'); cv.width = Math.round(GW * scale); cv.height = Math.round(GH * scale); const c = cv.getContext('2d'); c.scale(scale, scale);
  const R = RAR[card.r];
  c.clearRect(0, 0, GW, GH);
  rrect(c, 0, 0, GW, GH, 44); c.save(); c.clip();
  // base
  let g = c.createLinearGradient(0, 0, 0, GH); g.addColorStop(0, '#0b1226'); g.addColorStop(.45, R.b); g.addColorStop(1, '#050812'); c.fillStyle = g; c.fillRect(0, 0, GW, GH);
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
  c.beginPath(); c.arc(0, 0, 232, 0, 7); c.fillStyle = goldGrad(c, -200, -200, 200, 200); c.fill();
  c.shadowColor = 'transparent';
  c.beginPath(); c.arc(0, 0, 214, 0, 7); c.fillStyle = '#0a0f20'; c.fill();
  g = c.createRadialGradient(-40, -70, 10, 0, 0, 214); g.addColorStop(0, R.a); g.addColorStop(.55, R.b); g.addColorStop(1, '#060a18'); c.beginPath(); c.arc(0, 0, 204, 0, 7); c.fillStyle = g; c.fill();
  c.strokeStyle = '#ffffff44'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 196, Math.PI * 1.08, Math.PI * 1.75); c.stroke();
  c.strokeStyle = goldGrad(c, 200, 200, -200, -200); c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 178, 0, 7); c.stroke();
  // ticks
  c.strokeStyle = '#ffe49a99'; c.lineWidth = 3; for (let i = 0; i < 48; i++) { c.rotate(Math.PI * 2 / 48); c.beginPath(); c.moveTo(0, -214); c.lineTo(0, -(i % 4 === 0 ? 198 : 206)); c.stroke(); }
  c.restore();
  // emoji
  c.save(); const oc = document.createElement('canvas'); oc.width = oc.height = 360; const o = oc.getContext('2d'); o.font = '230px "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif'; o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillText(card.icon, 180, 192); o.globalCompositeOperation = 'source-atop'; const og = o.createLinearGradient(0, 40, 0, 330); og.addColorStop(0, 'rgba(255,230,170,0.10)'); og.addColorStop(1, 'rgba(10,15,40,0.45)'); o.fillStyle = og; o.fillRect(0, 0, 360, 360);
c.shadowColor = '#000a'; c.shadowBlur = 26; c.shadowOffsetY = 16; c.drawImage(oc, GW / 2 - 180, 446 - 180 - 12); c.shadowColor = R.a; c.shadowBlur = 40; c.shadowOffsetY = 0; c.globalAlpha = .35; c.drawImage(oc, GW / 2 - 180, 446 - 180 - 12); c.restore();
  // deck chip
  c.save(); const chipT = card.deck === 'stamp' ? 'محكمة' : 'إشعار'; c.font = '900 30px Cairo'; c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const cw = c.measureText(chipT).width + 70; rrect(c, GW / 2 - cw / 2, 62, cw, 52, 26); c.fillStyle = '#05091acc'; c.fill(); c.strokeStyle = goldGrad(c, 0, 0, GW, 0); c.lineWidth = 3; c.stroke(); c.fillStyle = '#ffe9a8'; c.fillText(chipT, GW / 2, 90); c.restore();
  // plaque
  c.save(); const py = 700; c.shadowColor = '#000b'; c.shadowBlur = 24; c.shadowOffsetY = 10;
  c.beginPath(); c.moveTo(60, py); c.lineTo(GW - 60, py); c.lineTo(GW - 30, py + 52); c.lineTo(GW - 60, py + 104); c.lineTo(60, py + 104); c.lineTo(30, py + 52); c.closePath();
  g = c.createLinearGradient(0, py, 0, py + 104); g.addColorStop(0, '#1b2444'); g.addColorStop(1, '#070b18'); c.fillStyle = g; c.fill(); c.shadowColor = 'transparent';
  c.lineWidth = 5; c.strokeStyle = goldGrad(c, 0, py, GW, py + 104); c.stroke();
  c.globalAlpha = .18; c.fillStyle = '#fff'; c.fillRect(60, py + 4, GW - 120, 36); c.globalAlpha = 1;
  c.font = '900 62px Cairo'; c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const tg = c.createLinearGradient(0, py + 20, 0, py + 84); tg.addColorStop(0, '#fffbe0'); tg.addColorStop(.55, '#ffd76a'); tg.addColorStop(1, '#d99a2a'); c.fillStyle = tg; c.shadowColor = '#000'; c.shadowBlur = 8; c.shadowOffsetY = 4; c.fillText(card.title, GW / 2, py + 56); c.restore();
  // description
  c.save(); c.font = '600 36px Cairo'; c.direction = 'rtl'; c.textAlign = 'center'; c.fillStyle = '#d9e2ff'; c.textBaseline = 'middle';
  const lines = wrap(c, card.text, 580); lines.slice(0, 3).forEach((l, i) => c.fillText(l, GW / 2, 858 + i * 46)); c.restore();
  // value badge
  c.save(); c.font = '900 40px Cairo'; c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'middle'; const vw = c.measureText(card.val).width + 80;
  rrect(c, GW / 2 - vw / 2, 986, vw, 62, 31); g = c.createLinearGradient(0, 986, 0, 1048); g.addColorStop(0, R.a); g.addColorStop(1, R.b); c.fillStyle = g; c.fill(); c.lineWidth = 3; c.strokeStyle = '#fff6'; c.stroke(); c.fillStyle = '#fff'; c.shadowColor = '#0008'; c.shadowBlur = 6; c.fillText(card.val, GW / 2, 1018); c.restore();
  // rarity gems top corners
  for (const sx of [1, -1]) { c.save(); c.translate(GW / 2 + sx * 250, 92); c.rotate(Math.PI / 4); const gg = c.createLinearGradient(-16, -16, 16, 16); gg.addColorStop(0, '#fff'); gg.addColorStop(.4, R.a); gg.addColorStop(1, R.b); c.fillStyle = gg; c.fillRect(-16, -16, 32, 32); c.strokeStyle = goldGrad(c, -20, -20, 20, 20); c.lineWidth = 4; c.strokeRect(-16, -16, 32, 32); c.restore(); }
  // vignette
  g = c.createRadialGradient(GW / 2, GH / 2, 300, GW / 2, GH / 2, 800); g.addColorStop(0, '#00000000'); g.addColorStop(1, '#000000aa'); c.fillStyle = g; c.fillRect(0, 0, GW, GH);
  // top gloss
  c.save(); c.globalCompositeOperation = 'screen'; g = c.createLinearGradient(0, 0, GW, GH * .55); g.addColorStop(0, '#ffffff30'); g.addColorStop(.5, '#ffffff08'); g.addColorStop(1, '#00000000'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.lineTo(GW, 0); c.lineTo(0, GH * .6); c.fill(); c.restore();
  // grain
  const r = rng(card.id.length * 977 + card.icon.codePointAt(0)); c.save(); c.globalAlpha = .05; for (let i = 0; i < 5000; i++) { c.fillStyle = r() > .5 ? '#fff' : '#000'; c.fillRect(r() * GW, r() * GH, 2, 2); } c.restore();
  c.restore();
  // frame (on top, unclipped edges)
  c.lineWidth = 26; c.strokeStyle = goldGrad(c, 0, 0, GW, GH); rrect(c, 13, 13, GW - 26, GH - 26, 36); c.stroke();
  c.lineWidth = 3; c.strokeStyle = '#fff7c9aa'; rrect(c, 4, 4, GW - 8, GH - 8, 42); c.stroke();
  c.lineWidth = 3; c.strokeStyle = '#3a2204cc'; rrect(c, 28, 28, GW - 56, GH - 56, 26); c.stroke();
  c.lineWidth = 2; c.strokeStyle = R.c + '99'; rrect(c, 40, 40, GW - 80, GH - 80, 20); c.stroke();
  // corner studs
  for (const [x, y] of [[44, 44], [GW - 44, 44], [44, GH - 44], [GW - 44, GH - 44]]) { const gg = c.createRadialGradient(x - 4, y - 4, 1, x, y, 14); gg.addColorStop(0, '#fff'); gg.addColorStop(.5, '#f0c050'); gg.addColorStop(1, '#6a4408'); c.fillStyle = gg; c.beginPath(); c.arc(x, y, 12, 0, 7); c.fill(); }
  return cv;
}

export function makeBackCanvas() {
  const cv = document.createElement('canvas'); cv.width = GW * TEXS; cv.height = GH * TEXS; const c = cv.getContext('2d'); c.scale(TEXS, TEXS);
  rrect(c, 0, 0, GW, GH, 44); c.save(); c.clip();
  let g = c.createLinearGradient(0, 0, GW, GH); g.addColorStop(0, '#16224a'); g.addColorStop(.5, '#0a1130'); g.addColorStop(1, '#050918'); c.fillStyle = g; c.fillRect(0, 0, GW, GH);
  c.save(); c.globalAlpha = .35; c.strokeStyle = '#e8b64a'; c.lineWidth = 2;
  for (let y = 70; y < GH - 40; y += 54) for (let x = 70 + ((y / 54) % 2) * 27; x < GW - 40; x += 54) { c.beginPath(); c.moveTo(x, y - 20); c.lineTo(x + 20, y); c.lineTo(x, y + 20); c.lineTo(x - 20, y); c.closePath(); c.stroke(); }
  c.restore();
  g = c.createRadialGradient(GW / 2, GH / 2, 40, GW / 2, GH / 2, 360); g.addColorStop(0, '#2e4a9a'); g.addColorStop(1, '#00000000'); c.fillStyle = g; c.fillRect(0, 0, GW, GH);
  c.save(); c.translate(GW / 2, GH / 2); c.shadowColor = '#000c'; c.shadowBlur = 40; c.beginPath(); c.arc(0, 0, 240, 0, 7); c.fillStyle = goldGrad(c, -220, -220, 220, 220); c.fill(); c.shadowColor = 'transparent';
  c.beginPath(); c.arc(0, 0, 218, 0, 7); c.fillStyle = '#090f28'; c.fill(); c.strokeStyle = goldGrad(c, 220, 220, -220, -220); c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 196, 0, 7); c.stroke();
  c.font = '240px "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = '#ffc233'; c.shadowBlur = 40; c.fillText('🦅', 0, 14); c.restore();
  c.save(); c.font = '900 52px Cairo'; c.direction = 'rtl'; c.textAlign = 'center'; c.fillStyle = goldGrad(c, 0, 0, GW, 0); c.fillText('بنك الحظ', GW / 2, 250); c.fillText('بنك الحظ', GW / 2, GH - 210); c.restore();
  g = c.createLinearGradient(0, 0, GW, GH * .55); g.addColorStop(0, '#ffffff22'); g.addColorStop(1, '#00000000'); c.fillStyle = g; c.fillRect(0, 0, GW, GH);
  c.restore();
  c.lineWidth = 26; c.strokeStyle = goldGrad(c, 0, 0, GW, GH); rrect(c, 13, 13, GW - 26, GH - 26, 36); c.stroke();
  c.lineWidth = 3; c.strokeStyle = '#fff7c9aa'; rrect(c, 4, 4, GW - 8, GH - 8, 42); c.stroke();
  c.lineWidth = 3; c.strokeStyle = '#3a2204cc'; rrect(c, 28, 28, GW - 56, GH - 56, 26); c.stroke();
  return cv;
}

function tex(cv) { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }
const roundedShape = (() => { const s = new THREE.Shape(); const w = CW / 2, h = CH / 2, r = 0.065; s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); return s; })();

let _backTex, _edgeMat, _geo; const _ftc = {};
const sheenVert = `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`;
const sheenFrag = `uniform float uSheen; uniform float uHolo; uniform vec3 uTint; uniform sampler2D uMask; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
 vec3 hue(float h){ return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); }
 void main(){ float a=texture2D(uMask,vUv).a; float d=(vUv.x*0.8+vUv.y*0.6); float band=exp(-pow((d-uSheen)*7.,2.)); float band2=exp(-pow((d-uSheen+0.12)*18.,2.))*.5;
 float fres=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.);
 vec3 holo=hue(fract(vUv.x*.6+vUv.y*.9+uSheen*.5))*uHolo*(0.25+fres);
 vec3 col=(vec3(1.,.97,.88)*(band+band2)*.28+holo*.15+uTint*fres*.12);
 gl_FragColor=vec4(col*a,a*clamp(band+band2+length(holo)*.4+fres*.15,0.,1.)); }`;

export function makeCard(card, opts = {}) {
  const g = new THREE.Group();
  if (!_geo) {
    _geo = new THREE.ExtrudeGeometry(roundedShape, { depth: CD, bevelEnabled: true, bevelThickness: .008, bevelSize: .008, bevelSegments: 3, curveSegments: 14 });
    _geo.translate(0, 0, -CD / 2);
    const uv = _geo.attributes.uv, pos = _geo.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) / CW) + .5, (pos.getY(i) / CH) + .5);
    _edgeMat = new THREE.MeshStandardMaterial({ color: 0xd9a63a, metalness: 1, roughness: .3, envMapIntensity: .8 });
    _backTex = tex(makeBackCanvas());
  }
  /* وش الكارت الفائز دايمًا بدقة كاملة (scale 1.5) حتى في وضع الأداء — التخفيض على كروت الشريط بس */
  const ts = opts.texScale ?? TEXS;
  const ft = (_ftc[`${card.id}@${ts}`] ||= tex(makeFrontCanvas(card, ts)));
  const front = new THREE.MeshPhysicalMaterial({ map: ft, color: 0x141414, roughness: .5, metalness: 0, clearcoat: .2, clearcoatRoughness: .3, envMapIntensity: .18, emissive: 0xffffff, emissiveMap: ft, emissiveIntensity: .88 });
  const body = new THREE.Mesh(_geo, [front, _edgeMat]); g.add(body);
  const backMat = new THREE.MeshPhysicalMaterial({ map: _backTex, color: 0x141414, roughness: .5, metalness: 0, clearcoat: 1, clearcoatRoughness: .12, envMapIntensity: .4, emissive: 0xffffff, emissiveMap: _backTex, emissiveIntensity: .8 });
  const back = new THREE.Mesh(new THREE.ShapeGeometry(roundedShape, 14), backMat);
  const bg = back.geometry; const bu = bg.attributes.uv, bp = bg.attributes.position; for (let i = 0; i < bu.count; i++) bu.setXY(i, 1 - ((bp.getX(i) / CW) + .5), (bp.getY(i) / CH) + .5);
  back.rotation.y = Math.PI; back.position.z = -CD / 2 - .0105; g.add(back);
  const sheenMat = new THREE.ShaderMaterial({ uniforms: { uSheen: { value: -1 }, uHolo: { value: card.r === 'gold' || card.r === 'epic' ? 1 : .5 }, uTint: { value: new THREE.Color(RAR[card.r].hex) }, uMask: { value: ft } }, vertexShader: sheenVert, fragmentShader: sheenFrag, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const sh = new THREE.Mesh(new THREE.ShapeGeometry(roundedShape, 14), sheenMat); const su = sh.geometry.attributes.uv, sp = sh.geometry.attributes.position; for (let i = 0; i < su.count; i++) su.setXY(i, (sp.getX(i) / CW) + .5, (sp.getY(i) / CH) + .5);
  sh.position.z = CD / 2 + .0105; g.add(sh);
  g.userData = { front, back: backMat, sheen: sheenMat, card, body };
  g.userData.setDim = (d) => { front.emissiveIntensity = .88 * d + (g.userData.glow || 0); backMat.emissiveIntensity = .8 * d; g.userData.dim = d; };
  g.userData.setGlow = (v) => { g.userData.glow = v; front.emissiveIntensity = .88 * (g.userData.dim ?? 1) + v; };
  return g;
}

export function softTex(kind = 'soft') {
  const s = 256, cv = document.createElement('canvas'); cv.width = cv.height = s; const c = cv.getContext('2d');
  if (kind === 'soft') { const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, '#fff'); g.addColorStop(.15, '#ffffff99'); g.addColorStop(.35, '#ffffff38'); g.addColorStop(.6, '#ffffff0c'); g.addColorStop(.85, '#ffffff02'); g.addColorStop(1, '#0000'); c.fillStyle = g; c.fillRect(0, 0, s, s); }
  if (kind === 'star') { c.translate(s / 2, s / 2); const g = c.createRadialGradient(0, 0, 0, 0, 0, s / 2); g.addColorStop(0, '#fff'); g.addColorStop(.12, '#fffc'); g.addColorStop(1, '#0000'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, s / 2, 0, 7); c.globalAlpha = .55; c.fill(); c.globalAlpha = 1; for (let i = 0; i < 2; i++) { c.save(); c.rotate(i * Math.PI / 2); const lg = c.createLinearGradient(-s / 2, 0, s / 2, 0); lg.addColorStop(0, '#0000'); lg.addColorStop(.5, '#fff'); lg.addColorStop(1, '#0000'); c.fillStyle = lg; c.fillRect(-s / 2, -3, s, 6); c.restore(); } }
  if (kind === 'ring') { c.strokeStyle = '#fff'; c.lineWidth = s * .018; c.shadowColor = '#fff'; c.shadowBlur = s * .04; c.beginPath(); c.arc(s / 2, s / 2, s * .42, 0, 7); c.stroke(); c.stroke(); }
  if (kind === 'rays') { c.translate(s / 2, s / 2); const n = 36; for (let i = 0; i < n; i++) { c.rotate(Math.PI * 2 / n); const w = (i % 3 === 0 ? 4 : 1.6) * (.7 + (i * 37 % 7) / 9); const g = c.createLinearGradient(0, -s * .12, 0, -s / 2); g.addColorStop(0, '#fff0'); g.addColorStop(.25, '#fffa'); g.addColorStop(1, '#fff0'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.lineTo(-w, -s / 2); c.lineTo(w, -s / 2); c.fill(); } }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function sprite(kind, color, size, blend = THREE.AdditiveBlending) {
  const m = new THREE.SpriteMaterial({ map: softTex(kind), color, transparent: true, blending: blend, depthWrite: false, opacity: 1 });
  const s = new THREE.Sprite(m); s.scale.setScalar(size); return s;
}
export function planeSprite(kind, color, w, h) {
  const m = new THREE.MeshBasicMaterial({ map: softTex(kind), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}

// deterministic particles
export class Particles {
  constructor(n, tex) {
    this.n = n; this.geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 3); this.col = new Float32Array(n * 4); this.siz = new Float32Array(n);
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.geo.setAttribute('color', new THREE.BufferAttribute(this.col, 4));
    this.geo.setAttribute('size', new THREE.BufferAttribute(this.siz, 1));
    this.mat = new THREE.ShaderMaterial({ uniforms: { uTex: { value: tex }, uScale: { value: VIEW.H * .5 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec4 color; attribute float size; varying vec4 vC; uniform float uScale; void main(){ vC=color; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=size*uScale/ -mv.z; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform sampler2D uTex; varying vec4 vC; void main(){ vec4 t=texture2D(uTex,gl_PointCoord); gl_FragColor=vec4(vC.rgb*t.rgb*vC.a, t.a*vC.a); }` });
    this.pts = new THREE.Points(this.geo, this.mat); this.pts.frustumCulled = false; this.defs = [];
  }
  // def: {t0, life, p:[x,y,z], v:[..], g:[..], size, color:[r,g,b], drag}
  add(d) { this.defs.push(d); }
  update(t) {
    const n = this.n; for (let i = 0; i < n; i++) {
      const d = this.defs[i]; if (!d) { this.col[i * 4 + 3] = 0; continue; }
      const a = t - d.t0; if (a < 0 || a > d.life) { this.col[i * 4 + 3] = 0; continue; }
      const k = d.drag ? (1 - Math.exp(-d.drag * a)) / d.drag : a;
      const g = d.g || [0, 0, 0];
      this.pos[i * 3] = d.p[0] + d.v[0] * k + .5 * g[0] * a * a; this.pos[i * 3 + 1] = d.p[1] + d.v[1] * k + .5 * g[1] * a * a; this.pos[i * 3 + 2] = d.p[2] + d.v[2] * k + .5 * g[2] * a * a;
      const u = a / d.life; const fade = (d.fadeIn ? sstep(0, d.fadeIn, u) : 1) * Math.pow(1 - u, d.fadePow || 1.4);
      const tw = d.twinkle ? .65 + .35 * Math.sin(a * d.twinkle + d.t0 * 17) : 1;
      this.col[i * 4] = d.color[0]; this.col[i * 4 + 1] = d.color[1]; this.col[i * 4 + 2] = d.color[2]; this.col[i * 4 + 3] = fade * tw * (d.bright || 1);
      this.siz[i] = d.size * (d.shrink ? (1 - u * .7) : 1);
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.color.needsUpdate = true; this.geo.attributes.size.needsUpdate = true;
  }
}
export const hexRGB = h => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];

const FX = {
  uniforms: { tDiffuse: { value: null }, uBlur: { value: 0 }, uCA: { value: .0007 }, uVig: { value: .55 }, uTime: { value: 0 }, uFlash: { value: 0 }, uFlashCol: { value: new THREE.Color(1, .9, .6) }, uGrade: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uBlur,uCA,uVig,uTime,uFlash,uGrade; uniform vec3 uFlashCol; varying vec2 vUv;
  float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  void main(){ vec2 c=vUv-.5; float r=length(c); vec2 ca=c*uCA*(1.+r*3.);
   vec3 col=vec3(0.); float wsum=0.;
   for(int i=-8;i<=8;i++){ float f=float(i)/8.; float w=exp(-f*f*2.2); vec2 o=vec2(f*uBlur,0.);
     col+=vec3(texture2D(tDiffuse,vUv+o+ca).r,texture2D(tDiffuse,vUv+o).g,texture2D(tDiffuse,vUv+o-ca).b)*w; wsum+=w; }
   col/=wsum;
   col*=1.-uVig*smoothstep(.25,.85,r)*1.0;
   col+=uFlashCol*uFlash;
   col=mix(vec3(dot(col,vec3(.299,.587,.114))),col,1.08);
   col+= (h(vUv*vec2(1080.,1920.)+uTime)-.5)*.022;
   gl_FragColor=vec4(col,1.); }`,
};

export function createStage({ canvas, width, height, dpr = 1, bloom = [0.55, 0.55, 0.9], exposure = 1.0, lowEnd = false } = {}) {
  setTexScale(lowEnd ? .5 : 1);
  VIEW.W = width * dpr; VIEW.H = height * dpr;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lowEnd, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(dpr); renderer.setSize(width, height, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = exposure;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  const asp = width / height;
  const camera = new THREE.PerspectiveCamera(asp > 1 ? 25 : 32, asp, .1, 100);
  const rt = new THREE.WebGLRenderTarget(width * dpr, height * dpr, { type: THREE.HalfFloatType, samples: lowEnd ? 0 : 2 });
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(1); composer.setSize(width * dpr, height * dpr);
  composer.addPass(new RenderPass(scene, camera));
  const bp = lowEnd ? { strength: 0 } : new UnrealBloomPass(new THREE.Vector2(width * dpr, height * dpr), bloom[0], bloom[1], bloom[2]); if (!lowEnd) composer.addPass(bp);
  composer.addPass(new OutputPass());
  const fx = new ShaderPass(FX); composer.addPass(fx);
  const adapt = () => { // وضع الأداء: قفل الـbloom ودقة 1x أثناء اللف لو الـfps نزل
    try {
      renderer.setPixelRatio(1); renderer.setSize(width, height, false);
      composer.setSize(width, height);
      if (bp && bp.enabled !== undefined) bp.enabled = false;
      if (bp) bp.strength = 0;
    } catch (e) {}
  };
  return { renderer, scene, camera, composer, bloom: bp, fx: fx.uniforms, adapt, render(t) { fx.uniforms.uTime.value = t; composer.render(); },
    dispose() { try { composer.dispose(); rt.dispose(); renderer.dispose(); renderer.forceContextLoss(); } catch (e) {} } };
}
