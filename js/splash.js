// Брызги сгущёнки. Частицы летят по баллистике, рисуются мягкими пятнами в отдельный буфер,
// а затем поле превращается в одну блестящую жидкость: корона, струйки, капли. После себя ничего не оставляет.
import * as THREE from 'three';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
export const SPLASH = 2.3;                                   // длительность, секунды
export function makeSplash(scene, R3, cam, milk, tin, lidGeo, power = 1, spread = 1) {
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, gs = () => (rnd() + rnd() + rnd()) * 2 / 3 - 1;
  const A = [], B = [], add = (vx, vy, vz, e, size, q, beads, ph) => { A.push(vx, vy, vz, e); B.push(size, q, beads, ph); };
  // струйки короны: вдоль каждой скорость растёт к кончику, поэтому она сама вытягивается и рвётся на бусины
  const FN = 17;
  for (let k = 0; k < FN; k++) {
    const f = -1.42 + 2.84 * (k + .5 + gs() * .32) / FN, len = .5 + rnd() ** 1.4 * .72 + .16 * Math.cos(f), V = 4.5 * power * len, vx = Math.sin(f) * V * 1.02 * spread, vy = Math.cos(f * .82) * V + .5, vz = gs() * .8, th = .7 + rnd() * .7, n = 3 + Math.floor(rnd() * 3), ph = rnd() * 6.28, e = rnd() * .05;
    for (let i = 0; i < 130; i++) { const q = i / 129; add(vx * (.44 + .56 * q), vy * (.44 + .56 * q), vz * q, e, (.05 + .06 * (1 - q) ** 2) * th, q, n, ph); }
    for (let i = 0; i < 9; i++) add(vx * (1 + gs() * .012), vy * (1 + gs() * .012), vz, e, (.05 + .03 * rnd()) * th, 1, 0, ph);                       // тяжёлая капля на конце
  }
  // стенка короны между струйками
  for (let i = 0; i < 900; i++) { const f = -1.4 + 2.8 * rnd(), q = Math.sqrt(rnd()) * .56, V = 4 * power * (.92 + .1 * Math.sin(f * 9) + .05 * Math.sin(f * 23)); add(Math.sin(f) * V * q * spread, (Math.cos(f * .82) * V + .5) * q, gs() * .4, rnd() * .06, .098, q, 0, 0); }
  // вторая волна: столбик из середины с каплей
  for (let i = 0; i < 70; i++) { const q = i / 69; add(.25 * q, (1 + 3.1 * q) * power, 0, .3, .1 - .045 * q, q, 3, 1); } for (let i = 0; i < 12; i++) add(.25, 4.12 * power, 0, .3, .11, 1, 0, 0);
  // мелкая пыль
  for (let i = 0; i < 90; i++) { const f = gs() * 1.5, V = (3.2 + rnd() * 3.4) * power; add(Math.sin(f) * V * spread, Math.cos(f * .8) * V, gs(), rnd() * .12, .02 + .026 * rnd() ** 3, 1, 0, 0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(A.length / 4 * 3), 3)); g.setAttribute('a', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('b', new THREE.Float32BufferAttribute(B, 4));
  const pm = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, uniforms: { T: { value: 0 }, o: { value: new THREE.Vector3() }, k: { value: 1 }, px: { value: 1 } },
    vertexShader: `attribute vec4 a, b; uniform float T, k, px; uniform vec3 o; varying float w;
      void main(){ float t = max(0., T - a.w), q = b.y;
        // неустойчивость струи: участки сбегаются в бусины
        float wv = b.z * q + .3 * sin(q * 7. + b.w) + .16 * sin(q * 15. + b.w * 2.), cw = cos(6.2832 * wv + b.w), br = b.z > 0. ? smoothstep(.1, .42, t) : 0., cut = b.z > 0. ? smoothstep(.24, .52, t) : 0.;
        float sh = b.z > 0. ? br * .34 / (6.2832 * b.z) * sin(6.2832 * wv + b.w) : 0., d = (1. - exp(-t * .55)) / .55, m = 1. + sh;
        vec3 p = vec3(a.x * d * m, a.y * d * m - 4.1 * t * t, a.z * d);
        p.x += sign(a.x) * min(abs(a.x), 1.) * .26 * smoothstep(0., .12, t);
        // струйки не прямые: их слегка ведёт в стороны
        vec2 sd = normalize(vec2(-a.y, a.x) + 1e-4); if (b.z > 0. || b.w > 0.) p.xy += sd * (.26 * sin(q * 3.6 + b.w * 2.) + .09 * sin(q * 9. + b.w * 3.)) * t * q;
        float hump = max(0., .28 - cw) / 1.28, bead = b.z > 0. ? mix(mix(1., .66 + .7 * hump, br), 1.32 * pow(hump, .55) * step(.02, hump), cut) : 1.;
        float r = b.x * bead * smoothstep(0., .09, t) * (1. - .52 * smoothstep(.22, .85, t)) * (b.z > 0. ? mix(1., .55 + .45 * q, cut) : 1.);
        w = T > a.w ? (b.z > 0. || b.y >= 1. ? 1. : 1. - smoothstep(.17, .5, t)) : 0.;
        vec4 mv = viewMatrix * vec4(o + p * k, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = max(0., r * k * 2.9 * px / -mv.z); if (r <= .0005) gl_Position = vec4(9.); }`,
    fragmentShader: `varying float w; void main(){ vec2 c = gl_PointCoord * 2. - 1.; float r = dot(c, c); if (r > 1.) discard; float f = 1. - r; gl_FragColor = vec4(f * f * f * w); }` });
  const pts = new THREE.Points(g, pm); pts.frustumCulled = false; const own = new THREE.Scene(); own.add(pts);
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const qm = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { t: { value: rt.texture }, e: { value: new THREE.Vector2() } },
    vertexShader: `varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: `uniform sampler2D t; uniform vec2 e; varying vec2 v;
      float F(vec2 p){ return texture2D(t, p).r; } float hh(float f){ return sqrt(1. - exp(-max(0., f - .26) * .62)); }
      void main(){ float f = F(v); if (f < .12) discard;
        float w = fwidth(f) + .02, al = smoothstep(.3 - w, .3 + w, f);
        vec2 d = e * 1.6; float gx = hh(F(v + vec2(d.x, 0.))) - hh(F(v - vec2(d.x, 0.))), gy = hh(F(v + vec2(0., d.y))) - hh(F(v - vec2(0., d.y)));
        vec3 n = normalize(vec3(-gx * 4.6, -gy * 4.6, 1.)), L = normalize(vec3(-.5, .68, .62)), H = normalize(L + vec3(0., 0., 1.));
        float df = clamp(dot(n, L) * .78 + .2, 0., 1.), sp = smoothstep(.55, .95, pow(max(dot(n, H), 0.), 46.)), s2 = pow(max(dot(n, normalize(vec3(.62, .3, .7))), 0.), 40.) * .28;
        vec3 c = mix(vec3(.70, .50, .30), vec3(1., .968, .885), smoothstep(-.05, .78, df)); c = mix(c, vec3(.93, .80, .60), pow(1. - n.z, 3.) * .55); c += sp * .85 + s2;
        gl_FragColor = vec4(c, al); }` });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), qm); quad.frustumCulled = false; quad.renderOrder = 50; quad.visible = false; scene.add(quad);
  // крышка и сгущёнка внутри банки
  const root = new THREE.Group(), lid = new THREE.Mesh(lidGeo, tin), disc = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 16), milk); lid.castShadow = true; disc.scale.set(.352, .03, .352); disc.position.y = .765; root.add(lid, disc); root.matrixAutoUpdate = false; root.visible = false; scene.add(root);
  const sz = new THREE.Vector2(), col = new THREE.Color();
  return function update(v, matrix, live) {
    const T = v * SPLASH, on = live && v > 0 && v < 1; root.visible = quad.visible = on; if (!on) return false;
    root.matrix.copy(matrix); root.matrixWorldNeedsUpdate = true; const e = matrix.elements, k = Math.hypot(e[0], e[1], e[2]);
    // крышка подлетает, крутится и с дребезгом садится обратно
    const u = clamp(T / 1.75), h = 4 * u * (1 - u), z = clamp((T - 1.75) / .4), rattle = Math.sin(z * 21) * (1 - z) * .09 * (z > 0 ? 1 : 0); lid.position.set(.22 * Math.sin(u * Math.PI), 1.75 * power * h + Math.abs(rattle) * .35, .1 * h); lid.rotation.set(u * 6.2832 * (u < 1 ? 1 : 0) + rattle, 0, Math.sin(u * Math.PI) * .7 + rattle * .6);
    R3.getDrawingBufferSize(sz); const q = Math.min(1, 1100 / sz.y), w = Math.max(4, Math.round(sz.x * q)), hgt = Math.max(4, Math.round(sz.y * q)); if (rt.width !== w || rt.height !== hgt) rt.setSize(w, hgt); qm.uniforms.e.value.set(1 / w * Math.max(1, hgt / 800), 1 / hgt * Math.max(1, hgt / 800));
    pm.uniforms.T.value = T; pm.uniforms.k.value = k; pm.uniforms.o.value.set(0, .8, .06).applyMatrix4(matrix); pm.uniforms.px.value = hgt * cam.projectionMatrix.elements[5] * .5;
    const sm = R3.shadowMap.autoUpdate, a = R3.getClearAlpha(); R3.getClearColor(col); R3.shadowMap.autoUpdate = false; R3.setRenderTarget(rt); R3.setClearColor(0, 0); R3.clear(); R3.render(own, cam); R3.setRenderTarget(null); R3.setClearColor(col, a); R3.shadowMap.autoUpdate = sm;
    return true;
  };
}
