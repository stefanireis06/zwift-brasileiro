import * as THREE from '../../vendor/three.min.js';
import { textTex } from '../pixel.js';
import { Vox, win, cornice, balust, dome, bush, tree, casa } from './vox.js';
import { bloco, fachada, cola, telhado, frontao, cruz, relogio, coluna, pronto, COBRE } from './marcos.js';
import { chale } from './marcos2.js';
// Fortes, estádios, paredões e casas dos cenários de fora do Centro. Frente sempre em +x.
const IRON = '#2c3436', G1 = '#46626e', G2 = '#5d7f8a';

// Placa de texto nítida (fica por cima do pixel)
export function placa(text, w, h, bg = '#5a4030', fg = '#fbf3e2') {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.max(64, Math.round((1024 * h) / w));
  const c = cv.getContext('2d'); c.fillStyle = bg; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `600 ${Math.round(cv.height * 0.56)}px Geist, sans-serif`; c.fillText(text, 512, cv.height * 0.54, 960);
  const t = textTex(new THREE.CanvasTexture(cv)); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t })); m.rotation.y = Math.PI / 2; return m;
}

// ---------- Salvador ----------
// Forte em estrela: muralha de pedra caiada em fiadas, cordão, ameias, guaritas nas pontas e as casas dentro
export function forte({ r = 34, h = 7, farol = false, seed = 130 } = {}) {
  const v = new Vox(seed), cs = ['#f3e9d2', '#ece0c4', '#f8f1df', '#e4d6b8'], st = '#cdbd9b', N = 12, P = [];
  for (let i = 0; i < N; i++) { const a = (i / N) * 6.2832, rr = i % 2 ? r * 0.76 : r * 1.06; P.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
  for (let i = 0; i < N; i++) {
    const [ax, az] = P[i], [bx, bz] = P[(i + 1) % N], L = Math.hypot(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2;
    let nx = bz - az, nz = -(bx - ax); if (nx * mx + nz * mz < 0) { nx = -nx; nz = -nz; }
    const w = new Vox(seed + i), rows = Math.round(h / 0.9), hh = h / rows;
    for (let k = 0; k < rows; k++) { const n = Math.max(3, Math.round(L / 2.3)), q = L / n; for (let j = -1; j < n; j++) { const z = -L / 2 + (j + (k % 2 ? 1 : 0.5)) * q; if (Math.abs(z) > L / 2) continue; w.add(-0.5 - k * 0.12, k * hh, z, 1.4, hh, q - 0.04, k < 2 ? ['#b9ab8e', '#c6b897', '#aea082'][(j + k + 9) % 3] : cs[Math.floor(w.r() * 4)], 0.03); } }
    w.add(-1.1, h - 1.5, 0, 1.6, 0.42, L, st); for (let j = 0, n = Math.round(L / 2.2); j < n; j++) w.add(-1.4, h, -L / 2 + (j + 0.5) * (L / n), 1.3, 1.15, (L / n) * 0.62, cs[j % 4]);
    cola(v, w, mx, 0, mz, Math.atan2(-nz, nx));
  }
  for (let k = 0; k < 4; k++) v.add(0, h - 0.5 - k * 0.02, 0, r * 1.02, 0.4, r * 1.02, '#d9ccad', 0, 0, (k * Math.PI) / 8);
  for (let i = 0; i < N; i += 2) { // guaritas
    const [x, z] = P[i].map((q) => q * 0.98); for (let k = 0; k < 5; k++) v.add(x, h - 1.6 + k * 0.36, z, 1.1 + k * 0.28, 0.38, 1.1 + k * 0.28, st, 0, 0, 0.4 * k);
    for (const q of [0, 0.785]) v.add(x, h + 0.2, z, 2.1, 2.5, 2.1, cs[2], 0, 0, q); v.add(x, h + 1.3, z, 2.24, 0.8, 0.4, IRON); v.add(x, h + 1.3, z, 0.4, 0.8, 2.24, IRON); v.add(x, h + 2.7, z, 2.6, 0.3, 2.6, st); dome(v, x, h + 3, z, 1.25, 1.3, [cs[0], cs[1]]);
  }
  if (farol) {
    for (const [x, z, W, ang] of [[-8, -13, 16, 0], [-8, 14, 13, 0]]) { const c = new Vox(seed + 40 + z), y = bloco(c, { W, D: 8, floors: [{ h: 4.6, sill: 0.8, w: 1.3, wh: 2.5, step: 3, arch: true }], c: '#fbf6ea', trim: '#e0c48e', shutter: '#4f7a6a', cor: true, k: 0.5, seed: seed + W, lit: 0.3 }); telhado(c, 0, y, 0, W, 8, 2.8); cola(v, c, x, h, z, ang); }
    // torre: anéis de pedra pintados em faixas, varanda, lanterna acesa e cúpula
    const x = 2, z = 0; v.add(x, h, z, 8, 0.6, 8, st); for (const q of [0, 0.785]) v.add(x, h + 0.6, z, 6.6, 1.6, 6.6, cs[2], 0, 0, q);
    for (let k = 0; k < 24; k++) { const rr = 2.95 - k * 0.045, y = h + 2.2 + k * 0.92, dark = Math.floor(k / 4) % 2; for (let i = 0; i < 14; i++) { const a = ((i + (k % 2) * 0.5) / 14) * 6.2832; v.add(x + Math.cos(a) * (rr - 0.4), y, z + Math.sin(a) * (rr - 0.4), 0.9, 0.94, rr * 0.47, dark ? ['#23282c', '#2e3439'][i % 2] : ['#fbf8f0', '#efeade'][i % 2], 0, 0, -a); } }
    for (const e of [6, 12.5, 18]) v.add(x + 2.75 - e * 0.045, h + 2.2 + e, z, 0.4, 1.4, 0.8, G1); v.add(x + 3.3, h + 0.6, z, 0.4, 2.6, 1.5, '#5a3c28');
    const y = h + 24.3; for (const q of [0, 0.785]) { v.add(x, y, z, 5.6, 0.5, 5.6, '#2e3439', 0, 0, q); v.add(x, y - 0.5, z, 4.6, 0.5, 4.6, '#fbf8f0', 0, 0, q); } for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.2832; v.add(x + Math.cos(a) * 2.7, y + 0.5, z + Math.sin(a) * 2.7, 0.08, 1, 0.08, IRON); v.add(x + Math.cos(a) * 2.7, y + 1.45, z + Math.sin(a) * 2.7, 0.1, 0.1, 0.8, IRON, 0, 0, -a); }
    for (const q of [0, 0.785]) v.lit(x, y + 0.5, z, 2.5, 2.6, 2.5, '#ffe28a'); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832; v.add(x + Math.cos(a) * 1.6, y + 0.5, z + Math.sin(a) * 1.6, 0.16, 2.7, 0.16, IRON); } dome(v, x, y + 3.1, z, 2, 1.7, ['#b9503c', '#c65c46']); v.add(x, y + 4.7, z, 0.2, 1.8, 0.2, IRON);
  }
  return v;
}
export function casaIemanja() { // casa branca de barras azuis, telhado de telha, azulejo e varanda
  const v = new Vox(150), az = '#2f6fb8', c = '#fbfaf5'; v.add(2, 0, 0, 17, 0.5, 19, '#d8d2c2');
  const w = new Vox(151), y = bloco(w, { W: 13, D: 10, floors: [{ h: 5.2, n: 4, sill: 1, w: 1.5, wh: 2.7, arch: true, shutter: true }], c, trim: '#8fbce4', shutter: az, base: az, k: 0.6, seed: 8, lit: 0.6 }); telhado(w, 0, y, 0, 13, 10, 3.6);
  w.add(5.3, 0, 0, 0.3, 3.5, 2.2, az); w.add(5.4, 3.4, 0, 0.5, 0.4, 3, '#8fbce4'); for (let i = 0; i < 26; i++) w.add(5.24, 0.5, -6.2 + i * 0.5, 0.12, 0.44, 0.44, i % 2 ? '#8fbce4' : '#f4f8fb'); w.add(5.4, 4.2, 0, 0.3, 1, 5.4, az); cola(v, w, 0, 0.5, 0);
  for (let i = 0; i < 15; i++) if (Math.abs(i - 7) > 1) v.add(9.6, 0.5, -7 + i, 0.14, 1.1, 0.14, az); for (const e of [-1, 1]) v.add(9.6, 1.55, e * 4.5, 0.18, 0.14, 5.4, az);
  const fl = ['#ffffff', '#8fbce4', '#f2c84b', '#f0a8c0']; for (let i = 0; i < 46; i++) v.add(6.6 + v.r() * 1.8, 0.5, -5.6 + v.r() * 11.2, 0.36, 0.3 + v.r() * 0.4, 0.36, fl[i % 4], 0, 0, v.r());
  return v;
}

// ---------- Lagoa ----------
export function estadioRemo() { // arquibancada de frente para a raia (-x); para a ciclovia, a fachada de arcos com torres
  const v = new Vox(160), c = '#f6f1e4', trim = '#fffdf4', az = '#2f5d8a';
  const y = bloco(v, { W: 92, D: 7, x: 6, floors: [{ h: 5.6, sill: 0.3, w: 3, wh: 4.2, step: 5, arch: true }, { h: 4.4, sill: 0.9, w: 2.2, wh: 2.5, step: 5, balcony: 4 }], c, trim, base: '#c9bfa8', k: 0.9, seed: 12, lit: 0.55 });
  v.add(9.72, 5.05, 0, 0.3, 0.5, 92, az); for (const e of [-1, 1]) { const t = bloco(v, { x: 6.5, z: e * 49.5, W: 9, D: 9, back: true, floors: [{ h: 5.6, n: 1, sill: 0.3, w: 3, wh: 4.2, arch: true }, { h: 4.4, n: 2, sill: 0.9, w: 1.5, wh: 2.5 }, { h: 4.4, n: 2, sill: 0.9, w: 1.5, wh: 2.6, arch: true }], c, trim, k: 0.9, seed: 14 + e, lit: 0.55 }); telhado(v, 6.5, t, e * 49.5, 9, 9, 4); v.add(6.5, t + 4, e * 49.5, 0.16, 4, 0.16, IRON); v.add(6.5, t + 6.4, e * 49.5 + 1.2, 0.06, 1.4, 2.2, e > 0 ? '#d8583e' : az); }
  // cobertura em balanço com nervuras e degraus coloridos
  v.add(-3, y + 1.4, 0, 22, 0.45, 90, trim); for (let i = 0; i <= 15; i++) { v.add(-2, y + 0.7, -44 + i * 5.87, 18, 0.7, 0.4, '#d8d2c4'); v.add(4, y - 0.4, -44 + i * 5.87, 0.4, 1.8, 0.4, IRON); v.lit(9.9, 4.2, -44 + i * 5.87 + 2.9, 0.3, 0.5, 0.3, '#ffdf9a'); }
  const s = ['#2f5d8a', '#f2c84b', '#e2583e', '#5f9a5a']; for (let k = 0; k < 9; k++) { v.add(-13 + k * 1.8, 0, 0, 1.8, 1 + k * 0.85, 88, k % 2 ? '#e6dfcf' : '#f2ecdd'); for (let j = 0; j < 44; j++) v.add(-13 + k * 1.8, 1 + k * 0.85, -43 + j * 2, 0.7, 0.4, 1.4, s[Math.floor(j / 11)], 0.05); }
  for (let i = 0; i < 16; i++) bush(v, 12, 0, -44 + i * 5.9, 0.8, 12); return v;
}

// ---------- Serra ----------
const ARENITO = ['#a58a72', '#b98a62', '#94786a', '#c29a70', '#8a7c74', '#ad7a5a'];
// Paredão de arenito em camadas, com degraus, fendas e mato nas saliências
export function rochedos(cores = ARENITO) {
  return [201, 202, 203, 204, 205].map((seed, q) => {
    const v = new Vox(seed), W = 14, H = [24, 32, 19, 38, 28][q]; let y = -1, x = 0, k = Math.floor(v.r() * 6); const far = new Vox(seed + 50);
    while (y < H) {
      const h = 1.5 + v.r() * 2.3, c = cores[k++ % 6]; let z = -W / 2;
      while (z < W / 2 - 0.4) { const w = Math.min(W / 2 - z, 2 + v.r() * 3.2), dx = (v.r() - 0.5) * 1.5; v.add(x - 4 + dx, y, z + w / 2, 8, h + 0.05, w + 0.06, c, 0.07); if (v.r() < 0.28) v.add(x + dx + 0.05, y + h * 0.2, z + w / 2, 0.5, h * 0.45, w * 0.55, cores[(k + 2) % 6], 0.05); z += w; }
      far.add(x - 4, y, 0, 8, h + 0.05, W, c); y += h; const st = v.r() < 0.35 ? 1.6 + v.r() * 1.6 : 0.25;
      if (st > 1) for (let i = 0; i < 4; i++) bush(v, x - st * 0.4, y - 0.1, -W / 2 + 1.6 + v.r() * (W - 3), 0.8, 9); x -= st;
    }
    for (let i = 0; i < 7; i++) bush(v, x - 0.8 - v.r() * 3, y - 0.2, -W / 2 + 1 + i * 2, 1.2, 14); far.add(x - 3.4, y, 0, 6, 1.6, W, '#5f8a42'); for (let i = 0; i < 4; i++) v.add(0.6 + v.r() * 1.4, -0.2, -5 + i * 3.4, 1.2 + v.r(), 0.8 + v.r() * 0.8, 1.4 + v.r(), cores[i], 0.05, 0, v.r());
    v.far = far; v.w = W; v.d = 8; return v;
  });
}
export function cascata() { // véus de água em degraus, com espuma em cada queda e pedras molhadas
  const v = new Vox(207), A = ['#ffffff', '#d5eef2', '#b4dfe8', '#eaf7f8', '#94cbd8'], P = ['#6f6a68', '#7d7672', '#5f5c5e']; let x = 0, y = 0;
  for (const [h, w] of [[9, 7], [11, 5.4], [8, 4.4], [12, 3.4]]) {
    v.add(x - 3, y, 0, 5, h, 14, P[2]); for (let i = 0; i < 9; i++) v.add(x - 1, y + v.r() * (h - 2), (i % 2 ? 1 : -1) * (w / 2 + 0.8 + v.r() * 3.4), 2.2, 1.4 + v.r() * 2, 1.8 + v.r() * 1.6, P[i % 3], 0.05);
    for (let z = -w / 2; z < w / 2; z += 0.5) { let q = 0; const o = v.r() * 0.35; while (q < h) { const s = Math.min(h - q, 0.8 + v.r() * 2.2); v.add(x + o, y + q, z + 0.25, 0.5, s, 0.5, A[Math.floor(v.r() * 5)]); q += s; } }
    for (let i = 0; i < 16; i++) v.add(x + 0.4 + v.r() * 1.2, y - 0.1, (v.r() - 0.5) * (w + 1.6), 0.7, 0.4 + v.r() * 0.7, 0.8, '#ffffff', 0, 0, v.r());
    for (const e of [-1, 1]) bush(v, x - 0.2, y + h - 0.3, e * (w / 2 + 2.2), 1.2, 20);
    y += h; x -= 1.9;
  }
  return v;
}
export function portalSerra(nome) { // duas torrinhas de pedra com telhado e a viga de madeira com o nome. A estrada passa em z
  const v = new Vox(170), P = ['#a39a88', '#b2a996', '#948b7a', '#bdb4a0'], M = '#7a5236';
  for (const e of [-1, 1]) { const x = e * 7.6; for (let k = 0; k < 9; k++) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) v.add(x + (i - 0.5) * 1.5, k * 0.7, (j - 0.5) * 1.5, 1.48, 0.7, 1.48, P[(k + i * 2 + j + (e > 0 ? 1 : 0)) % 4], 0.05); v.add(x, 6.3, 0, 3.6, 0.4, 3.6, M); for (const a of [-1, 1]) for (const b of [-1, 1]) v.add(x + a * 1.2, 6.7, b * 1.2, 0.3, 1.7, 0.3, M); v.lit(x, 6.9, 0, 1, 1, 1, '#ffd890'); telhado(v, x, 8.4, 0, 3.4, 3.4, 2.4); for (let i = 0; i < 3; i++) bush(v, x + e * 2.4, 0, -2 + i * 2, 0.9, 16); }
  for (const z of [-0.8, 0.8]) v.add(0, 6.7, z, 12.4, 0.6, 0.5, M); v.add(0, 7.3, 0, 12.6, 0.3, 2.4, '#8a6040'); telhado(v, 0, 7.6, 0, 2.6, 11.6, 1.7);
  const g = pronto(v); for (const e of [-1, 1]) { const p = placa(nome, 9, 1.1); p.rotation.y = e > 0 ? 0 : Math.PI; p.position.set(0, 6.15, e * 1.12); g.add(p); } return g;
}
export function recanto(cor, nome, seed = 180) { // casa de parada, quiosque com churrasqueira, mesas e a placa
  const g = new THREE.Group(), v = chale({ W: 13, D: 8, c: cor, seed }), w = new Vox(seed + 1), M = '#8a6040';
  for (const [x, z] of [[8, -14], [12, -14], [8, 13], [12, 17]]) { w.add(x, 0.75, z, 1.1, 0.14, 2.6, '#a8744a'); for (const e of [-1, 1]) { w.add(x + e * 1, 0.42, z, 0.44, 0.12, 2.6, '#b5814f'); w.add(x + e * 0.5, 0, z, 0.16, 0.75, 1.6, M); } }
  for (const a of [-1, 1]) for (const b of [-1, 1]) w.add(1 + a * 2.6, 0, 16 + b * 2.6, 0.36, 3, 0.36, M); telhado(w, 1, 3, 16, 5.4, 5.4, 2.6); w.add(0, 0, 16, 1.6, 1.1, 2.6, '#a2543c'); w.add(-0.4, 1.1, 16, 0.8, 3.6, 0.8, '#b0654a'); w.lit(0.75, 0.5, 16, 0.12, 0.4, 1.4, '#ff9a4a');
  for (let i = 0; i < 12; i++) bush(w, 14.4, 0, -20 + i * 3.5, 0.6, 12); g.add(pronto(v), pronto(w)); const p = placa(nome, 6, 0.8); p.position.set(10.75, 2.4, 0); w.add(0, 0, 0, 0, 0, 0, M); g.add(p);
  const post = new Vox(3); for (const e of [-1, 1]) post.add(10.6, 0, e * 3.1, 0.24, 3, 0.24, M); post.add(10.6, 1.9, 0, 0.2, 1, 6.3, M); g.add(pronto(post)); return g;
}

// ---------- Marginal Pinheiros ----------
export function jockey() { // tribunas do Jockey: arcadas claras, terraços e a torre do relógio
  const v = new Vox(190), c = '#f2e8d2', trim = '#fffaf0', fl = (n) => [{ h: 5.4, sill: 0.3, w: 2.8, wh: 4, step: 4.6, arch: true }, ...Array.from({ length: n }, () => ({ h: 4.2, sill: 0.8, w: 1.9, wh: 2.6, step: 4.6, balcony: 2 }))];
  for (const e of [-1, 0, 1]) { const y = bloco(v, { W: 40, D: 18, z: e * 44, x: e ? 0 : 2, floors: fl(e ? 2 : 3), c, trim, k: 1, seed: 20 + e, lit: 0.7 }); balust(v, y, 39, trim, e ? 8.6 : 10.6, e * 44); if (e) { v.add(1, y + 3.4, e * 44, 20, 0.5, 42, trim); for (let i = 0; i < 7; i++) v.add(8, y, e * 44 - 18 + i * 6, 0.3, 3.4, 0.3, IRON); } }
  const y = bloco(v, { x: 6, y: 18, W: 8, D: 8, back: true, floors: [{ h: 6, n: 1, sill: 1, w: 2, wh: 3.4, arch: true }, { h: 6, n: 1, sill: 5.6, w: 0.4, wh: 0.2 }], c, trim, k: 0.9, seed: 4, lit: 1 }); relogio(v, 10.2, 27, 0, 1.9, trim); telhado(v, 6, y, 0, 8, 8, 6, COBRE); v.add(6, y + 6, 0, 0.2, 3, 0.2, IRON); return v;
}
export function usina() { // casa de máquinas de tijolo com janelões em arco, torre e comportas
  const v = new Vox(195), c = '#b5694c', trim = '#ecdcc0';
  const y = bloco(v, { W: 46, D: 24, floors: [{ h: 11, sill: 1.6, w: 3.2, wh: 7.6, step: 5.6, arch: true }, { h: 4, sill: 1, w: 1.4, wh: 1.8, step: 2.8 }], c, trim, base: '#8f7f70', k: 1.2, seed: 6, lit: 0.8, pil: 0.7 }); telhado(v, 0, y, 0, 46, 24, 5.4, ['#7a4a3a', '#8a5644', '#6c4234']);
  const t = bloco(v, { x: 4, z: 28, W: 9, D: 9, back: true, floors: [{ h: 9, n: 1, sill: 2, w: 2, wh: 5, arch: true }, { h: 7, n: 2, sill: 1, w: 1.4, wh: 4 }, { h: 6, n: 2, sill: 1, w: 1.6, wh: 3.8, arch: true }], c, trim, base: '#8f7f70', k: 1, seed: 7, lit: 0.7 }); telhado(v, 4, t, 28, 9, 9, 3.4, COBRE);
  for (let i = 0; i < 4; i++) { v.add(14, 0, -18 + i * 9, 3, 6, 1.4, '#c9c3b6'); v.add(14, 5, -13.5 + i * 9, 1, 1, 8, '#c9c3b6'); v.add(14, 1, -13.5 + i * 9, 0.4, 4, 7, '#4a6a7a'); } return v;
}
export function estacaoVL() { // plataforma, bancos, pilares, cobertura e guarda-corpo de vidro
  const v = new Vox(198), B = '#2f6a8a'; for (let i = 0; i < 30; i++) { v.add(0, 0, -29 + i * 2, 3, 0.95, 1.94, i % 2 ? '#c9c2b2' : '#bdb6a6'); v.add(1.4, 0.95, -29 + i * 2, 0.3, 0.06, 1.94, '#f2c84b'); }
  for (let z = -27; z <= 27; z += 6) { v.add(-0.8, 0.95, z, 0.34, 3.6, 0.34, '#e8ecee'); v.add(0, 4.4, z, 4.4, 0.24, 0.24, '#e8ecee'); v.lit(0.6, 4.32, z + 3, 0.3, 0.1, 2.6, '#fff0c8'); } for (let i = 0; i < 31; i++) v.add(0, 4.62 + (i % 2) * 0.05, -30 + i * 2, 4.8, 0.2, 2, i % 2 ? B : '#3a7a9a'); v.add(2.4, 4.4, 0, 0.12, 0.6, 62, '#f2c84b');
  for (let z = -24; z <= 24; z += 12) { for (let j = 0; j < 4; j++) { v.add(-0.4, 1.35, z + j * 0.7, 0.6, 0.1, 0.56, B); v.add(-0.7, 1.45, z + j * 0.7, 0.1, 0.6, 0.56, B); } v.add(-0.4, 0.95, z + 1, 0.12, 0.4, 2.2, IRON); }
  for (let i = 0; i < 20; i++) { v.add(-1.5, 0.95, -28.5 + i * 3, 0.1, 1.5, 0.1, IRON); v.add(-1.5, 1.1, -27 + i * 3, 0.06, 1.2, 2.7, '#8fb0bc'); }
  return v;
}

// ---------- Aterro ----------
export function pracinhas() { // Monumento aos Pracinhas: escadaria, dois pilares altos com a concha no topo e a pira
  const v = new Vox(210), c = ['#e2dccd', '#d8d1c0', '#ebe6d9']; for (let k = 0; k < 6; k++) v.add(6 - k * 1.2, 0, 0, 26 - k * 2.4, 0.42 * (k + 1), 40 - k * 1.2, c[k % 3]); v.add(-4, 2.5, 0, 26, 0.3, 30, '#cfc7b4');
  for (const e of [-1, 1]) for (let k = 0; k < 20; k++) v.add(0, 2.8 + k * 1.5, e * 3.3, 3 - k * 0.02, 1.48, 1.5, c[k % 3], 0.02); for (let k = 0; k < 5; k++) v.add(0, 32.8 + k * 0.5, 0, 5 + k * 1.4, 0.52, 9.4 + k * 1.1, c[k % 3]);
  v.add(4, 2.8, 0, 2.4, 1, 2.4, '#8f887a'); v.add(4, 3.8, 0, 1.6, 0.4, 1.6, IRON); v.lit(4, 4.2, 0, 0.9, 0.9, 0.9, '#ffb04a'); v.lit(4, 5, 0, 0.5, 0.8, 0.5, '#ffd27a'); for (const e of [-1, 1]) { v.add(4, 2.8, e * 12, 0.16, 11, 0.16, '#e8e8e8'); v.add(4, 11.6, e * 12 + 1.4, 0.06, 1.9, 2.8, e > 0 ? '#3f8a5a' : '#f4efe2'); for (let i = 0; i < 5; i++) bush(v, 12, 0, e * (16 + (i % 2)) - i * e, 1, 10); } return v;
}
export function mamRio() { // MAM: bloco de vidro suspenso por pórticos de concreto em V, térreo livre, terraço e jardim
  const v = new Vox(212), c = '#cbc6b9', d = '#b3ad9f', W = 120; for (let i = 0; i <= 14; i++) { const z = -W / 2 + (i * W) / 14; for (const e of [-1, 1]) { for (let k = 0; k < 9; k++) { v.add(e * (8.4 + k * 0.62), k * 1.62, z, 1.5, 1.64, 1.2, k % 2 ? c : d); if (k < 4) v.add(e * (8.2 - k * 0.7), k * 1.4, z, 1, 1.42, 1, c); } } v.add(0, 14.4, z, 29, 1.3, 1.3, c); }
  v.add(0, 5.4, 0, 22, 0.7, W + 2, c); v.add(0, 12.6, 0, 23, 0.8, W + 2, c); v.add(0, 6.1, 0, 19, 6.5, W, G1); for (const e of [-1, 1]) for (let i = 0; i < 60; i++) { v.add(e * 9.6, 6.1, -W / 2 + 1 + i * 2, 0.3, 6.5, 0.22, '#e6e2d6'); if (i % 3 === 0) (v.r() < 0.5 ? v.lit : v.add).call(v, e * 9.52, 6.5, -W / 2 + 2 + i * 2, 0.2, 5.6, 1.7, '#e8c890'); } for (const e of [-1, 1]) v.add(e * 9.7, 9.2, 0, 0.3, 0.3, W, '#e6e2d6');
  v.add(0, 0, -30, 12, 5.4, 30, G2); for (let i = 0; i < 16; i++) v.add(6.05, 0, -44 + i * 1.9, 0.2, 5.4, 0.2, '#e6e2d6'); for (let i = 0; i < 18; i++) bush(v, 19, 0, -54 + i * 6.3, 1.3, 16); return v;
}
export { bloco, fachada, cola, telhado, frontao, cruz, coluna, pronto, tree, casa, win, cornice };
