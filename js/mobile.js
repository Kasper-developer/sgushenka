import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import canB64 from './can-model.js';
import { makeOpener } from './opener.js';
import { makeWord, COUNT, COLS, ROWS } from './word.js';
import { makeSplash, SPLASH } from './splash.js';

const { gsap, ScrollTrigger } = window;
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });          // адресная строка не пересчитывает сцену
history.scrollRestoration = 'manual';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const LD = 1900, load = { ready: false, an: [] }, lin = (el, k, o) => { const a = el.animate(k, { duration: LD, fill: 'both', ...o }); load.an.push(a); return a; };
lin($('#load .n1 b'), { transform: ['translateY(0)', 'translateY(-10em)'] }, { duration: LD / 10, iterations: 10, easing: 'steps(10,end)' });
lin($('#load .n2 b'), { transform: ['translateY(0)', 'translateY(-10em)'] }, { easing: 'steps(10,end)' });
lin($('#load .n3'), { opacity: [0, 1] }, { easing: 'steps(1,end)' }); lin($('#load p'), { transform: ['translateX(0)', 'translateX(.32em)'] }, { easing: 'steps(1,end)' });
const fill = lin($('#load i'), { transform: ['translateY(100%)', 'translateY(0)'] }, { easing: 'linear' }), rate = r => load.an.forEach(a => a.updatePlaybackRate(r));
setTimeout(() => load.ready || rate(.12), LD * .82);
const stage = $('#stage'), W = stage.clientWidth, H = stage.clientHeight, SH = Math.min(H, $('#probe').offsetHeight || H), U = Math.min(W, SH * .52);

document.documentElement.style.setProperty('--k', Math.max(.6, Math.min(1, SH / 852)));

// ---------- буквы и подгонка строк под ширину ----------
$$('[data-split]').forEach(el => {
  const t = el.textContent; if (!el.closest('[aria-label]')) el.setAttribute('aria-label', t);
  el.replaceChildren(...[...t].map(c => { const s = document.createElement('span'); s.className = 'ch'; s.ariaHidden = 'true'; s.textContent = c; return s; }));
});
await document.fonts.load('100px Dela', 'ЩЁа'); await document.fonts.ready;
$$('[data-w]').forEach(el => { el.style.fontSize = '100px'; el.style.width = 'max-content'; el.style.fontSize = 100 * (W - 32) * el.dataset.w / el.offsetWidth + 'px'; });

// ---------- лента десертов: одна длинная колонка, наклонные края служат полками для банки ----------
const SL = Math.tan(7 * Math.PI / 180), pn = $$('.pn'), dir = [0, 1, -1, 1], PH = [1.18 * SH, .98 * SH, .98 * SH, 0.94 * SH], top = [];
let acc = 0;
pn.forEach((el, i) => {
  top[i] = acc; const lift = W * SL, d = dir[i], next = dir[i + 1] || 0, h = PH[i];
  el.style.top = acc - lift / 2 + 'px'; el.style.height = h + lift + 2 + 'px'; el.style.zIndex = i + 1;
  // d>0: край ниже справа
  const l = d > 0 ? 0 : d < 0 ? lift : lift / 2, r = d > 0 ? lift : d < 0 ? 0 : lift / 2; el.style.clipPath = `polygon(0 ${l}px,100% ${r}px,100% 100%,0 100%)`;
  acc += h;
  const h3 = $('h3', el), p = $('p', el), im = $('img', el), q = lift; let y = q + SH * (i === 3 ? .17 : .1);
  if (i === 0) { const h2 = $('h2', el); h2.style.top = y + 'px'; y += h2.offsetHeight + SH * .05; }
  h3.style.top = y + 'px'; p.style.top = y + h3.offsetHeight + 12 + 'px';
  const w = [1.0, 1.04, .92, 1.12][i] * U; im.style.width = w + 'px'; im.style.left = (W - w) / 2 + [.02, .02, .06, .06][i] * W + 'px';
  if (i === 3) { im.style.top = lift / 2 + SH * .5 - w * 0.144 + 'px'; im.style.left = W * .57 - w * 0.5 + 'px'; } else im.style.top = y + h3.offsetHeight + SH * (i ? .13 : .11) + 'px';
});
// надписи живут слоем выше 3D, чтобы нить и банка проходили за ними
const txt = pn.map((el, i) => { const d = document.createElement('div'); d.className = 'tx'; d.id = 't' + (i + 1); d.style.top = el.style.top; d.append(...$$('h2,h3,p', el)); $('#col2').append(d); return d; });
const colH = acc, NUT = { x: 0.4170, y: 0.0527 };   // NUT: куда на картинке падает карамель
$('#col').style.height = colH + 'px';
const nI = $('img', pn[0]), nw = parseFloat(nI.style.width), nutsX = parseFloat(nI.style.left) + nw * NUT.x, nutsY = pn[0].offsetTop + parseFloat(nI.style.top) + nw * NUT.y + 7;

// ---------- молочная заливка ----------
const flood = { p: 0, t: 0 }, fPath = $('#flood path'), tong = [.5, .9, .35, .7, 1, .42, .8];
function drawFlood() {
  const w = W / tong.length, p = flood.p, base = lerp(-6, H + 60, p * p * (3 - 2 * p)), g = w * .17, amp = 34 + H * .55 * Math.sin(Math.PI * clamp(p * .92 + .04)) * (p > 0 ? 1 : 0);
  let d = `M0 -20V${base + g}`;
  tong.forEach((k, i) => {
    const x = w * i, l = i ? x + g : x, e = i === tong.length - 1, r = e ? x + w : x + w - g, R = (r - l) / 2, len = Math.max(R + g + 4, amp * k * (1 + .07 * Math.sin(flood.t * 1.1 + i * 2.1)) + R);
    d += `L${l} ${base + g}V${base + len - R}A${R} ${R} 0 0 0 ${r} ${base + len - R}V${base + g}` + (e ? '' : `A${g} ${g} 0 0 1 ${r + 2 * g} ${base + g}`);
  });
  fPath.setAttribute('d', d + 'V-20Z');
}

// ---------- 3D: вертикальная камера, координаты в пикселях экрана ----------
const R3 = new THREE.WebGLRenderer({ canvas: $('#gl'), alpha: true, antialias: true, powerPreference: 'high-performance' });
let dpr = Math.min(devicePixelRatio || 1, 2); R3.setPixelRatio(dpr); R3.setSize(W, H, false);
R3.toneMapping = THREE.NeutralToneMapping; R3.toneMappingExposure = 1.08;
R3.shadowMap.enabled = true; R3.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, W / H, .05, 60); cam.position.z = 6;
const PX = 2 * 6 * Math.tan(14 * Math.PI / 180) / H, wx = x => (x - W / 2) * PX, wy = y => (H / 2 - y) * PX, CAN = .788;   // CAN: ширина модели
{
  const e = new THREE.Scene(); e.background = new THREE.Color(0x8fa0b4);
  const box = (x, y, z, w, h, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
  box(-6, 3, 4, 3, 9, 0xffffff, 5); box(6, 1, 3, 1.4, 9, 0xffffff, 6); box(0, 8, 0, 9, 5, 0xffffff, 3.2); box(5, 0, -6, 5, 8, 0xbfe4ff, 2.2); box(-5, 0, -6, 4, 8, 0x1f1a86, 1); box(0, -7, 0, 12, 12, 0x40506a, .8); box(1.6, 2, 8, .7, 5, 0x2a3550, .7);
  const pm = new THREE.PMREMGenerator(R3); scene.environment = pm.fromScene(e, .02, .1, 100, { size: 128 }).texture;
}
const key = new THREE.DirectionalLight(0xffffff, 1.3); key.position.set(-3.2, 3.9, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 1; key.shadow.bias = -.002;
Object.assign(key.shadow.camera, { left: -1.7, right: 1.7, top: 2.3, bottom: -2.3, near: .5, far: 16 }); scene.add(key);
const wall = new THREE.Mesh(new THREE.PlaneGeometry(8, 10), new THREE.ShadowMaterial({ color: 0x0c0850, opacity: .3 })); wall.receiveShadow = true; scene.add(wall);

const mTin = new THREE.MeshStandardMaterial({ color: 0xd3d7dc, metalness: 1, roughness: .24, side: 2 });
const mLab = new THREE.MeshStandardMaterial({ roughness: .38, envMapIntensity: .75 });
const mMilk = new THREE.MeshStandardMaterial({ color: 0xffefcf, roughness: .16, envMapIntensity: .8 });
const mTop = new THREE.MeshStandardMaterial({ roughness: .3, envMapIntensity: .35, emissive: 0x5c5850 });
const mSug = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .55, envMapIntensity: .8 });
const mCar = new THREE.MeshPhysicalMaterial({ color: 0xc8691a, roughness: .14, clearcoat: 1, clearcoatRoughness: .05 });

const mgr = new THREE.LoadingManager(), TL = new THREE.TextureLoader(mgr);
const loaded = new Promise(r => { mgr.onLoad = r; mgr.onError = r; });
const tex = u => { const t = TL.load(u); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
mLab.map = tex('img/m-label.jpg'); mLab.map.flipY = false; mLab.map.wrapS = THREE.RepeatWrapping; mTop.map = mTop.emissiveMap = tex('img/m-milk.webp');
['caramel', 'blini', 'oreshki', 'trubochki', 'kofe'].forEach(n => new THREE.ImageLoader(mgr).load(`img/m-${n}.webp`));
const [glb] = await Promise.all([new GLTFLoader().parseAsync(Uint8Array.from(atob(canB64), c => c.charCodeAt(0)).buffer, ''), loaded]);
const geo = {}; glb.scene.traverse(o => { if (o.isMesh) geo[o.name] = o.geometry; });

const rig = new THREE.Group(), spin = new THREE.Group(), can = new THREE.Group(); can.position.y = -.42; spin.add(can); rig.add(spin); scene.add(rig);
const topG = geo.MilkTop.clone();
{ const p = topG.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = .57 + p.getX(i) * .72; uv[i * 2 + 1] = .5 - p.getZ(i) * .55; } topG.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
const lidG = geo.Lid.clone(), lid0 = lidG.attributes.position.array.slice();
can.add(new THREE.Mesh(geo.CanBody, mTin), new THREE.Mesh(geo.Label, mLab), new THREE.Mesh(topG, mTop), new THREE.Mesh(lidG, mTin));
const opener = makeOpener(can, mTin);
let lidWas = -1;
function bendLid(o) {
  if (Math.abs(o - lidWas) < .002) return; lidWas = o;
  const a = lidG.attributes.position.array, R = .3575, k = Math.max(1e-4, o * 1.9), th = o * 1.55, c = Math.cos(th), s = Math.sin(th);
  for (let i = 0; i < a.length; i += 3) { const d = lid0[i + 2] + R, h = lid0[i + 1] - .802, an = k * d, z = Math.sin(an) / k - h * Math.sin(an), y = (1 - Math.cos(an)) / k + h * Math.cos(an); a[i] = lid0[i]; a[i + 1] = .802 + y * c + z * s; a[i + 2] = -R + z * c - y * s; }
  lidG.attributes.position.needsUpdate = true; lidG.computeVertexNormals();
}
const NS = COUNT, ND = 2, dm = new THREE.Object3D();
const sug = new THREE.InstancedMesh(new RoundedBoxGeometry(.17, .17, .17, 2, .024), mSug, NS), drop = new THREE.InstancedMesh(new THREE.SphereGeometry(.1, 24, 18), mMilk, ND); scene.add(sug, drop);
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const part = n => Array.from({ length: n }, (_, i) => ({ side: i % 2 ? 1 : -1, x: .12 + rnd() * .4, y: rnd(), z: rnd() * .9 - .6, d: rnd() * .45, s: .6 + rnd() * .9, w: rnd() * 6 })), pS = part(NS), pD = part(ND);

const spoon = new THREE.Group(), sm = new THREE.Mesh(geo.Spoon, mTin), mGoo = mCar.clone(), blob = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), mGoo); blob.position.set(0, .004, -.19); spoon.add(sm, blob); scene.add(spoon);
const TN = 48, TK = 14, tPos = new Float32Array((TN + 1) * (TK + 1) * 3), tNor = new Float32Array(tPos.length), tIdx = [];
for (let i = 0; i < TN; i++) for (let j = 0; j < TK; j++) { const q = i * (TK + 1) + j; tIdx.push(q, q + 1, q + TK + 1, q + 1, q + TK + 2, q + TK + 1); }
const tG = new THREE.BufferGeometry(); tG.setAttribute('position', new THREE.BufferAttribute(tPos, 3)); tG.setAttribute('normal', new THREE.BufferAttribute(tNor, 3)); tG.setIndex(tIdx);
const mTh = mCar.clone(); mTh.side = 2; const thread = new THREE.Mesh(tG, mTh); scene.add(thread);
const pud = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), mGoo); scene.add(pud); const cMilk = new THREE.Color(0xffefcf), cCar = new THREE.Color(0xc8691a);
const sw = Array.from({ length: TN + 1 }, () => ({ x: 0 })), bx = new Float32Array(TN + 1), pull = { x: 0, v: 0 };

const NC = 10, inst = [[geo.CanBody, mTin], [geo.Label, mLab], [geo.Lid, mTin]].map(([g, m]) => { const x = new THREE.InstancedMesh(g, m, NC); x.castShadow = m !== mLab; scene.add(x); return x; });
const pyr = []; [4, 3, 2, 1].forEach((n, r) => { for (let i = 0; i < n; i++) pyr.push({ x: (n - 1) / 2 - i, r, h: 0, k: 0, u: 0, ry: (rnd() - .5) * .6, sq: 0, was: 0, hv: 0, hh: 0 }); });
[...can.children, sug, drop, sm, blob, thread].forEach(m => m.castShadow = true);
[sug, drop, thread, ...inst].forEach(m => m.frustumCulled = false);

// ---------- хореография: одна банка проходит всю историю ----------
// x, y: доли экрана; w: ширина банки в долях U
const S = { x: .5, y: .5, w: .74, rx: .1, ry: 0, rz: -.1, lid: 0, boom: 0, word: 0, sh: .3, wz: -1, sx: .5, sy: 1.3, sw: 1, stir: 0, blob: 0, col: SH * 1.02, th: 0 };
const secs = ['#a', '#b', '#c', '#e', '#g', '#k'], END = 17.6, PXU = SH * .92, bg = c => gsap.set('html', { backgroundColor: c });
gsap.set(secs.slice(1), { autoAlpha: 0 }); // в точке CUT история ждёт, пока нож пройдёт круг
const CUT = 1.3, CD = 1.3, cutQ = { v: 0 }, PD = 1.55, pour = { head: 0, tail: 0 }; $('#track').style.height = (END + CD + PD) * PXU + H + 'px';
const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
const show = (s, t) => tl.set(s, { autoAlpha: 1 }, t), hide = (s, t) => tl.set(s, { autoAlpha: 0 }, t);

// 1 → 2. Банка кувыркается через молочный водопад и уходит вниз
tl.to('#gu .ch', { y: -SH * .42, rotation: i => [-26, 18, -14, 28][i], stagger: .05, duration: .7, ease: 'power2.in' }, .15)
  .to('#nb .ch', { y: SH * .5, x: i => (i - 3) * 16, rotation: i => (i % 2 ? 22 : -22), stagger: .035, duration: .6, ease: 'power2.in' }, .12)
  .to('#a .cap', { y: 160, duration: .35, ease: 'power2.in' }, .05)
  .to('.rays', { rotation: 60, duration: 1.4 }, 0)
  .to(flood, { p: 1, duration: 1, ease: 'power1.inOut' }, .25)
  .to(S, { y: .36, duration: .45, ease: 'power2.out' }, .1).to(S, { y: .74, duration: .85, ease: 'power2.inOut' }, .6)
  .to(S, { x: .57, w: .58, rx: .46, rz: .1, duration: 1.3, ease: 'power1.inOut' }, .2).to(S, { ry: Math.PI * 2, duration: 1.5, ease: 'power1.inOut' }, .15);
show('#b', 1.26); hide('#a', 1.26); tl.set('#flood', { autoAlpha: 0 }, 1.27);
// 2. Крышка, фонтан, банка качается от факта к факту
const cutTl = gsap.timeline({ paused: true, defaults: { ease: 'none' } }).to(cutQ, { v: 1, duration: CD }, 0)
  .from('#mo .ch', { yPercent: -260, rotation: i => i * 9 - 24, stagger: .05, duration: .45, ease: 'back.out(1.4)' }, 0)
  .from('#f1', { x: -W, duration: .4, ease: 'power3.out' }, .85);
tl.to(S, { lid: 1, duration: .7, ease: 'power2.inOut' }, 1.5).to(S, { boom: 1, duration: 1.7, ease: 'power1.out' }, 1.8)
  .to('#mo .ch', { x: -W * 1.2, rotation: -20, stagger: .03, duration: .5, ease: 'power2.in' }, 2.35).to('#f1', { x: -W, duration: .4, ease: 'power2.in' }, 2.4)
  .to(S, { x: .42, rz: -.2, ry: Math.PI * 2.5, duration: .9, ease: 'power1.inOut' }, 2.2)
  .from('#sa .ch', { x: W * 1.2, rotation: 20, stagger: .04, duration: .55, ease: 'power3.out' }, 2.6).from('#f2', { x: W, duration: .5, ease: 'power3.out' }, 2.8)
  .to('#sa .ch', { yPercent: -300, rotation: i => 20 - i * 9, stagger: .03, duration: .4, ease: 'power2.in' }, 3.3).to('#f2', { x: W, duration: .35, ease: 'power2.in' }, 3.3).to('#b .bk', { backgroundColor: '#1aa0ea', duration: .3 }, 3.45)
  .to(S, { word: 1, duration: .72 }, 3.12)
  .to(S, { x: .55, y: .785, rz: .1, ry: Math.PI * 2.2, duration: .8, ease: 'power1.inOut' }, 3.4)
// 2 → 3. Банка поднимается, поворачивается горлом к нам, ныряем внутрь
  .to(S, { boom: 2, duration: .6, ease: 'power1.in' }, 4.1).to(S, { sh: 0, duration: .3 }, 4.1)
  .to(S, { x: .5, y: .5, rx: Math.PI / 2, rz: 0, ry: Math.PI * 2, duration: .8, ease: 'power2.inOut' }, 4.1)
  .to(S, { w: 2.5, duration: .75, ease: 'power3.in' }, 4.55);
show('#c', 5);
const RAD = Math.hypot(W, H) / 2 + 20, cut = { r: 0, x: .5, y: .5 }, cBk = $('#c .bk'), cSet = () => cBk.style.clipPath = `circle(${cut.r}px at ${cut.x * W}px ${cut.y * SH}px)`;
cSet();
tl.to(cut, { r: RAD, duration: .4, ease: 'power1.in', onUpdate: cSet }, 5).set(S, { w: 0 }, 5.41);
hide('#b', 5.41);
// 3. Ложка мешает, часы идут, молоко темнеет
const T = { m: 0 }, ck = $$('#ck span'), tick = () => { const m = Math.round(T.m), s = [m / 60 | 0, (m % 60) / 10 | 0, m % 10]; ck.forEach((c, i) => { if (c.textContent != s[i]) c.textContent = s[i]; }); };
tl.fromTo('#c .m', { rotation: -14, scale: 1.2 }, { rotation: 46, scale: 1.55, duration: 3.6, immediateRender: false }, 4.95)
  .from('#ck div', { x: i => (i ? 1 : -1) * W * 1.1, stagger: .1, duration: .5, ease: 'power3.out' }, 5.2).from('#w1 .ch', { y: -200, stagger: .025, duration: .3, ease: 'back.out(1.5)' }, 5.35).from('#q1', { y: 200, duration: .4, ease: 'power3.out' }, 5.4)
  .set(S, { sx: 1.35, sy: .7 }, 5).to(S, { sx: .6, sy: .8, duration: .4, ease: 'power2.out' }, 5.25).to(S, { blob: 1, duration: .16, ease: 'power1.out' }, 5.55).to(S, { sy: .66, duration: .35, ease: 'power2.inOut' }, 5.68)
  .to(S, { stir: 5, duration: 2.1, ease: 'sine.inOut' }, 5.7)
  .to(T, { m: 120, duration: 1.95, ease: 'power1.inOut', onUpdate: tick }, 5.75)
  .to('#c .m i', { opacity: 1, duration: 1.5, ease: 'power1.inOut' }, 6).to('#c .fr', { color: '#fff9ec', duration: .14 }, 6.68)
  .to('#w1 .ch', { y: -200, stagger: .02, duration: .28, ease: 'power2.in' }, 6.6).from('#w2 .ch', { y: -200, stagger: .02, duration: .3, ease: 'back.out(1.5)' }, 6.85)
  .to('#q1', { y: 200, duration: .3, ease: 'power2.in' }, 6.6).from('#q2', { y: 200, duration: .35, ease: 'power3.out' }, 6.9)
// 3 → 4. Вся карамель стягивается в ложку, ложка её поднимает
  .to('#ck div', { x: i => (i ? -1 : 1) * W * 1.35, stagger: .08, duration: .4, ease: 'power2.in' }, 7.95).to('#w2 .ch', { y: -200, stagger: .015, duration: .25, ease: 'power2.in' }, 7.95).to('#q2', { y: 200, duration: .3, ease: 'power2.in' }, 7.9);
show('#e', 8);
tl.to(cut, { r: 0, duration: .6, ease: 'power2.inOut', onUpdate: cSet }, 8.02).to(cut, { x: .68, y: .81, duration: .3 }, 7.72)
  .set(S, { sh: .34, wz: -.5 }, 8.02);
hide('#c', 8.65); gsap.set('#c', { zIndex: 2 });
// 4. Нить тянется, буквы за ней
const lt = $$('#lt svg'); gsap.set(lt, { scaleY: 0 });
tl.fromTo(lt, { scaleY: 0 }, { scaleY: .16, stagger: { each: .03, from: 'start' }, duration: .35, ease: 'back.out(1.6)', immediateRender: false }, 8.3)
  .to(S, { sx: .54, sy: .2, duration: .8, ease: 'power2.inOut' }, 8.55).to(S, { th: 1, duration: .9, ease: 'power2.in' }, 8.75)
  .to(lt, { scaleY: i => [.5, .86, .62, 1, .7, .84, .56][i], stagger: .04, duration: .75, ease: 'power1.inOut' }, 8.7)
  .from('#z1', { y: 200, duration: .35, ease: 'power3.out' }, 9)
  .to(lt, { scaleY: i => [1, .6, .94, .68, 1, .56, .9][i], stagger: { each: .04, from: 'end' }, duration: .75, ease: 'power1.inOut' }, 9.5)
  .to(S, { sx: .44, duration: .9, ease: 'sine.inOut' }, 9.4).to('#z1', { y: 200, duration: .3, ease: 'power2.in' }, 10);
// 4 → 5. Камера едет вниз по нити, нить падает на орешки
const CUP = 10.2 + (SH * 1.04 + top[3]) / PXU, C0 = 10.2, travel = SH * 1.02 + colH - SH * .02, C1 = C0 + travel / PXU;
show('#g', C0 - .02);
tl.to(S, { col: SH * .02 - colH, duration: C1 - C0 }, C0).to('#lt', { y: -SH * 1.05, duration: SH * 1.05 / PXU }, C0).to(S, { sy: .2 - 1.35, duration: SH * 1.35 / PXU }, C0);
hide('#e', C0 + 1.35);
pn.forEach((el, i) => {
  const t = C0 + (top[i]) / PXU, sgn = i % 2 ? 1 : -1;
  tl.fromTo($$('h2,h3', txt[i]), { x: sgn * W * .55 }, { x: 0, duration: .75, ease: 'power2.out' }, t + .12)
    .fromTo($('img', el), { x: i % 3 ? -sgn * W * .7 : 0, rotation: i % 3 ? -sgn * 38 : 0, scale: i ? .8 : .86, transformOrigin: i === 3 ? '45% 60%' : i ? '50% 50%' : `${NUT.x * 100}% ${NUT.y * nw}px` }, { x: 0, rotation: 0, scale: 1, duration: i === 3 ? .7 : .95, ease: 'power2.out' }, t + (i === 0 ? 0 : i === 3 ? .35 : .3))
    .to($('img', el), { rotation: i % 3 ? sgn * 7 : 0, duration: .7 }, t + 1.25);
});
// 5 → 6. Банка срывается с последней полки и становится первой в пирамиде
const K0 = C1 - .62; show('#k', K0); gsap.set('#k .bk', { zIndex: 0 });
tl.fromTo('#fin .ch', { y: SH * 1.1, rotation: i => (i % 2 ? 24 : -24) }, { y: 0, rotation: 0, stagger: .02, duration: .6, ease: 'power3.out' }, C1 - .4)
  .from('#go', { y: 220, duration: .5, ease: 'back.out(1.4)' }, END - 1).from('#ft', { y: 120, duration: .4, ease: 'power3.out' }, END - .8)
  .set({}, {}, END);
hide('#g', C1 + .01);
tl.set(S, { sh: .3, wz: -.3 }, C0 + 1.3);
[[0, '#1aa0ea'], [1.2, '#fff9ec'], [6.6, '#a9622a'], [8.4, '#1f1a86'], [C0 + .9, '#fff9ec'], [C0 + top[1] / PXU + .6, '#1f1a86'], [C0 + top[2] / PXU + .6, '#4db8f3'], [C0 + top[3] / PXU + .6, '#d5812f']].forEach(([t, c], i) => { if (i) tl.set('html', { backgroundColor: c }, t); });

// вторая остановка: чашка стоит, сверху льётся сгущёнка и стекает до капли
const ALL = END + CD + PD, pourTl = gsap.timeline({ paused: true }).to(pour, { head: 1, duration: .26, ease: 'power1.in' }, .34).to(pour, { tail: 1, duration: .24, ease: 'power1.in' }, .93);
const play = { t: 0 }; gsap.to(play, { t: ALL, duration: ALL, ease: 'none', scrollTrigger: { start: 0, end: ALL * PXU, scrub: .35 }, onUpdate() {
  cutTl.time(clamp(play.t - CUT, 0, CD)); const s = play.t <= CUT ? play.t : Math.max(CUT, play.t - CD); pourTl.time(clamp(s - CUP, 0, PD)); tl.time(s <= CUP ? s : Math.max(CUP, s - PD));
} });

// ---------- банка катится по полкам: всё считается от прокрутки, туда и обратно одинаково ----------
const RW = U * .2, colY = t => SH * 1.02 - (t - C0) * PXU, tAt = (i, y) => C0 + (SH * 1.02 + top[i] - y) / PXU;
const shelf = (i, x, t) => colY(t) + top[i] + dir[i] * (x - W / 2) * SL - RW / 2 / Math.cos(.122);
const legs = [1, 2, 3].map(i => ({ i, a: tAt(i, SH * .8), b: tAt(i, SH * .44), x0: dir[i] > 0 ? W * .1 : W * .9, x1: dir[i] > 0 ? W * .9 : W * .1 }));
const slot0 = { x: 0, y: 0 }, KW = U * .232, KH = KW / CAN * .84 + 1, BASE = SH - 142;
slot0.x = W / 2 + 1.5 * KW; slot0.y = BASE - KH / 2;
const L0 = legs[0].a - .55, LAND = C1 + .12;
function roller(t) {
  if (t < L0 || t > LAND) return null;
  let x, y, a = 0, up = 0; const roll = (l, u) => (l.x0 + (l.x1 - l.x0) * u), R = RW / 2;
  let dist = 0; const l0 = legs[0];
  if (t < l0.a) { const u = (t - L0) / (l0.a - L0); x = lerp(-RW, l0.x0, u); return { x, y: shelf(1, x, t), a: (x + RW) / R, up }; }
  dist = l0.x0 + RW;
  for (let k = 0; k < 3; k++) {
    const l = legs[k], n = legs[k + 1], len = Math.abs(l.x1 - l.x0), s = Math.sign(l.x1 - l.x0);
    if (t <= l.b) { const u = clamp((t - l.a) / (l.b - l.a)), e = u * u * (3 - 2 * u) * .4 + u * .6; x = roll(l, e); return { x, y: shelf(l.i, x, t), a: a + dist * (k ? 0 : 1) / R * 1 + s * len * e / R, up }; }
    a += (k ? 0 : dist / R) + s * len / R; if (k === 0) dist = 0;
    // с последней полки банка взлетает над чашкой, открывается, наливает, закрывается и падает первой в пирамиду
    if (!n) {
      const r = play.t - CD - CUP, r0 = l.b - CUP, ys = shelf(l.i, l.x1, l.b), PW = U * .36, k = PW / CAN;
      const fly = clamp((r - r0) / (.06 - r0)), tilt = 1.86 * ss(.14, .4, r) * (1 - ss(1.0, 1.2, r)), wob = Math.sin(r * 38) * .02 * ss(.34, .44, r) * (1 - ss(.9, 1, r)), fi = tilt + wob, c = Math.cos(fi), sn = Math.sin(fi);
      // носик банки держим над чашкой: центр считаем от него
      const lx = cX + 12, ly = SH * .27, px = lx + (.37 * c + .42 * sn) * k, py = ly + (-.37 * sn + .42 * c) * k, f = clamp((r - 1.3) / .3), v = clamp((r - 1.6) / .2);
      let x = lerp(l.x1, px, ss(0, 1, fly)), y = lerp(ys, py, fly) - Math.sin(fly * Math.PI) * SH * .1; x = lerp(x, slot0.x, ss(0, .9, f)); y = lerp(y, slot0.y, f * f) - Math.sin(f * Math.PI) * SH * .02 - Math.abs(Math.sin(v * Math.PI * 2)) * SH * .02 * (1 - v) ** 1.5;
      return { x, y, a: a + fly * 1.6, up: ss(0, .8, fly), pw: lerp(lerp(RW, PW, ss(0, 1, fly)), KW, ss(.1, 1, f)), lid: ss(.02, .22, r) * (1 - ss(1.12, 1.28, r)), flip: fi + (1 - ss(0, 1, fly)) * -6.2832, turn: -1.05 * ss(.0, .25, r) * (1 - ss(1.2, 1.5, r)), sq: Math.sin(Math.min(1, v * 3) * Math.PI) * .13 };
    }
    const tb = l.b, te = n ? n.a : LAND, xe = n ? n.x0 : slot0.x, ye = n ? shelf(n.i, xe, te) : slot0.y, xs = l.x1, ys = shelf(l.i, xs, tb);
    if (t <= te) { const u = (t - tb) / (te - tb); x = lerp(xs, xe, n ? u : ss(0, 1, u)) + (n ? s * Math.sin(u * Math.PI) * W * .02 : 0); y = lerp(ys, ye, u * u) - Math.sin(u * Math.PI) * SH * .035; if (!n) up = ss(.25, 1, u); return { x, y, a: a + s * u * 1.6, up }; }
    a += s * 1.6;
  }
  return null;
}

// ---------- касания: вертикальный жест всегда остаётся прокруткой ----------
const tp = { on: 0, x: 0, y: 0, px: 0, dx: 0, moved: 0 }, drag = { a: 0, v: 0 }, hop = { s: 1, y: 0 };
addEventListener('pointerdown', e => { tp.on = 1; stir.v = 1; tp.px = tp.x0 = e.clientX; tp.y0 = e.clientY; tp.x = e.clientX; tp.y = e.clientY; tp.moved = tp.side = 0; }, { passive: true });
addEventListener('pointermove', e => { if (!tp.on) return; const d = e.clientX - tp.px, ax = Math.abs(e.clientX - tp.x0); tp.px = tp.x = e.clientX; tp.y = e.clientY; tp.moved += Math.abs(d); stir.v = Math.min(1, stir.v + Math.abs(d) / 40); if (!tp.side) { if (ax < 9 || ax < Math.abs(e.clientY - tp.y0)) return; tp.side = 1; tp.x0 = e.clientX; } if (tl.time() < 4) drag.v += d * .0026; tp.dx = e.clientX - tp.x0; }, { passive: true });
const up = () => { tp.on = 0; tp.dx = 0; };
addEventListener('pointerup', e => {
  if (tp.moved < 8 && Math.abs(e.clientY - tp.y0) < 8 && tl.time() < 4 && rig.visible && Math.abs(e.clientX - S.x * W) < S.w * U * .6 && Math.abs(e.clientY - S.y * SH) < S.w * U * .7) {
    drag.v += .16; gsap.fromTo(hop, { s: .88 }, { s: 1, duration: 1, ease: 'elastic.out(1.2,.35)' }); gsap.fromTo(hop, { y: 0 }, { y: .09, duration: .2, ease: 'power2.out', yoyo: true, repeat: 1 });
  } up();
}, { passive: true }); addEventListener('pointercancel', up, { passive: true });
$$('.pn img').forEach(m => m.addEventListener('click', () => { gsap.fromTo(m, { scaleX: 1.12, scaleY: .86 }, { scaleX: 1, scaleY: 1, duration: .9, ease: 'elastic.out(1.1,.35)' }); }));
$('#ft a').addEventListener('click', e => { e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }); });
let opened = 0, burst = { v: 0 }; const phr = [['Ложку', 'взял?'], ['Ещё', 'одну?'], ['Мама', 'видит!']], fin = $('#fin');
$('#open').addEventListener('click', () => {
  const w = phr[opened++ % 3]; gsap.fromTo(burst, { v: .001 }, { v: 1, duration: SPLASH, ease: 'none', overwrite: true, onComplete: () => burst.v = 0 });
  pyr.forEach(c => gsap.timeline().to(c, { h: 22 + c.r * 16 + Math.random() * 26, k: (Math.random() - .5) * .8, duration: .34, ease: 'power2.out', delay: c.r * .03 }).to(c, { h: 0, k: 0, duration: .75, ease: 'bounce.out' }));
  let v = $('#say'); if (v) v.remove(); v = fin.cloneNode(false); v.id = 'say'; v.className = 'p f'; v.style.cssText = fin.style.cssText + ';left:16px;top:calc(var(--h)*.06 + var(--st));color:var(--milk);visibility:visible';
  const mk = s => { const l = document.createElement('span'); l.style.whiteSpace = 'nowrap'; l.append(...[...s].map(c => { const q = document.createElement('span'); q.className = 'ch'; q.textContent = c; return q; })); return l; };
  v.append(mk(w[0]), document.createElement('br'), mk(w[1])); fin.after(v); fin.style.visibility = 'hidden';
  gsap.from(v.querySelectorAll('.ch'), { y: 60, rotation: () => Math.random() * 60 - 30, scale: .3, stagger: .03, duration: .6, ease: 'back.out(2.2)' });
});

// ---------- струя в кофе, такая же, как на десктопе ----------
const lip = { x: 0, y: 0 }, mP = $('#milk path'), mS = $('#milks path'), cX = W * .57, cY = top[3] + SH * .5 + 4, offG = pn[3].offsetTop; let pourOn = false;
function drawPour(t) {
  const on = pour.head > .001 && pour.tail < .999; if (!on) { if (pourOn) { mP.setAttribute('d', ''); mS.setAttribute('d', ''); pourOn = false; } return; } pourOn = true;
  const pY = S.col + cY, sx = lip.x + 3, sy0 = lip.y - 3, y0 = lerp(sy0, pY, pour.tail), y1 = lerp(sy0, pY, pour.head), n = 26, l = [], r = [], ls = [], rs = [], sy = 30 - S.col - offG;
  for (let i = 0; i <= n; i++) {
    const u = i / n, y = lerp(y0, y1, u), f = clamp((y - sy0) / (pY - sy0)), c = lerp(sx, cX, Math.sqrt(f)) + Math.sin(f * Math.PI) * (Math.sin(y * .02 - t * 2.4) * 2.6 + Math.sin(y * .045 - t * 4) * 1);
    let w = lerp(11, 4.4, f ** .4) + Math.sin(y * .05 - t * 7) * .4; w *= pour.tail ? Math.sqrt(clamp(u * 9)) : 1;
    if (pour.head < 1) w *= Math.sqrt(clamp((1 - u) * 10)) * (1 + .5 * Math.exp(-(((u - .93) * 18) ** 2))); else w += 5 * Math.exp(-(pY - y) / 5);
    l.push(`${(c - w).toFixed(1)} ${y.toFixed(1)}`); r.unshift(`${(c + w).toFixed(1)} ${y.toFixed(1)}`); ls.push(`${(c - w + 34).toFixed(1)} ${(y + sy).toFixed(1)}`); rs.unshift(`${(c + w + 34).toFixed(1)} ${(y + sy).toFixed(1)}`);
  }
  mP.setAttribute('d', `M${l.join('L')}L${r.join('L')}Z`); mS.setAttribute('d', `M${ls.join('L')}L${rs.join('L')}Z`);
}

// ---------- кадр ----------
const land = u => { if (u < .6) return (u / .6) ** 2; if (u < .84) { const q = (u - .72) / .12; return 1 - .045 * (1 - q * q); } const q = (u - .92) / .08; return u < 1 ? 1 - .01 * (1 - q * q) : 1; };
const vsY = $('#vs').offsetTop, word = makeWord(scene, sug, drop, mMilk), stir = { v: 0 }, oC = new THREE.Vector3(), oM = new THREE.Vector3();
const v3 = new THREE.Vector3(), splash = makeSplash(scene, R3, cam, mMilk, mTin, geo.Lid, .92, .9), topM = new THREE.Matrix4(), zeroM = new THREE.Matrix4().makeScale(0, 0, 0), tower = { x: 0, v: 0 }, intro = { y: 1 }; let last = performance.now(), slow = 0, frames = 0, lastY = 0, idle = false;
function place(x, y, w) { rig.position.set(wx(x), wy(y), 0); rig.scale.setScalar(w * PX / CAN); }
function frame() {
  const now = performance.now(), raw = now - last, dt = Math.min(.05, raw / 1000), t = now / 1000, k = dt * 60; last = now; const time = tl.time(), vy = (scrollY - lastY) / Math.max(1, k); lastY = scrollY;
  // если телефону тяжело, снижаем чёткость 3D, а не плавность
  if (raw < 200) { slow = lerp(slow, raw, .05); if (++frames > 90 && Math.abs(vy) < .05 && slow > 24 && dpr > 1.25) { dpr = Math.max(1.25, dpr - .25); R3.setPixelRatio(dpr); R3.setSize(W, H, false); frames = 0; } }
  if (time < 1.47) { flood.t = t; drawFlood(); }
  $('#col').style.transform = $('#col2').style.transform = `translate3d(0,${S.col}px,0)`;
  drag.v *= .95 ** k; drag.a += drag.v * k; if (time > 1.2 && !tp.on) drag.a = lerp(drag.a, Math.round(drag.a / 6.2832) * 6.2832, .06 * k);
  // банка-герой
  const ro = roller(time); rig.visible = false;
  if (ro) {
    rig.visible = true; const q = ro.up, w = ro.pw || lerp(RW, KW, q); place(ro.x, ro.y, w); bendLid(ro.lid || 0);
    const turn = Math.round(ro.a / 6.2832) * 6.2832, a = lerp(ro.a, turn, q); rig.rotation.set(lerp(Math.PI / 2 - .3, .02, q), 0, 0); rig.rotation.y = lerp(-.25, 0, q); rig.rotation.z = ro.flip || 0; if (ro.sq) { rig.scale.x *= 1 + ro.sq * .6; rig.scale.y *= 1 - ro.sq; rig.position.y -= ro.sq * KH * PX * .5; } spin.rotation.y = -a + q * pyr[0].ry + (ro.turn || 0);
  } else if (S.w > .01 && time < 5.42) {
    rig.visible = true; const f = 1 - ss(3.9, 4.4, time);
    place(S.x * W, S.y * SH + intro.y * H + Math.sin(t * 1.3) * 5 * f - hop.y / PX, S.w * U); rig.scale.multiply(v3.set(2 - hop.s, hop.s, 2 - hop.s));
    if (S.w > .9) rig.position.z = (S.w - .9) * .9;
    rig.rotation.set(S.rx, 0, S.rz); rig.rotation.z += opener(time > 1.45 ? 1 : cutQ.v, S.lid); spin.rotation.y = S.ry + drag.a + Math.sin(t * .7) * .06 * f; bendLid(S.lid);
  }
  if (ro) { rig.updateMatrixWorld(); v3.set(-.375, .43, 0).applyMatrix4(rig.matrixWorld); lip.x = v3.x / PX + W / 2; lip.y = H / 2 - v3.y / PX; } drawPour(t);
  const b = S.boom > .001 && S.boom < 1.99 && time < 5.2; if (b) { rig.updateMatrixWorld(); oM.set(0, .4, 0).applyMatrix4(rig.matrixWorld); oC.set(rig.position.x, rig.position.y + .04, 0); }
  { const cs = Math.min((W - 36) / COLS, SH * .325 / ROWS), hold = tp.on ? 1 : 0; stir.v = Math.max(hold * .45, stir.v - dt * 1.8);
    word({ on: b, grow: Math.min(1, S.boom), word: S.word, back: clamp(S.boom - 1), c: oC, m: oM, R: .4 * W * PX, cell: cs * PX, wall: S.wz, x: wx(18), y: wy(vsY), rx: 0, ry: Math.sin(t * .6) * .07, t, spin: t * .3 + time * 1.1 + drag.a * .3, k, px: wx(tp.x), py: wy(tp.y), en: Math.min(1, stir.v) }); }
  // ложка и нить
  const sp = time > 5.05 && S.col + nutsY > -30 && time < 13; spoon.visible = sp; thread.visible = sp && S.blob > .3; pud.visible = false; thread.castShadow = time < C0;
  if (sp) {
    const st = S.stir * 6.2832, sa = S.stir > 0 && S.stir < 5 ? Math.min(1, S.stir * 2, (5 - S.stir) * 2) : 0, X = (S.sx + Math.sin(st) * .1 * sa) * W + tp.dx * .12 * S.th, Y = S.sy * SH + Math.cos(st) * SH * .035 * sa;
    spoon.scale.setScalar(U * 1.3 * PX); spoon.position.set(wx(X), wy(Y), .3); spoon.rotation.order = 'ZYX'; spoon.rotation.set(.62, -.35, -.5 + Math.sin(st) * .12 * sa);
    { const c = ss(6, 7.4, time); mGoo.color.lerpColors(cMilk, cCar, c); mTh.color.copy(mGoo.color); } blob.scale.set(.118, .055, .19).multiplyScalar(Math.max(.001, S.blob)); spoon.updateMatrixWorld();
    const lock = ss(9.35, 10.1, time); if (lock) { v3.set(0, .02, -.1).applyMatrix4(spoon.matrixWorld); spoon.position.x += (wx(nutsX) - v3.x) * lock; spoon.updateMatrixWorld(); }   // ложка заранее встаёт над орешком
    if (thread.visible) { 
      v3.set(0, .02, -.1).applyMatrix4(spoon.matrixWorld); const x1 = v3.x, y1 = v3.y, z1 = v3.z, onNut = time > C0 - .05, bottom = wy(H + 60), poolY = wy(.815 * SH), pool = time < 8.45, land0 = wy(S.col + nutsY);
      // три состояния одной струи: в молоко, вниз за край экрана, на орешек
      const end = pool ? Math.min(poolY, y1 - .02) : onNut ? Math.max(bottom, land0) : lerp(Math.min(poolY, y1 - .02), bottom, S.th), L = Math.max(.03, y1 - end), nut = onNut && land0 > bottom, gw = nut ? 1 : ss(8.65, 8.15, time);
      if (pool) { pud.visible = true; const g = clamp((y1 - poolY) / .12), w = ss(8.6, 8.2, time); pud.position.set(sw[TN].x, poolY - .004, z1 - .02); pud.scale.set(.1, .026, .05).multiplyScalar(Math.max(.001, g * w * U / 393)); }
      const f1 = 1 - .42 ** k; sw[0].x = x1; for (let i = 1; i <= TN; i++) sw[i].x += (sw[i - 1].x - sw[i].x) * f1;
      pull.v += (tp.dx * PX * .9 * S.th - pull.x) * .06 * k; pull.v *= .86 ** k; pull.x += pull.v * k; const uc = clamp((y1 - wy(tp.y || H / 2)) / L, .25, .8), nx = wx(nutsX);
      for (let i = 0; i <= TN; i++) { const u = i / TN; bx[i] = lerp(sw[i].x, nx, lock) + pull.x * Math.exp(-(((u - uc) * 3.2) ** 2)) * Math.min(1, u * 5); }
      for (let i = 0; i <= TN; i++) {
        const u = i / TN, y = y1 - L * u, tip = Math.sqrt(clamp((1 - u) * lerp(9, 30, gw))) * Math.sqrt(clamp(u * 26 * L / 2.7 + .02)), r = (.02 + .034 * Math.exp(-u * 8) + .01 * u * u + (S.th < 1 ? .024 * (1 - gw) * Math.exp(-(((u - .93) * 11) ** 2)) : 0) + .04 * gw * Math.exp(-(1 - u) * L * 16) + .0025 * Math.sin(u * 24 - t * 3)) * tip * U / 393;
        const px = bx[i], sl = (bx[Math.min(TN, i + 1)] - bx[Math.max(0, i - 1)]) / -(2 * L / TN + 1e-4), nl = Math.hypot(1, sl);
        for (let j = 0; j <= TK; j++) { const a = j / TK * 6.28318, q = (i * (TK + 1) + j) * 3, c = Math.cos(a), s = Math.sin(a); tPos[q] = px + c * r / nl; tPos[q + 1] = y - c * r * sl / nl; tPos[q + 2] = z1 + s * r; tNor[q] = c / nl; tNor[q + 1] = -c * sl / nl; tNor[q + 2] = s; }
      } tG.attributes.position.needsUpdate = tG.attributes.normal.needsUpdate = true;
    }
  }
  // пирамида: прокрутка зовёт банки, летят они в реальном времени
  const pv = time > LAND - .02; inst.forEach(m => m.visible = pv);
  tower.v += (clamp(vy / 40, -1, 1) - tower.x) * .06 * k; tower.v *= .88 ** k; tower.x += tower.v * k;
  if (!pv) { pyr.forEach(c => c.u = 0); splash(0, topM, false); }
  else {
    const P = clamp((time - LAND) / (END - .5 - LAND)), sc = KW * PX / CAN;
    pyr.forEach((c, i) => {
      if (!i) c.u = 1; else if (P > .02 + i * .085 && pyr[i - 1].u > .1) c.u = Math.min(1, c.u + dt / .8); else c.u = Math.max(0, Math.min(c.u, .6) - dt / .7);
      if (c.u >= .6 && c.was < .6) { c.sq = 1; pyr.forEach((o, m) => { if (m !== i && o.u > .6) { const dx = Math.abs(o.x - c.x); if (o.r === c.r && dx < 1.6) o.hv += 95; else if (o.r < c.r && dx < 1.2) o.sq = Math.max(o.sq, .55); } }); }
      c.was = c.u; c.sq *= Math.exp(-dt * 9); c.hv -= 900 * dt; c.hh += c.hv * dt; if (c.hh < 0) { c.hh = 0; c.hv = c.hv < -60 ? -c.hv * .3 : 0; } const sq = c.sq * .15 * Math.cos((1 - c.sq) * 5);
      const u = c.u, e = land(u), w = 1 - Math.sin(Math.min(1, u / .6) * Math.PI / 2), sd = i % 2 ? 1 : -1;
      dm.rotation.set(.02 + w * 1.2 * sd, c.ry + w * 5 + c.k * 3 + (i ? (1 - P) * 2.2 * (c.r % 2 ? 1 : -1) * ss(0, .12, P) : 0), c.k + w * .9 - tower.x * .04 * (1 + c.r * .35));
      dm.position.set(wx(W / 2 + c.x * KW + tower.x * 5 * c.r), wy(BASE - KH / 2 - c.r * KH - (1 - e) * SH * 1.15 - c.h - c.hh + sq * KH * .5), 0); dm.scale.set(sc * (1 + sq * .6), sc * (1 - sq), sc * (1 + sq * .6)); dm.translateY(-.42 * sc * (1 - sq)); dm.updateMatrix(); inst.forEach(m => m.setMatrixAt(i, dm.matrix));
    }); inst[0].getMatrixAt(NC - 1, topM); if (splash(burst.v, topM, pyr[NC - 1].u === 1)) inst[2].setMatrixAt(NC - 1, zeroM);
    inst.forEach(m => m.instanceMatrix.needsUpdate = true);
  }
  wall.material.opacity = S.sh; wall.position.z = S.wz; wall.visible = S.sh > .005 && !(time > 4.6 && time < 8.05); R3.shadowMap.autoUpdate = wall.visible;
  const any = rig.visible || sp || pv || drop.visible; if (any || !idle) R3.render(scene, cam); idle = !any;
}
for (const m of [mLab.map, mTop.map]) R3.initTexture(m);
scene.traverse(o => o.visible = true); await R3.compileAsync(scene, cam); R3.render(scene, cam); await Promise.all($$('.pn img').map(i => i.decode().catch(() => 0)));
load.ready = true; if (fill.playState !== 'finished') rate(1.25); await fill.finished;
last = performance.now(); scrollTo(0, 0); drawFlood(); gsap.ticker.add(frame);
window.__m = { burst, CUT, CD, CUP, PD, pour, cutQ, tPos, TN, TK, wall, PX, tl, S, PXU, END, C0, C1, LAND, legs, top, frame, get dpr() { return dpr; }, get slow() { return slow; } };

// ---------- появление: прокрутку не блокирует ----------
gsap.timeline({ onComplete: () => document.body.dataset.ready = 1 })
  .add(() => { $('#load').animate({ transform: ['none', 'translateY(100%)'] }, { duration: 650, easing: 'cubic-bezier(.76,0,.24,1)', fill: 'both' }).finished.then(() => $('#load').remove()); }, .05)
  .from('#gu .s', { yPercent: -160, duration: .8, ease: 'back.out(1.3)' }, .45).to(intro, { y: 0, duration: 1.1, ease: 'elastic.out(1,.65)' }, .5).from(drag, { a: -5, duration: 1.4, ease: 'power3.out' }, .5)
  .from('#nb', { y: 320, duration: .8, ease: 'back.out(1.3)' }, .6);
let w0 = innerWidth; addEventListener('resize', () => { if (Math.abs(innerWidth - w0) > 40) location.reload(); });
