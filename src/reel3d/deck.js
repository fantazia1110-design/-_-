import { THREE, CARDS, byId, RAR, createStage, makeCard, sprite, planeSprite, Particles, softTex, hexRGB, rng, clamp, lerp, sstep, eOut3, eOut4, eBack, eIO3, eElastic } from './common.js';
import { makeBackdrop } from './backdrop.js';
export const DUR = 9.5;
const TL = 1.0, TLN = 2.0, TI = 3.3;
let S, bd, stack = [], top, aura, beam, rays, ring, ring2, flashSpr, P, trail, shadow;
/* ميلان الكارت مع لمس/سحب المستخدم بعد الكشف */
const tiltT = { x: 0, y: 0 }, tiltC = { x: 0, y: 0 };
export function setTilt(x, y) { tiltT.x = x; tiltT.y = y; }
const COL = [[.23, .58, 1], [.66, .36, 1], [1, .76, .2]];
export async function init(o) {
  stack = [];
  S = createStage({ ...o.stage }); S.camera.position.set(0, .1, 6.4);
  bd = makeBackdrop(S.scene, S.camera, { glow: 0x1f3d8a });
  for (let i = 0; i < 7; i++) { const m = makeCard(o.pool[i % o.pool.length]); S.scene.add(m); stack.push(m); }
  top = makeCard(o.winner, { texScale: 1.5 }); S.scene.add(top);
  aura = sprite('soft', 0xffffff, 3); S.scene.add(aura);
  beam = planeSprite('soft', 0xffffff, 1.0, 9); S.scene.add(beam);
  rays = planeSprite('rays', 0xffc94a, 8, 8); rays.position.set(0, .15, -.2); S.scene.add(rays);
  ring = planeSprite('ring', 0xffe08a, 1, 1); ring2 = planeSprite('ring', 0xffffff, 1, 1); S.scene.add(ring, ring2);
  flashSpr = sprite('soft', 0xfff2c0, 5); S.scene.add(flashSpr);
  P = new Particles(o.stage.lowEnd ? 280 : 640, softTex('soft')); S.scene.add(P.pts);
  const r = rng(21);
  for (let i = 0; i < 340; i++) { const a = r() * 6.283, sp = 1.4 + r() * 5.5; P.add({ t0: TI, life: 1.5 + r() * 1.6, p: [0, .1, .9], v: [Math.cos(a) * sp, Math.sin(a) * sp * .8 + 1, (r() - .3) * 2], g: [0, -3, 0], drag: 1.7, size: .05 + r() * .12, color: r() > .35 ? [1, .78, .25] : [1, .95, .75], bright: 1.3, twinkle: 18, shrink: true }); }
  for (let i = 0; i < 180; i++) { const t0 = TL + r() * (TI - TL); P.add({ t0, life: .9 + r() * .6, p: [(r() - .5) * .9, -1.2 + r() * .4, .3], v: [(r() - .5) * .8, 1.2 + r() * 1.8, .3], size: .03 + r() * .05, color: [1, .85, .5], bright: 1, twinkle: 14, fadeIn: .1 }); }
  for (let i = 0; i < 100; i++) P.add({ t0: TI + .6 + r() * 2.5, life: 2.2 + r() * 1.2, p: [(r() - .5) * 3, -1.8, .5 + r()], v: [(r() - .5) * .4, .8 + r() * 1.1, 0], size: .03 + r() * .06, color: [1, .8, .35], bright: 1, twinkle: 9, fadeIn: .15 });
}
export function stage() { return S; }
export const T_REVEAL = TI + 1.0;
export function frame(t) {
  const intro = eOut4(clamp(t / 1.0));
  // stack
  for (let i = 0; i < 7; i++) { const m = stack[i]; const k = eOut4(clamp(t / .9 - i * .06)); m.position.set(0, -1.05 + i * .03 - (1 - k) * 2.5 - eOut3(clamp((t - TI - .1) / 1.0)) * 1.6, -.05 - eOut3(clamp((t - TI) / 1.0)) * .6); m.rotation.set(-1.15, Math.PI, (i % 3 - 1) * .015); m.scale.setScalar(1); m.userData.setDim(lerp(.45, .8, i / 6)); m.visible = t > TLN + .25 ? true : true; }
  // top card path
  const lift = sstep(TL, TL + .5, t), jit = t > TL && t < TLN ? Math.sin(t * 70) * .006 * (t - TL) : 0;
  const u = clamp((t - TLN) / (TI - TLN)); const e = eIO3(u);
  const land = clamp((t - TI) / 1.0);
  let x = jit, y = -1.05 + .21 + lift * .25, z = .1 + lift * .25, rx = -1.15 + lift * .15, ry = Math.PI, sc = 1;
  if (t >= TLN) {
    y = lerp(-.9, .05, eOut3(u)) + .6 * Math.sin(Math.PI * u);
    z = lerp(.35, .7, eIO3(u)); rx = lerp(-1.0, 0, eOut3(u)); ry = lerp(Math.PI * 3, 0, eOut4(u)); sc = lerp(1, 1.22, eOut3(u));
    x = Math.sin(u * Math.PI * 2) * .22 * (1 - u);
  }
  if (t >= TI) { const f = t - TI; sc = 1.22 * (1 + .06 * Math.exp(-f * 5) * Math.cos(f * 18)); y = .05 + Math.sin(f * 1.5) * .03 * sstep(.4, 1.2, f); z = .7; ry = Math.sin(f * 1.0) * .04 * sstep(.3, 1.5, f); rx = Math.sin(f * 1.2) * .018; x = 0;
    tiltC.x += (tiltT.x - tiltC.x) * .12; tiltC.y += (tiltT.y - tiltC.y) * .12;
    ry += tiltC.x * .55; rx += -tiltC.y * .4; }
  top.position.set(x, y, z); top.rotation.set(rx, ry, t >= TLN && t < TI ? Math.sin(u * 6.283) * .08 : 0); top.scale.setScalar(sc);
  top.userData.setDim(1);
  top.userData.sheen.uniforms.uSheen.value = t < TI + .3 ? -1 : Math.min(-.4 + (t - TI - .3) * .9, 2);
  top.userData.sheen.uniforms.uFade.value = 1 - sstep(TI + 1.3, TI + 1.95, t);
  // aura color cycle
  const ci = t < TL + .5 ? 0 : t < TL + .95 ? 1 : 2; const col = COL[ci];
  const pulse = .6 + .4 * Math.sin(t * 16);
  const ak = sstep(TL - .1, TL + .3, t) * (1 - sstep(TI, TI + .5, t));
  aura.material.color.setRGB(...col); aura.position.set(x, y - .2 * (t < TLN ? 1 : 0) + .1, z - .15); aura.scale.setScalar(2.6 + pulse * .5 + u * 1.2); aura.material.opacity = ak * (.5 + .3 * pulse);
  beam.material.color.setRGB(...col); beam.position.set(0, 0, -.4); beam.scale.set(1 + pulse * .4 + u * 1.6, 1, 1); beam.material.opacity = ak * .55;
  // impact fx
  const rr = clamp((t - TI) / 1.2);
  rays.rotation.z = t * .12; rays.material.opacity = eOut3(rr) * .18 * (t > TI ? 1 : 0); rays.scale.setScalar(lerp(.5, 1, eOut3(rr))); rays.position.set(0, .1, .1);
  const rs = clamp((t - TI) / .9); ring.position.set(0, .05, 1.1); ring.scale.setScalar(.5 + eOut4(rs) * 8.5); ring.material.opacity = (1 - rs) * (rs > 0 ? 1 : 0) * .8;
  const rs2 = clamp((t - TI - .2) / 1.1); ring2.position.set(0, .05, 1.1); ring2.scale.setScalar(.5 + eOut4(rs2) * 11); ring2.material.opacity = (1 - rs2) * (rs2 > 0 ? 1 : 0) * .2;
  const fl = t >= TI ? Math.exp(-(t - TI) * 5) : 0; flashSpr.position.set(0, .05, .5); flashSpr.material.opacity = fl * .2; flashSpr.scale.setScalar(5 + fl * 3); S.fx.uFlash.value = fl * .1;
  top.userData.setGlow(.1 * fl);
  const gk = eOut3(clamp((t - TI + .2) / 1.0)); bd.mat.uniforms.g.value.setRGB(lerp(.12, .5, gk), lerp(.24, .34, gk), lerp(.54, .1, gk));
  S.bloom.strength = lerp(.34, .16, rr);
  P.update(t); bd.dust.update(t); bd.tick(t);
  const sh = t >= TI ? Math.exp(-(t - TI) * 7) : 0;
  S.camera.position.set(Math.sin(t * .5) * .1 + Math.sin(t * 90) * .02 * sh, .1 + Math.cos(t * .4) * .05 + Math.cos(t * 77) * .016 * sh, 6.6 - intro * .3 - eOut3(clamp((t - TLN) / 1.6)) * .5 - eOut3(clamp((t - TI) / 1.5)) * .7);
  S.camera.lookAt(0, -.15 + eOut3(clamp((t - TLN) / 1.5)) * .2, 0);
  S.fx.uBlur.value = 0;
  S.render(t);
}
