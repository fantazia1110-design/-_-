import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
export { THREE };

import { LIVE, byId } from './cards.js';
import { RARITY_META, rarityOf } from '../game/data';
import { RAR, rng, rrect, wrap, setTexScale, texScale, goldGrad, makeFrontCanvas } from './face.js';
export { RAR, rng, makeFrontCanvas, setTexScale };
export { byId };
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
export const W = 1080, H = 1920;
export const CW = 1.0, CH = 1.42, CD = 0.035;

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
/* icons: حروف الإيموجي الفعلية. document.fonts.load من غير نص بيرجّع [] ومش بيحمّل
   أي نطاق، فلازم نمرّر الحروف نفسها عشان وشوش الكروت تطلع صح من أول رسمة. */
export async function loadFonts(icons) { try { const t = [document.fonts.load('900 30px Cairo'), document.fonts.load('600 30px Cairo')]; if (icons) t.push(document.fonts.load('230px "Noto Color Emoji"', icons)); await Promise.all(t); await document.fonts.ready; } catch (e) {} }

const GW = 768, GH = 1088;



export function makeBackCanvas() {
  const TS = texScale(); const cv = document.createElement('canvas'); cv.width = GW * TS; cv.height = GH * TS; const c = cv.getContext('2d'); c.scale(TS, TS);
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

let _backTex, _edgeMat, _geo, _edgeRar; const _ftc = {};
const sheenVert = `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`;
const sheenFrag = `uniform float uSheen; uniform float uHolo; uniform float uFade; uniform vec3 uTint; uniform sampler2D uMask; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
 vec3 hue(float h){ return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); }
 void main(){ float a=texture2D(uMask,vUv).a; float d=(vUv.x*0.8+vUv.y*0.6); float band=exp(-pow((d-uSheen)*7.,2.)); float band2=exp(-pow((d-uSheen+0.12)*18.,2.))*.5;
 float fres=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.);
 vec3 holo=hue(fract(vUv.x*.6+vUv.y*.9+uSheen*.5))*uHolo*(0.25+fres);
 vec3 col=(vec3(1.,.97,.88)*(band+band2)*.28+holo*.15+uTint*fres*.12);
 gl_FragColor=vec4(col*a*uFade,a*clamp(band+band2+length(holo)*.4+fres*.15,0.,1.)*uFade); }`;

export function makeCard(card, opts = {}) {
  const g = new THREE.Group();
  if (!_geo) {
    _geo = new THREE.ExtrudeGeometry(roundedShape, { depth: CD, bevelEnabled: true, bevelThickness: .008, bevelSize: .008, bevelSegments: 2, curveSegments: 10 });
    _geo.translate(0, 0, -CD / 2);
    const uv = _geo.attributes.uv, pos = _geo.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) / CW) + .5, (pos.getY(i) / CH) + .5);
    _edgeMat = new THREE.MeshStandardMaterial({ color: 0xd9a63a, metalness: 1, roughness: .3, envMapIntensity: .8 });
    _edgeRar = {};
    _backTex = tex(makeBackCanvas());
  }
  /* وش الكارت الفائز دايمًا بدقة كاملة (scale 1.5) حتى في وضع الأداء، التخفيض على كروت الشريط بس */
  const ts = opts.texScale ?? texScale();
  /* إطار الكارت ثلاثي الأبعاد بلون الندرة (نفس لون الديالوج)، الكروت العادية تفضل دهبي */
  const rcol = card.deck === 'legend' ? RARITY_META[rarityOf(card.id)].color : null;
  const ft = (_ftc[`${card.id}@${ts}`] ||= tex(makeFrontCanvas(card, ts, rcol)));
  const front = new THREE.MeshPhysicalMaterial({ map: ft, color: 0x000000, roughness: .7, metalness: 0, clearcoat: 0, envMapIntensity: 0, specularIntensity: 0, emissive: 0xffffff, emissiveMap: ft, emissiveIntensity: 1.0, toneMapped: false }); /* وش الكارت: صفر انعكاس بيئة، الانعكاس كان بيرمي حجاب رمادي بيبهت الألوان الغامقة */
  const edgeMat = rcol ? ((_edgeRar[rcol] ||= new THREE.MeshStandardMaterial({ color: new THREE.Color(rcol), metalness: 1, roughness: .3, envMapIntensity: .8 }))) : _edgeMat;
  const body = new THREE.Mesh(_geo, [front, edgeMat]); g.add(body);
  const backMat = new THREE.MeshPhysicalMaterial({ map: _backTex, color: 0x141414, roughness: .5, metalness: 0, clearcoat: 1, clearcoatRoughness: .12, envMapIntensity: .4, emissive: 0xffffff, emissiveMap: _backTex, emissiveIntensity: .8 });
  const back = new THREE.Mesh(new THREE.ShapeGeometry(roundedShape, 10), backMat);
  const bg = back.geometry; const bu = bg.attributes.uv, bp = bg.attributes.position; for (let i = 0; i < bu.count; i++) bu.setXY(i, 1 - ((bp.getX(i) / CW) + .5), (bp.getY(i) / CH) + .5);
  back.rotation.y = Math.PI; back.position.z = -CD / 2 - .0105; g.add(back);
  const sheenMat = new THREE.ShaderMaterial({ uniforms: { uSheen: { value: -1 }, uFade: { value: 1 }, uHolo: { value: card.r === 'gold' || card.r === 'epic' ? 1 : .5 }, uTint: { value: new THREE.Color(RAR[card.r].hex) }, uMask: { value: ft } }, vertexShader: sheenVert, fragmentShader: sheenFrag, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const sh = new THREE.Mesh(new THREE.ShapeGeometry(roundedShape, 10), sheenMat); const su = sh.geometry.attributes.uv, sp = sh.geometry.attributes.position; for (let i = 0; i < su.count; i++) su.setXY(i, (sp.getX(i) / CW) + .5, (sp.getY(i) / CH) + .5);
  sh.position.z = CD / 2 + .0105; g.add(sh);
  g.userData = { front, back: backMat, sheen: sheenMat, card, body };
  g.userData.setDim = (d) => { front.emissiveIntensity = 1.0 * d + (g.userData.glow || 0); backMat.emissiveIntensity = .8 * d; g.userData.dim = d; };
  g.userData.setGlow = (v) => { g.userData.glow = v; front.emissiveIntensity = 1.0 * (g.userData.dim ?? 1) + v; };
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
  uniforms: { tDiffuse: { value: null }, uBlur: { value: 0 }, uCA: { value: 0 }, uVig: { value: .30 }, uTime: { value: 0 }, uFlash: { value: 0 }, uFlashCol: { value: new THREE.Color(1, .9, .6) }, uGrade: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uBlur,uCA,uVig,uTime,uFlash,uGrade; uniform vec3 uFlashCol; varying vec2 vUv;
  void main(){ vec2 c=vUv-.5; float r=length(c);
   vec3 col;
   if (uBlur < 0.0004) { col = texture2D(tDiffuse, vUv).rgb; }
   else { vec2 ca=c*uCA*(1.+r*3.); col=vec3(0.); float wsum=0.;
     for(int i=-8;i<=8;i++){ float f=float(i)/8.; float w=exp(-f*f*2.2); vec2 o=vec2(f*uBlur,0.);
       col+=vec3(texture2D(tDiffuse,vUv+o+ca).r,texture2D(tDiffuse,vUv+o).g,texture2D(tDiffuse,vUv+o-ca).b)*w; wsum+=w; }
     col/=wsum; }
   col*=1.-uVig*smoothstep(.25,.85,r)*1.0;
   col+=uFlashCol*uFlash;
   col=mix(vec3(dot(col,vec3(.299,.587,.114))),col,1.08);
   gl_FragColor=vec4(col,1.); }`,
};

export function createStage({ canvas, width, height, dpr = 1, exposure = 1.0, lowEnd = false, reuse = null } = {}) {
  setTexScale(lowEnd ? .5 : 1);
  VIEW.W = width * dpr; VIEW.H = height * dpr;
  /* إعادة استخدام نفس الـWebGL context بين الكشوف: البرامج والشيدرات بتفضل كومبايلد جواه،
     فأول فريم في الكشف التاني بيبقى رسم مش تجهيز. */
  let kept = false;
  const forceKeep = !!(reuse && reuse.forceKeep);
  try { kept = forceKeep || !!(reuse && reuse.renderer && reuse.renderer.getContext && !reuse.renderer.getContext().isContextLost()); } catch (e) { kept = forceKeep; }
  const renderer = (reuse && reuse.renderer && kept) ? reuse.renderer : new THREE.WebGLRenderer({ canvas, antialias: !lowEnd, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(dpr); renderer.setSize(width, height, false);
  renderer.toneMapping = THREE.NoToneMapping; // الألوان تطلع زي ما اترسمت بالظبط، مفيش غسيل
  const scene = new THREE.Scene();
  if (kept && reuse.env) { scene.environment = reuse.env; }
  else { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; }
  const asp = width / height;
  const camera = new THREE.PerspectiveCamera(asp > 1 ? 25 : 32, asp, .1, 100);
  const rt = new THREE.WebGLRenderTarget(width * dpr, height * dpr, { type: THREE.HalfFloatType, samples: lowEnd ? 0 : 2 });
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(1); composer.setSize(width * dpr, height * dpr);
  composer.addPass(new RenderPass(scene, camera));
  const bp = { strength: 0 }; // مفيش Bloom خالص: وش الكارت ونصوصه لازم يفضلوا حادّين
  composer.addPass(new OutputPass());
  const fx = new ShaderPass(FX); composer.addPass(fx);
  const adapt = () => { // وضع الأداء: قفل الـbloom ودقة 1x أثناء اللف لو الـfps نزل
    try {
      renderer.setPixelRatio(1); renderer.setSize(width, height, false);
      composer.setSize(width, height);
    } catch (e) {}
  };
  return { renderer, scene, camera, composer, bloom: bp, fx: fx.uniforms, adapt, kept, env: scene.environment, render(t) { fx.uniforms.uTime.value = t; composer.render(); },
    dispose() { try { composer.dispose(); rt.dispose(); if (!kept) { renderer.dispose(); renderer.forceContextLoss(); } } catch (e) {} } };
}
