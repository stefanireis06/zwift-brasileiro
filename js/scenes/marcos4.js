import * as THREE from '../../vendor/three.min.js';
import { Vox, bush, tree, win } from './vox.js';
import { lambert } from './corridor.js';
import { pronto, placa } from './marcos3.js';
import { cristoVox } from './marcos2.js';
import { noise2 } from './common.js';
// MAC, boca do túnel, Edifício Itália, morro do Cristo da Barra e as camadas da Serra do Mar.
// Frente em +x, como nos outros marcos. Formas aproximadas.
const T = Math.PI * 2, G1 = '#46626e', G2 = '#5d7f8a';
const PEDRA = ['#7a7068', '#8a7f74', '#6c635c', '#968a7c'], MATO = ['#5f9048', '#6f9f50', '#52823f', '#7fae5a'];

// MAC de Niterói (Niemeyer, 1996): copa branca que abre a partir de um pé fino, faixa de vidro escuro,
// espelho d'água, rampa vermelha em curva e o costão do Mirante da Boa Viagem embaixo
export function mac() {
  const g = new THREE.Group(), v = new Vox(301), Y = 5;
  for (let k = 0; k < 4; k++) {
    const R = 38 - k * 1.5 - (k % 2) * 0.8, n = 44 - k * 2;
    for (let i = 0; i < n; i++) { const a = (i / n) * T + k * 0.7, h = 1.9 + v.r() * 0.5; v.add(Math.cos(a) * (R + v.r() * 1.6), k * 1.45 - 0.8, Math.sin(a) * (R + v.r() * 1.6), 7, h, 6.4, k > 2 ? MATO[i % 4] : PEDRA[(i * 3 + k) % 4], 0.05, 0, -a); }
    v.add(0, k * 1.4 - 0.6, 0, R * 1.38, 1.6, R * 1.38, '#8a7f74');
  }
  for (let i = 0; i < 20; i++) { const a = v.r() * T; bush(v, Math.cos(a) * 36, Y - 1, Math.sin(a) * 36, 1.3, 14); }
  for (let i = 0; i < 26; i++) { const a = (i / 26) * T, s = 2 + v.r() * 3.5; v.add(Math.cos(a) * (43 + v.r() * 5), -0.8, Math.sin(a) * (43 + v.r() * 5), s, 1 + v.r() * 2, s, PEDRA[i % 4], 0.05, 0, a * 3); }
  // postes baixos e guarda-corpo do mirante
  for (let i = 0; i < 60; i++) { const a = (i / 60) * T; v.add(Math.cos(a) * 34, Y + 0.5, Math.sin(a) * 34, 0.16, 1.1, 0.16, '#efe8da'); v.add(Math.cos(a) * 34, Y + 1.5, Math.sin(a) * 34, 0.14, 0.14, 3.6, '#efe8da', 0, 0, -a); }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * T + 0.3; v.lit(Math.cos(a) * 31, Y + 0.5, Math.sin(a) * 31, 0.5, 0.6, 0.5, '#ffdf9a'); }
  g.add(pronto(v));
  const white = lambert('#fbf6ee', { emissive: '#e8b8a8', emissiveIntensity: 0.3 }), add = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; g.add(m); return m; };
  add(new THREE.CylinderGeometry(35.4, 35.4, 0.8, 48), lambert('#e6dac6'), Y + 0.1);
  add(new THREE.CylinderGeometry(14, 14, 0.3, 40), white, Y + 0.6);
  add(new THREE.CylinderGeometry(13.2, 13.2, 0.3, 40), lambert('#6f7fc0', { emissive: '#e08a5a', emissiveIntensity: 0.4 }), Y + 0.72);
  // perfil da copa: pé, bojo em curva, aba de vidro e tampa
  const P = (l) => l.map(([x, y]) => new THREE.Vector2(x, y));
  const copa = [[4.6, 0], [4.4, 3.4], [5.2, 4.6]]; for (let k = 0; k <= 10; k++) { const t = k / 10; copa.push([5.2 + 17.6 * Math.sin((t * Math.PI) / 2), 4.6 + 5.6 * (1 - Math.cos((t * Math.PI) / 2)) + t * 0.6]); }
  const top = copa[copa.length - 1];
  add(new THREE.LatheGeometry(P(copa), 56), white, Y + 0.7);
  add(new THREE.LatheGeometry(P([top, [24.6, top[1] + 3]]), 56), lambert('#2f3348', { emissive: '#ffb070', emissiveIntensity: 0.22 }), Y + 0.7);
  add(new THREE.LatheGeometry(P([[24.4, top[1] + 2.9], [25.3, top[1] + 3], [25.4, top[1] + 4.4], [23.5, top[1] + 5.2], [12, top[1] + 5.9], [0, top[1] + 6.1]]), 56), white, Y + 0.7);
  const m = new Vox(302); // montantes da faixa de vidro e janelas acesas
  for (let i = 0; i < 56; i++) { const a = (i / 56) * T, r = 23.9; m.add(Math.cos(a) * r, Y + 0.7 + top[1], Math.sin(a) * r, 0.3, 3, 0.3, '#fbf6ee', 0, -0.5, -a); if (i % 5 < 2) m.lit(Math.cos(a + 0.056) * r, Y + 1.2 + top[1], Math.sin(a + 0.056) * r, 0.5, 1.7, 1.9, '#ffcf8a'); m.b[m.b.length - 1][9] = -a - (i % 5 < 2 ? 0.056 : 0); }
  // rampa vermelha: desce da copa, dá a volta e chega na praça
  const RP = []; for (let k = 0; k <= 46; k++) { const t = k / 46, a = 0.1 + t * 1.75, r = 17 + 15 * Math.sin(Math.min(1, t * 1.5) * Math.PI / 2); RP.push([Math.cos(a) * r, Y + 7.6 - t * 6.8, Math.sin(a) * r]); }
  for (let k = 0; k < 46; k++) {
    const [x, y, z] = RP[k], [x2, , z2] = RP[k + 1], L = Math.hypot(x2 - x, z2 - z) + 0.35, a = Math.atan2(x2 - x, z2 - z);
    m.add(x, y, z, 3.4, 0.4, L, '#e0402c', 0.02, 0, a);
    for (const e of [-1, 1]) m.add(x + Math.cos(a) * 1.75 * e, y - 0.4, z - Math.sin(a) * 1.75 * e, 0.3, 1.5, L, '#e2452f', 0, 0, a);
    if (k % 12 === 8 && y > Y + 2.5) m.add(x, Y + 0.4, z, 0.9, y - Y - 0.4, 0.9, '#efe6d8');
  }
  g.add(pronto(m));
  return g;
}

// Boca do Túnel Charitas–Cafubá: dois arcos de concreto (a ciclovia e a galeria dos carros), muros de
// pedra que descem para os lados e a encosta com mata em degraus. lado = de que lado (z) fica a galeria dos carros
export function bocaTunel(nome, lado = 1) {
  const g = new THREE.Group(), v = new Vox(311), C = ['#d9cfbf', '#cfc4b2', '#e3dacb'], CAR = 17.6 * lado;
  const vaos = [[0, 7.3, 5.2, 3.3], [CAR, 7, 5.2, 3.3]];
  const topo = (z) => 14.5 - Math.max(0, Math.abs(z - CAR / 2) - 18) * 0.42; // o muro desce para fora
  for (let y = 0; y < 14.5; y += 1.45) for (let z = -44; z < 44; z += 2.2) {
    const zz = z + CAR / 2 + (Math.round(y / 1.45) % 2) * 1.1; if (y > topo(zz)) continue;
    if (vaos.some(([c, w, h, a]) => { const d = Math.abs(zz - c) - 1.1; return d < w && y < h + a * Math.sqrt(Math.max(0, 1 - (Math.max(0, d) / w) ** 2)); })) continue;
    const longe = Math.abs(zz - CAR / 2) > 19;
    v.add(-0.9, y, zz, 1.8, 1.5, 2.24, longe ? PEDRA[Math.floor(v.r() * 4)] : C[Math.floor(v.r() * 3)], 0.03);
  }
  for (const [c, w, h, a] of vaos) { // aduelas do arco e pilares
    for (let k = 0; k <= 22; k++) { const q = (k / 22) * Math.PI, y = h + Math.sin(q) * (a + 0.5), z = c + Math.cos(q) * (w + 0.4); v.add(0.15, y - 0.5, z, 1.3, 1.1, 1.3, k % 2 ? '#f4ecdd' : '#e6dccb'); }
    for (const e of [-1, 1]) for (let k = 0; k < 5; k++) v.add(0.15, k * 1.08, c + e * (w + 0.4), 1.3, 1.1, 1.3, k % 2 ? '#e6dccb' : '#f4ecdd');
  }
  // galeria dos carros: fundo escuro com as luminárias em fila e uma lanterna de carro
  v.add(-24, -0.2, CAR, 0.4, 9, 15, '#1b1a22'); for (const e of [-1, 1]) v.add(-12.5, -0.2, CAR + e * 7.3, 23, 6, 0.4, '#5c5660'); v.add(-12.5, 7.6, CAR, 23, 1.2, 12, '#3c3843'); v.add(-12.5, 0, CAR, 23, 0.08, 14.4, '#3a3a42');
  for (let k = 0; k < 6; k++) for (const e of [-1, 1]) v.lit(-3 - k * 3.6, 7.3, CAR + e * 3, 1.6, 0.25, 0.6, '#ffd59a');
  v.add(-13, 0.5, CAR - 3, 4, 1.4, 1.9, '#a8433a'); v.add(-13.4, 1.8, CAR - 3, 2.2, 0.9, 1.7, '#2c3436'); for (const e of [-1, 1]) v.lit(-10.95, 1, CAR - 3 + e * 0.7, 0.12, 0.35, 0.4, '#ff7a5a');
  // friso, jardineira em cima e a encosta subindo em degraus
  v.add(0.1, 13.9, CAR / 2, 1.6, 0.7, 37, '#f4ecdd'); for (let k = 0; k < 24; k++) bush(v, -0.8, 14.7, CAR / 2 - 17 + k * 1.5, 0.8, 12);
  for (let k = 0; k < 9; k++) for (let i = 0; i < 24 - k; i++) {
    const z = CAR / 2 + (i - (23 - k) / 2) * 4.6, base = topo(z) - 2.2; if (base + k * 2 < 0) continue;
    v.add(-6 - k * 3.4 - v.r(), base + k * 2.1, z, 7.5, 3.4, 4.8, MATO[(i * 3 + k) % 4], 0.05); if (v.r() < 0.55) bush(v, -3 - k * 3.4, base + 3.2 + k * 2.1, z, 1.5, 14);
  }
  g.add(pronto(v));
  const copas = [21, 22, 23].map((s) => tree(s, 5, 3).mesh(true));
  for (let i = 0; i < 12; i += 2) { const t = copas[(i / 2) % 3].clone(), k = (i * 5) % 8; t.position.set(-7 - k * 3.4, topo(CAR / 2 + (i - 5.5) * 7.4) + 0.6 + k * 2.1, CAR / 2 + (i - 5.5) * 7.4); g.add(t); }
  const p = placa(nome, 13, 1.5, '#2a3440'); p.position.set(0.75, 11.6, CAR / 2); g.add(p);
  return g;
}

// Edifício Itália (1965): torre de planta ovalada com brises verticais nas 46 lajes, terraço envidraçado
// aceso no topo e embasamento com lojas e marquise
export function italia() {
  const v = new Vox(321), N = 48, F = 44, H = 3.45, Y0 = 9, pt = (i) => { const a = (i / N) * T; return [Math.cos(a) * 14, Math.sin(a) * 25]; };
  const c = ['#d2cabb', '#c8bfae', '#dad3c5'];
  v.add(0, 0, 0, 34, 8, 60, '#bdb2a0'); // miolo das lojas
  for (let i = 0; i < 12; i++) { const z = (i - 5.5) * 5; (i % 3 ? v.lit.bind(v) : v.add.bind(v))(17.1, 0.5, z, 0.2, 3.6, 4, i % 3 ? '#ffcf7a' : G1); v.add(17.3, 0, z + 2.5, 0.6, 5, 0.5, '#efe6d4'); win(v, 5.6, z, 3.4, 1.6, { lit: 0.3 }); for (let b = v.b.length - 1; b >= 0 && v.b[b][0] < 5; b--) v.b[b][0] += 17.2; }
  v.add(18.6, 4.5, 0, 3.6, 0.4, 61, '#efe6d4'); v.add(17, 7.8, 0, 1.2, 0.8, 61, '#efe6d4'); v.add(0, 8, 0, 33, 0.5, 59, '#a99e8c');
  for (let k = 0; k < 14; k++) bush(v, 15.4, 8.6, -27 + k * 4.1, 0.9, 14);
  const ends = [];
  for (let i = 0; i < N; i++) {
    const [x, z] = pt(i), [x2, z2] = pt(i + 1), L = Math.hypot(x2 - x, z2 - z), mx = (x + x2) / 2, mz = (z + z2) / 2, a = Math.atan2(-(x - x2), z - z2) + Math.PI; let ny = Math.atan2(-(x2 - x), z2 - z); // normal para fora
    if (Math.cos(ny) * -(z2 - z) * 0 + (Math.cos(ny) * mx - Math.sin(ny) * mz) < 0) ny += Math.PI;
    ends.push([mx, mz, L, ny]);
    const nx = Math.cos(ny), nz = -Math.sin(ny);
    v.add(x + nx * 0.5, Y0, z + nz * 0.5, 1.5, F * H + 1, 0.75, '#ece3d2', 0.02, 0, ny); // brise
    if (mx < -6) { v.add(mx, Y0, mz, 0.8, F * H, L + 0.1, '#8f97a0', 0, 0, ny); continue; } // costas: só parede
    for (let k = 0; k < F; k++) { const y = Y0 + k * H; v.add(mx, y, mz, 0.9, 1.05, L + 0.1, c[(i + k) % 3], 0.02, 0, ny); (v.r() < 0.09 ? v.lit.bind(v) : v.add.bind(v))(mx - nx * 0.3, y + 1.05, mz - nz * 0.3, 0.5, 2.4, L + 0.1, v.b.length ? (v.r() < 0.5 ? G1 : G2) : G1); const q = v.b[v.b.length - 1]; q[9] = ny; if (q[10]) q[6] = '#ffc873'; }
  }
  const yt = Y0 + F * H; // coroamento: laje, terraço aceso recuado, cobertura e antena
  for (const [mx, mz, L, ny] of ends) {
    v.add(mx * 1.05, yt, mz * 1.05, 2, 1, L * 1.1, '#efe6d4', 0, 0, ny); v.lit(mx * 0.92, yt + 1, mz * 0.92, 0.5, 4.4, L * 0.8, '#ffd08a'); v.b[v.b.length - 1][9] = ny; v.add(mx * 0.95, yt + 1, mz * 0.95, 0.6, 4.6, 0.3, '#3e4a50', 0, 0, ny); v.add(mx * 1.04, yt + 5.4, mz * 1.04, 2.2, 1.3, L * 1.1, '#d9cfbd', 0, 0, ny);
  }
  v.add(0, yt + 5.6, 0, 20, 1, 34, '#cfc4b2'); v.add(0, yt + 6.6, 0, 10, 3, 14, '#bdb2a0'); v.add(0, yt + 9.6, 0, 0.5, 9, 0.5, '#a8433a');
  return pronto(v);
}

// Morro do Cristo, na Barra: colina baixa de grama em degraus, escadaria, coqueiros e a estátua grande no topo
export function morroCristo() {
  const g = new THREE.Group(), v = new Vox(331), R = 27, H = 8.6, alt = (d) => H * Math.min(1, 1.12 * Math.sqrt(Math.max(0, 1 - (d / R) ** 2)));
  // colina lisa, com manchas de capim de tons próximos
  const hill = new THREE.PlaneGeometry(2 * R, 2 * R, 64, 64).rotateX(-Math.PI / 2), p = hill.attributes.position, col = new Float32Array(p.count * 3), c0 = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z), n = noise2(x * 0.35 + 9, z * 0.35); p.setY(i, d >= R ? -1 : alt(d) + (n - 0.5) * 0.9 * (d > 7 ? 1 : 0) - 0.3); c0.set(MATO[Math.floor(noise2(x * 0.5, z * 0.5 + 4) * 3.99)]).offsetHSL(0, 0, (n - 0.5) * 0.08); col.set([c0.r, c0.g, c0.b], i * 3); }
  hill.setAttribute('color', new THREE.BufferAttribute(col, 3)); hill.computeVertexNormals(); g.add(new THREE.Mesh(hill, lambert('#ffffff', { vertexColors: true })));
  for (let i = 0; i < 46; i++) { const a = v.r() * T, d = 9 + v.r() * 16; if (Math.abs(Math.sin(a) * d) < 3.4 && Math.cos(a) > 0) continue; bush(v, Math.cos(a) * d, alt(d) - 0.5, Math.sin(a) * d, 0.5 + v.r() * 0.7, 14); }
  for (let i = 0; i < 30; i++) { const x = R - i * 0.72, h = alt(x) + 0.1; v.add(x, h - 1.4, 0, 0.8, 1.6, 4, i % 2 ? '#ece2ce' : '#dccfb6'); for (const e of [-1, 1]) v.add(x, h - 1.2, e * 2.2, 0.8, 2, 0.4, '#fbf6ea'); }
  const y = H - 0.3; for (const q of [0, 0.785]) v.add(0, y, 0, 11, 0.5, 11, '#d6ccb8', 0, 0, q);
  for (let i = 0; i < 20; i++) { const a = (i / 20) * T; if (Math.cos(a) > 0.93) continue; v.add(Math.cos(a) * 5.7, y + 0.5, Math.sin(a) * 5.7, 0.3, 0.9, 0.3, '#fbf6ea'); v.add(Math.cos(a) * 5.7, y + 1.3, Math.sin(a) * 5.7, 0.3, 0.2, 1.9, '#fbf6ea', 0, 0, -a); }
  for (let i = 0; i < 12; i++) { const a = Math.PI / 2 + (i / 11) * Math.PI, s = 2 + v.r() * 3; v.add(Math.cos(a) * 27, -0.6, Math.sin(a) * 30, s, 1.2 + v.r() * 1.6, s, PEDRA[i % 4], 0.05, 0, a); }
  g.add(pronto(v));
  const c = cristoVox(0.62); c.rotation.y = Math.PI / 2; c.position.y = y + 0.4; g.add(c);
  return g;
}

// Serra do Mar vista do mirante: cristas em camadas, cada uma mais longe, mais clara e mais azul, com a
// névoa subindo dos vales. Fica na frente em +x; só aparece quando se está no mirante.
export function serraCamadas() {
  const g = new THREE.Group();
  const L = [[95, 13, '#4f7f3f', '#6f9a58', 5], [190, 44, '#4a7a50', '#86ab84', 8], [360, 118, '#5a8a78', '#a3c1b4', 11], [640, 250, '#7aa3a6', '#bcd3d0', 15], [1050, 470, '#9dbcc8', '#d3e2e0', 20]];
  L.forEach(([D, H, c1, c2, f], q) => {
    const n = 220, pos = [], col = [], idx = [], A = new THREE.Color(c1), B = new THREE.Color(c2), W = 1.25, R = 7, c = new THREE.Color();
    for (let i = 0; i <= n; i++) {
      const u = i / n, a = (u - 0.5) * 2 * W, borda = Math.min(1, (1 - Math.abs(u - 0.5) * 2) * 5);
      const pico = 0.5 + 0.3 * Math.sin(u * f + q * 2.1) + 0.18 * Math.sin(u * f * 2.3 + q) + (noise2(u * 60 + q * 9, q) - 0.5) * 0.18 + (noise2(u * 190, q + 4) - 0.5) * (q < 2 ? 0.14 : 0.05);
      const h = H * Math.max(0.1, pico) * borda;
      for (let k = 0; k <= R; k++) {
        const t = k / R, r = D * (1 - 0.14 * (1 - t)); pos.push(Math.cos(a) * r, h * t - 0.5, Math.sin(a) * r);
        const dobra = noise2(u * f * 4 + t * 1.4 * (q % 2 ? 1 : -1), t * 2 + q * 7); c.copy(B).lerp(A, Math.min(1, t * 1.15)); c.offsetHSL(0, 0, (dobra - 0.5) * (0.2 - q * 0.03) * (0.4 + t)); col.push(c.r, c.g, c.b);
      }
      if (i < n) for (let k = 0; k < R; k++) { const p = i * (R + 1) + k, s = p + R + 1; idx.push(p, p + 1, s, s, p + 1, s + 1); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false })));
  });
  // copas na beira do vale, logo depois do deque
  const pal = [undefined, ['#3f7434', '#568f40', '#78ac52', '#477f38'], ['#4f8a44', '#66a04a', '#8aba62', '#477f38']];
  const copas = [41, 42, 43].map((s, i) => tree(s, 3 + i, 3.4, pal[i] || undefined).mesh(true));
  for (let i = 0; i < 9; i++) { const t = copas[i % 3].clone(), a = (i - 4) * 0.27, r = 38 + ((i * 37) % 15); t.position.set(Math.cos(a) * r, -5.6 - (i % 3) * 0.7, Math.sin(a) * r); t.rotation.y = i; t.scale.setScalar(1 + ((i * 7) % 5) * 0.12); g.add(t); }
  return g;
}
