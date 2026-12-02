import { THREE, W, H, rng, Particles, softTex, hexRGB } from './common.js';
export function makeBackdrop(scene, camera, { top = 0x0a1030, mid = 0x16224f, bottom = 0x03050d, glow = 0x2a4a9a, z = -9 } = {}) {
  const m = new THREE.ShaderMaterial({ depthWrite: false, uniforms: { t: { value: new THREE.Color(top) }, m: { value: new THREE.Color(mid) }, b: { value: new THREE.Color(bottom) }, g: { value: new THREE.Color(glow) }, gi: { value: 1 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,.999,1.); }`,
    fragmentShader: `uniform vec3 t,m,b,g; uniform float gi; varying vec2 vUv; void main(){ vec3 c=mix(b,m,smoothstep(0.,.55,vUv.y)); c=mix(c,t,smoothstep(.55,1.,vUv.y)); float d=length((vUv-vec2(.5,.52))*vec2(1.,.62)); c+=g*gi*exp(-d*d*9.)*.9;
 vec2 q=vUv*vec2(9.,16.); vec2 lt=abs(fract(vec2(q.x+q.y,q.x-q.y)*.5)-.5); float lat=smoothstep(.02,0.,min(lt.x,lt.y)-.0)*.0; float pat=(1.-smoothstep(0.,.035,min(lt.x,lt.y)));
 c+=g*pat*.07*smoothstep(1.,.25,length(vUv-vec2(.5,.5))*1.4);
 float hz=exp(-pow((vUv.y-.17)*14.,2.)); c+=g*hz*.5*gi;
 float fl=smoothstep(.17,.0,vUv.y); c=mix(c,c*.6+g*.1*fl,smoothstep(.2,.1,vUv.y));
 c*=1.-.55*smoothstep(.35,.95,length((vUv-.5)*vec2(1.,.8)));
 gl_FragColor=vec4(c,1.); }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; q.renderOrder = -10; scene.add(q);
  // bokeh dust
  const N = 220, P = new Particles(N, softTex('soft')); const r = rng(7);
  for (let i = 0; i < N; i++) { const depth = -1 - r() * 7; P.add({ t0: -100, life: 400, p: [(r() - .5) * 12, (r() - .5) * 14, depth], v: [(r() - .5) * .05, .05 + r() * .12, 0], size: .08 + r() * .22, color: hexRGB(r() > .6 ? 0xffd27a : 0x7fa6ff), bright: .05 + r() * .22, fadePow: 0, twinkle: 1 + r() * 2 }); }
  scene.add(P.pts);
  const beams = []; const bt = softTex('soft');
  for (let i = 0; i < 4; i++) { const bm = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 14), new THREE.MeshBasicMaterial({ map: bt, color: glow, transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false })); bm.position.set(-3 + i * 2, 2, -5 - i * .4); bm.rotation.z = .35 - i * .05; scene.add(bm); beams.push(bm); }
  return { mat: m, dust: P, beams, tick(t) { beams.forEach((b, i) => { b.material.opacity = .11 + .06 * Math.sin(t * .7 + i * 1.7); b.position.x = -3 + i * 2 + Math.sin(t * .25 + i) * .5; }); } };
}
