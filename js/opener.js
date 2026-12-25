// Консервный нож: модель и движение по кругу. q от 0 до 1 приходит от прокрутки, поэтому в обе стороны одинаково.
import * as THREE from 'three';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const R = .3575, Y = .803, A0 = Math.PI - .42, A1 = -Math.PI + .42 , BITES = 13;
export function makeOpener(can, tin, base = .86) {
  const g = new THREE.Group(), steel = tin.clone(); steel.roughness = .3; steel.color.set(0xc4cad2);
  // лезвие с крюком: лежит вдоль разреза
  const s = new THREE.Shape(); s.moveTo(.004, -.085); s.quadraticCurveTo(.03, -.01, .085, .012); s.quadraticCurveTo(.1, -.02, .13, .014); s.lineTo(.36, .03); s.lineTo(.36, .092); s.lineTo(.08, .118); s.quadraticCurveTo(-.03, .12, -.05, .05); s.quadraticCurveTo(-.035, -.02, .004, -.085);
  const bg = new THREE.ExtrudeGeometry(s, { depth: .014, bevelEnabled: true, bevelSize: .005, bevelThickness: .005, bevelSegments: 2, curveSegments: 10 }); bg.translate(0, 0, -.007);
  const pf = [[0, .34], [.036, .34], [.04, .36], [.04, .4], [.05, .42], [.063, .5], [.056, .6], [.054, .68], [.066, .78], [.062, .85], [.036, .885], [0, .893]].map(([x, y]) => new THREE.Vector2(x, y));
  const turn = (a, b, m) => { const q = new THREE.LatheGeometry(pf.slice(a, b), 28); q.rotateZ(-Math.PI / 2); q.translate(0, .061, 0); return new THREE.Mesh(q, m); };
  const red = new THREE.MeshPhysicalMaterial({ color: 0xd92a1c, roughness: .3, clearcoat: 1, clearcoatRoughness: .12, envMapIntensity: .7 });
  g.add(new THREE.Mesh(bg, steel), turn(0, 5, steel), turn(4, 12, red)); g.children.forEach(m => m.castShadow = true); g.rotation.order = 'YZX'; can.add(g);
  // разрез растёт следом за лезвием
  const N = 150, p = [], ix = [];
  for (let i = 0; i <= N; i++) { const a = A0 + (A1 - A0) * i / N, j = .0025 * Math.sin(i * 2.3) + .0015 * Math.sin(i * 5.1); for (const r of [R - .011 + j, R + .008]) p.push(Math.sin(a) * r, Y + .006, Math.cos(a) * r); if (i < N) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); cg.setIndex(ix);
  const cut = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: 0x232842, side: 2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); can.add(cut);
  // возвращает покачивание банки от нажима
  return function pose(q, lid) {
    const run = clamp((q - .2) / .66), bite = run * BITES, f = bite % 1, step = (Math.floor(bite) + ss(.35, 1, f)) / BITES, press = run > 0 && run < 1 ? Math.sin(Math.min(1, f / .7) * Math.PI) : 0;
    const a = A0 + (A1 - A0) * step, inn = 1 - ss(0, .2, q), out = ss(.88, 1, q);
    g.visible = q > .001 && q < .999; cut.visible = step > 0 && lid < .03; cg.setDrawRange(0, Math.round(N * step) * 6);
    if (g.visible) {
      // ручка всегда смотрит вверх и вправо, как в правой руке, поэтому нож ни разу не встаёт к камере торцом
      const d = 1.8 - .3 * Math.sin(a) + inn * .1, tilt = base + press * .3 - .1 * Math.cos(a), away = inn * 1.3 + out * out * 2.2, up = inn * 1.5 + out * out * 2.4;
      g.position.set(Math.sin(a) * R + Math.sin(d) * away, Y + .035 + .03 * press + up, Math.cos(a) * R + Math.cos(d) * away);
      g.rotation.set(0, d - Math.PI / 2, tilt + inn * .35 + out * .5);
    }
    return press * .02 * Math.cos(a) + press * .008;
  };
}
