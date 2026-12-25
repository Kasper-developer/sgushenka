// «И всё» из сахара: кубики выходят из банки спиралью вместе со струёй сгущёнки, собираются в буквы, точки над «Ё» ставит сгущёнка.
// Положение зависит только от прокрутки, поверх него пружина: курсор или палец раскидывает кубики, они возвращаются.
import * as THREE from 'three';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, mix = (a, b, k) => a + (b - a) * k, TAU = Math.PI * 2;
const G = {
  И: '11...11 11...11 11..111 11.1111 1111111 1111.11 111..11 11...11 11...11',
  В: '111111. 1111111 11...11 11...11 111111. 11...11 11...11 1111111 111111.',
  С: '.11111. 1111111 11...11 11..... 11..... 11..... 11...11 1111111 .11111.',
  Ё: '1111111 1111111 11..... 11..... 111111. 11..... 11..... 1111111 1111111'
};
export const COLS = 23, ROWS = 20;
const cells = []; [['И', 0, 0], ['В', 0, 11], ['С', 8, 11], ['Ё', 16, 11]].forEach(([c, x, y]) => G[c].split(' ').forEach((r, j) => [...r].forEach((v, i) => v === '1' && cells.push({ x: x + i, y: y + j }))));
export const COUNT = cells.length;
const DOTS = [{ x: 17.1, y: 8.9 }, { x: 20.9, y: 8.9 }];
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
cells.forEach(c => { c.d = c.x / COLS * .7 + rnd() * .3; c.a = rnd() * 6 - 3; c.b = rnd() * 6 - 3; c.j = (rnd() - .5) * .09; c.l = rnd(); c.ox = c.oy = c.oz = c.vx = c.vy = c.vz = 0; });

export function makeWord(scene, sugar, drops, milk) {
  const NU = 200, NV = 14, pos = new Float32Array((NU + 1) * (NV + 1) * 3), nor = new Float32Array(pos.length), ix = [];
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const q = i * (NV + 1) + j; ix.push(q, q + 1, q + NV + 1, q + 1, q + NV + 2, q + NV + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(ix);
  const mat = milk.clone(); mat.side = 2; const rib = new THREE.Mesh(g, mat); rib.frustumCulled = false; rib.castShadow = true; scene.add(rib); drops.count = 2;
  const d = new THREE.Object3D(), h = new THREE.Vector3(), w = new THREE.Vector3(), P = Array.from({ length: NU + 1 }, () => new THREE.Vector3()), T = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), qw = new THREE.Quaternion(), qj = new THREE.Quaternion(), eu = new THREE.Euler();
  // спираль: u = 0 в горле банки, дальше через край и вниз вокруг неё
  const coil = (out, u, ph, o, r) => { const a = 1.2 + ph + u * TAU * 2.15 + o.spin, e = ss(.03, .2, u) * o.R * r; return out.set(mix(o.m.x, o.c.x, ss(0, .25, u)) + Math.cos(a) * e, mix(o.m.y - .06 * o.R, o.c.y - .74 * o.R, ss(.1, 1.02, u) * .5 + clamp((u - .1) / .9) * .5) + .34 * o.R * Math.exp(-(((u - .13) / .1) ** 2)), mix(o.m.z, o.c.z, ss(0, .25, u)) + Math.sin(a) * e); };
  // o: on, grow, word, back, c, m, R, cell, x, y (левый верх слова), rx, ry (наклон слова), t, spin, k, px, py, en
  return function update(o) {
    rib.visible = sugar.visible = drops.visible = o.on; if (!o.on) return;
    const Z = o.wall + o.cell * 3.2, far = (6 - Z) / 6, cs = o.cell * far, cx = o.x * far + COLS * cs / 2, cy = o.y * far - ROWS * cs / 2, px = o.px * far, py = o.py * far; qw.setFromEuler(eu.set(o.rx, o.ry, 0));
    // слово стоит у самой стены, поэтому тень короткая и не путает буквы
    const spot = (out, x, y, z) => out.set((x - (COLS - 1) / 2) * cs, ((ROWS - 1) / 2 - y) * cs, z).applyQuaternion(qw).add(T.set(cx, cy, Z));
    // струя сгущёнки
    const len = clamp(o.grow * 1.02) * (1 - ss(0, .62, o.word)) * (1 - o.back); rib.visible = len > .015;
    if (rib.visible) {
      for (let i = 0; i <= NU; i++) coil(P[i], i / NU * len, Math.PI, o, .97);
      for (let i = 0; i <= NU; i++) {
        const u = i / NU, L = len * 14, r = o.R * (.06 + .012 * Math.sin(u * L * 1.7 - o.t * 1.6) + .034 * Math.exp(-(((1 - u) * L * 3.2) ** 2))) * Math.sqrt(clamp((1 - u) * L * 5)) * ss(0, .04, u * len + .012);
        T.subVectors(P[Math.min(NU, i + 1)], P[Math.max(0, i - 1)]).normalize(); A.crossVectors(T, UP).normalize(); B.crossVectors(T, A);
        for (let j = 0; j <= NV; j++) { const f = j / NV * TAU, x = Math.cos(f), y = Math.sin(f), q = (i * (NV + 1) + j) * 3; nor[q] = A.x * x + B.x * y; nor[q + 1] = A.y * x + B.y * y; nor[q + 2] = A.z * x + B.z * y; pos[q] = P[i].x + nor[q] * r; pos[q + 1] = P[i].y + nor[q + 1] * r; pos[q + 2] = P[i].z + nor[q + 2] * r; }
      }
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
    }
    // сахар
    const wob = o.word * (1 - o.back), rad = cs * 5.4, hot = o.en * ss(.6, 1, wob), damp = .87 ** o.k;
    for (let i = 0; i < COUNT; i++) {
      const c = cells[i], u = Math.floor(i / 2) * 2 / COUNT * .97 + .03 - (1 - o.grow) * 1.03, side = i % 2 ? 1 : -1, e = ss(0, 1, o.word * 1.75 - c.d * .75), b = ss(0, 1, o.back * 1.8 - (1 - c.d) * .8);
      if (u < .004 && e < .001) { d.scale.setScalar(0); d.updateMatrix(); sugar.setMatrixAt(i, d.matrix); continue; }
      coil(h, Math.max(0, u), 0, o, 1.02); h.y += side * cs * .53 * ss(.05, .2, u);
      spot(w, c.x, c.y, Math.sin(o.t * 1.4 + c.x * .45 + c.y * .2) * cs * .16);
      const lift = Math.sin(e * Math.PI), s0 = mix(ss(0, .05, u), 1, e), pol = 1.2 + u * TAU * 2.15 + o.spin;
      w.x = mix(h.x, w.x, e); w.y = mix(h.y, w.y, e) + lift * (.18 + c.l * .3) * o.R; w.z = mix(h.z, w.z, e) + lift * (.25 + c.l * .55) * o.R;
      if (b > 0) { const f = Math.sin(b * Math.PI); w.x = mix(w.x, o.m.x, b); w.y = mix(w.y, o.m.y, b) + f * (.35 + c.l * .25) * o.R; w.z = mix(w.z, o.m.z, b) + f * .3 * o.R; }
      // пружина
      if (hot > .01) { const dx = w.x + c.ox - px, dy = w.y + c.oy - py, q = Math.hypot(dx, dy) + 1e-4; if (q < rad) { const f = (1 - q / rad) * hot * cs * .62 * o.k; c.vx += dx / q * f; c.vy += dy / q * f; c.vz += f * (.4 + c.l); } }
      c.vx = (c.vx - c.ox * .035 * o.k) * damp; c.vy = (c.vy - c.oy * .035 * o.k) * damp; c.vz = (c.vz - c.oz * .035 * o.k) * damp; c.ox += c.vx * o.k; c.oy += c.vy * o.k; c.oz += c.vz * o.k;
      const loose = Math.hypot(c.ox, c.oy, c.oz) / cs, tum = lift * .9 + Math.sin(b * Math.PI) + Math.min(1.2, loose * .16);
      d.position.set(w.x + c.ox, w.y + c.oy, w.z + c.oz); d.quaternion.setFromEuler(eu.set(0, -pol, 0)).slerp(qw, e); d.quaternion.multiply(qj.setFromEuler(eu.set(c.a * tum, c.b * tum, c.j * e)));
      d.scale.setScalar(cs / .17 * .95 * s0 * (1 - ss(.86, 1, b))); d.updateMatrix(); sugar.setMatrixAt(i, d.matrix);
    }
    sugar.instanceMatrix.needsUpdate = true;
    // точки над «Ё»
    DOTS.forEach((p, i) => {
      const e = ss(0, 1, (o.word - .42 - i * .1) / .46), b = ss(0, 1, o.back * 1.9 - i * .15), f = Math.sin(e * Math.PI), z = Math.sin(b * Math.PI), y = ss(.9, 1, e) * (1 - b); spot(w, p.x, p.y, cs * .2);
      d.position.set(mix(mix(o.m.x, w.x, e), o.m.x, b), mix(mix(o.m.y, w.y, e), o.m.y, b) + (f * .75 + z * .4) * o.R, mix(mix(o.m.z, w.z, e), o.m.z, b) + (f + z) * .4 * o.R);
      const q = Math.sin(o.t * 2.6 + i * 1.7) * .05 * y + f * .22; d.rotation.set(0, 0, 0); d.scale.set(1 - q * .6, 1 + q, 1 - q * .6).multiplyScalar(cs * 1.3 / .1 * ss(0, .12, e) * (1 - ss(.86, 1, b))); d.updateMatrix(); drops.setMatrixAt(i, d.matrix);
    }); drops.instanceMatrix.needsUpdate = true;
  };
}
