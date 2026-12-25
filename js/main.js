import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import canB64 from './can-model.js';
import { makeOpener } from './opener.js';
import { makeWord, COUNT, COLS, ROWS } from './word.js';
import { makeSplash, SPLASH } from './splash.js';

const { gsap, ScrollTrigger, Lenis } = window;
gsap.registerPlugin(ScrollTrigger);
history.scrollRestoration = 'manual';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const W = () => innerWidth, H = () => innerHeight;

// ---------- буквы ----------
$$('[data-split]').forEach(el => {
  if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.textContent);
  [...el.childNodes].forEach(n => {
    if (n.nodeType !== 3) return;
    const f = document.createDocumentFragment();
    [...n.textContent].forEach(c => {
      const s = document.createElement('span'); s.className = 'ch'; s.ariaHidden = 'true';
      s.textContent = c.trim() ? c : '\u00a0'; f.append(s);
    });
    n.replaceWith(f);
  });
});

// ---------- молочная заливка: языки разной длины ----------
const flood = { p: 0, t: 0 }, fPath = $('#flood path');
const tong = [.55, .25, .8, .4, 1, .3, .62, .2, .9, .45, .7, .28, .85, .38, .6, .22, .95, .5];
function drawFlood() {
  const w = W() / tong.length, h = H(), p = flood.p, base = lerp(-6, h + 60, p * p * (3 - 2 * p)), g = w * .17;
  const amp = 70 + 520 * Math.sin(Math.PI * clamp(p * .92 + .04)) * (p > 0 ? 1 : 0);
  let d = `M0 -20V${base + g}`;
  tong.forEach((k, i) => {
    const x = w * i, l = i ? x + g : x, e = i === tong.length - 1, r = e ? x + w : x + w - g, R = (r - l) / 2;
    const len = Math.max(R + g + 4, amp * k * (1 + .07 * Math.sin(flood.t * 1.1 + i * 2.1)) + R);
    d += `L${l} ${base + g}V${base + len - R}A${R} ${R} 0 0 0 ${r} ${base + len - R}V${base + g}` + (e ? '' : `A${g} ${g} 0 0 1 ${r + 2 * g} ${base + g}`);
  });
  fPath.setAttribute('d', d + 'V-20Z');
}

// ---------- 3D ----------
const canvas = $('#gl');
const R3 = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
R3.setPixelRatio(Math.min(devicePixelRatio, 2));
R3.toneMapping = THREE.NeutralToneMapping;
R3.toneMappingExposure = 1.08;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1.6, .05, 60);
cam.position.z = 6;
const PX = () => 2 * 6 * Math.tan(14 * Math.PI / 180) / H();       // мировых единиц в пикселе

// студийный свет из софтбоксов, чтобы жесть отражала что-то настоящее
{
  const e = new THREE.Scene(); e.background = new THREE.Color(0x8fa0b4);
  const box = (x, y, z, w, h, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
  box(-6, 3, 4, 3, 9, 0xffffff, 5); box(6, 1, 3, 1.4, 9, 0xffffff, 6); box(0, 8, 0, 9, 5, 0xffffff, 3.2); box(5, 0, -6, 5, 8, 0xbfe4ff, 2.2); box(-5, 0, -6, 4, 8, 0x1f1a86, 1); box(0, -7, 0, 12, 12, 0x40506a, .8); box(1.6, 2, 8, .7, 5, 0x2a3550, .7);
  const pm = new THREE.PMREMGenerator(R3); scene.environment = pm.fromScene(e, .02).texture;
}
const key = new THREE.DirectionalLight(0xffffff, 1.3); key.position.set(-3.2, 3.9, 5); scene.add(key);
// жёсткая тень: невидимая стена за сценой ловит её поверх фона и букв
R3.shadowMap.enabled = true; R3.shadowMap.type = THREE.PCFShadowMap;
key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 1; key.shadow.bias = -.002;
Object.assign(key.shadow.camera, { left: -4.2, right: 4.2, top: 3.4, bottom: -3.4, near: .5, far: 16 });
const wall = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), new THREE.ShadowMaterial({ color: 0x0c0850, opacity: .3 }));
wall.position.z = -1.15; wall.receiveShadow = true; scene.add(wall);

const mTin = new THREE.MeshStandardMaterial({ color: 0xd3d7dc, metalness: 1, roughness: .24, side: 2 });
const mLab = new THREE.MeshPhysicalMaterial({ roughness: .42, clearcoat: .55, clearcoatRoughness: .18, envMapIntensity: .75 });
const mMilk = new THREE.MeshPhysicalMaterial({ color: 0xffefcf, roughness: .22, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: .7 });
const mTop = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .3, clearcoat: .6, envMapIntensity: .35, emissive: 0x5c5850 });
const mSug = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .55, sheen: 1, envMapIntensity: .8 });
const mCar = new THREE.MeshPhysicalMaterial({ color: 0xc8691a, roughness: .14, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1 });

const mgr = new THREE.LoadingManager(), prog = { v: 0 };
mgr.onProgress = (_, a, b) => gsap.to(prog, { v: a / b, duration: .5, onUpdate: () => { $('#load span').textContent = Math.round(prog.v * 100) + '%'; gsap.set('#load i', { scaleY: prog.v }); } });
const TL = new THREE.TextureLoader(mgr), tex = u => { const t = TL.load(u); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = R3.capabilities.getMaxAnisotropy(); return t; };
mLab.map = tex('img/label.jpg'); mLab.map.flipY = false; mLab.map.wrapS = THREE.RepeatWrapping;
mTop.map = mTop.emissiveMap = tex('img/milk.webp');
['caramel', 'blini', 'oreshki', 'trubochki', 'kofe'].forEach(n => new THREE.ImageLoader(mgr).load(`img/${n}.webp`));
const [glb] = await Promise.all([new GLTFLoader().parseAsync(Uint8Array.from(atob(canB64), c => c.charCodeAt(0)).buffer, ''), document.fonts.ready, new Promise(r => mgr.onLoad = r)]);
const geo = {}; glb.scene.traverse(o => { if (o.isMesh) geo[o.name] = o.geometry; });

// банка: rig (положение) > spin (вращение вокруг оси) > детали с центром в середине
const rig = new THREE.Group(), spin = new THREE.Group(), can = new THREE.Group();
can.position.y = -.42; spin.add(can); rig.add(spin); scene.add(rig);
const topG = geo.MilkTop.clone();
{ const p = topG.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = .57 + p.getX(i) / .716 * .52 * .625 * 1.6 * .62; uv[i * 2 + 1] = .5 - p.getZ(i) / .716 * 1.0 * .84; } topG.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
const lidG = geo.Lid.clone(), lid0 = lidG.attributes.position.array.slice();
can.add(new THREE.Mesh(geo.CanBody, mTin), new THREE.Mesh(geo.Label, mLab), new THREE.Mesh(topG, mTop), new THREE.Mesh(lidG, mTin));
const opener = makeOpener(can, mTin, .3);
// крышка отгибается по дуге от петли сзади
let lidWas = -1;
function bendLid(o) {
  if (Math.abs(o - lidWas) < .0008) return; lidWas = o;
  const a = lidG.attributes.position.array, R = .3575, k = Math.max(1e-4, o * 1.9), th = o * 1.55, c = Math.cos(th), s = Math.sin(th);
  for (let i = 0; i < a.length; i += 3) {
    const d = lid0[i + 2] + R, h = lid0[i + 1] - .802, an = k * d;
    const z = Math.sin(an) / k - h * Math.sin(an), y = (1 - Math.cos(an)) / k + h * Math.cos(an);
    a[i] = lid0[i]; a[i + 1] = .802 + y * c + z * s; a[i + 2] = -R + z * c - y * s;
  }
  lidG.attributes.position.needsUpdate = true; lidG.computeVertexNormals();
}

// сахар и капли молока
const NS = COUNT, ND = 2, dummy = new THREE.Object3D();
const sug = new THREE.InstancedMesh(new RoundedBoxGeometry(.17, .17, .17, 2, .024), mSug, NS), drop = new THREE.InstancedMesh(new THREE.SphereGeometry(.1, 24, 18), mMilk, ND);
sug.frustumCulled = drop.frustumCulled = false; scene.add(sug, drop);
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const part = n => Array.from({ length: n }, () => ({ a: rnd() * 6.283, r: 1.1 + rnd() * 1.5, y: rnd() * 2.9 - 1.45, z: rnd() * 2.6 - 1.7, d: rnd() * .4, s: .55 + rnd() * .95, w: rnd() * 6 }));
const pS = part(NS), pD = part(ND);

// ложка и нить
const spoon = new THREE.Group(), sm = new THREE.Mesh(geo.Spoon, mTin);
const blob = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), mCar); blob.scale.set(.118, .055, .19); blob.position.set(0, .004, -.19);
spoon.add(sm, blob); scene.add(spoon);
[...can.children, sug, drop, sm, blob].forEach(m => m.castShadow = true);
const TN = 56, TK = 20, tPos = new Float32Array((TN + 1) * (TK + 1) * 3), tNor = new Float32Array(tPos.length), tIdx = [];
for (let i = 0; i < TN; i++) for (let j = 0; j < TK; j++) { const q = i * (TK + 1) + j; tIdx.push(q, q + 1, q + TK + 1, q + 1, q + TK + 2, q + TK + 1); }
const tG = new THREE.BufferGeometry(); tG.setAttribute('position', new THREE.BufferAttribute(tPos, 3)); tG.setAttribute('normal', new THREE.BufferAttribute(tNor, 3)); tG.setIndex(tIdx);
const mThread = mCar.clone(); mThread.side = 2; const thread = new THREE.Mesh(tG, mThread); thread.frustumCulled = false; thread.castShadow = true; scene.add(thread);
const sw = Array.from({ length: TN + 1 }, () => ({ x: 0 })), bx = new Float32Array(TN + 1), pull = { x: 0, v: 0 };

// финальная пирамида
const rows = [5, 4, 3, 2, 1], NC = 15, inst = [[geo.CanBody, mTin], [geo.Label, mLab], [geo.Lid, mTin]].map(([g, m]) => { const x = new THREE.InstancedMesh(g, m, NC); x.frustumCulled = false; x.castShadow = m !== mLab; scene.add(x); return x; });
const pyr = []; rows.forEach((n, r) => { for (let i = 0; i < n; i++) pyr.push({ x: (i - (n - 1) / 2), r, y: 0, t: 0, h: 0, ry: (rnd() - .5) * .7, k: 0, u: 0 }); });

// ---------- состояние, которым управляет таймлайн ----------
const S = { x: 0, y: -4, z: 0, rx: .12, ry: 0, rz: -.1, s: 1.9, sh: .3, wz: -1.15, lid: 0, boom: 0, word: 0, spoon: 0, cans: 0, burst: 0, par: 1, roll: 0, show: 1 };
const mouse = { x: 0, y: 0, sx: 0, sy: 0, vx: 0 }, drag = { on: 0, v: 0, a: 0 };

// ---------- плавная прокрутка ----------
const lenis = new Lenis({ lerp: .09, wheelMultiplier: 1 });
lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);

// ---------- главный таймлайн: 1 единица = 1000px ----------
const sc = [1, 2, 3, 4, 5, 6].map(i => '#s' + i), show = (tl, i, t) => tl.set(sc[i], { autoAlpha: 1 }, t), hide = (tl, i, t) => tl.set(sc[i], { autoAlpha: 0 }, t);
gsap.set(sc.slice(1), { autoAlpha: 0 });
const marks = [0, 2.5, 5.5, 8.7, 11.1, 17.45];
// в точке CUT история ждёт, пока нож пройдёт круг: на это отдан отрезок CD
const CUT = 1.475, CD = 1.25, cutQ = { v: 0 }, toReal = t => t > CUT ? t + CD : t;
const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });

// 1 → 2: буквы разлетаются, сверху заливает молоком, банка остаётся на месте
tl.to('.gu:nth-of-type(2) .ch', { x: -520, rotation: -28, stagger: { each: .06 }, duration: .8, ease: 'power2.in' }, .15)
  .to('.gu:nth-of-type(3) .ch', { x: 520, rotation: 28, stagger: { each: .06, from: 'end' }, duration: .8, ease: 'power2.in' }, .15)
  .to('.nb .ch', { y: 420, rotation: i => (i % 2 ? 16 : -16), stagger: { each: .03, from: 'center' }, duration: .5, ease: 'back.in(1.4)' }, .1)
  .to('#s1 .t1,#s1 .t2', { autoAlpha: 0, y: -30, duration: .3 }, .1)
  .to(flood, { p: 1, duration: 1.15, ease: 'power1.inOut' }, .3)
  .to(S, { ry: Math.PI * 2, rx: .5, rz: 0, s: 1.75, y: -.15, duration: 1.5, ease: 'power1.inOut' }, .2);
show(tl, 1, 1.45); hide(tl, 0, 1.45); tl.set('#flood', { autoAlpha: 0 }, 1.46);

// 2: крышка отгибается, молоко и сахар вылетают
const cutTl = gsap.timeline({ paused: true, defaults: { ease: 'none' } }).to(cutQ, { v: 1, duration: CD }, 0)
  .from('#s2 .a .ch', { yPercent: -230, rotation: i => i * 7 - 18, stagger: .05, duration: .5, ease: 'back.out(1.5)' }, .02)
  .from('#s2 .b .ch', { yPercent: 230, rotation: i => 18 - i * 7, stagger: .05, duration: .5, ease: 'back.out(1.5)' }, .3);
tl.to(S, { lid: 1, duration: .8, ease: 'power2.inOut' }, 1.6)
  .to(S, { boom: 1, duration: 1.05 }, 1.9)
  .from('#s2 .f1', { x: -560, duration: .5, ease: 'power3.out' }, 2)
  .from('#s2 .f2', { x: 560, duration: .5, ease: 'power3.out' }, 2.1)
  .to(S, { ry: Math.PI * 2.32, rz: .16, duration: 1.4 }, 1.7)
  .to('#s2 .a', { x: -1500, duration: .45, ease: 'power2.in' }, 2.62).to('#s2 .b', { x: 1500, duration: .45, ease: 'power2.in' }, 2.62).to('#s2 .back', { backgroundColor: '#1aa0ea', duration: .3 }, 2.8)
  .to('#s2 .f1', { x: -560, duration: .35, ease: 'power2.in' }, 2.6).to('#s2 .f2', { x: 560, duration: .35, ease: 'power2.in' }, 2.6)
  .to(S, { x: -1.16, s: 1.6, duration: .6, ease: 'power2.inOut' }, 2.65)
  .to(S, { word: 1, duration: .72 }, 2.64).from('.vp', { x: 760, duration: .4, ease: 'power3.out' }, 3.16)
  .to('.vp', { x: 760, duration: .35, ease: 'power2.in' }, 3.68)
// 2 → 3: ныряем в банку
  .to(S, { boom: 2, duration: .62, ease: 'power1.in' }, 3.62)
  .to(S, { rx: Math.PI / 2, rz: 0, ry: Math.PI * 2, y: 0, x: 0, duration: .75, ease: 'power2.inOut' }, 3.6)
  .to(S, { sh: 0, duration: .35 }, 3.65).set(S, { sh: .3 }, 5)
  .to(S, { s: 9.4, z: -3.05, par: 0, duration: .85, ease: 'power3.in' }, 3.95);
show(tl, 2, 4.4);
tl.fromTo('#s3 .back', { clipPath: 'circle(0px at 50% 50%)' }, { clipPath: 'circle(1000px at 50% 50%)', duration: .36, ease: 'power2.in', immediateRender: false }, 4.42)
  .set(S, { show: 0 }, 4.79); hide(tl, 1, 4.79);

// 3: два часа варки
const clk = $$('#s3 .clock span'), T = { m: 0 };
tl.fromTo('#s3 .m', { rotation: 0, scale: 1.25 }, { rotation: 62, scale: 1.55, duration: 3.3, ease: 'none', immediateRender: false }, 4.4)
  .from('#s3 .clock', { scale: .2, autoAlpha: 0, duration: .4, ease: 'back.out(1.6)' }, 4.82)
  .from('.w1 .ch', { y: -240, stagger: .02, duration: .3, ease: 'back.out(1.6)' }, 4.9)
  .from('.q1,.q2', { y: 240, stagger: .08, duration: .35, ease: 'power3.out' }, 4.95)
  .to(T, { m: 120, duration: 1.9, ease: 'power1.inOut', onUpdate: () => { const m = Math.round(T.m), s = `${m / 60 | 0}:${String(m % 60).padStart(2, 0)}`; clk.forEach((c, i) => { if (c.textContent !== s[i]) c.textContent = s[i]; }); } }, 5.15)
  .to('#s3 .m i', { opacity: 1, duration: 1.45, ease: 'power1.inOut' }, 5.45)
  .to('#s3 .front', { color: '#fff9ec', duration: .4 }, 6)
  .to('.w1 .ch', { y: -240, stagger: .02, duration: .3, ease: 'power2.in' }, 6.2)
  .from('.w2 .ch', { y: -240, stagger: .02, duration: .3, ease: 'back.out(1.6)' }, 6.45)
  .to('#s3 .clock', { scale: 1.12, duration: .2, yoyo: true, repeat: 1, ease: 'power2.out' }, 7.02)
// 3 → 4: карамель стягивается в каплю и падает
  .to('#s3 .clock', { scale: 0, duration: .35, ease: 'back.in(1.6)' }, 7.4)
  .to('.w2 .ch', { y: -240, stagger: .015, duration: .25, ease: 'power2.in' }, 7.35).to('.q1,.q2', { y: 240, duration: .3, ease: 'power2.in' }, 7.35);
show(tl, 3, 7.4);
tl.fromTo('#s3 .back', { clipPath: 'circle(1000px at 50% 50%)' }, { clipPath: 'circle(46px at 50% 38%)', duration: .55, ease: 'power3.inOut', immediateRender: false }, 7.42)
  .to('#s3 .back', { y: 760, duration: .3, ease: 'power2.in' }, 7.97);
hide(tl, 2, 8.28);
gsap.set('#s3', { zIndex: 6 }); gsap.set('#s3 .front', { zIndex: 7 });

// 4: буквы тянутся, нить следом
tl.fromTo('.lt svg', { scaleY: .02 }, { scaleY: .3, stagger: { each: .03, from: 'center' }, duration: .5, ease: 'back.out(1.7)', immediateRender: false }, 7.55)
  .to(S, { spoon: 1, duration: .75, ease: 'power3.out' }, 7.75)
  .to('.lt svg', { scaleY: i => [.55, .9, .66, 1, .72, .86, .6][i], stagger: .05, duration: .8, ease: 'power1.inOut' }, 8.2)
  .to('.lt svg', { scaleY: i => [1, .62, .95, .7, 1, .58, .92][i], stagger: { each: .05, from: 'end' }, duration: .8, ease: 'power1.inOut' }, 9.05)
  .from('.z1,.z2', { y: 220, stagger: .08, duration: .35, ease: 'power3.out' }, 7.95)
  .to('.z1,.z2', { y: 220, duration: .3, ease: 'power2.in' }, 9.7)
  .to('.lt svg', { scaleY: 1.25, duration: .5, stagger: .03, ease: 'power2.in' }, 9.75)
  .to(S, { spoon: 2, duration: .7, ease: 'power2.in' }, 9.65)
// 4 → 5: буквы становятся столбами
  .to('#bars i', { scaleY: 1, stagger: { each: .045, from: 'start' }, duration: .42, ease: 'power3.inOut' }, 9.85);
show(tl, 4, 10.56); hide(tl, 3, 10.56);
tl.set(S, { wz: -.36, show: 1, lid: 0, boom: 0, s: .64, rx: Math.PI / 2 - .32, ry: 0, rz: 0, x: -3.4, y: -1.1, z: 0, par: 0 }, 10.5)
  .set('#bars i', { transformOrigin: '50% 0%' }, 10.57).to('#bars i', { scaleY: 0, stagger: .04, duration: .35, ease: 'power3.inOut' }, 10.6);

// 5: горизонтальная лента, банка катится
const pour = { head: 0, tail: 0 }, pX = 890.3, pY = 569.5, mP = $('#milk path'), mS = $('#milks path');
const travel = () => 5772 - W();
tl.from('#s5 h2 .ch', { yPercent: 160, rotation: 20, stagger: .03, duration: .4, ease: 'back.out(1.6)' }, 10.6)
  .to(S, { x: -.55, duration: .8, ease: 'power2.out' }, 10.65)
  .to('.row', { x: () => -travel(), duration: 3.2, ease: 'sine.inOut' }, 11.2)
  .to(S, { roll: 13.5, duration: 4, ease: 'sine.inOut' }, 10.65);
$$('.pn h3').forEach((h, i) => tl.fromTo(h, { x: 340 }, { x: -120, duration: 1.7 }, 11.15 + i * .68));
$$('.pn img').forEach((m, i) => i === 3 ? tl.fromTo(m, { rotation: 0, y: 260, scale: .9 }, { rotation: 0, y: 0, scale: 1, duration: .6, ease: 'power2.out' }, 13.05) : tl.fromTo(m, { rotation: 16, y: 120, scale: .82 }, { rotation: -5, y: 0, scale: 1.04, duration: 1.25, ease: 'power2.out' }, 11.1 + i * .7));
// 5 → 6: всё вверх, сверху валятся банки
tl.to('.pk h3', { y: -600, duration: .45, ease: 'power2.in' }, 14.5).to('.pk p', { x: -700, duration: .4, ease: 'power2.in' }, 14.5).to('.pk img', { y: -1150, rotation: 24, duration: .5, ease: 'power2.in' }, 14.56).fromTo(pour, { head: 0 }, { head: 1, duration: .5, ease: 'power1.in' }, 13.6).fromTo(pour, { tail: 0 }, { tail: 1, duration: .34, ease: 'power2.in' }, 14.2)
  .to(S, { x: 4.4, roll: 20, duration: .6, ease: 'power2.in' }, 14.45).to('.row', { x: () => -travel() - 1100, duration: .001 }, 15.06);
show(tl, 5, 15.05); hide(tl, 4, 15.06); tl.set(S, { show: 0 }, 15.06);
tl.set(S, { wz: -.5 }, 15.06).to({}, { duration: .01 }, 17.44);
// заголовок и кнопка выходят по времени; банки по одной зовёт прокрутка, но каждая летит в реальном времени и не зависает
const finale = gsap.timeline({ paused: true })
  .from('#s6 h2 .ch', { yPercent: -420, rotation: i => (i % 2 ? 24 : -24), stagger: .03, duration: .75, ease: 'back.out(1.3)' }, .1)
  .from('.go', { y: 620, autoAlpha: 0, duration: .8, ease: 'back.out(1.4)' }, .75).from('.ft', { autoAlpha: 0, duration: .4 }, 1.3);
const splash = makeSplash(scene, R3, cam, mMilk, mTin, geo.Lid, .8, 1.35), topM = new THREE.Matrix4(), zeroM = new THREE.Matrix4().makeScale(0, 0, 0);
let finOn = false; const tower = { x: 0, v: 0 };
function runFinale(time) {
  const on = time > 15.06; if (on === finOn) return; finOn = on;
  if (on) finale.timeScale(1).play(); else finale.pause(0);
}
// падение: разгон, удар и два маленьких затухающих подскока
const land = u => { if (u < .6) return (u / .6) ** 2; if (u < .84) { const q = (u - .72) / .12; return 1 - .045 * (1 - q * q); } const q = (u - .92) / .08; return u < 1 ? 1 - .01 * (1 - q * q) : 1; };

// ---------- меню ----------
const TOTAL = tl.duration() + CD, play = { t: 0 }, st = gsap.to(play, { t: TOTAL, duration: TOTAL, ease: 'none', scrollTrigger: { trigger: '#track', start: 'top top', end: 'bottom bottom', scrub: true }, onUpdate() {
  cutTl.time(clamp(play.t - CUT, 0, CD)); tl.time(play.t <= CUT ? play.t : Math.max(CUT, play.t - CD));
} }).scrollTrigger, links = $$('nav a'), pill = $('nav b'); let cur = -1;
const go = i => lenis.scrollTo(st.start + (st.end - st.start) * (toReal(marks[i]) / TOTAL) + 1, { duration: 1.8, easing: t => 1 - Math.pow(1 - t, 4) });
const ids = links.map(a => a.getAttribute('href'));
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); go(ids.indexOf(a.getAttribute('href'))); }));
function nav() {
  const t = tl.time(); let i = 0; [1.3, 4.7, 7.6, 10.4, 15].forEach((m, k) => { if (t >= m) i = k + 1; });
  if (i === cur) return; cur = i; links.forEach((a, k) => { a.classList.toggle('on', k === i); k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
  gsap.to(pill, { x: links[i].offsetLeft, width: links[i].offsetWidth, duration: .6, ease: 'elastic.out(1,.75)' });
}

// ---------- мышь ----------
const curEl = $('#cur'), lab = $('#cur span');
let overCan = false;
function hover() {
  const near = S.show > .5 && tl.time() < 1.2 && Math.abs(mouse.px - W() / 2) < 270 && Math.abs(mouse.py - H() * .5) < 330;
  if (near !== overCan) { overCan = near; gsap.to(curEl, { scale: near ? 1.5 : .3, duration: .5, ease: 'elastic.out(1,.6)', overwrite: 'auto' }); gsap.to(lab, { opacity: near ? 1 : 0, duration: .2 }); }
}
addEventListener('pointermove', e => {
  stir.v = Math.min(1, stir.v + Math.hypot(e.clientX - mouse.px || 0, e.clientY - mouse.py || 0) / 90); mouse.vx = e.clientX - mouse.px || 0; mouse.px = e.clientX; mouse.py = e.clientY;
  mouse.x = e.clientX / W() * 2 - 1; mouse.y = e.clientY / H() * 2 - 1;
  if (drag.on) drag.v += (e.movementX || 0) * .0016;
  hover();
});
$$('a,button').forEach(b => { b.onpointerenter = () => gsap.to(curEl, { scale: 0, duration: .25 }); b.onpointerleave = () => gsap.to(curEl, { scale: .3, duration: .3 }); });
addEventListener('pointerdown', () => { if (overCan) { drag.on = 1; document.body.style.userSelect = 'none'; gsap.fromTo(hop, { s: .93 }, { s: 1, duration: .9, ease: 'elastic.out(1.2,.35)' }); } });
addEventListener('pointerup', () => { drag.on = 0; document.body.style.userSelect = ''; });
const hop = { s: 1, y: 0 };

// финальная кнопка: фонтан
let opened = 0; const fin = $('#fin'), phrases = [['Ложку', 'взял?'], ['Ещё', 'одну?'], ['Мама', 'видит!']];
$('#open').addEventListener('click', () => {
  const w = phrases[opened++ % phrases.length];
  gsap.fromTo(S, { burst: .001 }, { burst: 1, duration: SPLASH, ease: 'none', overwrite: 'auto', onComplete: () => S.burst = 0 });
  pyr.forEach(c => gsap.timeline().to(c, { h: .25 + c.r * .2 + Math.random() * .3, k: (Math.random() - .5) * .9, duration: .38, ease: 'power2.out', delay: c.r * .03 }).to(c, { h: 0, k: 0, duration: .8, ease: 'bounce.out' }));
  const chs = [...w[0], null, ...w[1]];
  gsap.to(fin, { scale: .86, duration: .12, transformOrigin: '0% 50%', onComplete() {
    fin.setAttribute('aria-label', w.join(' ')); fin.replaceChildren(...chs.map(c => { if (!c) return document.createElement('br'); const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; return s; }));
    gsap.fromTo(fin, { scale: .86 }, { scale: 1, duration: .8, ease: 'elastic.out(1,.45)' }); gsap.from(fin.querySelectorAll('.ch'), { y: 90, rotation: () => Math.random() * 60 - 30, scale: .3, stagger: .03, duration: .7, ease: 'back.out(2.2)' });
  } });
});

// ---------- струя в кофе: льётся из-за верхнего края, живёт сама, длина от прокрутки ----------
let pourOn = true;
function drawPour(t) {
  const on = pour.head > .001 && pour.tail < .999; if (!on) { if (pourOn) { mP.setAttribute('d', ''); mS.setAttribute('d', ''); pourOn = false; } return; } pourOn = true;
  const y0 = lerp(-60, pY, pour.tail), y1 = lerp(-60, pY, pour.head), n = 30, l = [], r = [], ls = [], rs = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, y = lerp(y0, y1, u), f = (y + 60) / (pY + 60), c = pX + (1 - f) * (Math.sin(y * .008 - t * 2.1) * 7 + Math.sin(y * .019 - t * 3.4) * 2.5);
    let w = lerp(15, 7.5, Math.sqrt(clamp(f))) + Math.sin(y * .03 - t * 7) * .7; w *= Math.sqrt(clamp(u * 9 + (pour.tail ? 0 : 1)));
    if (pour.head < 1) w *= Math.sqrt(clamp((1 - u) * 14)) * (1 + .5 * Math.exp(-(((u - .95) * 26) ** 2))); else w += 9 * Math.exp(-(pY - y) / 9);
    l.push(`${(c - w).toFixed(1)} ${y.toFixed(1)}`); r.unshift(`${(c + w).toFixed(1)} ${y.toFixed(1)}`); ls.push(`${(c - w + 92).toFixed(1)} ${(y + 74).toFixed(1)}`); rs.unshift(`${(c + w + 92).toFixed(1)} ${(y + 74).toFixed(1)}`);
  }
  mP.setAttribute('d', `M${l.join('L')}L${r.join('L')}Z`); mS.setAttribute('d', `M${ls.join('L')}L${rs.join('L')}Z`);
}

// ---------- кадр ----------
function size() { R3.setSize(W(), H(), false); cam.aspect = W() / H(); cam.updateProjectionMatrix(); }
addEventListener('resize', size); size();
const word = makeWord(scene, sug, drop, mMilk), stir = { v: 0 }, oC = new THREE.Vector3(), oM = new THREE.Vector3();
const v3 = new THREE.Vector3(); let last = performance.now();
function frame() {
  const now = performance.now(), dt = Math.min(.05, (now - last) / 1000), t = now / 1000, k = dt * 60; last = now;
  const time = tl.time(); nav(); runFinale(time); if (mouse.px !== undefined) hover();
  mouse.sx = lerp(mouse.sx, mouse.x, .07 * k); mouse.sy = lerp(mouse.sy, mouse.y, .07 * k);
  if (time < 1.47) { flood.t = t; drawFlood(); }
  if (time > 13 && time < 15.2 || pourOn) drawPour(t);
  // банка
  drag.v *= Math.pow(.955, k); drag.a += drag.v * k; if (time > 1.4) drag.a = lerp(drag.a, Math.round(drag.a / 6.2832) * 6.2832, .06 * k);
  rig.visible = S.show > .01 && S.y > -3.5;
  if (rig.visible) {
    const f = S.par, sc = S.s * hop.s;
    rig.position.set(S.x + mouse.sx * .1 * f, S.y + Math.sin(t * 1.3) * .035 * f + hop.y, S.z); rig.scale.set(sc * (2 - hop.s), sc * hop.s, sc * (2 - hop.s));
    rig.rotation.set(S.rx + mouse.sy * .16 * f, S.roll ? -.38 : 0, S.rz - mouse.sx * .05 * f);
    { const q = time > 1.7 ? 1 : cutQ.v, e = clamp(Math.min(q / .2, (1 - q) / .14)), n = e * e * (3 - 2 * e); rig.position.y -= .2 * n; rig.scale.multiplyScalar(1 - .13 * n); } rig.rotation.z += opener(time > 1.7 ? 1 : cutQ.v, S.lid); spin.rotation.y = S.ry + drag.a + mouse.sx * .38 * f - S.roll + Math.sin(t * .7) * .06 * f; bendLid(S.lid);
  }
  wall.material.opacity = S.sh; wall.position.z = S.wz; wall.visible = S.sh > .005 && !(time > 4.8 && time < 7.6); R3.shadowMap.autoUpdate = wall.visible;
  // частицы
  const b = S.boom > .001 && S.boom < 1.99 && time < 5 && S.show > .5; if (b) { rig.updateMatrixWorld(); oM.set(0, .4, 0).applyMatrix4(rig.matrixWorld); oC.set(rig.position.x, rig.position.y + .08, 0); }
  { const cs = 28.2 * PX(), z = S.x < -.02 ? lerp(1, 1.1, clamp(-S.x)) : 1; stir.v = Math.max(0, stir.v - dt * 1.6);
    word({ on: b, grow: Math.min(1, S.boom), word: S.word, back: clamp(S.boom - 1), c: oC, m: oM, R: z * S.s / 1.68, cell: cs, wall: S.wz, x: (W() * .537 - W() / 2) * PX(), y: H() * .3 * PX(), rx: mouse.sy * .1, ry: -.1 + mouse.sx * .22, t, spin: t * .3 + time * 1.1, k, px: ((mouse.px || 0) - W() / 2) * PX(), py: (H() / 2 - (mouse.py || 0)) * PX(), en: Math.min(1, stir.v) }); }
  // ложка и нить
  const sp = S.spoon > 0 && S.spoon < 2; spoon.visible = thread.visible = sp;
  if (sp) {
    const e = Math.min(1, S.spoon), out = Math.max(0, S.spoon - 1), tx = mouse.sx * .75, x0 = tx * .55, y0 = lerp(2.6, .42, e) + out * 2.8 - mouse.sy * .14;
    spoon.scale.setScalar(1.75); spoon.position.set(x0, y0, .6); spoon.rotation.set(.62 + mouse.sy * .1, 0, 0); spoon.rotation.order = 'ZYX'; spoon.rotation.z = -.62 - mouse.sx * .16; spoon.rotation.y = -.35;
    spoon.updateMatrixWorld(); v3.set(0, .02, -.1).applyMatrix4(spoon.matrixWorld); const x1 = v3.x, y1 = v3.y, z1 = v3.z;
    const fall = clamp((time - 7.95) / .6), L = lerp(.05, 2.7, fall);
    // верх нити идёт за ложкой, низ догоняет с задержкой; мышь оттягивает середину
    const f1 = 1 - Math.pow(.42, k); sw[0].x = x1; for (let i = 1; i <= TN; i++) sw[i].x += (sw[i - 1].x - sw[i].x) * f1;
    pull.v += ((mouse.sx * 1.05 - x1) * fall - pull.x) * .05 * k; pull.v *= Math.pow(.86, k); pull.x += pull.v * k;
    const uc = clamp((y1 + mouse.sy * 1.5) / L, .25, .85);
    for (let i = 0; i <= TN; i++) { const u = i / TN; bx[i] = sw[i].x + pull.x * Math.exp(-Math.pow((u - uc) * 3.4, 2)) * Math.min(1, u * 5); }
    for (let i = 0; i <= TN; i++) {
      const u = i / TN, y = y1 - L * u, tip = (fall < 1 ? Math.sqrt(clamp((1 - u) * 9)) : 1) * Math.sqrt(clamp(u * 26 * L / 2.7 + .02)), r = (.045 + .06 * Math.exp(-u * 8) + .03 * u * u + (fall < 1 ? .05 * Math.exp(-Math.pow((u - .9) * 9, 2)) : 0) + .006 * Math.sin(u * 22 - t * 3)) * tip;
      const px = bx[i], sl = (bx[Math.min(TN, i + 1)] - bx[Math.max(0, i - 1)]) / -(2 * L / TN + 1e-4), nl = Math.hypot(1, sl);
      for (let j = 0; j <= TK; j++) { const a = j / TK * 6.28318, q = (i * (TK + 1) + j) * 3, c = Math.cos(a), s = Math.sin(a); tPos[q] = px + c * r / nl; tPos[q + 1] = y - c * r * sl / nl; tPos[q + 2] = z1 + s * r; tNor[q] = c / nl; tNor[q + 1] = -c * sl / nl; tNor[q + 2] = s; }
    }
    tG.attributes.position.needsUpdate = tG.attributes.normal.needsUpdate = true;
  }
  // пирамида
  const pv = time > 15.06; inst.forEach(m => m.visible = pv);
  // скорость прокрутки раскачивает башню, как пружину
  tower.v += (clamp(lenis.velocity / 60, -1, 1) * .5 - tower.x) * .06 * k; tower.v *= Math.pow(.88, k); tower.x += tower.v * k;
  if (!pv) { pyr.forEach(c => c.u = 0); splash(0, topM, false); }
  else {
    const q = .6, D = .394 * 2 * q + .012, hh = .84 * q + .002, P = clamp((time - 15.1) / 2.1);
    pyr.forEach((c, i) => {
      if (P > .01 + i * .056 && (!i || pyr[i - 1].u > .1)) c.u = Math.min(1, c.u + dt / .85); else c.u = Math.max(0, Math.min(c.u, .6) - dt / .8);
      const u = c.u, e = land(u), w = 1 - Math.sin(Math.min(1, u / .6) * Math.PI / 2), side = i % 2 ? 1 : -1;
      dummy.position.set(1.08 + c.x * D + mouse.sx * .05 + tower.x * .055 * c.r, -1.34 + c.r * hh + (1 - e) * 4.2 + c.h, .1);
      dummy.rotation.set(.02 + w * 1.2 * side, c.ry + mouse.sx * .55 + w * 5 + c.k * 3 + (1 - P) * 2.4 * (c.r % 2 ? 1 : -1), c.k + w * .9 - tower.x * .05 * (1 + c.r * .35));
      dummy.scale.setScalar(q); dummy.updateMatrix(); inst.forEach(m => m.setMatrixAt(i, dummy.matrix));
    });
    inst[0].getMatrixAt(NC - 1, topM); if (splash(S.burst, topM, pyr[NC - 1].u === 1)) inst[2].setMatrixAt(NC - 1, zeroM);
    inst.forEach(m => m.instanceMatrix.needsUpdate = true);
  }
  if (mouse.px !== undefined) gsap.set(curEl, { x: lerp(+gsap.getProperty(curEl, 'x'), mouse.px, .28 * k), y: lerp(+gsap.getProperty(curEl, 'y'), mouse.py, .28 * k) });
  R3.render(scene, cam);
}
R3.compile(scene, cam); scrollTo(0, 0); drawFlood(); gsap.ticker.add(frame);
window.__site = { frame, cam, tl, st, S, lenis, marks, R3 };

// ---------- появление ----------
const intro = gsap.timeline({ onComplete: () => document.body.dataset.ready = 1 });
lenis.stop();
intro.to('#load span', { scale: .4, autoAlpha: 0, duration: .35, ease: 'back.in(2)' }, .25)
  .to('#load', { yPercent: 100, duration: .75, ease: 'power4.inOut' }, .4).set('#load', { display: 'none' })
  .from('.gu .ch', { yPercent: 130, rotation: i => [-14, 10, -10, 14][i], stagger: .06, duration: .95, ease: 'back.out(1.6)' }, .75)
  .to(S, { y: -.02, duration: 1.15, ease: 'elastic.out(1,.62)' }, .95).from(drag, { a: -5, duration: 1.5, ease: 'power3.out' }, .95)
  .from('.nb .ch', { yPercent: 170, stagger: { each: .035, from: 'center' }, duration: .8, ease: 'back.out(1.7)' }, 1.1)
  .from('.t1,.t2', { autoAlpha: 0, y: 24, duration: .5 }, 1.6).from('nav', { y: -110, duration: .7, ease: 'back.out(1.5)' }, 1.3)
  .add(() => lenis.start(), 1.6);
