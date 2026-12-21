import * as THREE from '../../vendor/three.min.js';
import { mulberry32 } from './common.js';
// Plantas feitas de tufinhos: copa de árvore, coqueiro. Uma geometria cada, com cor por vértice que
// multiplica a cor da instância.
function boxes(list) {
  const unit = new THREE.BoxGeometry(1, 1, 1), up = unit.attributes.position, un = unit.attributes.normal, ui = unit.index.array;
  const n = list.length, pos = new Float32Array(n * 72), nor = new Float32Array(n * 72), col = new Float32Array(n * 72), idx = new Uint32Array(n * 36);
  const v = new THREE.Vector3(), c = new THREE.Color();
  list.forEach(({ m, color, soft }, i) => {
    c.set(color);
    const nm = new THREE.Matrix3().getNormalMatrix(m);
    for (let k = 0; k < 24; k++) {
      const o = (i * 24 + k) * 3;
      v.fromBufferAttribute(up, k).applyMatrix4(m); pos.set([v.x, v.y, v.z], o);
      const p = v.clone();
      v.fromBufferAttribute(un, k).applyMatrix3(nm).normalize();
      // normais puxadas para fora: a copa pega a luz como um volume só, com quebras nos tufos
      if (soft) v.lerp(p.normalize(), soft).normalize();
      nor.set([v.x, v.y, v.z], o); col.set([c.r, c.g, c.b], o);
    }
    for (let k = 0; k < 36; k++) idx[i * 36 + k] = ui[k] + i * 24;
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}
const tufts = new Map();
// Copa de raio 0,5: tufos na casca e um miolo escuro
export function tuftGeo(seed = 1, n = 60, k0 = 1) {
  const key = `${seed}-${n}-${k0}`;
  if (tufts.has(key)) return tufts.get(key);
  const r = mulberry32(seed * 31), list = [], o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996 + r() * 0.5, k = Math.sqrt(1 - y * y), R = 0.36 + r() * 0.09, s = (0.17 + r() * 0.1) * k0;
    o.position.set(Math.cos(a) * k * R, y * R, Math.sin(a) * k * R); o.rotation.set((r() - 0.5) * 0.5, -a, (r() - 0.5) * 0.5); o.scale.set(s, s * 0.72, s * 1.15); o.updateMatrix();
    const t = (y + 1) / 2;
    list.push({ m: o.matrix.clone(), color: t > 0.7 ? (r() < 0.6 ? '#ffffff' : '#e6ecd4') : t > 0.35 ? '#dfe6d2' : '#b9c6b4', soft: 0.55 });
  }
  for (const [sx, ry] of [[0.62, 0], [0.62, 0.8]]) { o.position.set(0, 0, 0); o.rotation.set(0, ry, 0); o.scale.set(sx, 0.62, sx); o.updateMatrix(); list.push({ m: o.matrix.clone(), color: '#a2b0a0', soft: 0.5 }); }
  const g = boxes(list);
  tufts.set(key, g);
  return g;
}
let PALM = null;
export function palmGeos() {
  if (PALM) return PALM;
  const r = mulberry32(77), o = new THREE.Object3D();
  const crownOf = (fronds, segs, leaflets) => {
    const list = [];
    for (let i = 0; i < fronds; i++) {
      const a = (i / fronds) * Math.PI * 2 + r() * 0.25, lift = i % 2 ? 0.75 : 0.35, len = 0.95 + r() * 0.2, base = new THREE.Matrix4().makeRotationY(-a);
      let x = 0, y = 0.02, ang = lift;
      for (let k = 0; k < segs; k++) {
        const L = len / segs, w = 0.24 * Math.sin(Math.PI * (0.18 + (0.8 * (k + 0.5)) / segs));
        const nx = x + Math.cos(ang) * L, ny = y + Math.sin(ang) * L, col = k > segs * 0.55 ? '#8fb457' : i % 3 ? '#5f8f3e' : '#4d7c38';
        if (leaflets) {
          // folíolos caindo dos dois lados do talo
          for (const sd of [-1, 1]) { o.position.set((x + nx) / 2, (y + ny) / 2 - w * 0.22, sd * w * 0.42); o.rotation.set(sd * 0.6, 0, ang); o.scale.set(L * 0.86, 0.022, w); o.updateMatrix(); list.push({ m: base.clone().multiply(o.matrix), color: col }); }
        } else { o.position.set((x + nx) / 2, (y + ny) / 2, 0); o.rotation.set(0, 0, ang); o.scale.set(L * 1.05, 0.03, w * 1.5); o.updateMatrix(); list.push({ m: base.clone().multiply(o.matrix), color: col }); }
        x = nx; y = ny; ang -= (lift + 1.15) / segs;
      }
    }
    if (leaflets) for (let i = 0; i < 5; i++) { const a = i * 1.26; o.position.set(Math.cos(a) * 0.09, -0.05, Math.sin(a) * 0.09); o.rotation.set(0, a, 0); o.scale.set(0.08, 0.09, 0.08); o.updateMatrix(); list.push({ m: o.matrix.clone(), color: '#9a7a3e' }); }
    return boxes(list);
  };
  const t = [];
  for (let k = 0; k < 14; k++) { o.position.set(Math.sin(k * 0.12) * 0.25, (k + 0.5) / 14, 0); o.rotation.set(0, k * 0.4, 0); const w = (k % 2 ? 1 : 0.84) * (1.25 - k * 0.03); o.scale.set(w, 1 / 13.6, w); o.updateMatrix(); t.push({ m: o.matrix.clone(), color: k % 2 ? '#a58b6c' : '#8d7458' }); }
  return (PALM = { trunk: boxes(t), crown: crownOf(11, 6, true), crownFar: crownOf(8, 3, false) });
}
