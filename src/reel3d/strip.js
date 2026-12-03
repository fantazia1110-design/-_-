import { THREE, CARDS, byId, RAR, createStage, makeCard, sprite, planeSprite, Particles, softTex, hexRGB, rng, clamp, lerp, sstep, eOut3, eOut4, eBack, eIO3, eElastic } from './common.js';
import { makeBackdrop } from './backdrop.js';
export const DUR = 11;
const PITCH = 1.1, T0 = .6, T1 = 5.6;
let WIN = 33, N = 44;
let S, bd, cards = [], glows = [], marker, markerTop, markerBot, P, rays, ring, ring2, flashSpr, wcard, cam0 = [0, 0, 6.3];
/* ميلان الكارت الفائز مع لمس/سحب المستخدم بعد الكشف */
const tiltT = { x: 0, y: 0 }, tiltC = { x: 0, y: 0 };
export function setTilt(x, y) { tiltT.x = x; tiltT.y = y; }
const order = [];
function xoff(t) {
  const D = WIN * PITCH + .32;
  const p = clamp((t - T0) / (T1 - T0));
  const e = 1 - Math.pow(1 - p, 4.2);
  let x = D * e;
  const q = clamp((t - T1) / .55); x -= .32 * eBack(q) * (t > T1 ? 1 : 0) ; // settle onto center with overshoot
  return x;
}
export async function init(o) {
  if (o.stage.lowEnd) { N = 26; WIN = 19; }
  cards = []; glows = []; order.length = 0;
  S = createStage({ ...o.stage }); S.camera.position.set(...cam0);
  bd = makeBackdrop(S.scene, S.camera, { glow: 0x264a9a });
  const r = rng(11);
  const pool = ['red', 'red', 'blue', 'blue', 'epic', 'blue', 'red', 'epic', 'gold'];
  for (let i = 0; i < N; i++) {
    let c;
    if (i === WIN) c = o.winner;
    else { const cand = o.pool; c = cand[Math.floor(r() * cand.length)]; if (i === WIN - 1 || i === WIN + 1) c = cand[1 % cand.length]; if (i === WIN - 4) c = cand[2 % cand.length]; }
    order.push(c);
    const m = makeCard(c, i === WIN ? { texScale: 1.5 } : undefined); S.scene.add(m); cards.push(m);
    const gl = sprite('soft', RAR[c.r].hex, 2.3); gl.position.z = -.25; S.scene.add(gl); glows.push(gl);
  }
  // marker
  marker = planeSprite('soft', 0xffd56a, .09, 3.0); marker.position.z = .6; S.scene.add(marker);
  markerTop = sprite('star', 0xffe39a, .75); markerTop.position.set(0, .86, .9); S.scene.add(markerTop);
  markerBot = sprite('star', 0xffe39a, .75); markerBot.position.set(0, -.86, .9); S.scene.add(markerBot);
  P = new Particles(o.stage.lowEnd ? 240 : 520, softTex('soft')); S.scene.add(P.pts);
  const pr = rng(5);
  // burst at T1+.35
  for (let i = 0; i < 300; i++) { const a = pr() * Math.PI * 2, sp = 1.5 + pr() * 5.5; P.add({ t0: T1 + .3, life: 1.4 + pr() * 1.4, p: [0, .1, .9], v: [Math.cos(a) * sp, Math.sin(a) * sp * .8 + 1, (pr() - .3) * 2], g: [0, -3.2, 0], drag: 1.8, size: .05 + pr() * .13, color: pr() > .35 ? [1, .78, .25] : [1, .95, .7], bright: 1.3, twinkle: 18, shrink: true }); }
  // rising embers during hold
  for (let i = 0; i < 200; i++) P.add({ t0: T1 + .8 + pr() * 2.4, life: 2.2 + pr() * 1.5, p: [(pr() - .5) * 3, -1.6 - pr() * .4, .5 + pr()], v: [(pr() - .5) * .4, .8 + pr() * 1.2, 0], size: .03 + pr() * .07, color: [1, .8, .35], bright: 1, twinkle: 9, fadeIn: .15 });
  rays = planeSprite('rays', 0xffc94a, 7, 7); rays.position.z = -.3; S.scene.add(rays);
  ring = planeSprite('ring', 0xffe08a, 1, 1); ring.position.z = .7; S.scene.add(ring);
  ring2 = planeSprite('ring', 0xffffff, 1, 1); ring2.position.z = .7; S.scene.add(ring2);
  flashSpr = sprite('soft', 0xfff2c0, 5); flashSpr.position.z = .2; S.scene.add(flashSpr);
  wcard = cards[WIN];
}
export function stage() { return S; }
export const T_REVEAL = T1 + 1.0;
export function frame(t) {
  const X = xoff(t);
  const x2 = xoff(t + .02), x1 = xoff(t - .02); const vel = (x2 - x1) / .04; // units/s
  const rev = clamp((t - T1 - .15) / .9);                     // reveal progress
  const intro = clamp(t / .9);
  let lastIdx = -1;
  for (let i = 0; i < N; i++) {
    const m = cards[i]; let d = i * PITCH - X; // distance from center (units)
    const ad = Math.abs(d);
    const near = Math.exp(-d * d / .55);
    let sc = 1 + .1 * near, rotY = clamp(-d * .42, -.9, .9), z = -ad * .1 - 0.0, y = 0, rotX = 0, rotZ = 0;
    // intro: cards fall in from depth with stagger by distance
    const ii = eOut4(clamp(intro * 1.4 - ad * .05));
    z -= (1 - ii) * 3; sc *= lerp(.8, 1, ii);
    if (i === WIN) {
      const k = eOut4(rev); sc = lerp(sc, 1.3, k); z = lerp(z, .9, k); rotY = lerp(rotY, 0, k); y = .06 * k;
      const pop = clamp((t - T1 - .12) / .5); sc *= 1 + .1 * Math.sin(pop * Math.PI) * (1 - pop);
      if (t > T1 + 1.2) { const h = t - T1 - 1.2; y += Math.sin(h * 1.6) * .03; rotY += Math.sin(h * 1.1) * .035; rotX = Math.sin(h * 1.3) * .02; rotZ = Math.sin(h * .9) * .008;
        tiltC.x += (tiltT.x - tiltC.x) * .12; tiltC.y += (tiltT.y - tiltC.y) * .12;
        rotY += tiltC.x * .55; rotX += -tiltC.y * .4; }
    } else {
      const k = eIO3(rev); sc *= lerp(1, .88, k); z -= k * .6; y -= k * .0;
    }
    m.position.set(d, y, z); m.scale.setScalar(sc); m.rotation.set(rotX, rotY, rotZ);
    const dimBase = i === WIN ? 1 : lerp(.55 + .45 * near, .12, eIO3(rev));
    m.userData.setDim(dimBase);
    glows[i].position.set(d, y, z - .3); glows[i].material.opacity = (i === WIN ? lerp(.45, .12, rev) : lerp(.55, .0, rev)) * (.5 + .5 * near) * intro;
    glows[i].scale.setScalar(i === WIN ? lerp(2.3, 3.6, eOut3(rev)) : 2.3);
    m.visible = ad < 3.2; glows[i].visible = m.visible;
    if (ad < .55 && lastIdx < 0) lastIdx = i;
  }
  // winner sheen & glow
  const wu = wcard.userData; wu.sheen.uniforms.uSheen.value = t < T1 + .3 ? -1 : Math.min(-.4 + (t - T1 - .3) * .95, 2);
  wu.sheen.uniforms.uFade.value = 1 - sstep(T1 + 1.35, T1 + 2.0, t);
  wu.setGlow(.1 * Math.sin(clamp((t - T1) / 1.2) * Math.PI) * (t < T1 + 1.2 ? 1 : 0));
  // marker pulse on crossing
  const frac = ((X / PITCH) % 1 + 1) % 1; const tick = Math.exp(-Math.min(frac, 1 - frac) * 18) * (t < T1 ? 1 : 0);
  const mk = intro * (1 - rev * .8);
  marker.material.opacity = mk * (.3 + tick * .45); marker.scale.set(1, 1, 1);
  markerTop.material.opacity = markerBot.material.opacity = mk * (.7 + tick * .5); markerTop.scale.setScalar(.9 + tick * .35); markerBot.scale.setScalar(.9 + tick * .35);
  markerTop.visible = markerBot.visible = marker.visible = true;
  // rays, ring, flash
  const rr = clamp((t - T1 - .1) / 1.2);
  rays.position.set(0, .05, .1); rays.rotation.z = t * .12; rays.material.opacity = eOut3(rr) * .18; rays.scale.setScalar(lerp(.5, 1.0, eOut3(rr)));
  const rs = clamp((t - T1 - .25) / .9); ring.scale.setScalar(.5 + eOut4(rs) * 8.5); ring.material.opacity = (1 - rs) * (rs > 0 ? 1 : 0) * .8;
  const rs2 = clamp((t - T1 - .45) / 1.1); ring2.scale.setScalar(.5 + eOut4(rs2) * 11); ring2.material.opacity = (1 - rs2) * (rs2 > 0 ? 1 : 0) * .2;
  const fl = Math.exp(-Math.max(0, t - T1 - .3) * 5) * (t > T1 + .3 ? 1 : 0); flashSpr.material.opacity = fl * .15; flashSpr.scale.setScalar(5 + fl * 3);
  S.fx.uFlash.value = fl * .1;
  // backdrop color shift to gold
  const gk = eOut3(rr); bd.mat.uniforms.g.value.setRGB(lerp(.15, .5, gk), lerp(.29, .34, gk), lerp(.6, .1, gk)); bd.mat.uniforms.gi.value = 1 + gk * .0;
  P.update(t); bd.dust.update(t); bd.tick(t); S.bloom.strength = lerp(.34, .16, rev);
  // camera
  const push = eOut3(clamp((t - T1 + .1) / 1.6)); const sh = Math.exp(-Math.max(0, t - T1 - .3) * 7) * (t > T1 + .3 ? 1 : 0);
  const introCam = 1 - eOut3(clamp(t / 1.3));
  S.camera.position.set(Math.sin(t * .5) * .12 + Math.sin(t * 90) * .018 * sh, Math.cos(t * .4) * .06 + Math.cos(t * 77) * .014 * sh, cam0[2] + introCam * 2.2 - push * 1.1);
  S.camera.lookAt(0, 0, 0);
  S.fx.uBlur.value = clamp(Math.abs(vel) * (1 / 60) * (480 / 1080) / 2, 0, .06);
  S.render(t);
}
