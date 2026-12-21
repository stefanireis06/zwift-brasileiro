import * as THREE from '../../vendor/three.min.js';
import { mulberry32 } from './common.js';
import { textTex } from '../pixel.js';
// Construções montadas com peças pequenas.
// Fachada no plano x = 0, rua em +x, z ao longo da rua. Cada prédio vira UMA geometria com cor por vértice,
// então a rua inteira custa poucos desenhos; longe da câmera entra uma versão simples (campo far).
// Cor com alfa 0 = aceso (vitrine, luminária, janela com luz).
export class Vox {
  constructor(seed = 1) { this.r = mulberry32(seed); this.b = []; this.signs = []; }
  add(x, y, z, sx, sy, sz, c, j = 0, rz = 0, ry = 0) { this.b.push([x, y + sy / 2, z, sx, sy, sz, c, j ? (this.r() - 0.5) * j : 0, rz, ry, 0]); }
  lit(x, y, z, sx, sy, sz, c) { this.b.push([x, y + sy / 2, z, sx, sy, sz, c, 0, 0, 0, 1]); }
  // back: false tira a face de trás (encostada na parede), que ninguém vê
  geo(back = true) {
    const n = this.b.length, F = back ? FACES : FACES.filter((f) => f[0][0] > -1), nf = F.length;
    const pos = new Float32Array(n * nf * 12), nor = new Int8Array(n * nf * 12), col = new Uint8Array(n * nf * 16), idx = new Uint32Array(n * nf * 6);
    const o = new THREE.Object3D(), v = new THREE.Vector3(), nn = new THREE.Vector3(), c = new THREE.Color();
    let p = 0, q = 0, k = 0;
    for (const [x, y, z, sx, sy, sz, cc, j, rz, ry, lit] of this.b) {
      o.position.set(x, y, z); o.rotation.set(0, ry, rz); o.scale.set(sx, sy, sz); o.updateMatrix();
      c.set(cc); if (j) c.offsetHSL(0, 0, j);
      for (const [nv, vs] of F) {
        nn.set(...nv).applyQuaternion(o.quaternion);
        const base = p / 3;
        for (const [a, b2, d] of vs) {
          v.set(a, b2, d).applyMatrix4(o.matrix);
          pos[p] = v.x; pos[p + 1] = v.y; pos[p + 2] = v.z;
          nor[p] = nn.x * 127; nor[p + 1] = nn.y * 127; nor[p + 2] = nn.z * 127;
          p += 3;
          col[q++] = Math.min(255, c.r * 255 + 0.5); col[q++] = Math.min(255, c.g * 255 + 0.5); col[q++] = Math.min(255, c.b * 255 + 0.5); col[q++] = lit ? 0 : 255;
        }
        idx[k++] = base; idx[k++] = base + 1; idx[k++] = base + 2; idx[k++] = base; idx[k++] = base + 2; idx[k++] = base + 3;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true));
    g.setAttribute('color', new THREE.BufferAttribute(col, 4, true));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    return g;
  }
  signGeo() { return this.signs.length ? mergeSigns(this.signs) : null; }
  mesh(back = false) {
    const g = new THREE.Group(); g.add(new THREE.Mesh(this.geo(back), voxMat()));
    const s = this.signGeo(); if (s) g.add(new THREE.Mesh(s, signMat()));
    return g;
  }
}
const h = 0.5;
const FACES = [
  [[1, 0, 0], [[h, -h, h], [h, -h, -h], [h, h, -h], [h, h, h]]], [[-1, 0, 0], [[-h, -h, -h], [-h, -h, h], [-h, h, h], [-h, h, -h]]],
  [[0, 1, 0], [[-h, h, h], [h, h, h], [h, h, -h], [-h, h, -h]]], [[0, -1, 0], [[-h, -h, -h], [h, -h, -h], [h, -h, h], [-h, -h, h]]],
  [[0, 0, 1], [[-h, -h, h], [h, -h, h], [h, h, h], [-h, h, h]]], [[0, 0, -1], [[h, -h, -h], [-h, -h, -h], [-h, h, -h], [h, h, -h]]],
];
// Um material para tudo: cor por vértice, blocos com tons próximos (look.js) e luz própria onde o alfa é 0.
export const NIGHT = { value: 0.5 }; // força das luzes acesas, muda com o horário do cenário
export function voxMat() {
  const m = new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true });
  m.defines = { BLOCKS: 1 };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uNight = NIGHT;
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float uNight;\nvoid main() {')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += step( vColor.a, 0.5 ) * vColor.rgb * vec3( 1.0, 0.72, 0.4 ) * uNight; diffuseColor.a = 1.0;');
  };
  m.customProgramCacheKey = () => 'vox';
  return m;
}
// Letreiros num atlas só (uma textura para todas as lojas)
const NAMES = [['LIVRARIA', '#24483f'], ['CAFÉ', '#7a2f22'], ['CHAPELARIA', '#2f3f5a'], ['FLORES', '#4a5a2f'], ['ALFAIATE', '#4a3a4a'], ['DISCOS', '#222a30'], ['PADARIA', '#5a3a24'], ['PAPELARIA', '#2f5a6a'], ['SORVETES', '#a8566a'], ['BAR', '#2f4a42'], ['FARMÁCIA', '#3a5f7a'], ['SUCOS', '#a8662a'], ['ANTIGUIDADES', '#4f3a2c'], ['RESTAURANTE', '#5a2a2a'], ['ATELIÊ', '#5a5a7a'], ['BICICLETAS', '#2a4a3a']];
let ATLAS = null;
export function signMat() {
  if (!ATLAS) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 1024; const c = cv.getContext('2d');
    c.textAlign = 'center'; c.textBaseline = 'middle';
    NAMES.forEach(([t, bg], i) => { c.fillStyle = bg; c.fillRect(0, i * 64, 512, 64); c.fillStyle = '#f6ead0'; c.font = '600 46px Geist, sans-serif'; c.fillText(t, 256, i * 64 + 35, 470); });
    ATLAS = textTex(new THREE.CanvasTexture(cv)); ATLAS.colorSpace = THREE.SRGBColorSpace; ATLAS.anisotropy = 4;
  }
  return new THREE.MeshBasicMaterial({ map: ATLAS });
}
export const signBg = (name) => NAMES.find((n) => n[0] === name)[1];
function mergeSigns(list) {
  const pos = [], uv = [], idx = [];
  for (const [name, x, y, z, w, hh] of list) {
    const i = NAMES.findIndex((n) => n[0] === name), b = pos.length / 3, v1 = 1 - i / 16, v0 = 1 - (i + 1) / 16;
    const cut = Math.max(0, 0.5 - (w / hh) / 16); // placa curta usa só o miolo da faixa
    pos.push(x, y, z + w / 2, x, y, z - w / 2, x, y + hh, z - w / 2, x, y + hh, z + w / 2);
    uv.push(cut, v0, 1 - cut, v0, 1 - cut, v1, cut, v1); idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
const cr = '#f3e8d0', iron = '#2c3436', G1 = '#46626e', G2 = '#5d7f8a';
// parede em blocos com tons próximos
export function wall(v, z0, z1, y, h, c, x = 0, d = 0.5) {
  if (z1 - z0 > 0.02) v.add(x - d / 2, y, (z0 + z1) / 2, d, h, z1 - z0, c);
}
export function win(v, y, z, w, h, o = {}) {
  const f = o.frame || cr, warm = v.r() < (o.lit ?? 0.22);
  (warm ? v.lit.bind(v) : v.add.bind(v))(-0.42, y, z, 0.1, h, w, warm ? '#ffcf7a' : (v.r() < 0.5 ? G1 : G2));
  if (!warm) v.add(-0.36, y + h * 0.55, z - w * 0.2, 0.06, h * 0.35, w * 0.3, '#a9c6c8');
  v.add(-0.3, y, z, 0.12, h, 0.1, f); v.add(-0.3, y + h * 0.62, z, 0.12, 0.1, w, f);
  for (const s of [-1, 1]) v.add(-0.18, y, z + s * (w / 2 - 0.05), 0.4, h, 0.12, f);
  v.add(0.12, y - 0.22, z, 0.5, 0.2, w + 0.5, f);
  if (o.arch) {
    for (let k = 0; k < 4; k++) for (const s of [-1, 1]) {
      const a = (w / 2) * (1 - Math.sqrt(1 - ((k + 0.7) / 4.2) ** 2)), yy = y + h - w / 2 + (k * w) / 8;
      v.add(-0.2, yy, z + s * (w / 2 - a / 2), 0.42, w / 8, a + 0.02, o.wall || f);
      v.add(0.08, yy, z + s * (w / 2 - a + 0.13), 0.3, w / 8 + 0.02, 0.28, f);
    }
    v.add(0.16, y + h - 0.12, z, 0.4, 0.5, 0.4, f);
    for (const s of [-1, 1]) v.add(0.06, y, z + s * (w / 2 + 0.12), 0.22, h - w / 2, 0.24, f);
  } else { v.add(0.12, y + h, z, 0.5, 0.26, w + 0.6, f); if (o.hood) { v.add(0.2, y + h + 0.26, z, 0.6, 0.18, w + 0.9, f); v.add(0.12, y + h + 0.44, z, 0.4, 0.2, w * 0.5, f); } }
  if (o.shutter) for (const s of [-1, 1]) {
    const zz = z + s * (w / 2 + 0.36);
    v.add(0.08, y, zz, 0.14, h, 0.6, o.shutter);
    for (let k = 0; k < 4; k++) v.add(0.17, y + 0.15 + k * (h - 0.2) / 4, zz, 0.05, 0.1, 0.46, o.shutter, -0.0, 0), v.b[v.b.length - 1][7] = -0.09;
  }
  if (o.balcony) balcony(v, y, z, w + 1.1, o.rail);
  if (o.plant && v.r() < o.plant) planter(v, o.balcony ? 1.25 : 0.4, o.balcony ? y + 0.45 : y - 0.12, z, w);
}
export function balcony(v, y, z, w, c = iron) {
  v.add(0.6, y - 0.3, z, 1.2, 0.2, w, cr); v.add(0.55, y - 0.44, z, 1, 0.14, w - 0.3, cr, 0);
  for (const s of [-1, 1]) { v.add(0.3, y - 0.95, z + s * (w / 2 - 0.35), 0.6, 0.55, 0.22, cr); v.add(0.62, y + 0.85, z + s * (w / 2 - 0.06), 1.1, 0.1, 0.1, c); }
  v.add(1.14, y + 0.85, z, 0.12, 0.12, w, c); v.add(1.14, y + 0.02, z, 0.08, 0.08, w, c);
  const n = Math.round(w / 0.5);
  for (let i = 0; i <= n; i++) v.add(1.14, y - 0.1, z - w / 2 + i * w / n, 0.08, 0.95, 0.08, c);
}
const LEAF = ['#4f7a3a', '#6a9a46', '#86b254', '#3e6a38'];
export function planter(v, x, y, z, w) {
  v.add(x, y, z, 0.36, 0.3, w, '#a8583c');
  const fl = ['#e2685a', '#f2c84b', '#f6e9ee', '#d884b0'][Math.floor(v.r() * 4)];
  for (let i = 0; i < w * 4; i++) { const s = 0.18 + v.r() * 0.14; v.add(x + (v.r() - 0.5) * 0.4, y + 0.2 + v.r() * 0.34 - (v.r() < 0.3 ? 0.4 : 0), z + (v.r() - 0.5) * w, s, s, s, v.r() < 0.3 ? fl : LEAF[i % 4]); }
}
export function cornice(v, y, W, c = cr, k = 1, dent = true) {
  v.add(0.1 * k, y, 0, 0.6 * k, 0.3, W + 0.2, c); v.add(0.3 * k, y + 0.55, 0, 1 * k, 0.3, W + 0.6 * k, c); v.add(0.42 * k, y + 0.85, 0, 1.3 * k, 0.2, W + 0.9 * k, c);
  if (dent) for (let z = -W / 2 + 0.3; z < W / 2; z += 0.8) v.add(0.26 * k, y + 0.28, z, 0.7 * k, 0.28, 0.3, c);
  v.add(-0.1, y + 0.28, 0, 0.5, 0.28, W, c, 0), v.b[v.b.length - 1][7] = -0.12;
}
export function balust(v, y, W, c = cr, x = 0.1, z0 = 0) {
  v.add(x, y, z0, 0.5, 0.22, W, c); v.add(x, y + 1, z0, 0.55, 0.2, W, c);
  for (let z = -W / 2 + 0.2; z < W / 2; z += 0.62) v.add(x, y + 0.2, z0 + z, 0.22, 0.82, 0.2, c);
  const n = Math.max(1, Math.round(W / 4.5));
  for (let i = 0; i <= n; i++) { const z = z0 - W / 2 + i * W / n; v.add(x, y, z, 0.7, 1.4, 0.7, c); v.add(x, y + 1.4, z, 0.36, 0.3, 0.36, c); v.add(x, y + 1.7, z, 0.62, 0.5, 0.62, c); v.add(x, y + 2.2, z, 0.3, 0.3, 0.3, c); }
}
export function dome(v, x, y, z, r, h, cs, rib = null) {
  const L = Math.round(h / 0.42);
  for (let k = 0; k < L; k++) {
    const t = k / L, rr = r * Math.sqrt(1 - t * t), n = Math.max(6, Math.round(rr * 6.28 / 0.8));
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; v.add(x + Math.cos(a) * (rr - 0.4), y + k * 0.42, z + Math.sin(a) * (rr - 0.4), 0.9, 0.44, 0.9 * (rr * 6.4 / n / 0.86), cs[(i * 7 + k * 3) % cs.length], 0.03, 0, -a); }
    if (rib) for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; v.add(x + Math.cos(a) * (rr + 0.04), y + k * 0.42, z + Math.sin(a) * (rr + 0.04), 0.3, 0.44, 0.34, rib, 0, 0, -a); }
  }
}
function sign(v, name, y, z, w, x = 0.25) {
  const hh = 0.8, ww = Math.min(w, name.length * 0.52 + 1.2);
  v.signs.push([name, x + 0.14, y, z, ww, hh]);
  v.add(x - 0.05, y - 0.1, z, 0.3, 1, w + 0.2, signBg(name));
}
export function shop(v, z, w, H, o) {
  const { frame = '#5a3a2a', awn, name } = o;
  v.lit(-1, 0.7, z, 0.1, H - 1.2, w - 0.2, '#ffca78');
  // vitrine: prateleiras e coisas
  for (let i = 0; i < 9; i++) v.add(-0.8, 0.75 + (i % 3) * 0.75, z - w / 2 + 0.4 + v.r() * (w * 0.6), 0.2, 0.3 + v.r() * 0.3, 0.28, ['#8a4a3a', '#3f6a6a', '#d8a24a', '#e8dcc4', '#5a4a6a'][i % 5]);
  for (let k = 0; k < 3; k++) v.add(-0.8, 0.68 + k * 0.75, z - 0.3, 0.3, 0.07, w * 0.7, frame);
  v.add(-0.2, 0, z, 0.4, 0.7, w, frame); v.add(0.03, 0.12, z - w * 0.15, 0.06, 0.44, w * 0.6, frame), v.b[v.b.length - 1][7] = 0.07;
  for (let i = 0; i <= 4; i++) v.add(-0.15, 0, z - w / 2 + i * w / 4, 0.3, H - 0.4, 0.14, frame);
  v.add(-0.15, H - 1.3, z, 0.24, 0.14, w, frame);
  v.add(-0.25, 0, z + w * 0.375, 0.16, 2.3, w / 4 - 0.1, '#3f5a4a'); v.add(-0.14, 1.1, z + w * 0.29, 0.1, 0.12, 0.12, '#f2c84b');
  if (name) sign(v, name, H - 0.75, z, w * 0.9);
  if (awn) { const n = Math.round(w / 0.5); for (let i = 0; i < n; i++) { const zz = z - w / 2 + (i + 0.5) * w / n, c = i % 2 ? '#f4ead6' : awn; v.add(1, H - 1.45, zz, 1.7, 0.1, w / n, c, 0, -0.42); v.add(1.76, H - 2.02, zz, 0.08, 0.3, w / n, c); } }
}
function acAndPipe(v, y, z) { v.add(0.25, y, z, 0.5, 0.55, 0.8, '#d8d6cc'); v.add(0.51, y + 0.1, z, 0.04, 0.34, 0.5, '#8a8f8c'); }

// ---------- Prédios ----------
export function rowsWin(v, W, n, y, H, w, h, c, o = {}) { // um andar: peitoril, verga e pilares entre janelas
  const s = (W - 1.6) / n, sill = o.sill ?? 0.9; wall(v, -W / 2, W / 2, y, sill, c); wall(v, -W / 2, W / 2, y + sill + h, H - sill - h, c);
  let p = -W / 2;
  for (let i = 0; i < n; i++) { const z = -W / 2 + 0.8 + (i + 0.5) * s; wall(v, p, z - w / 2, y + sill, h, c); p = z + w / 2; win(v, y + sill, z, w, h, { wall: c, ...o, ...(o.each ? o.each(i) : {}) }); }
  wall(v, p, W / 2, y + sill, h, c);
}
export function shops(v, W, n, H, c, list) {
  const s = (W - 0.8) / n; let p = -W / 2;
  for (let i = 0; i < n; i++) { const z = -W / 2 + 0.4 + (i + 0.5) * s, w = s - 1; wall(v, p, z - w / 2, 0, H, c); p = z + w / 2; shop(v, z, w, H, list[i % list.length]); }
  wall(v, p, W / 2, 0, H, c);
  for (let i = 0; i <= n; i++) { const z = -W / 2 + 0.4 + i * s; v.add(0.12, 0, z, 0.34, H, 0.7, cr); v.add(0.16, 0, z, 0.5, 0.7, 0.86, '#9a8f80'); v.add(0.2, H - 0.4, z, 0.5, 0.3, 0.9, cr); v.lit(0.62, H - 1.2, z, 0.3, 0.42, 0.3, '#ffdf9a'); v.add(0.4, H - 0.8, z, 0.5, 0.08, 0.08, iron); }
}
const core = (v, W, D, H, c) => v.add(-D / 2 - 0.5, 0, 0, D, H, W, c);

// Versão de longe: volume, faixas de janela, cornija e a linha das lojas
function far(v, { W, D, c, H0, F, floors, n, w, cap, acc }) {
  const f = new Vox(1), H = H0 + 0.6 + floors * F;
  f.add(-D / 2, 0, 0, D, H + 0.6, W, c); f.add(0.1, 0.3, 0, 0.3, H0 - 1.6, W - 1, '#4a3b36'); f.add(0.7, H0 - 1.5, 0, 1.4, 0.4, W - 1, '#c98a5a'); f.add(0.3, H + 0.3, 0, 0.9, 0.7, W + 0.6, cr);
  for (let i = 0; i < floors; i++) {
    const y = H0 + 1.5 + i * F;
    if (n) for (let k = 0; k < n; k++) f.add(0.03, y, -W / 2 + 0.8 + ((k + 0.5) * (W - 1.6)) / n, 0.1, 2.1, w, G1);
    else { f.add(0.05, y, 0, 0.3, 1.6, W - 0.6, G1); f.add(0.4, y - 1, 0, 1, 0.9, W, acc || c); }
  }
  if (cap === 'tile') f.add(-3, H + 0.8, 0, 5, 2, W, '#b9593a');
  if (cap === 'dome') f.add(-2.2, H + 0.8, -W / 2 + 2.6, 4, 5, 4, '#6f9a86');
  if (cap === 'mans') f.add(-1.5, H + 0.8, 0, 3, 3.4, W - 0.4, '#5a6472');
  if (cap === 'deco') f.add(-0.6, H + 0.8, 0, 1.2, 3, W * 0.5, c);
  v.far = f; v.w = W; v.d = D;
  return v;
}

export function ecletico(o) { // sobrado alto do começo do século 20
  const { W = 16, D = 12, c = '#d98f6a', floors = 3, seed = 1, list, shutter = '#3f6a5a', cap = 'bal' } = o; const v = new Vox(seed); const H0 = 4.6, F = 4;
  const T = H0 + floors * F; core(v, W, D, T + 0.6, c); shops(v, W, 3, H0, c, list); cornice(v, H0, W, cr, 0.6, false);
  const n = Math.round(W / 3.1);
  for (let f = 0; f < floors; f++) rowsWin(v, W, n, H0 + 0.9 + f * F, F, 1.35, f === floors - 1 ? 2.3 : 2.5, c, { sill: 0.55, arch: f === floors - 1, hood: f === 0, shutter: f === 1 || (f === 0 && floors < 3) ? shutter : null, plant: 0.4, each: (i) => ({ balcony: f < 2 && (f === 0 ? i % 2 === 0 : i === Math.floor(n / 2)) }) });
  const y = H0 + 0.9 + floors * F; const s = (W - 1.6) / n;
  for (let i = 0; i <= n; i += n) { const z = -W / 2 + 0.45 + (i / n) * (W - 0.9); for (let yy = H0 + 1; yy < y - 0.3; yy += 1.1) v.add(0.1, yy, z, 0.3, 0.96, 0.8, cr); v.add(0.18, y - 0.5, z, 0.5, 0.5, 1, cr); }
  cornice(v, y, W); core(v, W, D, y + 1, c);
  if (cap === 'bal') { balust(v, y + 1.05, W - 0.4); v.add(0, y + 1.05, 0, 0.6, 2.2, 3.4, cr); v.add(0.15, y + 3.25, 0, 0.9, 0.3, 4, cr); v.add(0.1, y + 3.55, 0, 0.6, 0.5, 2.4, cr); v.add(0.1, y + 4.05, 0, 0.5, 0.4, 1.1, cr); v.add(0.35, y + 1.6, 0, 0.2, 1.1, 1.6, '#c9a35a'); }
  if (cap === 'dome') { balust(v, y + 1.05, W - 5, cr, 0.1, 2); const z = -W / 2 + 2.6; v.add(-2.2, y + 1, z, 4.6, 1.6, 4.6, c); for (const s of [-1, 0, 1]) win2(v, y + 1.3, z + s * 1.4); v.add(-2.2, y + 2.6, z, 5.2, 0.35, 5.2, cr); dome(v, -2.2, y + 2.95, z, 2.5, 3.6, ['#6f9a86', '#7fae96', '#5f8a7a']); v.add(-2.2, y + 6.3, z, 0.9, 0.9, 0.9, cr); v.add(-2.2, y + 7.2, z, 0.16, 1.6, 0.16, iron); }
  if (cap === 'tile') tile(v, y + 1.05, W, 4.6);
  if (cap === 'mans') { for (let k = 0; k < 8; k++) for (let i = 0; i < W / 0.7; i++) v.add(-0.5 - k * 0.16, y + 1 + k * 0.42, -W / 2 + 0.35 + i * 0.7, 0.6, 0.42, 0.68, ['#5a6472', '#66707e', '#4e5866'][(i * 3 + k) % 3]); core(v, W, D - 1.5, y + 4.4, '#5a6472'); for (let i = 1; i < n - 1; i++) { const z = -W / 2 + 0.8 + (i + 0.5) * s; v.add(-0.3, y + 1.1, z, 1, 2.2, 1.7, cr); v.add(0.23, y + 1.4, z, 0.08, 1.5, 1, G1); v.add(-0.2, y + 3.3, z, 1.3, 0.25, 2.1, cr); v.add(-0.2, y + 3.55, z, 1.1, 0.25, 1.2, cr); } }
  acAndPipe(v, H0 + 1.6, W / 2 - 1.3); return far(v, { W, D, c, H0, F, floors, n, w: 1.35, arch: true, cap });
}
function win2(v, y, z) { v.add(0.12, y, z, 0.08, 1, 0.6, G1); }
export function tile(v, y, W, D) {
  const cs = ['#b9593a', '#c8683f', '#a84e36', '#d17a4a'];
  for (let k = 0; k < 9; k++) for (let i = 0; i < W / 0.55; i++) v.add(0.7 - k * 0.55, y + k * 0.3, -W / 2 + 0.27 + i * 0.55, 0.72, 0.26, i % 2 ? 0.5 : 0.36, cs[(i * 5 + k * 3) % 4], 0.03);
  v.add(-4.4, y + 2.6, 0, 0.6, 0.4, W, '#a84e36'); v.add(-2.5, y + 1.6, W * 0.28, 1.1, 2.6, 1.1, '#c98a6a'); v.add(-2.5, y + 4.2, W * 0.28, 1.4, 0.3, 1.4, cr);
}
export function deco(o) { // art déco: nervuras verticais e topo em degraus
  const { W = 14, D = 14, c = '#e3cfa4', c2 = '#c7a878', floors = 7, seed = 2, list } = o; const v = new Vox(seed), H0 = 4.8, F = 3.4; core(v, W, D, H0 + floors * F, c);
  shops(v, W, 2, H0, c, list); v.add(0.9, H0, 0, 1.9, 0.35, W, '#4a4f4e'); v.add(1.8, H0 - 0.05, 0, 0.12, 0.45, W, '#c9a35a');
  const n = 5, s = (W - 1.6) / n;
  for (let f = 0; f < floors; f++) { rowsWin(v, W, n, H0 + 0.4 + f * F, F, 1.4, 2, c, { sill: 0.7, frame: '#8a7458', plant: 0.12 }); for (let i = 0; i < n; i++) { const z = -W / 2 + 0.8 + (i + 0.5) * s; for (let q = -1; q < 2; q++) v.add(0.08, H0 + 0.35 + f * F, z + q * 0.42, 0.2, 0.42, 0.2, c2); } }
  const y = H0 + 0.4 + floors * F;
  for (let i = 0; i <= n; i++) { const z = -W / 2 + 0.8 + i * s, e = [2.4, 3.6, 5][Math.min(i, n - i)]; v.add(0.2, H0 + 0.4, z, 0.55, y - H0 - 0.4 + e, 0.6, c, 0.02); v.add(0.45, H0 + 0.4, z, 0.2, y - H0 + e - 0.8, 0.26, cr); }
  for (let i = 0; i < n; i++) { const e = [1.6, 2.8, 4.2][Math.min(i, n - 1 - i)]; wall(v, -W / 2 + 0.8 + i * s, -W / 2 + 0.8 + (i + 1) * s, y, e, c); v.add(0.1, y + e, -W / 2 + 0.8 + (i + 0.5) * s, 0.8, 0.3, s, cr); v.add(0.1, y + 0.4, -W / 2 + 0.8 + (i + 0.5) * s, 0.2, 0.9, 0.9, '#c9a35a'); }
  v.add(-6, y, 0, 5, 3.2, 5, c2); v.add(-6, y + 3.2, 0, 5.4, 0.3, 5.4, cr); return far(v, { W, D, c, H0, F, floors, n, w: 1.4, cap: 'deco' });
}
export function moderno(o) { // anos 50: brises, varanda corrida, jardim na cobertura
  const { W = 18, D = 14, c = '#e9e4d6', acc = '#4f8a8a', floors = 9, seed = 3, list } = o; const v = new Vox(seed), H0 = 4.8, F = 3.2; core(v, W - 0.4, D, H0 + floors * F, '#4a6068');
  shops(v, W, 3, H0, '#b9b2a4', list); v.add(1, H0, 0, 2.6, 0.4, W + 0.4, c);
  for (let f = 0; f < floors; f++) {
    const y = H0 + 0.4 + f * F; v.add(0.2, y, 0, 1.6, 0.34, W, c); v.add(0.95, y + 0.34, 0, 0.12, 0.72, W - 0.3, acc, 0.03);
    const n = Math.round(W / 1.1); for (let i = 0; i <= n; i++) { const z = -W / 2 + i * W / n; if (i % 4 === 0) v.add(0.2, y, z, 1.5, F, 0.24, c); else if ((i + f * 3) % 7 < 4) v.add(0.55, y + 1.06, z, 0.8, F - 1.06, 0.12, c); }
    for (let i = 0; i < W / 2.2; i++) { const z = -W / 2 + 1.1 + i * 2.2; if (v.r() < 0.28) v.lit(-0.4, y + 0.4, z, 0.1, 2.6, 1.9, '#ffcf7a'); else v.add(-0.4, y + 0.4, z, 0.1, 2.6, 1.9, v.r() < 0.5 ? G1 : G2); if (v.r() < 0.2) planter(v, 0.6, y + 0.4, z, 1.4); }
  }
  const y = H0 + 0.4 + floors * F; v.add(0.2, y, 0, 1.8, 0.5, W + 0.2, c); for (let i = 0; i < 16; i++) bush(v, -1.5 - v.r() * 3, y + 0.6, (v.r() - 0.5) * (W - 2), 1); v.add(-7, y, 2, 4, 3.4, 6, c); return far(v, { W, D, c, H0, F, floors, n: 0, acc });
}
export function bush(v, x, y, z, r, n = 22) { for (let i = 0; i < n; i++) { const s = 0.3 + v.r() * 0.25; v.add(x + (v.r() - 0.5) * r * 2, y + v.r() * r, z + (v.r() - 0.5) * r * 2, s, s, s, LEAF[i % 4], 0.04); } }
export function tree(seed, h = 5, r = 2.6, pal = LEAF) { // copa em tufinhos
  const v = new Vox(seed); v.add(0, 0, 0, 2, 0.35, 2, '#b9b0a0'); v.add(0, 0.3, 0, 1.6, 0.12, 1.6, '#6a5038');
  for (let k = 0; k < h / 0.5; k++) v.add((v.r() - 0.5) * 0.1, 0.3 + k * 0.5, 0, 0.42 - k * 0.012, 0.52, 0.42 - k * 0.012, '#6b5140', 0.06);
  const lobes = []; for (let i = 0; i < 7; i++) { const a = i * 0.9 * 1.7; lobes.push([Math.cos(a) * r * 0.55 * (i ? 1 : 0), h + r * 0.35 + (i % 3) * r * 0.32, Math.sin(a) * r * 0.55 * (i ? 1 : 0), r * (0.55 + v.r() * 0.2)]); if (i) v.add(Math.cos(a) * 0.6, h - 0.9, Math.sin(a) * 0.6, 1.4, 0.2, 0.2, '#6b5140', 0, 0.6, -a); }
  for (const [x, y, z, q] of lobes) for (let i = 0; i < 150; i++) { const u = v.r() * 2 - 1, a = v.r() * 6.283, k = Math.sqrt(1 - u * u), s = 0.34 + v.r() * 0.3, t = (u + 1) / 2; v.add(x + Math.cos(a) * k * q, y + u * q * 0.75, z + Math.sin(a) * k * q, s, s * 0.8, s, pal[t > 0.72 ? 2 : t > 0.4 ? 1 : v.r() < 0.5 ? 0 : 3], 0.05, 0, a); }
  return v;
}
export function lamp() { const v = new Vox(9); v.add(0, 0, 0, 0.8, 0.5, 0.8, iron); v.add(0, 0.5, 0, 0.5, 0.5, 0.5, iron); v.add(0, 1, 0, 0.18, 4, 0.18, iron); v.add(0, 3.9, 0, 0.12, 0.12, 1.9, iron); v.add(0, 3.5, 0, 0.3, 0.2, 0.3, iron); for (const [y, z] of [[4.05, -0.85], [4.05, 0.85], [5, 0]]) { v.lit(0, y, z, 0.46, 0.5, 0.46, '#fff0c0'); v.add(0, y + 0.5, z, 0.56, 0.1, 0.56, iron); v.add(0, y - 0.1, z, 0.34, 0.1, 0.34, iron); } return v; }
export function cafe() { const v = new Vox(12); for (let i = 0; i < 3; i++) { const z = i * 2.6; v.add(0, 0.72, z, 0.9, 0.07, 0.9, '#f2ead8'); v.add(0, 0, z, 0.1, 0.72, 0.1, iron); v.add(0.1, 0.79, z, 0.14, 0.16, 0.14, '#d8725a'); for (const s of [-1, 1]) { v.add(0, 0.42, z + s * 0.85, 0.5, 0.08, 0.5, '#a8683c'); v.add(0, 0.5, z + s * 1.07, 0.5, 0.5, 0.07, '#a8683c'); for (const a of [-1, 1]) v.add(a * 0.2, 0, z + s * 0.85, 0.06, 0.42, 0.4, iron); } } return v; }
export function bench() { const v = new Vox(13); for (let k = 0; k < 3; k++) v.add(-0.2 + k * 0.2, 0.45, 0, 0.16, 0.07, 2, '#9a6a40', 0.05); for (let k = 0; k < 3; k++) v.add(-0.36, 0.6 + k * 0.17, 0, 0.07, 0.13, 2, '#9a6a40', 0.05); for (const s of [-1, 1]) v.add(-0.1, 0, s * 0.8, 0.6, 0.45, 0.1, iron); return v; }
export function theatro2() {
  // Theatro Municipal em peças pequenas: rusticado, loggia de colunas pareadas, pavilhões e cúpula
  const v = new Vox(41), S = '#d6cab4', S2 = '#bfb098', T = '#efe8d8', GR = ['#6f9a86', '#7dab94', '#5d8876'], RB = '#4c7466', BZ = '#7a6446', AU = '#cfae6a';
  const bay = 5.6, n = 7, W = bay * n; // corpo central
  v.add(-20, 0, 0, 38, 18, W + 26, S2);
  for (let i = 0; i < 5; i++) v.add(3.4 - i * 0.7, 0, 0, 7 - i * 1.4 + 2, 0.26 * (i + 1), W + 2 - i, '#d8cdb8', 0.03);
  for (let i = 0; i < n; i++) {
    const z = (i - 3) * bay;
    // térreo em pedra rusticada, portas em arco
    for (const s of [-1, 1]) for (let k = 0; k < 9; k++) v.add(0, 1 + k * 0.62, z + s * (bay / 2 - 0.65), 0.9, 0.54, 1.36, k % 2 ? S : S2, 0.03);
    v.add(-0.5, 1, z, 0.4, 5.6, 3.1, '#5a3c28'); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) v.add(-0.26, 1.3 + k * 1.05, z + s * 0.68, 0.1, 0.8, 0.95, '#7d5636');
    v.lit(-0.24, 4.6, z, 0.1, 1.5, 2.6, '#ffc978'); for (let q = -2; q < 3; q++) v.add(-0.16, 4.6, z + q * 0.5, 0.1, 1.5, 0.08, iron); v.add(-0.15, 4.45, z, 0.2, 0.2, 2.9, T);
    for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { const a = 1.5 * (1 - Math.sqrt(1 - ((k + 0.7) / 4.2) ** 2)); v.add(0, 5.1 + k * 0.38, z + s * (1.5 - a / 2), 0.9, 0.4, a + 0.1, T); }
    v.add(0.3, 6.2, z, 0.6, 0.9, 0.7, T); v.lit(0.9, 3.6, z - bay / 2, 0.5, 0.7, 0.5, '#ffe2a0'); v.add(0.7, 4.3, z - bay / 2, 0.7, 0.14, 0.6, iron);
    // piso nobre: janelão em arco com vitral aceso
    v.lit(-0.7, 8.4, z, 0.1, 6.4, 2.9, i % 2 ? '#d9a860' : '#e6c07c');
    for (let q = -1; q < 2; q++) v.add(-0.6, 8.4, z + q * 0.72, 0.14, 6.2, 0.12, BZ); for (let k = 0; k < 5; k++) v.add(-0.6, 9.4 + k * 1.15, z, 0.14, 0.12, 2.9, BZ);
    for (let k = 0; k < 6; k++) v.lit(-0.62, 12.6 + (k % 2) * 0.7, z - 1 + (k % 3) * 1, 0.08, 0.5, 0.5, ['#7fc0b0', '#e07a5a', '#8ab0d8'][k % 3]);
    for (let k = 0; k < 5; k++) for (const s of [-1, 1]) { const a = 1.5 * (1 - Math.sqrt(1 - ((k + 0.7) / 5.2) ** 2)); v.add(-0.4, 13.3 + k * 0.31, z + s * (1.5 - a / 2), 0.7, 0.33, a + 0.1, S); v.add(-0.1, 13.3 + k * 0.31, z + s * (1.62 - a), 0.4, 0.33, 0.34, T); }
    for (const s of [-1, 1]) { wall(v, z + s * 2.15 - 0.65, z + s * 2.15 + 0.65, 7.6, 8, S, -0.3, 0.6); v.add(-0.1, 8.4, z + s * 1.62, 0.4, 5, 0.3, T); }
    v.add(0.02, 14.7, z, 0.7, 0.8, 0.6, T); balust(v, 7.6, bay - 2.2, T, 1.9, z);
    v.add(0.05, 15.6, z, 0.3, 0.7, 2.6, AU, 0), v.add(0.12, 15.75, z, 0.3, 0.4, 2.2, S);
  }
  v.add(0.6, 6.9, 0, 3.4, 0.35, W + 0.6, T); v.add(0.8, 7.25, 0, 3.9, 0.35, W + 1, T); for (let z = -W / 2; z < W / 2; z += 0.7) v.add(2.3, 6.6, z, 0.4, 0.32, 0.34, T);
  // colunas pareadas
  for (let i = 0; i <= n; i++) for (const q of [-0.62, 0.62]) { const z = (i - 3.5) * bay + q; v.add(1.7, 7.6, z, 1.15, 0.9, 1.1, T); for (let k = 0; k < 6; k++) { v.add(1.7, 8.5 + k * 1.02, z, 0.78, 1.04, 0.5, T, 0.015); v.add(1.7, 8.5 + k * 1.02, z, 0.5, 1.04, 0.78, T, 0.015); } v.add(1.7, 9.6, z, 0.9, 0.24, 0.9, AU); v.add(1.7, 14.6, z, 0.95, 0.3, 0.95, T); v.add(1.7, 14.9, z, 1.15, 0.5, 1.15, AU); v.add(1.7, 15.4, z, 1.3, 0.3, 1.3, T); }
  // entablamento, inscrição, ático, balaustrada
  v.add(0.9, 15.7, 0, 3, 0.8, W + 1.6, T); v.add(1, 16.5, 0, 3, 0.9, W + 1.6, S); for (let z = -W / 2; z < W / 2 + 0.5; z += 0.66) v.add(2.6, 17.35, z, 0.5, 0.36, 0.36, T); v.add(1.3, 17.7, 0, 3.8, 0.34, W + 2.4, T); v.add(1.5, 18.04, 0, 4.3, 0.26, W + 2.8, T);
  balust(v, 18.3, W, T, 2.4);
  for (let i = 0; i < 6; i++) { const z = (i - 2.5) * bay * 1.15; statue(v, 2.4, 19.7, z, BZ); }
  // pavilhões de canto
  for (const s of [-1, 1]) {
    const z = s * (W / 2 + 5.6), P = 10; v.add(-6, 0, z, 13, 22, P, S);
    for (let k = 0; k < 11; k++) for (const q of [-1, 1]) v.add(0.7, 0.4 + k * 0.62, z + q * (P / 2 - 1.2), 0.7, 0.54, 2.6, k % 2 ? S : S2, 0.03);
    const big = (y, h, w) => { v.lit(0.52, y, z, 0.1, h, w, '#dcb070'); for (let q = -1; q < 2; q++) v.add(0.6, y, z + q * w / 4, 0.12, h, 0.12, BZ); for (let k = 1; k < 4; k++) v.add(0.6, y + k * h / 4, z, 0.12, 0.12, w, BZ); for (let k = 0; k < 4; k++) for (const e of [-1, 1]) { const a = (w / 2) * (1 - Math.sqrt(1 - ((k + 0.7) / 4.2) ** 2)); v.add(0.66, y + h - w / 2 + k * w / 8, z + e * (w / 2 - a / 2), 0.4, w / 8 + 0.02, a + 0.06, T); } for (const e of [-1, 1]) v.add(0.7, y, z + e * (w / 2 + 0.16), 0.5, h - w / 2, 0.36, T); v.add(0.85, y + h - 0.1, z, 0.6, 0.8, 0.6, T); v.add(0.8, y - 0.35, z, 0.8, 0.35, w + 1, T); };
    big(1.2, 5, 2.6); big(8.6, 6.2, 3); balconyT(v, 8.5, z, 5, T);
    for (const q of [-1, 1]) for (const e of [0, 1.2]) { const zz = z + q * (P / 2 - 0.7 - e); v.add(0.95, 7.6, zz, 0.9, 0.8, 0.95, T); v.add(0.95, 8.4, zz, 0.62, 7, 0.66, T); v.add(0.95, 15.1, zz, 0.95, 0.6, 1, AU); }
    v.add(-5.4, 6.9, z, 14, 0.7, P + 0.6, T); v.add(-5.2, 15.7, z, 14, 0.8, P + 0.8, T); v.add(-5.4, 16.5, z, 13.6, 0.9, P + 0.4, S); v.add(-5, 17.7, z, 15, 0.55, P + 1.6, T);
    // frontão curvo com brasão
    for (let k = 0; k < 6; k++) v.add(0.7, 18.2 + k * 0.5, z, 1, 0.52, 7.4 * Math.sqrt(1 - (k / 6.2) ** 2), k % 2 ? T : S); v.add(1.25, 18.8, z, 0.3, 1.5, 1.7, AU); v.add(1.35, 19.1, z, 0.3, 0.9, 1, BZ);
    v.add(-6, 22, z, 13.6, 0.5, P + 0.8, T); dome(v, -6, 22.5, z, 4.7, 5.2, GR, RB); v.add(-6, 27.5, z, 1.7, 1.6, 1.7, T); v.add(-6, 29.1, z, 2.1, 0.3, 2.1, T); v.add(-6, 29.4, z, 1.1, 0.8, 1.1, GR[0]); v.add(-6, 30.2, z, 0.2, 1.8, 0.2, AU);
    for (const q of [-1, 1]) statue(v, 0, 22.5, z + q * (P / 2 - 0.8), BZ);
  }
  // corpo alto e cúpula principal
  v.add(-17, 18, 0, 26, 8, 30, S); for (let i = 0; i < 9; i++) { const z = (i - 4) * 3.2; v.add(-3.9, 20.4, z, 0.2, 3.6, 1.5, G1); v.add(-3.75, 24, z, 0.5, 0.4, 2.1, T); v.add(-3.75, 20.1, z, 0.5, 0.3, 2.1, T); v.add(-3.7, 19, z + 1.6, 0.6, 6.4, 0.6, T); }
  v.add(-16.6, 26, 0, 27.6, 0.6, 31.6, T); for (let z = -15.5; z < 15.6; z += 0.8) v.add(-2.9, 25.6, z, 0.6, 0.4, 0.4, T); balust(v, 26.6, 30, T, -3.4);
  const N = 28; for (let k = 0; k < 8; k++) for (let i = 0; i < N; i++) { const a = i / N * 6.283; v.add(-16 + Math.cos(a) * 11, 26.6 + k * 0.6, Math.sin(a) * 11, 0.9, 0.62, 2.55, k === 7 || k === 0 ? T : S, 0.03, 0, -a); if (k === 2 && i % 2) v.add(-16 + Math.cos(a) * 11.5, 28, Math.sin(a) * 11.5, 0.2, 2, 1.1, G1, 0, 0, -a); }
  dome(v, -16, 31.4, 0, 11.4, 10.5, GR, RB); v.add(-16, 41.6, 0, 3.6, 0.5, 3.6, T); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; v.add(-16 + Math.cos(a) * 1.4, 42, Math.sin(a) * 1.4, 0.4, 2.6, 0.4, T); } v.lit(-16, 42, 0, 1.6, 2.4, 1.6, '#ffd98a'); v.add(-16, 44.6, 0, 3.6, 0.4, 3.6, T); dome(v, -16, 45, 0, 1.6, 1.7, GR); v.add(-16, 46.6, 0, 0.24, 3, 0.24, AU);
  return v.mesh();
}
function balconyT(v, y, z, w, c) { v.add(1.4, y - 0.5, z, 1.6, 0.4, w, c); balust(v, y - 0.1, w, c, 2, z); }
export function statue(v, x, y, z, c) { v.add(x, y, z, 0.8, 0.5, 0.8, '#f2e3c2'); v.add(x, y + 0.5, z, 0.6, 1.1, 0.7, c); v.add(x, y + 1.6, z, 0.5, 0.8, 0.85, c); v.add(x, y + 2.4, z, 0.38, 0.42, 0.38, c); v.add(x, y + 1.9, z + 0.55, 0.24, 1, 0.24, c, 0, 0); }

// ---------- Orla: prédio de apartamentos com varandas de vidro, pilotis e jardim ----------
export function orla(o) {
  const { W = 20, D = 16, c = '#f0e9da', c2 = '#c9b89c', floors = 9, seed = 21, kind = 0 } = o, v = new Vox(seed), H0 = 4.4, F = 3.2;
  core(v, W - 0.6, D, H0 + floors * F, c2); v.add(-2.6, 0, 0, 4, H0, W - 1, '#6f5a48');
  // portaria: pilotis, vidro, madeira e jardim
  v.lit(-0.5, 0.2, -W * 0.18, 0.1, 3, 4.4, '#ffd9a0'); for (let q = 0; q < 4; q++) v.add(-0.42, 0.2, -W * 0.18 - 1.7 + q * 1.13, 0.12, 3, 0.12, '#4a4038'); v.add(1, 3.2, -W * 0.18, 2.6, 0.25, 6, c);
  for (let i = 0; i <= 4; i++) v.add(0.2, 0, -W / 2 + 0.6 + (i * (W - 1.2)) / 4, 0.7, H0, 0.7, c);
  v.add(1.9, 0, W * 0.26, 1.8, 0.55, W * 0.36, '#b8ab96'); for (let i = 0; i < 4; i++) bush(v, 1.9, 0.6, W * 0.12 + i * W * 0.09, 0.75, 14);
  v.add(2.9, 0, 0, 0.2, 0.7, W, c2); for (let i = 0; i < W / 1.1; i++) v.add(2.9, 0.7, -W / 2 + 0.5 + i * 1.1, 0.08, 1, 0.08, iron); v.add(2.9, 1.65, 0, 0.1, 0.08, W, iron);
  const bays = kind === 1 ? 2 : 3, bw = (W - 0.8) / bays;
  for (let f = 0; f < floors; f++) {
    const y = H0 + f * F; v.add(-0.2, y, 0, 1.3, 0.34, W, c);
    for (let b = 0; b < bays; b++) {
      const z = -W / 2 + 0.4 + (b + 0.5) * bw, bal = kind === 2 ? (b + f) % 2 === 0 : b !== 1 || bays === 2;
      if (bal) {
        // varanda: laje, porta de vidro, guarda-corpo e às vezes planta ou cadeira
        const w = bw - 0.7; v.add(0.7, y, z, 2, 0.3, w + 0.4, c); v.add(1.6, y + 0.3, z, 0.08, 0.95, w + 0.3, '#9fc4c8'); v.add(1.62, y + 1.22, z, 0.14, 0.1, w + 0.4, c);
        for (const e of [-1, 1]) v.add(0.7, y + 0.3, z + e * (w / 2 + 0.15), 1.9, 0.95, 0.08, '#9fc4c8');
        if (v.r() < 0.22) v.lit(-0.5, y + 0.34, z, 0.1, 2.4, w - 0.4, '#ffd08a'); else v.add(-0.5, y + 0.34, z, 0.1, 2.4, w - 0.4, v.r() < 0.5 ? G1 : G2);
        for (let q = 0; q < 3; q++) v.add(-0.42, y + 0.34, z - w / 2 + 0.2 + (q * (w - 0.4)) / 2, 0.12, 2.4, 0.1, '#e9e6de');
        if (v.r() < 0.45) bush(v, 1.1, y + 0.45, z + (v.r() - 0.5) * (w - 1.6), 0.4, 9);
      } else {
        wall(v, z - bw / 2, z + bw / 2, y + 0.34, 0.9, c); wall(v, z - bw / 2, z + bw / 2, y + 2.6, F - 2.6, c);
        const w = 1.5; for (const e of [-1, 1]) win(v, y + 1.2, z + e * bw * 0.23, w, 1.4, { frame: '#e9e6de', lit: 0.15 });
        wall(v, z - bw / 2, z - bw * 0.23 - w / 2, y + 1.2, 1.4, c); wall(v, z - bw * 0.23 + w / 2, z + bw * 0.23 - w / 2, y + 1.2, 1.4, c); wall(v, z + bw * 0.23 + w / 2, z + bw / 2, y + 1.2, 1.4, c);
      }
    }
    for (let b = 0; b <= bays; b++) v.add(0.05, y + 0.3, -W / 2 + 0.4 + b * bw, 1.2, F - 0.3, 0.5, kind === 1 ? c2 : c);
  }
  const y = H0 + floors * F; v.add(-0.1, y, 0, 1.6, 0.6, W + 0.3, c); v.add(0.5, y + 0.6, 0, 0.1, 0.9, W, '#9fc4c8');
  for (let i = 0; i < 5; i++) bush(v, -1.2 - v.r(), y + 0.6, (v.r() - 0.5) * (W - 3), 0.9, 14); v.add(-6, y, 1, 7, 3, W * 0.6, c); v.add(-6, y + 3, 1, 7.6, 0.3, W * 0.6 + 0.6, c2); v.add(-7, y + 3.3, -2, 2.6, 2, 2.6, '#a8a297');
  return far(v, { W, D, c, H0: H0 - 0.6, F, floors, n: 0, acc: c });
}

// ---------- Sobrado colorido: telha, venezianas, porta alta (Salvador, vilas) ----------
export function casa(o) {
  const { W = 9, D = 9, c = '#f2c94c', floors = 2, seed = 31, trim = '#fbf6ea', shut = '#3f6f8a', cap = 'tile', door = '#5a3a2a', shopName } = o, v = new Vox(seed), F = 3.8;
  core(v, W, D, floors * F + 0.3, c); const n = Math.max(2, Math.round(W / 2.9)), s = (W - 1) / n; v.add(0.06, 0, 0, 0.3, 0.7, W, trim);
  for (let f = 0; f < floors; f++) {
    const y = f * F, w = 1.2, hh = f ? 2.3 : 2.6, sill = f ? 0.5 : 0.7; let p = -W / 2; const dz = Math.floor(v.r() * n);
    wall(v, -W / 2, W / 2, y, sill, c); wall(v, -W / 2, W / 2, y + sill + hh, F - sill - hh, c);
    for (let i = 0; i < n; i++) {
      const z = -W / 2 + 0.5 + (i + 0.5) * s; wall(v, p, z - w / 2, y + sill, hh, c); p = z + w / 2;
      if (!f && i === dz) { v.add(-0.25, 0.1, z, 0.2, hh + 0.6, w, door); v.add(-0.12, 0.4, z - 0.28, 0.1, 1, 0.4, trim, 0); v.add(-0.12, 0.4, z + 0.28, 0.1, 1, 0.4, trim); v.add(-0.12, 1.7, z, 0.1, 1.2, 0.9, shut); v.add(0.5, 0, z, 0.9, 0.18, w + 0.6, '#c9bfae'); v.add(0.1, hh + 0.7, z, 0.4, 0.24, w + 0.5, trim); }
      else win(v, y + sill, z, w, hh, { frame: trim, wall: c, arch: f === floors - 1 && cap !== 'tile', shutter: shut, plant: f ? 0.55 : 0, balcony: f === 1 && i % 2 === 0, rail: shut, lit: 0.2 });
    }
    wall(v, p, W / 2, y + sill, hh, c); if (f) v.add(0.1, y - 0.1, 0, 0.36, 0.28, W + 0.1, trim);
  }
  const H = floors * F + 0.3; for (const e of [-1, 1]) for (let yy = 0; yy < H; yy += 0.95) v.add(0.08, yy, e * (W / 2 - 0.25), 0.34, 0.8, 0.5, trim);
  if (shopName) sign(v, shopName, 3.45, 0, W * 0.7, 0.2);
  v.add(0.2, H, 0, 0.8, 0.3, W + 0.4, trim);
  if (cap === 'tile') tile(v, H + 0.3, W + 0.4, D);
  else { v.add(0, H + 0.3, 0, 0.6, 1.3, W, c); v.add(0.1, H + 1.6, 0, 0.9, 0.25, W + 0.3, trim); for (let k = 0; k < 4; k++) v.add(0.05, H + 1.85 + k * 0.45, 0, 0.6, 0.46, W * 0.6 * Math.sqrt(1 - (k / 4.3) ** 2), k % 2 ? trim : c); v.add(0.4, H + 2, 0, 0.12, 0.9, 0.9, trim); for (const e of [-1, 1]) { v.add(0.05, H + 1.85, e * (W / 2 - 0.4), 0.6, 1.1, 0.6, trim); v.add(0.05, H + 2.95, e * (W / 2 - 0.4), 0.4, 0.4, 0.4, trim); } }
  lampW(v, 2.9, W / 2 - 0.9);
  return far(v, { W, D, c, H0: 0.2, F, floors, n, w: 1.2, cap: cap === 'tile' ? 'tile' : '' });
}
function lampW(v, y, z) { v.add(0.35, y, z, 0.6, 0.08, 0.08, iron); v.lit(0.6, y - 0.5, z, 0.3, 0.42, 0.3, '#ffdf9a'); v.add(0.6, y - 0.08, z, 0.42, 0.1, 0.42, iron); }

// Luminária moderna: poste afinado com braço e lâmpada comprida
export function lampModern() { const v = new Vox(8), g = '#4a5558'; v.add(0, 0, 0, 0.5, 0.4, 0.5, '#8a8f8c'); v.add(0, 0.4, 0, 0.2, 2.6, 0.2, g); v.add(0, 3, 0, 0.15, 2.4, 0.15, g); v.add(0, 5.35, 0.6, 0.12, 0.12, 1.4, g); v.add(0, 5.3, 1.25, 0.34, 0.14, 0.9, g); v.lit(0, 5.22, 1.25, 0.26, 0.09, 0.76, '#fff3cf'); return v; }
export function stall() { const v = new Vox(14), c = '#3f7a5a'; v.add(0, 0, 0, 2.4, 1, 3.4, '#a8683c'); for (let i = 0; i < 9; i++) for (let k = 0; k < 3; k++) v.add(-0.7 + k * 0.7, 1, -1.4 + i * 0.35, 0.5, 0.25 + v.r() * 0.35, 0.3, ['#e2685a', '#f2c84b', '#f6e9ee', '#d884b0', '#ef8a4a', '#6a9a46'][Math.floor(v.r() * 6)]); for (const x of [-1.1, 1.1]) for (const z of [-1.6, 1.6]) v.add(x, 0, z, 0.1, 2.7, 0.1, iron); for (let i = 0; i < 8; i++) v.add(0, 2.7, -1.75 + i * 0.5, 3, 0.14, 0.5, i % 2 ? '#f4ead6' : c); for (let i = 0; i < 8; i++) v.add(1.5, 2.45, -1.75 + i * 0.5, 0.08, 0.3, 0.5, i % 2 ? '#f4ead6' : c); return v; }
