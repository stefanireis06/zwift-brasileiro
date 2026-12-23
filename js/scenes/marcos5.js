import * as THREE from '../../vendor/three.min.js';
import { geo, lambert } from './corridor.js';
import { placeAt } from './props.js';
import { mat, bx } from './arch.js';
import { placa } from './marcos3.js';
import { tuftGeo } from './plants.js';

// Peças do trajeto novo da Ciclovia Rio Pinheiros: passarela, avenida, Linha 17, Linha 5 e trecho sul.
// Formas aproximadas; a posição ao longo do caminho é a do mapa.

// ---------- A pista, que sobe na passarela ----------
export const pista = (lift) => [{ from: -2.2, to: 2.2, color: '#b5483a', tex: 'path', texM: 4, y: (s) => 0.025 + lift(s) }];
// muro de arrimo dos lados da rampa
export const rampa = (lift, s, lados) => lados.map((e) => ({ s, from: e * 2.45, to: e * 2.45, color: '#c9c3b6', y: -0.1, yTo: (x) => lift(x) + 0.12 }))
  .concat(lados.map((e) => ({ s, from: e * 2.2, to: e * 2.46, color: '#ddd7ca', y: (x) => lift(x) + 0.1 })));
// tabuleiro no vão livre: lateral e fundo
export const vao = (lift, s, lados) => lados.map((e) => ({ s, from: e * 2.45, to: e * 2.45, color: '#c9c3b6', y: (x) => lift(x) - 0.7, yTo: (x) => lift(x) + 0.12 }))
  .concat([{ s, from: -2.45, to: 2.45, color: '#a8a296', y: (x) => lift(x) - 0.7 }], lados.map((e) => ({ s, from: e * 2.2, to: e * 2.46, color: '#ddd7ca', y: (x) => lift(x) + 0.1 })));
// guarda-corpo: três barras
export const corrimao = (lift, s, lados) => lados.flatMap((e) => [0.45, 0.8, 1.15].map((h) => ({ s, from: e * 2.36, to: e * 2.36, color: h > 1 ? '#e8b84a' : '#5f7078', y: (x) => lift(x) + h, yTo: (x) => lift(x) + h + (h > 1 ? 0.12 : 0.06) })));

export function pilaresPassarela(ctx, fim, lift) {
  const c = mat('#b3ac9e'), aco = mat('#5f7078');
  for (const s of [fim - 61, fim - 46.5, fim - 29, fim - 14.5]) {
    const g = new THREE.Group(), h = lift(s) - 0.7;
    bx(g, 1.6, h, 1.1, c, 0, 0, 0);
    bx(g, 4.6, 0.6, 1.5, c, 0, h - 0.6, 0);
    placeAt(ctx, g, s, 0);
  }
  const n = 78, m = new THREE.InstancedMesh(geo.box(), aco, n * 2), p = new THREE.Vector3(), q = new THREE.Quaternion(), M = new THREE.Matrix4(), S = new THREE.Vector3(0.1, 1.2, 0.1);
  for (let i = 0; i < n; i++) for (const e of [0, 1]) {
    const s = fim - 208 + i * 2.6;
    ctx.axis.at(s, e ? 2.36 : -2.36, p);
    p.y = lift(s);
    m.setMatrixAt(i * 2 + e, M.compose(p, q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ctx.axis.heading(s)), S));
  }
  ctx.group.add(m);
}

// ---------- Trânsito parado e placas ----------
export function carros({ every, offset, sides, skip }) {
  const cor = ['#d8d8d4', '#2f3a44', '#8f9aa0', '#b8402e', '#33506e', '#e8e4da', '#1f2326'].map((c) => new THREE.Color(c));
  return {
    every, offset, sides, skip, salt: 71, prob: 0.75, jitter: 0.9,
    parts: [
      { geo: geo.box(), mat: lambert('#ffffff'), cap: 160 },
      { geo: geo.box(), mat: lambert('#2b3a42'), cap: 160 },
      { geo: geo.box(), mat: lambert('#1a1c1d'), cap: 320 },
      { geo: geo.box(), mat: lambert('#ff5a3c', { emissive: '#ff3a20', emissiveIntensity: 0.8 }), cap: 160 },
      { geo: geo.box(), mat: lambert('#fff2d0', { emissive: '#ffe2a0', emissiveIntensity: 0.9 }), cap: 160 },
    ],
    place(r, add, { side }) {
      const c = cor[Math.floor(r() * cor.length)], van = r() < 0.18 ? 0.5 : 0, k = side > 0 ? 1 : -1;
      add(0, 0, 0.35, 0, 1.8, 0.62 + van, 4.3, 0, c);
      add(1, 0, 0.95 + van, -0.2 * k, 1.55, 0.55, 2.3);
      add(0, 0, 1.48 + van, -0.2 * k, 1.5, 0.08, 2.1, 0, c);
      for (const z of [-1.3, 1.3]) add(2, 0, 0, z, 1.86, 0.62, 0.62);
      add(3, 0, 0.68, -2.16 * k, 1.5, 0.16, 0.06);
      add(4, 0, 0.62, 2.16 * k, 1.5, 0.16, 0.06);
    },
  };
}

// placa de rua azul, como as de São Paulo, de frente para quem vai e para quem volta
export function totem(ctx, s, lat, text) {
  const g = new THREE.Group();
  for (const x of [-1.7, 1.7]) bx(g, 0.12, 3.5, 0.12, mat('#5a5f60'), x, 0, 0);
  for (const e of [-1, 1]) {
    const m = placa(text, 4.2, 0.8, '#1f4f8f', '#ffffff');
    m.position.set(0, 3, e * 0.09);
    m.rotation.y = e > 0 ? 0 : Math.PI;
    g.add(m);
  }
  return placeAt(ctx, g, s, lat);
}

// ---------- Praça Panamericana ----------
export function panamericana(ctx, s, lat) {
  const g = new THREE.Group(), R = 80, c = placeAt(ctx, g, s, lat).position;
  const disc = (r0, r1, m, y) => { const x = new THREE.Mesh(r0 ? new THREE.RingGeometry(r0, r1, 56).rotateX(-Math.PI / 2) : new THREE.CircleGeometry(r1, 56).rotateX(-Math.PI / 2), m); x.position.y = y; g.add(x); };
  disc(0, R, mat('#86b45a'), -0.02);
  disc(R, R + 1, mat('#d8d2c4'), 0.02);
  disc(R + 1, R + 13, mat('#55575a'), -0.01);
  disc(R + 13, R + 17, mat('#cfc7b6'), 0.0);
  // caminhos que se cruzam no meio e o largo central com bancos
  for (const a of [0.35, 0.35 + Math.PI / 3, 0.35 + (Math.PI * 2) / 3]) { const m = bx(g, 3, 0.03, R * 1.9, mat('#e3d9c2'), 0, 0, 0); m.rotation.y = a; }
  disc(0, 15, mat('#e3d9c2'), 0.04);
  disc(6, 7, mat('#c9b99a'), 0.06);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, b = bx(g, 2.4, 0.5, 0.6, mat('#9a7350'), Math.cos(a) * 11, 0, Math.sin(a) * 11); b.rotation.y = -a + Math.PI / 2; }
  // árvores grandes, longe da ciclovia e dos caminhos
  const n = 74, tr = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.35, 0.5, 1, 6).translate(0, 0.5, 0), mat('#6a5240'), n), cr = new THREE.InstancedMesh(tuftGeo(11, 42).clone().scale(2, 2, 2), new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true }), n * 2);
  const green = ['#4f8a3a', '#5f9a48', '#3f7a32', '#6fa452', '#8f6ad8', '#f2c84b'], M = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
  const via = []; for (let x = s - 130; x <= s + 130; x += 5) via.push(ctx.axis.at(x, 0));
  let seed = 9, k = 0; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  g.updateMatrixWorld();
  for (let i = 0; i < 700 && k < n; i++) {
    const a = r() * 6.283, d = 18 + Math.sqrt(r()) * (R - 21), x = Math.cos(a) * d, z = Math.sin(a) * d;
    g.localToWorld(V.set(x, 0, z));
    if (via.some((p) => Math.hypot(p.x - V.x, p.z - V.z) < 9)) continue;
    const h = 3.4 + r() * 2.4, w = 3.6 + r() * 2.4;
    tr.setMatrixAt(k, M.makeTranslation(x, 0, z).scale(V.set(1, h + w * 0.4, 1)));
    const col = new THREE.Color(green[r() < 0.12 ? 4 + (i % 2) : i % 4]);
    cr.setMatrixAt(k * 2, M.compose(V.set(x, h + w * 0.5, z), Q, S.set(w, w * 0.75, w)));
    cr.setMatrixAt(k * 2 + 1, M.compose(V.set(x + w * 0.4, h + w * 0.95, z - w * 0.2), Q, S.set(w * 0.7, w * 0.5, w * 0.7)));
    cr.setColorAt(k * 2, col); cr.setColorAt(k * 2 + 1, col.clone().offsetHSL(0, 0, 0.05));
    k++;
  }
  tr.count = k; cr.count = k * 2;
  g.add(tr, cr);
  totem(ctx, s - 62, -6.4, 'PRAÇA PANAMERICANA');
  return c;
}

// ---------- Travessias do rio ----------
// Ciclopassarela Erika Sallum: tabuleiro fino com guarda-corpo, ao lado da Ponte Eusébio Matoso
export function sallum(ctx, s) {
  const g = new THREE.Group(), c = mat('#d8d2c6'), v = mat('#c8402e'), X0 = -100, X1 = 62, Y = 8.6;
  bx(g, X1 - X0, 0.9, 4, c, (X0 + X1) / 2, Y, 0);
  bx(g, X1 - X0, 0.06, 3.4, mat('#b5483a'), (X0 + X1) / 2, Y + 0.9, 0);
  for (const e of [-1, 1]) { bx(g, X1 - X0, 0.14, 0.14, v, (X0 + X1) / 2, Y + 2.2, e * 1.9); bx(g, X1 - X0, 0.08, 0.08, v, (X0 + X1) / 2, Y + 1.6, e * 1.9); }
  const n = 82, m = new THREE.InstancedMesh(geo.box(), v, n * 2), M = new THREE.Matrix4();
  for (let i = 0; i < n; i++) for (const e of [0, 1]) m.setMatrixAt(i * 2 + e, M.makeScale(0.1, 1.3, 0.1).setPosition(X0 + 1 + i * 2, Y + 0.9, e ? 1.9 : -1.9));
  g.add(m);
  for (const x of [-92, -64, -36, -7, 14.5, 28, 50]) { bx(g, 1.2, Y, 1.6, c, x, 0, 0); bx(g, 2.6, 0.7, 3.4, c, x, Y - 0.7, 0); }
  for (const e of [-1, 1]) { const p = placa('CICLOPASSARELA ERIKA SALLUM', 14, 1.1, '#c8402e', '#ffffff'); p.position.set(0, Y + 0.3, e * 2.1); p.rotation.y = e > 0 ? 0 : Math.PI; g.add(p); }
  placeAt(ctx, g, s, 0);
}
// Ciclopassarela flutuante: balsas em fila com o piso vermelho, quase na altura da água
export function flutuante(ctx, s) {
  const g = new THREE.Group(), f = mat('#2f4a5a'), p = mat('#d8d2c6'), y = mat('#f2c84b');
  for (let x = -8; x >= -86; x -= 6) { bx(g, 4.6, 0.6, 5, f, x, -0.15, 0); bx(g, 5.9, 0.16, 4, p, x, 0.5, 0); bx(g, 5.9, 0.02, 3, mat('#b5483a'), x, 0.67, 0); for (const e of [-1, 1]) { bx(g, 0.1, 1.1, 0.1, y, x, 0.6, e * 1.9); bx(g, 5.9, 0.1, 0.1, y, x, 1.65, e * 1.9); } }
  for (const x of [-6, -88]) for (const e of [-1, 1]) bx(g, 0.5, 5, 0.5, mat('#e8e4da'), x, 0, e * 2.4);
  const t = placa('CICLOPASSARELA FLUTUANTE', 8, 0.9, '#1f4f8f', '#ffffff'); t.position.set(-6, 4.6, 0); t.rotation.y = Math.PI / 2; g.add(t);
  bx(g, 0.2, 0.9, 5, mat('#1f4f8f'), -6.15, 4.15, 0);
  placeAt(ctx, g, s, 0);
}
// barragem da usina: soleira de concreto e pilares de um lado ao outro do rio
export function barragem(ctx, s) {
  const g = new THREE.Group(), c = mat('#b8b1a3');
  bx(g, 82, 2.4, 5, c, -46.5, -0.3, 32);
  bx(g, 82, 0.5, 3.2, mat('#d8d2c4'), -46.5, 5.4, 32);
  for (let x = -8; x >= -86; x -= 11) bx(g, 2, 5.6, 6.4, c, x, 0, 32);
  for (let x = -13.5; x >= -80; x -= 11) bx(g, 8.8, 3.2, 0.5, mat('#4a6a7a'), x, 1.6, 32);
  placeAt(ctx, g, s, 0);
}

// Ponte da Linha 5-Lilás em Santo Amaro: a estação fica em cima do rio, numa ponte estaiada
export function ponteLilas(ctx, s) {
  const g = new THREE.Group(), c = mat('#d8d4ca'), br = mat('#f3f1ea'), li = mat('#8a5aa8', { emissive: '#3a1f4a', emissiveIntensity: 0.35 }), Y = 13;
  bx(g, 184, 1.8, 13, c, -26, Y, 0);
  for (const x of [-112, 14.5, 52]) bx(g, 2.4, Y, 8, c, x, 0, 0);
  // estação envidraçada no meio do vão, com a faixa lilás
  bx(g, 74, 5.4, 12, mat('#a9c4cc', { emissive: '#4a5a5a', emissiveIntensity: 0.5 }), -48, Y + 2.4, 0);
  for (let x = -84; x <= -12; x += 4) for (const e of [-1, 1]) bx(g, 0.3, 5.4, 0.3, br, x, Y + 2.4, e * 6.05);
  bx(g, 78, 0.8, 14, br, -48, Y + 7.8, 0);
  for (const e of [-1, 1]) bx(g, 78, 0.9, 0.25, li, -48, Y + 1.5, e * 6.7);
  // dois mastros e os cabos
  const pts = [];
  for (const mx of [-90, -6]) {
    for (const e of [-1, 1]) bx(g, 2, 46, 2, br, mx, 0, e * 8.4);
    bx(g, 2, 2, 18, br, mx, 34, 0);
    for (const e of [-1, 1]) for (const d of [-1, 1]) for (let i = 0; i < 7; i++) pts.push(new THREE.Vector3(mx, 45 - i * 2.2, e * 8.4), new THREE.Vector3(mx + d * (40 - i * 5), Y + 1.6, e * 6.6));
  }
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#f8f6f0' })));
  // o metrô na ponte
  for (let i = 0; i < 2; i++) { bx(g, 19, 3.2, 3, mat('#e4e6e6'), 14 + i * 20, Y + 1.9, 3); bx(g, 19.1, 0.6, 3.1, li, 14 + i * 20, Y + 2.3, 3); bx(g, 17, 1, 3.15, mat('#2b3a44'), 14 + i * 20, Y + 3.5, 3); }
  for (const e of [-1, 1]) { const p = placa('SANTO AMARO  LINHA 5-LILÁS', 20, 1.5, '#8a5aa8', '#ffffff'); p.position.set(0, Y + 0.9, e * 6.6); p.rotation.y = e > 0 ? 0 : Math.PI; g.add(p); }
  placeAt(ctx, g, s, 0);
}

// ---------- Parque do Povo ----------
export function parquePovo(ctx, s) {
  const g = new THREE.Group();
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(104, 226).rotateX(-Math.PI / 2), mat('#86b45a'));
  chao.position.set(100, 0.02, 0);
  g.add(chao);
  bx(g, 3, 0.05, 220, mat('#c0614c'), 62, 0.02, 0);
  bx(g, 90, 0.05, 3, mat('#e3d9c2'), 100, 0.02, 20);
  bx(g, 18, 0.06, 30, mat('#3f7fa8'), 84, 0.02, -40);
  bx(g, 18, 0.06, 30, mat('#c0614c'), 84, 0.02, 60);
  const n = 90, tr = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.45, 1, 6).translate(0, 0.5, 0), mat('#6a5240'), n), cr = new THREE.InstancedMesh(tuftGeo(11, 42).clone().scale(2, 2, 2), new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true }), n);
  const M = new THREE.Matrix4(), V = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), cs = ['#4f8a3a', '#5f9a48', '#3f7a32', '#6fa452'];
  let seed = 33, k = 0; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  while (k < n) {
    const x = 51 + r() * 98, z = -110 + r() * 220;
    if (Math.abs(x - 62) < 3.5 || Math.abs(z - 20) < 4 || (x > 72 && x < 96 && ((z > -58 && z < -22) || (z > 42 && z < 78)))) continue;
    const h = 3 + r() * 2, w = 2.8 + r() * 2;
    tr.setMatrixAt(k, M.makeTranslation(x, 0, z).scale(V.set(1, h + w * 0.4, 1)));
    cr.setMatrixAt(k, M.compose(V.set(x, h + w * 0.5, z), Q, S.set(w, w * 0.8, w)));
    cr.setColorAt(k++, new THREE.Color(cs[k % 4]));
  }
  g.add(tr, cr);
  const p = placa('PARQUE DO POVO', 14, 2, '#2f6a3a', '#f4f0e6');
  p.position.set(48, 3.4, 0); p.rotation.y = -Math.PI / 2;
  bx(g, 0.6, 4.4, 14.6, mat('#8a7a62'), 48.4, 0, 0);
  g.add(p);
  placeAt(ctx, g, s, 0);
}

// ---------- Linha 17-Ouro: monotrilho em vigas altas na beira do rio ----------
const ML = -6.2, MY = 11.5; // distância do eixo (rio à direita) e altura das vigas
export const monotrilho = ([a, b]) => [{
  every: 28, offset: [-ML, -ML], sides: [-1], salt: 83, jitter: 0, reach: 900, skip: (s) => s < a || s > b,
  parts: [{ geo: geo.box(), mat: lambert('#cbc6ba'), cap: 60 }, { geo: geo.box(), mat: lambert('#ddd8cc'), cap: 60 }, { geo: geo.box(), mat: lambert('#ddd8cc'), cap: 260 }],
  place(r, add) {
    add(0, 0, 0, 0, 1.5, MY - 1.2, 1.7);
    add(1, 0, MY - 1.4, 0, 6.4, 1.4, 1.9);
    for (const e of [-2.3, 2.3]) for (const z of [-7, 7]) add(2, e, MY, z, 0.8, 1.5, 14.2);
  },
}];
let TREM = null;
export function trem17(t, eixo, s, axis, [a, b]) {
  // um trem de 5 carros vai e volta no trecho da beira do rio
  if (!TREM || TREM.axis !== axis) {
    const parent = axis.grupo;
    if (!parent) return;
    TREM = { axis, cars: [] };
    for (let i = 0; i < 5; i++) {
      const g = new THREE.Group(), w = mat('#eceae2'), o = mat('#e8b23a', { emissive: '#5a3c00', emissiveIntensity: 0.4 }), d = mat('#26343c', { emissive: '#e8d8a0', emissiveIntensity: 0.25 });
      bx(g, 2.9, 3, 11.4, w, 0, 0.5, 0); bx(g, 2.96, 1.1, 10.2, d, 0, 1.8, 0); bx(g, 2.98, 0.5, 11.4, o, 0, 0.9, 0); bx(g, 2.5, 0.3, 10.8, o, 0, 3.5, 0); bx(g, 2.6, 1.3, 10.6, mat('#8a8f90'), 0, -0.8, 0);
      if (i === 0 || i === 4) { bx(g, 2.5, 1.5, 0.2, d, 0, 1.6, i ? -5.75 : 5.75); }
      parent.add(g); TREM.cars.push(g);
    }
  }
  const on = eixo === 'rio' && s > a - 1100 && s < b + 1100, L = b - a - 90, T = L / 14, ph = (t / T) % 2, k = ph < 1 ? ph : 2 - ph;
  TREM.cars.forEach((g, i) => {
    g.visible = on;
    if (!on) return;
    const x = a + 75 + k * L - i * 12;
    axis.at(x, ML + (ph < 1 ? 2.3 : -2.3), g.position);
    g.position.y = MY + 1.5;
    g.rotation.y = axis.heading(x);
  });
}
