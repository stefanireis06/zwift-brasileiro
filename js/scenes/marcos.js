import * as THREE from '../../vendor/three.min.js';
import { Vox, wall, win, cornice, balust, dome, statue, bush, tree } from './vox.js';
// Peças para montar marcos no mesmo capricho da rua: blocos com quatro fachadas, torres, telhados, frontões.
// Tudo entra num Vox só, então cada marco custa um ou dois desenhos.
const IRON = '#2c3436', G1 = '#46626e', G2 = '#5d7f8a';

// Cola outro Vox neste, girado e deslocado
export function cola(v, o, x = 0, y = 0, z = 0, ang = 0) {
  const c = Math.cos(ang), s = Math.sin(ang);
  for (const b of o.b) v.b.push([x + b[0] * c + b[2] * s, y + b[1], z - b[0] * s + b[2] * c, b[3], b[4], b[5], b[6], b[7], b[8], b[9] + ang, b[10]]);
  return v;
}
function winS(v, y, z, w, h, f, lit) {
  if (v.r() < lit) v.lit(-0.3, y, z, 0.1, h, w, '#ffcf7a'); else v.add(-0.3, y, z, 0.1, h, w, v.r() < 0.5 ? G1 : G2);
  v.add(0.05, y - 0.2, z, 0.4, 0.2, w + 0.3, f); v.add(-0.18, y, z, 0.12, h, 0.12, f);
}
// Uma fachada: andares [{ h, sill, w, wh, arch, step, balcony, simple }], de baixo para cima
export function fachada(W, floors, o) {
  const { c, trim = '#f3e8d0', seed = 1, lit = 0.15, base = null, friso = true, pil = 0, shutter, frame } = o;
  const v = new Vox(seed), n0 = Math.max(1, Math.floor((W - 1.4) / (floors[0].step || 3.2)));
  let y = 0;
  floors.forEach((f, i) => {
    const n = f.n || (f.step ? Math.max(1, Math.floor((W - 1.4) / f.step)) : n0), s = (W - 1.4) / n, sill = f.sill ?? 0.9, w = f.w || 1.3, wh = f.wh || f.h - sill - 1;
    wall(v, -W / 2, W / 2, y, sill, i ? c : base || c); wall(v, -W / 2, W / 2, y + sill + wh, f.h - sill - wh, c);
    let p = -W / 2;
    for (let k = 0; k < n; k++) {
      const z = -W / 2 + 0.7 + (k + 0.5) * s;
      wall(v, p, z - w / 2, y + sill, wh, c); p = z + w / 2;
      if (f.simple) winS(v, y + sill, z, w, wh, trim, lit);
      else win(v, y + sill, z, w, wh, { frame: frame || trim, wall: c, arch: f.arch, hood: f.hood, balcony: f.balcony && k % f.balcony === 0, shutter: f.shutter ? shutter : null, plant: f.plant || 0, lit });
      if (pil && k) for (let yy = 0; yy < f.h - 0.05; yy += 1.1) v.add(0.1, y + yy, z - s / 2, 0.36, 1.06, pil, trim);
    }
    wall(v, p, W / 2, y + sill, wh, c);
    y += f.h;
    if (friso && i < floors.length - 1) { v.add(0.14, y - 0.2, 0, 0.55, 0.32, W + 0.3, trim); v.add(0.2, y + 0.1, 0, 0.7, 0.12, W + 0.4, trim); }
  });
  // cunhais e soco
  for (const e of [-1, 1]) for (let yy = 0, k = 0; yy < y - 0.3; yy += 0.95, k++) v.add(0.1, yy, e * (W / 2 - 0.35), 0.4, 0.88, k % 2 ? 0.7 : 0.95, trim);
  v.add(0.1, 0, 0, 0.45, 0.75, W + 0.1, base || '#a89c8a');
  v.H = y;
  return v;
}
// Bloco com quatro fachadas. W ao longo da rua (z), D para o fundo (x). Devolve a altura do topo.
export function bloco(v, { x = 0, y = 0, z = 0, W, D, floors, back = false, cor = true, k = 0.8, sideFloors, ...o }) {
  const sf = sideFloors || floors, H = floors.reduce((a, f) => a + f.h, 0);
  const put = (w, fl, dx, dz, a, sd) => { const f = fachada(w, fl, { ...o, seed: (o.seed || 1) + sd }); if (cor) cornice(f, H, w, o.trim, k); cola(v, f, x + dx, y, z + dz, a); };
  put(W, floors, D / 2, 0, 0, 0);
  put(D, sf, 0, -W / 2, Math.PI / 2, 1); put(D, sf, 0, W / 2, -Math.PI / 2, 2);
  if (back) put(W, sf, -D / 2, 0, Math.PI, 3); else v.add(x - D / 2 + 0.2, y, z, 0.4, H, W, o.c);
  v.add(x, y, z, D - 1, H + (cor ? 1.05 * k : 0), W - 1, o.c);
  return y + H + (cor ? 1.05 * k : 0);
}
const TELHA = ['#c0603c', '#cc6f45', '#b25438', '#d47e50'], ARDOSIA = ['#5a6472', '#66707e', '#4e5866'];
export const COBRE = ['#6f9a86', '#7dab94', '#5d8876'];
// Telhado de quatro águas (w ao longo de z, d no x) ou pirâmide quando w = d
export function telhado(v, x, y, z, w, d, h, cs = TELHA, beiral = 0.8) {
  const n = Math.max(4, Math.round(h / 0.42)), m = Math.min(w, d) / 2 + beiral;
  for (let k = 0; k < n; k++) {
    const t = (k / n) * m, a = w + 2 * beiral - 2 * t, b = d + 2 * beiral - 2 * t, yy = y + (k * h) / n, hh = h / n + 0.04;
    const na = Math.max(1, Math.round(a / 0.95)), nb = Math.max(1, Math.round(b / 0.95));
    for (const e of [-1, 1]) {
      for (let i = 0; i < na; i++) v.add(x + e * (b / 2 - 0.35), yy, z - a / 2 + ((i + 0.5) * a) / na, 0.8, hh, (a / na) * (i % 2 ? 1 : 0.86), cs[(i * 5 + k * 3) % cs.length], 0.03);
      for (let i = 0; i < nb; i++) v.add(x - b / 2 + ((i + 0.5) * b) / nb, yy, z + e * (a / 2 - 0.35), (b / nb) * (i % 2 ? 1 : 0.86), hh, 0.8, cs[(i * 5 + k * 3) % cs.length], 0.03);
    }
    if (k % 3 === 2) v.add(x, yy, z, Math.max(0.3, b - 1), 0.2, Math.max(0.3, a - 1), cs[0]);
  }
  v.add(x, y - 0.12, z, d + 2 * beiral + 0.1, 0.2, w + 2 * beiral + 0.1, '#e9dcc4');
}
// Frontão triangular em degraus, na fachada (x = plano da frente)
export function frontao(v, x, y, z, w, h, c, trim, medal) {
  const n = Math.max(4, Math.round(h / 0.45));
  for (let k = 0; k < n; k++) { const ww = w * (1 - k / n); v.add(x - 0.1, y + (k * h) / n, z, 0.8, h / n + 0.02, ww, c); for (const e of [-1, 1]) v.add(x + 0.2, y + (k * h) / n, z + e * (ww / 2), 0.9, h / n + 0.12, w / n / 2 + 0.55, trim); }
  if (medal) { v.add(x + 0.34, y + h * 0.2, z, 0.2, h * 0.36, h * 0.36, medal); v.add(x + 0.4, y + h * 0.28, z, 0.2, h * 0.2, h * 0.2, trim); }
}
export function cruz(v, x, y, z, h, c = IRON) { v.add(x, y, z, 0.22, h, 0.22, c); v.add(x, y + h * 0.62, z, 0.22, 0.22, h * 0.55, c); }
// Relógio na fachada
export function relogio(v, x, y, z, r, trim = '#efe6d4') {
  for (let k = 0; k < 9; k++) { const t = (k + 0.5) / 9 * 2 - 1, w = 2 * Math.sqrt(1 - t * t); v.add(x, y + t * r - r / 9, z, 0.3, r / 4.4, w * r + 0.5, trim); v.lit(x + 0.12, y + t * r * 0.82 - r * 0.09, z, 0.14, r * 0.185, w * r * 0.82, '#fff3d6'); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; v.add(x + 0.22, y + Math.cos(a) * r * 0.66 - 0.1, z + Math.sin(a) * r * 0.66, 0.08, 0.2, 0.2, IRON); }
  v.add(x + 0.26, y - 0.1, z, 0.1, r * 0.62, 0.16, IRON); v.add(x + 0.26, y - 0.08, z - r * 0.2, 0.1, 0.16, r * 0.45, IRON);
}
// Agulha gótica de cobre em degraus, com nervuras e pontas
export function agulha(v, x, y, z, r, h, cs = COBRE) {
  const n = Math.round(h / 0.7);
  for (let k = 0; k < n; k++) { const q = r * (1 - k / n) + 0.12; v.add(x, y + (k * h) / n, z, q * 2, h / n + 0.04, q * 1.2, cs[k % 3], 0.03); v.add(x, y + (k * h) / n, z, q * 1.2, h / n + 0.04, q * 2, cs[(k + 1) % 3], 0.03); v.add(x, y + (k * h) / n, z, q * 1.72, h / n + 0.04, q * 1.72, cs[k % 3], 0.03); if (k % 4 === 1 && q > 0.7) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) v.add(x + a * q, y + (k * h) / n, z + b * q, 0.34, 0.5, 0.34, cs[1]); }
  cruz(v, x, y + h - 0.2, z, 2.6);
}
export function pinaculo(v, x, y, z, s, h, c, cs = COBRE) { v.add(x, y, z, s, h * 0.45, s, c); v.add(x, y + h * 0.45, z, s * 1.3, 0.2, s * 1.3, c); for (let k = 0; k < 5; k++) v.add(x, y + h * 0.45 + 0.2 + (k * h) / 9.5, z, s * (1 - k / 5.6), h / 9.5 + 0.03, s * (1 - k / 5.6), cs[k % cs.length]); }
// Rosácea: anel de pedra, pétalas de vitral e miolo
export function rosacea(v, x, y, z, r, c) {
  const V = ['#e0a050', '#7fb0c8', '#d0684a', '#8ac0a0'];
  for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.283; v.add(x + 0.1, y + Math.sin(a) * r - 0.4, z + Math.cos(a) * r, 0.8, 0.8, 0.8, c, 0.02); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; for (const q of [0.36, 0.58, 0.78]) v.lit(x - 0.05, y + Math.sin(a) * r * q - 0.4 * q, z + Math.cos(a) * r * q, 0.2, 0.9 * q + 0.2, 0.9 * q + 0.2, V[(i + Math.round(q * 9)) % 4]); }
  v.add(x - 0.2, y - r, z, 0.2, r * 2, r * 2, '#3a4048'); v.add(x + 0.1, y - 0.6, z, 0.5, 1.2, 1.2, c);
}
// Portal com arquivoltas ogivais
export function portal(v, x, y, z, w, h, c, trim) {
  for (let j = 0; j < 3; j++) {
    const ww = w + j * 0.9, xx = x + 0.15 + j * 0.32, col = j % 2 ? c : trim, spring = h * 0.52;
    for (const e of [-1, 1]) { v.add(xx, y, z + e * (ww / 2), 0.4, spring, 0.42, col); for (let k = 0; k < 8; k++) { const t = (k + 0.5) / 8; v.add(xx, y + spring + (t - 0.0625) * (h - spring + j * 0.4), z + e * (ww / 2) * Math.cos(t * 1.5), 0.4, (h - spring) / 8 + 0.12, 0.62, col); } }
  }
  v.add(x + 0.05, y, z, 0.2, h * 0.52, w, '#5a3c28'); v.add(x + 0.18, y, z, 0.1, h * 0.52, 0.12, IRON); for (let k = 0; k < 7; k++) v.lit(x + 0.05, y + h * 0.54 + k * h * 0.06, z, 0.16, h * 0.062, w * Math.cos(((k + 0.6) / 7) * 1.5), k % 2 ? '#d9a860' : '#c9785a');
}
// Janela alta ogival (vitral)
export function ogiva(v, x, y, z, w, h, c) {
  for (let k = 0; k < 5; k++) v.lit(x - 0.05, y + h * 0.7 + k * h * 0.06, z, 0.14, h * 0.062, w * Math.cos(((k + 0.5) / 5) * 1.45), '#8ab0c8');
  v.lit(x - 0.05, y, z, 0.14, h * 0.7, w, '#d0a868'); v.add(x + 0.08, y, z, 0.14, h * 0.9, 0.16, c);
  for (let k = 1; k < 4; k++) v.add(x + 0.06, y + k * h * 0.18, z, 0.12, 0.12, w, c);
  for (const e of [-1, 1]) { v.add(x + 0.16, y - 0.2, z + e * (w / 2 + 0.12), 0.5, h * 0.74, 0.34, c); for (let k = 0; k < 6; k++) v.add(x + 0.16, y + h * 0.7 + k * h * 0.056, z + e * (w / 2 + 0.1) * Math.cos(((k + 0.2) / 6) * 1.5), 0.5, h * 0.062, 0.42, c); }
  v.add(x + 0.2, y - 0.4, z, 0.7, 0.3, w + 0.9, c);
}
export function coluna(v, x, y, z, h, r, c, ouro) { v.add(x, y, z, r * 2.6, 0.5, r * 2.6, c); const n = Math.round(h / 1.1); for (let k = 0; k < n; k++) { v.add(x, y + 0.5 + (k * (h - 1.3)) / n, z, r * 2, (h - 1.3) / n + 0.02, r * 1.3, c, 0.015); v.add(x, y + 0.5 + (k * (h - 1.3)) / n, z, r * 1.3, (h - 1.3) / n + 0.02, r * 2, c, 0.015); } v.add(x, y + h - 0.8, z, r * 2.4, 0.5, r * 2.4, ouro || c); v.add(x, y + h - 0.3, z, r * 2.9, 0.3, r * 2.9, c); }
export const pronto = (v) => v.mesh(true);

// ================= Centro =================
export function se() {
  // Catedral da Sé: granito claro, fachada com duas torres de agulha, três portais, rosácea e cúpula ao fundo
  const v = new Vox(71), S = '#d3cbba', S2 = '#c0b7a5', T = '#e6dfcf', FX = 0;
  for (let i = 0; i < 6; i++) v.add(5 - i * 0.7, 0, 0, 12 - i * 1.4, 0.28 * (i + 1), 46 - i, '#cfc7b6', 0.02); // escadaria
  const Y = 1.7;
  v.add(-26, 0, 0, 50, 24, 30, S); v.add(-3, Y, 0, 5, 30, 16, S);
  // torres
  for (const e of [-1, 1]) {
    const z = e * 14, w = 11;
    v.add(-5, 0, z, w, 58, w, S);
    for (const a of [0, Math.PI / 2, -Math.PI / 2, Math.PI]) {
      const f = new Vox(5);
      for (const q of [-1, 1]) { for (let k = 0; k < 26; k++) f.add(0.4 - k * 0.012, k * 2.2, q * (w / 2 - 0.8), 1.3 - k * 0.025, 2.14, 1.7, k % 2 ? S : S2, 0.03); }
      for (const y of [14.5, 28.5, 42, 57]) { f.add(0.3, y, 0, 1.3, 0.5, w + 0.8, T); f.add(0.5, y + 0.5, 0, 1.6, 0.24, w + 1.2, T); }
      if (!a) portal(f, 0.1, Y, 0, 3.4, 9.5, S2, T); else ogiva(f, 0.1, 5, 0, 2.4, 7.5, T);
      for (const q of [-1.6, 1.6]) ogiva(f, 0.1, 17.5, q, 1.9, 8.8, T);
      ogiva(f, 0.1, 31, 0, 3.2, 9, T); for (const q of [-1.75, 0, 1.75]) ogiva(f, 0.1, 45, q, 1.1, 9.5, T);
      frontao(f, 0.4, 57.5, 0, 6.4, 5.6, S, T);
      cola(v, f, -5 + Math.cos(a) * (w / 2), 0, z - Math.sin(a) * (w / 2), a);
    }
    for (const p of [-1, 1]) for (const q of [-1, 1]) pinaculo(v, -5 + p * (w / 2 - 0.2), 57.8, z + q * (w / 2 - 0.2), 1.5, 9, S);
    agulha(v, -5, 58, z, 4.6, 31);
  }
  // corpo central: portal maior, galeria de arcos, rosácea e empena
  portal(v, FX, Y, 0, 5.4, 13, S2, T);
  v.add(FX, 16, 0, 1.2, 0.5, 17.4, T); for (let i = 0; i < 9; i++) ogiva(v, FX, 17, (i - 4) * 1.85, 0.9, 4.2, T); v.add(FX, 21.6, 0, 1.2, 0.5, 17.4, T);
  rosacea(v, FX - 0.2, 27.4, 0, 4.6, T); frontao(v, FX - 0.4, 32, 0, 17, 8, S, T, '#8ab0c8'); cruz(v, FX - 0.3, 39.8, 0, 3);
  // nave com contrafortes e telhado
  for (const e of [-1, 1]) {
    const f = new Vox(6); for (let i = 0; i < 6; i++) { const q = -20 + i * 8; f.add(0.8, 0, q - 4, 2.2, 19, 1.5, S2, 0.03); pinaculo(f, 0.8, 19, q - 4, 1.4, 6, S); ogiva(f, 0.1, 5, q, 2.6, 13, T); } f.add(0.4, 23.2, 0, 1.1, 0.8, 50, T);
    cola(v, f, -28, 0, e * 15, e > 0 ? -Math.PI / 2 : Math.PI / 2);
  }
  telhado(v, -29, 24, 0, 28, 44, 6, ARDOSIA, 0.3);
  // cúpula renascentista sobre o tambor
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; v.add(-36 + Math.cos(a) * 9, 27, Math.sin(a) * 9, 1.2, 9, 3.7, S, 0.02, 0, -a); v.lit(-36 + Math.cos(a) * 9.65, 29, Math.sin(a) * 9.65, 0.2, 5, 1.3, '#d0a868'); }
  for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * 6.283; v.add(-36 + Math.cos(a) * 9.6, 27, Math.sin(a) * 9.6, 0.8, 9.4, 0.7, T); }
  dome(v, -36, 36.4, 0, 9.6, 10, COBRE, '#4c7466'); v.add(-36, 46, 0, 2.6, 3.4, 2.6, T); dome(v, -36, 49.4, 0, 1.6, 2, COBRE); cruz(v, -36, 51, 0, 3);
  return pronto(v);
}
export function praca(w, d, tone = '#cdc4b4') { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: tone })); m.position.y = 0.012; return m; }

export function patio() {
  // Pátio do Colégio: casarão caiado com janelas de guilhotina, igreja com torre e telhado de barro,
  // e o monumento Glória Imortal na frente
  const v = new Vox(72), c = '#f6f1e6', trim = '#fffaf0', fr = '#7a5a44';
  const fl = [{ h: 5, sill: 1, w: 1.5, wh: 2.6, step: 3.4, hood: true }, { h: 4.6, sill: 0.8, w: 1.5, wh: 2.5, step: 3.4, hood: true, shutter: true }];
  const y = bloco(v, { z: -7, W: 36, D: 14, floors: fl, c, trim, frame: fr, shutter: '#4f6f5a', base: '#c9bda8', k: 0.7, seed: 3, lit: 0.25 }); telhado(v, 0, y, -7, 36, 14, 3.6);
  // igreja: porta alta, óculo e frontão; torre ao lado
  const y2 = bloco(v, { z: 16.5, W: 10.6, D: 16, floors: [{ h: 6, n: 1, sill: 0.2, w: 2.4, wh: 4.6, arch: true }, { h: 5.4, n: 3, sill: 0.9, w: 1.3, wh: 2.8, arch: true }], c, trim, frame: fr, base: '#c9bda8', k: 0.7, seed: 4 });
  frontao(v, 8, y2, 16.5, 10.6, 4.4, c, trim, '#c9a35a'); cruz(v, 8, y2 + 4.3, 16.5, 2.4); telhado(v, -0.6, y2, 16.5, 10.4, 14, 3.4, TELHA, 0.4);
  const y3 = bloco(v, { x: 3.6, z: 26, W: 8, D: 8, back: true, floors: [{ h: 6, n: 1, sill: 1.4, w: 1.3, wh: 2.8 }, { h: 5.4, n: 1, sill: 1, w: 1.3, wh: 2.6 }, { h: 6.2, n: 2, sill: 1, w: 1.5, wh: 3.6, arch: true }], c, trim, frame: fr, base: '#c9bda8', k: 0.8, seed: 6 });
  telhado(v, 3.6, y3, 26, 8, 8, 4.6, TELHA, 0.5); cruz(v, 3.6, y3 + 4.6, 26, 2.6);
  // monumento
  const X = 15, MZ = -17; for (let i = 0; i < 3; i++) v.add(X, i * 0.5, MZ, 7 - i * 1.6, 0.52, 7 - i * 1.6, '#cfc6b6'); v.add(X, 1.5, MZ, 2.6, 3, 2.6, '#c0b6a4'); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) statue(v, X + a * 2, 1.4, MZ + b * 2, '#7a6446'); coluna(v, X, 4.5, MZ, 15, 0.8, '#ddd4c4'); statue(v, X, 19.5, MZ, '#7a6446');
  return pronto(v);
}
export function saoBento() {
  // Mosteiro de São Bento: basílica de duas torres com relógio, arcos românicos e a ala do mosteiro ao lado
  const v = new Vox(73), c = '#d9bd94', c2 = '#c7a87e', trim = '#efe0c2';
  for (let i = 0; i < 4; i++) v.add(3 - i * 0.7, 0, 0, 6 - i * 1.2, 0.26 * (i + 1), 28 - i, '#cfc3ae');
  v.add(-18, 0, 0, 36, 21, 24, c); telhado(v, -20, 21, 0, 24, 32, 6, TELHA, 0.5);
  for (const e of [-1, 1]) {
    const T = [{ h: 9, n: 1, sill: 2.4, w: 1.6, wh: 4.4, arch: true }, { h: 8, n: 2, sill: 1.6, w: 1.4, wh: 4.4, arch: true }, { h: 8, n: 1, sill: 2, w: 0.9, wh: 3, simple: true }, { h: 9, n: 3, sill: 1.2, w: 1.4, wh: 5.6, arch: true }];
    const y = bloco(v, { x: -4.4, z: e * 11, W: 9.4, D: 9.4, back: true, floors: T, c, trim, base: '#a8987e', k: 1, seed: 7 + e });
    relogio(v, 0.5, 21.4, e * 11, 2.7); telhado(v, -4.4, y, e * 11, 9.4, 9.4, 9, COBRE, 0.3); cruz(v, -4.4, y + 9, e * 11, 3);
    for (const p of [-1, 1]) for (const q of [-1, 1]) pinaculo(v, -4.4 + p * 4.3, y, e * 11 + q * 4.3, 1.1, 4.6, trim);
  }
  // centro: três portas em arco, janelão, imagens e empena
  const f = fachada(12.8, [{ h: 8, n: 3, sill: 1, w: 2, wh: 5, arch: true }, { h: 8, n: 3, sill: 1, w: 1.7, wh: 5.4, arch: true }], { c, trim, lit: 0.8, seed: 9 }); cola(v, f, -0.6); v.add(-1, 16, 0, 1.6, 0.6, 13, trim); frontao(v, -0.7, 16.6, 0, 12.8, 7, c, trim); rosacea(v, -0.4, 19, 0, 1.7, trim); cruz(v, -0.7, 23.4, 0, 2.6); for (const q of [-2, 2]) statue(v, 0.4, 8.3, q * 1.05, '#7a6446');
  const y = bloco(v, { x: -8, z: -37, W: 40, D: 16, floors: [{ h: 5.4, sill: 1, w: 1.6, wh: 3.2, step: 3.6, arch: true }, { h: 4.6, w: 1.4, wh: 2.6, step: 3.6, hood: true }, { h: 4.6, w: 1.4, wh: 2.6, step: 3.6 }], c: c2, trim, base: '#a8987e', seed: 12 }); telhado(v, -8, y, -37, 40, 16, 4);
  return pronto(v);
}
export function luz() {
  // Estação da Luz (1901): tijolo e pedra clara, pavilhões, torre do relógio com cobertura de cobre e a gare atrás
  const v = new Vox(74), c = '#cf7650', trim = '#f3e8d2', o = { c, trim, base: '#d9ccb4', shutter: null };
  const fl = [{ h: 6.6, sill: 0.8, w: 1.9, wh: 4.2, step: 4, arch: true }, { h: 6, sill: 1, w: 1.6, wh: 3.4, step: 4, hood: true }];
  for (const e of [-1, 1]) {
    const y = bloco(v, { x: 0, z: e * 28, W: 36, D: 16, floors: fl, ...o, seed: 5 + e }); telhado(v, 0, y, e * 28, 36, 16, 3.6, ARDOSIA, 0.4);
    const y2 = bloco(v, { x: 1.4, z: e * 52, W: 13, D: 19, floors: [...fl, { h: 4.6, sill: 0.9, w: 1.4, wh: 2.6, step: 4, arch: true }], ...o, k: 1, seed: 9 + e }); telhado(v, 1.4, y2, e * 52, 13, 19, 6, ARDOSIA, 0.2); for (const p of [-1, 1]) pinaculo(v, 10.4, y2, e * 52 + p * 6, 1, 4.4, trim, [trim]);
  }
  const y = bloco(v, { x: 1.4, z: 0, W: 20, D: 19, floors: [{ h: 7.4, n: 3, sill: 0.2, w: 3.4, wh: 5.6, arch: true }, { h: 6.4, n: 5, sill: 1, w: 1.7, wh: 3.8, arch: true }], ...o, k: 1, seed: 21, lit: 0.7 }); frontao(v, 10.8, y, 0, 13, 4.6, c, trim, '#c9a35a'); telhado(v, 0, y, 0, 20, 17, 4.4, ARDOSIA, 0.2);
  v.add(12.6, 6.2, 0, 4.4, 0.24, 19, '#5f6a68'); for (let i = 0; i < 6; i++) v.add(14.4, 0, -8.6 + i * 3.44, 0.2, 6.2, 0.2, IRON);
  // torre
  const X = -1; v.add(X, 12, 0, 9, 8, 9, c);
  const t = bloco(v, { x: X, y: 18, z: 0, W: 9, D: 9, back: true, floors: [{ h: 9, n: 2, sill: 1.6, w: 1.3, wh: 5.4, arch: true }, { h: 9.6, n: 1, sill: 9, w: 0.4, wh: 0.2, simple: true }, { h: 7, n: 3, sill: 1, w: 1.4, wh: 4.4, arch: true }], ...o, k: 1.1, seed: 31 });
  for (let i = 0; i < 4; i++) { const f = new Vox(3); relogio(f, 0.4, 0, 0, 3.1); cola(v, f, X + Math.cos((i * Math.PI) / 2) * 4.5, 31.8, -Math.sin((i * Math.PI) / 2) * 4.5, (i * Math.PI) / 2); }
  for (const p of [-1, 1]) for (const q of [-1, 1]) pinaculo(v, X + p * 4.3, t, q * 4.3, 1.2, 5, trim); telhado(v, X, t, 0, 8.4, 8.4, 9.5, COBRE, 0.1); v.add(X, t + 9, 0, 0.24, 4, 0.24, IRON);
  // gare de ferro e vidro
  for (let i = 0; i < 26; i++) { const z = -55 + i * 4.4; for (let k = 0; k < 14; k++) { const a = ((k + 0.5) / 14) * Math.PI; v.add(-26 + Math.cos(a) * 16, 7 + Math.sin(a) * 11, z, 0.3, i % 2 ? 2.7 : 3, i % 2 ? 4.5 : 0.5, i % 2 ? (k % 3 ? '#a8bcc0' : '#94aab0') : '#5f6a68', 0, a + 0, 0); } }
  return pronto(v);
}
export function julioPrestes() {
  // Estação Júlio Prestes, onde fica a Sala São Paulo (1938): pedra clara, janelões em arco e a torre do relógio
  const v = new Vox(76), c = '#e6d3ad', trim = '#f4e8cc', o = { c, trim, base: '#cdbb98', shutter: null };
  const alto = [{ h: 5.4, sill: 0.4, w: 2.2, wh: 4, step: 5, arch: true }, { h: 11, sill: 1.2, w: 2.8, wh: 8.4, step: 5, arch: true }];
  for (const e of [-1, 1]) {
    const y = bloco(v, { x: 0, z: e * 27, W: 34, D: 26, floors: alto, ...o, k: 1, seed: 41 + e, lit: 0.7 }); telhado(v, 0, y, e * 27, 34, 26, 5, ARDOSIA, 0.3);
    for (const q of [-16, 0, 16]) pinaculo(v, 13, y, e * 27 + q, 1.1, 3.4, trim);
  }
  const y = bloco(v, { x: 2, z: 0, W: 20, D: 28, floors: [{ h: 6.4, n: 3, sill: 0.2, w: 3, wh: 5, arch: true }, { h: 13, n: 3, sill: 1, w: 3.2, wh: 10.4, arch: true }], ...o, k: 1.1, seed: 44, lit: 0.8 }); frontao(v, 16.2, y, 0, 15, 5, c, trim, '#c9a45a'); telhado(v, 0, y, 0, 20, 26, 5, ARDOSIA, 0.3);
  // torre do relógio, na ponta
  const Z = -51, t = bloco(v, { x: 2, z: Z, W: 13, D: 13, back: true, floors: [...alto, { h: 9, n: 2, sill: 1.4, w: 1.5, wh: 6, arch: true }, { h: 8, n: 1, sill: 7, w: 0.4, wh: 0.2, simple: true }, { h: 8, n: 3, sill: 1, w: 1.5, wh: 5.4, arch: true }], ...o, k: 1.1, seed: 47 });
  for (let i = 0; i < 4; i++) { const f = new Vox(5); relogio(f, 0.4, 0, 0, 3.3); cola(v, f, 2 + Math.cos((i * Math.PI) / 2) * 6.5, 29.4, Z - Math.sin((i * Math.PI) / 2) * 6.5, (i * Math.PI) / 2); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) pinaculo(v, 2 + a * 6, t, Z + b * 6, 1.3, 5, trim);
  telhado(v, 2, t, Z, 12, 12, 10, ARDOSIA, 0.1);
  return pronto(v);
}
export function pinacoteca() {
  // Pinacoteca: tijolo aparente sem reboco, pórtico de colunas no centro, pavilhões nas pontas, claraboias
  const v = new Vox(75), c = '#cd8460', trim = '#b9694a', st = '#e3cfb0', o = { c, trim, base: '#d2bfa2' };
  const fl = [{ h: 6, sill: 1, w: 1.9, wh: 3.4, step: 4.4, arch: true }, { h: 7, sill: 1.2, w: 1.9, wh: 4.4, step: 4.4, arch: true }];
  for (const e of [-1, 1]) {
    bloco(v, { x: -2, z: e * 17.5, W: 19, D: 40, floors: fl, ...o, k: 1, seed: 5 + e, pil: 0.8 });
    const y = bloco(v, { x: 0, z: e * 32, W: 13, D: 46, floors: fl, ...o, k: 1.2, seed: 8 + e, pil: 0.9 }); balust(v, y, 12, trim, 22.4, e * 32);
  }
  const y = bloco(v, { x: -1, z: 0, W: 18, D: 44, floors: [{ h: 6, n: 3, sill: 0.2, w: 2.8, wh: 4.6, arch: true }, { h: 7, n: 3, sill: 0.6, w: 2.4, wh: 5.2, arch: true }], ...o, k: 1, seed: 15, lit: 0.8 });
  v.add(22.4, 5.6, 0, 4, 0.7, 18, st); for (const q of [-7.6, -2.6, 2.6, 7.6]) { coluna(v, 23.2, 6.3, q, 7, 0.55, st); v.add(23.2, 0, q, 1.7, 5.6, 1.7, trim, 0.03); } v.add(22.6, 13.3, 0, 3.6, 1.1, 18.6, c); v.add(22.8, 14.4, 0, 4.2, 0.4, 19.4, trim); frontao(v, 23, y, 0, 18, 4.6, c, trim, st);
  for (let i = 0; i < 6; i++) v.add(27 - i * 0.5, 0, 0, 7 - i, 0.24 * (i + 1), 14, '#cbbda6');
  for (const [a, b] of [[-8, 0], [-10, 17], [-10, -17]]) { v.add(a, 14, b, 14, 1.4, 12, st); telhado(v, a, 15.4, b, 11.5, 13.5, 3, ['#b9d0d2', '#a6c2c6', '#c9dcdc'], 0.1); }
  for (const q of [-12, 12, -24, 24]) bush(v, 24.5, 0.2, q, 1.2, 26);
  return pronto(v);
}
export function martinelli() {
  // Edifício Martinelli (1929): base clara, corpo rosado com janelas ritmadas, coroamento recuado e o palacete no topo
  const v = new Vox(76), c = '#e0a48e', c2 = '#e9b8a4', trim = '#f6ead8', nf = (n, simple) => Array.from({ length: n }, (_, i) => ({ h: 3.4, sill: 0.8, w: 1.2, wh: 1.9, step: 3, simple: simple || (i > 3 && i !== n - 1), hood: i === 0, balcony: !simple && i === n - 1 ? 3 : 0, arch: !simple && i === n - 1 }));
  bloco(v, { W: 46, D: 28, floors: [{ h: 5.6, sill: 0.3, w: 3, wh: 4.2, step: 4.6, arch: true }], c: '#d9c8b4', trim, seed: 4, lit: 0.8, k: 0.8 });
  const a = bloco(v, { y: 6.4, W: 46, D: 28, floors: nf(9), c, trim, k: 1.2, seed: 5 }); balust(v, a, 45, trim, 13.6);
  const b = bloco(v, { y: a, W: 34, D: 21, floors: nf(9), c: c2, trim, k: 1.2, seed: 6, back: true }); balust(v, b, 33, trim, 10);
  const d = bloco(v, { y: b, W: 21, D: 15, floors: nf(5, true), c, trim, k: 1, seed: 7, back: true });
  const e = bloco(v, { y: d, W: 12, D: 9, floors: [{ h: 4, n: 3, w: 1.3, wh: 2.2, arch: true }], c: '#f0d8c4', trim, k: 0.6, seed: 8, back: true }); telhado(v, 0, e, 0, 12, 9, 3.6);
  return pronto(v);
}
export function farol() {
  // Farol Santander (antigo Altino Arantes, 1947): volumes recuados, nervuras verticais, mastro no alto
  const v = new Vox(77), c = '#e6d6b2', trim = '#f4ead0'; let y = 0;
  for (const [W, n, k] of [[38, 17, 1.2], [30, 11, 1], [22, 7, 0.9], [14, 3, 0.7], [8, 2, 0.5]]) {
    const floors = Array.from({ length: n }, (_, i) => (y || i ? { h: 3.5, sill: 0.8, w: 1.2, wh: 2.1, step: 2.7, simple: true } : { h: 6.5, sill: 0.4, w: 2.6, wh: 5, step: 5.4, arch: true }));
    y = bloco(v, { y, W, D: W, floors, c, trim, k, seed: n, back: true, friso: false, pil: 0.5, lit: 0.18 });
    for (const p of [-1, 1]) for (const q of [-1, 1]) v.add(p * (W / 2 - 1), y - 1, q * (W / 2 - 1), 2, 2.8, 2, trim);
  }
  for (let i = 0; i < 9; i++) v.add(0, y + i * 2.6, 0, 1.3 - i * 0.1, 2.62, 1.3 - i * 0.1, i % 2 ? '#f6f1e6' : '#d0503e'); v.lit(0, y + 23.4, 0, 0.8, 0.8, 0.8, '#ffb09a');
  return pronto(v);
}
export function barBrahma(sign) {
  // Bar Brahma (1948), esquina da Ipiranga com a São João: sobrado de esquina, toldos vermelhos e mesas na calçada
  const v = new Vox(78), c = '#f0dfba', trim = '#fbf3e0';
  const y = bloco(v, { W: 24, D: 16, floors: [{ h: 5, n: 5, sill: 0.4, w: 3.4, wh: 3.2 }, { h: 4.2, n: 7, sill: 0.6, w: 1.5, wh: 2.6, balcony: 2, plant: 0.5 }, { h: 4, n: 7, sill: 0.8, w: 1.4, wh: 2.2, shutter: true }], c, trim, shutter: '#8a3a2e', lit: 0.7, seed: 6, k: 1 }); balust(v, y, 23, trim, 8);
  for (let q = 0; q < 5; q++) for (let i = 0; i < 7; i++) v.add(9.2, 3.5, -9.1 + q * 4.5 + (i - 3) * 0.5, 1.9, 0.1, 0.5, i % 2 ? '#f6ead6' : '#c23a30', 0, -0.4);
  for (let i = 0; i < 6; i++) { const z = -9 + i * 3.6; v.add(12, 0.72, z, 0.9, 0.08, 0.9, '#f6f0e2'); v.add(12, 0, z, 0.1, 0.72, 0.1, IRON); v.add(12, 0.8, z, 0.16, 0.34, 0.16, '#e8b84a'); for (const e of [-1, 1]) { v.add(12, 0.42, z + e * 0.85, 0.5, 0.08, 0.5, '#a8683c'); v.add(12, 0.5, z + e * 1.07, 0.5, 0.5, 0.07, '#a8683c'); } }
  const g = pronto(v); sign.position.set(8.75, 5.5, 0); sign.rotation.y = Math.PI / 2; g.add(sign); v.add(8.4, 4.6, 0, 0.3, 1.9, 9.4, '#8a2620'); return g;
}
export function direito() {
  // Faculdade de Direito do Largo São Francisco: fachada neocolonial com pórtico de arcos e a igreja ao lado
  const v = new Vox(79), c = '#f3ead6', trim = '#d9c39c';
  const fl = [{ h: 6.4, sill: 0.4, w: 2.6, wh: 4.8, step: 4.6, arch: true }, { h: 5.4, sill: 0.9, w: 1.6, wh: 3.2, step: 4.6, hood: true, balcony: 3 }, { h: 4.6, w: 1.5, wh: 2.4, step: 4.6 }];
  const y = bloco(v, { W: 56, D: 20, floors: fl, c, trim, seed: 5, k: 1.1 }); telhado(v, 0, y, 0, 56, 20, 4.6); frontao(v, 10.4, y, 0, 16, 6, c, trim, '#c9a35a'); for (const q of [-5, 5]) pinaculo(v, 10.4, y, q * 1.7, 1, 4, trim, [trim]);
  const z = -44, y2 = bloco(v, { z, W: 15, D: 26, floors: [{ h: 6, n: 3, sill: 0.3, w: 2, wh: 4.4, arch: true }, { h: 6, n: 3, sill: 1, w: 1.6, wh: 3.4 }], c: '#fbf5e8', trim, seed: 7 }); frontao(v, 13.2, y2, z, 15, 5, '#fbf5e8', trim, '#6f9a86'); const y3 = bloco(v, { x: 8, z: z - 11, W: 7, D: 7, back: true, floors: [{ h: 12, n: 1, sill: 6, w: 1.2, wh: 2.6 }, { h: 6, n: 1, sill: 1, w: 2, wh: 4, arch: true }], c: '#fbf5e8', trim, seed: 8 }); dome(v, 8, y3, z - 11, 3, 3.6, COBRE); cruz(v, 8, y3 + 3.5, z - 11, 2.4);
  return pronto(v);
}
