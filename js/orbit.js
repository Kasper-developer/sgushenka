// Два ингредиента, две орбиты вокруг банки: кольцо сгущёнки и ровный ряд кубиков сахара. Всё зависит от прокрутки, вращение живое.
import * as THREE from 'three';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, TAU = Math.PI * 2;
export function makeOrbit(scene, sugar, milk, count = 14, big = 1) {
  const NU = 180, NV = 14, pos = new Float32Array((NU + 1) * (NV + 1) * 3), nor = new Float32Array(pos.length), ix = [];
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const q = i * (NV + 1) + j; ix.push(q, q + 1, q + NV + 1, q + 1, q + NV + 2, q + NV + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(ix);
  const mat = milk.clone(); mat.side = 2; const ring = new THREE.Mesh(g, mat); ring.frustumCulled = false; ring.castShadow = true; scene.add(ring);
  const d = new THREE.Object3D(), v = new THREE.Vector3(), P = Array.from({ length: NU + 1 }, () => new THREE.Vector3()), rr = new Float32Array(NU + 1), T = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), up = new THREE.Vector3();
  const qa = new THREE.Quaternion().setFromEuler(new THREE.Euler(.3, 0, .4, 'ZXY')), qb = new THREE.Quaternion().setFromEuler(new THREE.Euler(.3, 0, -.4, 'ZXY'));
  // точка орбиты: k = 0 в горле банки, k = 1 на кольце
  const at = (out, q, a, k, R, c, m) => { const e = ss(0, 1, k); out.set(Math.cos(a) * R * e, 0, Math.sin(a) * R * e).applyQuaternion(q).multiplyScalar(1).add(c); out.x += (m.x - c.x) * (1 - e); out.y += (m.y - c.y) * (1 - e) + Math.sin(clamp(k) * Math.PI) * R * .32; out.z += (m.z - c.z) * (1 - e); return out; };
  // grow 0..1: кольца выходят из банки; back 0..1: втягиваются обратно; c центр, m горло, R радиус
  return function update(on, grow, back, c, m, R, t, spin) {
    ring.visible = sugar.visible = on; if (!on) return;
    const g1 = ss(0, .62, grow), g2 = clamp((grow - .36) / .64), inn = 1 - ss(0, 1, back), size = R / 1.12, turn = t * .32 + spin + back * 2.6;
    ring.visible = g1 > .004 && inn > .01;
    if (ring.visible) {
      up.set(0, 1, 0).applyQuaternion(qa);
      for (let i = 0; i <= NU; i++) {
        const u = i / NU, a = 2.2 + u * TAU * g1 - turn, k = clamp(u * 2.6 + (g1 - .72) * 9.3) * inn; at(P[i], qa, a, k, R, c, m);
        const cap = g1 > .995 ? 1 : Math.sqrt(clamp((1 - u) * 26)) * Math.sqrt(clamp(u * 26 + ss(.9, 1, g1))), th = u * TAU;       // пока кольцо не замкнулось, у него круглые концы
        rr[i] = size * (.058 + .02 * Math.sin(th * 3 + t * 1.5) + .009 * Math.sin(th * 7 - t * 2.2) + .035 * (1 - ss(.9, 1, g1)) * Math.exp(-(((1 - u) * 16) ** 2))) * cap * (.25 + .75 * inn) * Math.min(1, g1 * 6);
      }
      const shut = g1 > .995;
      for (let i = 0; i <= NU; i++) {
        T.subVectors(P[i === NU ? (shut ? 1 : NU) : i + 1], P[i === 0 ? (shut ? NU - 1 : 0) : i - 1]).normalize(); A.crossVectors(T, up).normalize(); B.crossVectors(T, A);
        for (let j = 0; j <= NV; j++) { const f = j / NV * TAU, x = Math.cos(f), y = Math.sin(f), q = (i * (NV + 1) + j) * 3; nor[q] = A.x * x + B.x * y; nor[q + 1] = A.y * x + B.y * y; nor[q + 2] = A.z * x + B.z * y; pos[q] = P[i].x + nor[q] * rr[i]; pos[q + 1] = P[i].y + nor[q + 1] * rr[i]; pos[q + 2] = P[i].z + nor[q + 2] * rr[i]; }
      }
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
    }
    for (let i = 0; i < sugar.count; i++) {
      if (i >= count) { d.scale.setScalar(0); d.updateMatrix(); sugar.setMatrixAt(i, d.matrix); continue; }
      const n = i / count, k = clamp((g2 * 1.55 - n * .55)) * inn, a = n * TAU + turn * 1.15 + (1 - ss(0, 1, k)) * 1.6; at(v, qb, a, k, R * 1.06, c, m);
      d.position.copy(v); d.rotation.set(.5 + t * .35 + (1 - k) * 4, -a + .6, .35); d.scale.setScalar(size * big * ss(0, .3, k)); d.updateMatrix(); sugar.setMatrixAt(i, d.matrix);
    }
    sugar.instanceMatrix.needsUpdate = true;
  };
}
