import * as THREE from '../../vendor/three.min.js';
import { Vox, wall, win, cornice, balust, dome, statue, bush, tree, orla, casa } from './vox.js';
import { bloco, fachada, cola, telhado, frontao, cruz, pinaculo, coluna, relogio, pronto, COBRE } from './marcos.js';
// Marcos e peças das orlas, da serra e de Niterói, no mesmo capricho do Centro.
const IRON = '#2c3436', G1 = '#46626e', G2 = '#5d7f8a';

// ---------- Fileiras de rua ----------
export const PREDIOS_ORLA = () => [
  orla({ W: 21, c: '#f4eddd', c2: '#cbb799', floors: 9, seed: 21, kind: 0 }), orla({ W: 20, c: '#e9ddcb', c2: '#b98f72', floors: 11, seed: 22, kind: 1 }),
  orla({ W: 21, c: '#eef0ea', c2: '#8fa8a6', floors: 8, seed: 23, kind: 2 }), orla({ W: 20, c: '#f3dfc4', c2: '#c98f6a', floors: 10, seed: 24, kind: 0 }),
  orla({ W: 21, c: '#e3e6df', c2: '#a9a08c', floors: 12, seed: 25, kind: 1 }), orla({ W: 20, c: '#f6e6d6', c2: '#d0a090', floors: 7, seed: 26, kind: 2 }),
];
export const PREDIOS_BAIXOS = () => [
  orla({ W: 18, D: 13, c: '#f4e6cf', c2: '#c9986c', floors: 4, seed: 31, kind: 0 }), casa({ W: 12, c: '#eec18a', floors: 2, seed: 32, shut: '#4f7a6a' }),
  orla({ W: 17, D: 13, c: '#eadccb', c2: '#a98f7a', floors: 5, seed: 33, kind: 2 }), casa({ W: 12, c: '#d9a08a', floors: 2, seed: 34, shut: '#5a4a3a' }), casa({ W: 12, c: '#c9d2bc', floors: 2, seed: 35, shut: '#6a5a4a', cap: 'plati' }),
];
export const CASAS = () => [['#f2c94c', '#3f6f8a', 2, 'tile'], ['#ee93a4', '#4f7a6a', 3, 'plati'], ['#84bcd8', '#f4eedd', 2, 'tile'], ['#9ccb8a', '#3f5f7a', 2, 'plati'], ['#f2a765', '#3f6a5a', 3, 'tile'], ['#efe6d0', '#3f6f9a', 2, 'tile'], ['#e57f68', '#5a3a3a', 2, 'plati'], ['#7cc2b4', '#a8433a', 3, 'tile']]
  .map(([c, shut, floors, cap], i) => casa({ W: 10.4, D: 10, c, shut, floors, cap, seed: 41 + i }));
export const CASAS_BAIRRO = () => [['#f2dcc2', '#5f7f6a', 1], ['#e2ad86', '#4a5f6a', 2], ['#f6ead4', '#8a5a3c', 1], ['#d6b9a6', '#3f6a6a', 2], ['#cfd9c6', '#7a5a44', 1], ['#f1cf94', '#4f6a8a', 2]]
  .map(([c, shut, floors], i) => casa({ W: 13, D: 10, c, shut, floors: Math.max(1, floors), cap: 'tile', seed: 61 + i }));

// ---------- Beira-mar ----------
export function posto(sign) { // posto de salvamento: torre de concreto com mirante, faixa azul, guarda-corpo e bandeira
  const v = new Vox(91), c = '#f4efe2', b = '#3f7fa8';
  v.add(0, 0, 0, 7.4, 0.4, 7.4, '#cfc6b4'); v.add(0, 0.4, 0, 5, 3.2, 5, c); v.add(0, 1.1, 0, 5.1, 0.5, 5.1, b);
  for (const e of [-1, 1]) { v.add(e * 2.55, 0.5, 0.9, 0.12, 2.3, 1.1, '#5a4a3a'); v.add(e * 2.55, 1.9, -1.2, 0.12, 0.9, 1.4, G1); }
  v.add(0, 3.6, 0, 6.8, 0.35, 6.8, c); for (const x of [-3.2, 3.2]) for (let i = 0; i < 9; i++) { v.add(x, 3.95, -3.2 + i * 0.8, 0.08, 0.95, 0.08, IRON); v.add(-3.2 + i * 0.8, 3.95, x, 0.08, 0.95, 0.08, IRON); } for (const e of [-3.2, 3.2]) { v.add(e, 4.85, 0, 0.12, 0.1, 6.5, IRON); v.add(0, 4.85, e, 6.5, 0.1, 0.12, IRON); }
  v.add(0, 3.95, 0, 3.8, 2.7, 3.8, c); for (const e of [-1, 1]) { v.add(e * 1.92, 4.75, 0, 0.12, 1.2, 3, G2); v.add(0, 4.75, e * 1.92, 3, 1.2, 0.12, G2); for (const q of [-1, 0, 1]) { v.add(e * 1.97, 4.75, q, 0.12, 1.2, 0.12, c); v.add(q, 4.75, e * 1.97, 0.12, 1.2, 0.12, c); } }
  v.add(0, 6.65, 0, 5.2, 0.35, 5.2, '#d8583e'); v.add(0, 7, 0, 4.4, 0.2, 4.4, c); v.add(1.4, 7.2, 1.4, 0.1, 3.2, 0.1, IRON); v.add(1.4, 9.4, 2.1, 0.06, 0.9, 1.3, '#e8b84a');
  for (let i = 0; i < 9; i++) v.add(-2.9 - i * 0.02, 0.4 + i * 0.36, 2.9 - i * 0.55, 0.9, 0.16, 0.55, '#cfc6b4');
  const g = pronto(v); sign.position.set(0, 2.55, -2.62); sign.rotation.y = Math.PI; g.add(sign); return g;
}
export function quiosque(cor = '#2f8a7a') { // balcão, toldo listrado, bancos, cocos e guarda-sóis
  const v = new Vox(92); v.add(0, 0, 0, 7, 0.16, 9, '#d9cdb8'); v.add(0, 0.16, 0, 3, 1, 4, '#a8683c'); for (let i = 0; i < 8; i++) v.add(1.53, 0.2, -1.75 + i * 0.5, 0.08, 0.9, 0.42, i % 2 ? '#b97a4a' : '#965a34'); v.add(0, 1.16, 0, 3.5, 0.12, 4.5, '#f2ead8');
  for (const x of [-1.5, 1.5]) for (const z of [-2, 2]) v.add(x, 1.2, z, 0.16, 1.9, 0.16, IRON); v.lit(0, 1.3, 0, 1.8, 1.5, 2.6, '#ffd9a0'); v.add(-0.9, 1.28, 0, 0.4, 1.6, 3.4, '#5a6a66');
  for (let i = 0; i < 11; i++) { const c = i % 2 ? '#f6eedc' : cor; v.add(0, 3.1, -3 + i * 0.6, 5.4, 0.18, 0.6, c); for (const e of [-1, 1]) v.add(e * 2.72, 2.72, -3 + i * 0.6, 0.1, 0.42, 0.6, c); } for (const e of [-1, 1]) for (let i = 0; i < 9; i++) v.add(-2.4 + i * 0.6, 2.72, e * 3.3, 0.6, 0.42, 0.1, i % 2 ? '#f6eedc' : cor); v.add(0, 3.28, 0, 3, 0.3, 4, cor);
  for (let i = 0; i < 9; i++) v.add(1.1 + (i % 3) * 0.3, 1.28 + Math.floor(i / 6) * 0.26, -1.4 + (i % 5) * 0.32, 0.3, 0.3, 0.3, '#6f9a44', 0.06); for (let i = 0; i < 4; i++) { v.add(2.4, 0.16, -1.5 + i, 0.1, 0.62, 0.1, IRON); v.add(2.4, 0.78, -1.5 + i, 0.42, 0.1, 0.42, '#a8683c'); }
  return v;
}
export function cristoVox(scale = 1) { // manto em pregas, braços abertos com mangas, pedestal
  const v = new Vox(93), c = '#eee9dd', d = '#d3cdbf';
  v.add(0, 0, 0, 7, 2, 7, '#a39b8c'); v.add(0, 2, 0, 5.4, 6, 5.4, '#8f887a'); v.add(0, 8, 0, 6.2, 0.8, 6.2, d);
  for (let k = 0; k < 15; k++) { const w = 5.2 - k * 0.09, y = 8.8 + k * 1.1; v.add(0, y, 0, w * 0.82, 1.12, w, c, 0.015); for (let i = 0; i < 4; i++) v.add((i % 2 ? 0.42 : -0.42) * w, y, -w * 0.36 + i * w * 0.24, 0.5, 1.12, 0.5, i % 2 ? d : c); }
  for (const e of [-1, 1]) { for (let k = 0; k < 11; k++) v.add(0, 21.4 - Math.max(0, 3 - k * 0.32) + (k > 6 ? 0.5 : 0), e * (2.4 + k * 1.08), 2.2 - k * 0.07, 2.5 + Math.max(0, 3 - k * 0.32) - k * 0.1, 1.1, k % 2 ? c : d); v.add(0, 22.2, e * 14.4, 0.9, 1.1, 1.8, c); }
  v.add(0, 25, 0, 1.7, 1, 1.8, c); v.add(0.1, 25.8, 0, 2, 2.6, 2, c); v.add(-0.3, 26, 0, 2.2, 2.7, 2.4, d); v.add(0.9, 25.6, 0, 0.6, 1, 1.2, d);
  const g = pronto(v); g.children[0].rotation.y = -Math.PI / 2; const o = new THREE.Group(); o.add(g); o.scale.setScalar(scale); return o;
}
export function igreja({ c = '#fbf6ea', trim = '#d9a441', W = 15, D = 26, torres = 2, cob = COBRE, seed = 95, porta = '#5a3c28', vol = '#6f9a86' } = {}) {
  // igreja colonial: frontispício com três portas, janelas do coro, óculo, frontão de volutas e torres sineiras
  const v = new Vox(seed); for (let i = 0; i < 3; i++) v.add(2.4 - i * 0.7, 0, 0, 5 - i * 1.2, 0.26 * (i + 1), W - i, '#cfc6b2');
  const f = fachada(W, [{ h: 6.4, n: 3, sill: 0.3, w: 1.9, wh: 4.6, arch: true }, { h: 5.6, n: 3, sill: 0.9, w: 1.4, wh: 3.2, arch: true }], { c, trim, lit: 0.6, seed }); cornice(f, 12, W, trim, 0.8); cola(v, f);
  for (let i = 0; i < 3; i++) { const z = -W / 2 + 0.7 + ((i + 0.5) * (W - 1.4)) / 3; v.add(-0.1, 0.6, z, 0.2, 3.2, 1.7, porta); v.add(0.04, 0.6, z, 0.08, 3.2, 0.1, IRON); }
  // frontão de volutas
  for (let k = 0; k < 14; k++) { const t = k / 14, w = t < 0.35 ? W * (0.96 - t * 1.1) : t < 0.7 ? W * 0.5 * (1 - (t - 0.35) * 0.9) : W * 0.32 * Math.sqrt(Math.max(0.05, 1 - ((t - 0.7) / 0.32) ** 2)); v.add(-0.3, 12.85 + k * 0.42, 0, 0.9, 0.44, w, c); for (const e of [-1, 1]) v.add(0, 12.85 + k * 0.42, e * (w / 2), 1.1, 0.46, 0.6, trim); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; v.add(0.2, 15 + Math.sin(a) * 1.1 - 0.2, Math.cos(a) * 1.1, 0.3, 0.44, 0.44, trim); } v.lit(0.16, 14.3, 0, 0.12, 1.5, 1.5, '#8ab0c8'); cruz(v, -0.2, 18.7, 0, 2.4, trim);
  v.add(-D / 2 - 0.5, 0, 0, D, 11.6, W, c); telhado(v, -D / 2 - 1, 11.6, 0, W, D - 1, 4.4, undefined, 0.5);
  for (const e of torres === 2 ? [-1, 1] : [1]) { const z = e * (W / 2 + 2.9), y = bloco(v, { x: -2.9, z, W: 5.8, D: 5.8, back: true, floors: [{ h: 6.4, n: 1, sill: 2, w: 1.1, wh: 2.4 }, { h: 5.6, n: 1, sill: 1.2, w: 1.1, wh: 2.6 }, { h: 5.4, n: 1, sill: 0.9, w: 2, wh: 3.8, arch: true }], c, trim, k: 0.8, seed: seed + e, lit: 0 }); dome(v, -2.9, y, z, 2.7, 3, cob, null); v.add(-2.9, y + 2.8, z, 1, 1.4, 1, c); telhado(v, -2.9, y + 4.2, z, 1.2, 1.2, 1.8, cob, 0.1); cruz(v, -2.9, y + 5.8, z, 1.8, trim); for (const p of [-1, 1]) for (const q of [-1, 1]) pinaculo(v, -2.9 + p * 2.5, y, z + q * 2.5, 0.7, 2.6, trim, [c]); }
  for (const e of [-1, 1]) for (let i = 0; i < 4; i++) { const w = new Vox(3); win(w, 5, 0, 1.4, 3, { frame: trim, wall: c, arch: true }); cola(v, w, -7 - i * 5, 0, e * (W / 2 + 0.3), e > 0 ? -Math.PI / 2 : Math.PI / 2); }
  return v;
}
export function copaPalace() {
  // Copacabana Palace (1923): três volumes brancos, térreo de arcos, balcões, cornijas, mansarda e bandeiras
  const v = new Vox(96), c = '#fbf5e8', trim = '#fffdf4', fl = (n) => [{ h: 6, sill: 0.3, w: 2.6, wh: 4.6, step: 4.4, arch: true }, ...Array.from({ length: n }, (_, i) => ({ h: 3.7, sill: 0.7, w: 1.5, wh: 2.3, step: 4.4, hood: i === 0, balcony: i === 0 || i === n - 1 ? 1 : i === 2 ? 3 : 0, arch: i === n - 1, simple: i > 2 && i < n - 1 }))];
  const y = bloco(v, { W: 34, D: 24, x: 2, floors: fl(6), c, trim, k: 1.3, seed: 5, lit: 0.25 }); balust(v, y, 33, trim, 13.4); frontao(v, 13.6, y + 1, 0, 11, 4, c, trim, '#c9a35a'); telhado(v, 1, y, 0, 26, 18, 5, ['#7a8a92', '#87979e', '#6c7c84'], 0);
  for (const e of [-1, 1]) { const y2 = bloco(v, { W: 21, D: 22, z: e * 27.5, floors: fl(5), c, trim, k: 1.1, seed: 9 + e, lit: 0.25 }); balust(v, y2, 20, trim, 10.4, e * 27.5); }
  for (let i = 0; i < 7; i++) { const z = (i - 3) * 9; v.add(16, 6.4, z, 0.1, 5, 0.1, IRON); v.add(16, 9.6, z + 0.9, 0.05, 1.3, 1.7, ['#3f8a5a', '#e8b84a', '#3f6fa8', '#f4efe2'][i % 4]); }
  v.add(16.5, 4.8, 0, 6, 0.4, 14, trim); for (const z of [-6, -2, 2, 6]) coluna(v, 19, 0, z, 4.8, 0.32, trim); for (let i = 0; i < 9; i++) bush(v, 15.5, 0.1, (i - 4) * 8 + 4, 1, 18);
  return pronto(v);
}
export function outeiro() {
  // Outeiro da Glória: igreja branca de cunhais de pedra, corpo octogonal, torre única e escadaria no morro
  const g = new THREE.Group(), v = new Vox(97), c = '#fbf7ec', p = '#a39a8c';
  for (let k = 0; k < 9; k++) { const n = 34 - k * 2; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + k, r = 30 * Math.sqrt(1 - (k / 9.6) ** 2); v.add(Math.cos(a) * r, k * 1.75 - 0.4, Math.sin(a) * r * 0.85, 7, 2.6, 7, ['#5f9048', '#6f9f50', '#52823f', '#7fae5a'][(i * 3 + k) % 4], 0.04, 0, -a); } v.add(0, k * 1.75, 0, 46 - k * 3.4, 1.9, 40 - k * 3.2, '#5f9048'); }
  for (let i = 0; i < 16; i++) v.add(28 - i * 0.9, i * 1 - 0.6, 0, 1.6, 1.2, 4.4, '#d6ccb8'); v.add(2, 15.4, 0, 26, 0.9, 24, '#cfc5b0'); for (const e of [-1, 1]) balust(v, 16.3, 24, c, 14.6 * e + 1);
  for (const a of [0, 1, 2, 3, 4, 5, 6, 7]) { const f = fachada(5.4, [{ h: 6, n: 1, sill: 0.6, w: 1.6, wh: 3.8, arch: true }, { h: 5, n: 1, sill: 1.2, w: 1.4, wh: 2.4, arch: true }], { c, trim: p, seed: a }); cornice(f, 11, 5.4, p, 0.7); const q = (a * Math.PI) / 4; cola(v, f, Math.cos(q) * 6.4, 16.3, -Math.sin(q) * 6.4, q); } v.add(0, 16.3, 0, 10.6, 11.4, 10.6, c); v.add(0, 27.4, 0, 12, 0.5, 9, c); dome(v, 0, 27.9, 0, 5, 2.6, ['#c9683f', '#b9593a', '#d47e50'], null);
  const y = bloco(v, { x: 8.4, y: 16.3, z: 0, W: 5, D: 5, back: true, floors: [{ h: 7, n: 1, sill: 0.3, w: 2, wh: 4.4, arch: true }, { h: 5, n: 1, sill: 1, w: 1.2, wh: 2.6 }, { h: 5, n: 1, sill: 0.8, w: 1.8, wh: 3.4, arch: true }], c, trim: p, k: 0.8, seed: 3 }); dome(v, 8.4, y, 0, 2.4, 2.8, COBRE); cruz(v, 8.4, y + 2.6, 0, 2.2);
  g.add(pronto(v)); for (const [x, z, s] of [[-14, 14, 1], [-12, -15, 2], [12, -16, 3], [14, 15, 4]]) { const t = tree(s, 5, 3).mesh(true); t.position.set(x, 11, z); g.add(t); } return g;
}
export function vila(cores) { // casinhas soltas com jardim (Lauro Müller, encostas)
  return cores.map(([c, shut, fl], i) => { const o = casa({ W: 11, D: 9, c, shut, floors: fl, seed: 80 + i, cap: 'tile' }); o.add(3.4, 0, 0, 0.14, 0.9, 12, '#f4eedd'); for (let k = 0; k < 14; k++) o.add(3.46, 0, -6 + k * 0.92, 0.1, 1.15, 0.24, '#fffaf0'); for (let k = 0; k < 4; k++) bush(o, 2, 0, -4.4 + k * 3, 0.6, 12); return o; });
}
export function mirante({ W = 16, D = 9, seed = 98 } = {}) { // deque de madeira com guarda-corpo, bancos, luneta e floreiras. Vista em +x
  const v = new Vox(seed), M = ['#a8744a', '#b5814f', '#9a683f']; for (let i = 0; i < W / 0.5; i++) v.add(0, 0.3, -W / 2 + i * 0.5 + 0.25, D, 0.16, 0.44, M[i % 3], 0.03); v.add(0, 0, 0, D - 0.6, 0.3, W - 0.6, '#6a4a34');
  for (let i = 0; i <= W / 2; i++) { v.add(D / 2 - 0.2, 0.46, -W / 2 + i * 2, 0.24, 1.2, 0.24, '#7a5236'); } for (const y of [0.8, 1.15, 1.6]) v.add(D / 2 - 0.2, y, 0, 0.12, 0.12, W, '#8a6040'); for (const e of [-1, 1]) for (const y of [0.8, 1.15, 1.6]) v.add(0, y, e * (W / 2 - 0.1), D, 0.12, 0.12, '#8a6040');
  for (const z of [-W / 3, W / 3]) { v.add(-1, 0.85, z, 0.6, 0.12, 2.4, '#c08a58'); for (const e of [-1, 1]) v.add(-1, 0.46, z + e * 0.9, 0.5, 0.4, 0.14, IRON); } v.add(D / 2 - 1, 0.46, 0, 0.2, 1.1, 0.2, IRON); v.add(D / 2 - 0.9, 1.5, 0, 0.9, 0.34, 0.34, '#4a6a7a', 0, 0.1); for (const e of [-1, 1]) { v.add(-D / 2 + 0.6, 0.46, e * (W / 2 - 1), 0.8, 0.5, 1.6, '#a8583c'); bush(v, -D / 2 + 0.6, 0.9, e * (W / 2 - 1), 0.6, 16); }
  return v;
}
export function chale({ W = 14, D = 9, c = '#e9d6b4', madeira = '#7a5236', andares = 1, seed = 99, placa } = {}) { // casa de serra: base de pedra, varanda de madeira, telhado alto
  const v = new Vox(seed); const y = bloco(v, { W, D, floors: Array.from({ length: andares }, () => ({ h: 4, sill: 1, w: 1.5, wh: 1.9, step: 3.2, shutter: true })), c, trim: madeira, shutter: '#4f6f5a', base: '#a39a88', cor: false, seed, lit: 0.6 });
  telhado(v, 0.8, y, 0, W, D + 2.6, 5, undefined, 1); v.add(D / 2 + 1.5, 0, 0, 3.2, 0.4, W, madeira); for (let i = 0; i <= 4; i++) v.add(D / 2 + 2.8, 0.4, -W / 2 + 0.4 + (i * (W - 0.8)) / 4, 0.28, y - 0.4, 0.28, madeira); for (const q of [0.85, 1.3]) for (const e of [-1, 1]) v.add(D / 2 + 2.8, q, e * W * 0.3, 0.12, 0.12, W * 0.38, madeira); for (const e of [-1, 1]) v.add(-1, y + 2, e * W * 0.3, 1.1, 4.6, 1.1, '#9a8f80');
  for (let i = 0; i < 5; i++) bush(v, D / 2 + 3.8, 0, -W / 2 + 1 + i * (W / 4.6), 0.6, 12); return v;
}
