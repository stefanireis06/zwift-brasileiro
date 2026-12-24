import * as THREE from '../../vendor/three.min.js';
import { textTex } from '../pixel.js';
import { buildCorridor, lambert } from './corridor.js';
import { buildings, trees, palms, lamps, people, umbrellas, verge, shrubs, street, placeAt, box, mound, cristo } from './props.js';
import { PREDIOS_ORLA, PREDIOS_BAIXOS, CASAS, CASAS_BAIRRO, igreja } from './marcos2.js';
import { AXIS, MAR, LAGOA, PRAIAS, RELEVO } from './niteroi-mapa.js';
import { mac, bocaTunel } from './marcos4.js';

// Niterói ao pôr do sol, do MAC ao Tibau (15,7 km) e volta: Boa Viagem, Praia das Flechas, Icaraí,
// Estrada Fróes, São Francisco, Charitas, o túnel Charitas–Cafubá, a orla da Lagoa de Piratininga
// e a avenida Acúrcio Torres. Ruas, costa, praias, lagoa e relevo vêm do mapa (niteroi-mapa.js).
// Fim de tarde de verão: sol baixo a oeste, atrás do Rio, céu laranja e lilás.
// Na ida, a baía fica à direita; depois do túnel, a lagoa fica à direita.
const ONE = 15714;

export const NITEROI = {
  id: 'niteroi',
  name: 'Niterói ao pôr do sol',
  mode: 'bike',
  lapKm: 31.4,
  hora: 'pôr do sol',
  goalKm: 31.4,
  short: 'do MAC ao Tibau',
  meta: 'MAC ao Tibau, 31,4 km ida e volta',
  shape: AXIS,
  closedShape: false,
  build: (scene) => buildCorridor(scene, spec()),
};

// trechos (metros no eixo, medidos no mapa)
const INGA = [0, 1180], ICARAI = [1180, 2540], FROES = [2540, 4600], SAOF = [4600, 5400], PONTA = [5400, 5540], CHARITAS = [5540, 6560];
const TUNNEL = [6828, 8092], CAFUBA = [8092, 8440], FAZ = [8440, 8720], ORLA = [8720, 11530], CANAL = [11530, 12450], ACURCIO = [12450, 15420];
const inR = (s, ...l) => l.some(([a, b]) => s >= a && s < b);
// piso de verdade, pelo mapa: faixa no asfalto da avenida, menos do túnel ao começo da orla, onde a ciclovia é separada e de concreto
const CONC = [6702, 9614], RUA = [[0, CONC[0]], [CONC[1], ONE]];
// onde o mapa tem ciclofaixa: linha branca separando dos carros
const FAIXA = [[0, 455], [2596, 4511], [4609, 5553], [5880, CONC[0]], [CONC[1], ONE]];
const FLECHAS = [470, 830], PRAIA = [ICARAI, SAOF, CHARITAS];
const beach = (s) => inR(s, FLECHAS, ...PRAIA);
// onde há casa entre a Estrada Fróes e o mar
const casaMar = (s) => inR(s, [2650, 3230], [3640, 4440]);
const fora = (...l) => (s) => !inR(s, ...l);

// Sol de fim de tarde a oeste-sudoeste, bem baixo, por trás do Pão de Açúcar e do Cristo
const SUN = [-0.86, 0.12, 0.48];

function spec() {
  const tall = ['#efe2cf', '#e6d6c4', '#f1e9dc', '#dcd3c8', '#ead7bf', '#d9d0c6', '#f3dfc9'];
  const mata = ['#3f6a3a', '#4f7a40', '#5f8a48', '#6f8f4a', '#2f5a34'], rua = ['#4f7a40', '#5f8a48', '#6f8f4a', '#e88fb4'];
  const calc = { color: '#d6cbb6', tex: 'slab', texM: 5, y: 0.03 }, asf = { color: '#55545a', tex: 'asphalt', texM: 9, y: 0.01 }, cant = { color: '#cfc7b4', tex: 'slab', texM: 5, y: 0.02 };
  // rua ao lado: pista(s) e calçada até a frente dos prédios. No trecho de concreto há um canteiro antes da avenida
  const via = (s, e, a, b, c) => [{ s, from: e * 2.2, to: e * a, ...(inR(s[0], CONC) ? cant : asf) }, { s, from: e * a, to: e * b, ...asf }, { s, from: e * b, to: e * c, ...calc }];
  return {
    seed: 131,
    oneWay: ONE,
    points: AXIS,
    lane: 1.2,
    // céu laranja embaixo, lilás em cima; luz quente e baixa; sombras compridas e lilases
    palette: { sky: '#6c74b8', horizon: '#ffa266', fog: '#f0a582', ground: '#7d8c58', sun: '#ffb06a', hemiSky: '#e0b2d4', hemiGround: '#7a5f62' },
    sunPos: SUN.map((v) => v * 400),
    sunGlow: 1, night: 0.8,
    sunI: 2.3,
    hemi: 1.25,
    fogNear: 380, fogFar: 3200, ahead: 900,
    groundY: -0.3,
    bands: [
      // onde se pedala
      ...RUA.map((s) => ({ s, from: -2.2, to: 2.2, ...asf, y: 0.025 })),
      { s: CONC, from: -2.2, to: 2.2, color: '#a9a49c', tex: 'path', texM: 4, y: 0.025 },
      ...FAIXA.map((s) => ({ s, from: 2.02, to: 2.18, color: '#f2efe6', y: 0.035 })),
      // lado de terra
      ...via(INGA, 1, 3.4, 12, 15), ...via(ICARAI, 1, 5, 17, 21), ...via(FROES, 1, 3, 9.5, 11.5),
      ...via([SAOF[0], CONC[0]], 1, 5, 23, 28), ...via([CONC[0], TUNNEL[0]], 1, 5, 23, 28), ...via(CAFUBA, 1, 5, 28, 32), ...via(FAZ, 1, 3, 9, 11),
      ...via([ORLA[0], CONC[1]], 1, 3.6, 10.5, 13), ...via([CONC[1], ORLA[1]], 1, 3.6, 10.5, 13), ...via([CANAL[0], ONE], 1, 3, 10.5, 13),
      { s: TUNNEL, from: 2.2, to: 7.5, ...asf }, { s: TUNNEL, from: -2.2, to: -7.5, ...cant },
      // lado da água: calçadão largo nas praias, calçada estreita no costão
      { s: INGA, from: -2.2, to: -7, ...cant },
      ...PRAIA.map((s) => ({ s, from: -2.2, to: -9, color: '#e8ddc8', tex: 'slab', texM: 5, y: 0.02 })),
      { s: FROES, from: -2.2, to: -5, ...cant },
      { s: PONTA, from: -2.2, to: -12, ...cant },
      { s: [CHARITAS[1], TUNNEL[0]], from: -2.2, to: -8, ...cant },
      { s: [TUNNEL[1], FAZ[1]], from: -2.2, to: -6, ...cant },
      { s: ORLA, from: -2.2, to: -4.6, ...cant },
      { s: [CANAL[0], ACURCIO[1]], from: -2.2, to: -6, ...cant },
      { s: [ACURCIO[1], ONE], from: -2.2, to: -4.6, ...cant },
    ],
    props: [
      // Boa Viagem, Ingá e Icaraí: paredão de prédios altos de frente para a baía
      street(PREDIOS_ORLA, { key: 'orla', front: 15.4, sides: [1], salt: 48, skip: (s) => s < 330 || s > 1170, reach: 130 }),
      street(PREDIOS_BAIXOS, { key: 'baixos', front: 15.4, sides: [1], salt: 47, skip: (s) => s < 20 || s > 330 }),
      street(PREDIOS_ORLA, { key: 'orla', front: 21.4, sides: [1], salt: 49, skip: fora([1200, 2520]), reach: 130 }),
      buildings({ every: 30, offset: [62, 104], h: [24, 50], sides: [1], salt: 9, colors: tall, styles: ['balcony', 'band'], clearance: 30, skip: fora([400, 2480]) }),
      palms({ every: 16, offset: [6, 8], sides: [-1], prob: 0.85, skip: (s) => !beach(s) }),
      umbrellas({ every: 12, offset: [14, 34], prob: 0.35, skip: fora(ICARAI) }),
      people({ every: 26, offset: [12, 34], prob: 0.5, sides: [-1], skip: fora(...PRAIA) }),
      // São Francisco e Charitas: casas e prédios baixos do outro lado da avenida
      street(PREDIOS_BAIXOS, { key: 'baixos', front: 28.6, sides: [1], salt: 50, skip: fora([4760, 5250], [5570, 6720]) }),
      trees({ every: 13, offset: [46, 90], sides: [1], prob: 0.7, salt: 20, skip: fora([4640, 6800]), colors: mata }),
      // Estrada Fróes: casas entre a pista e o mar, mata do lado do morro
      street(CASAS, { key: 'casas', front: 6.4, sides: [-1], salt: 53, prob: 0.6, skip: (s) => !casaMar(s) }),
      street(CASAS, { key: 'casas', front: 12, sides: [1], salt: 54, prob: 0.45, skip: fora([2560, 3300], [3820, 4180]) }),
      trees({ every: 9, offset: [24, 70], sides: [1], prob: 0.8, salt: 21, skip: fora(FROES), colors: mata }),
      trees({ every: 14, offset: [6, 14], sides: [-1], prob: 0.5, salt: 22, skip: (s) => !inR(s, FROES) || casaMar(s), colors: mata }),
      // depois do túnel: casas baixas dos dois lados até a lagoa
      street(CASAS_BAIRRO, { key: 'bairro', front: 32.6, sides: [1], salt: 51, skip: fora([8180, 8420]) }),
      street(CASAS_BAIRRO, { key: 'bairro', front: 11.4, sides: [1], salt: 55, skip: fora([8450, 8710]) }),
      street(CASAS_BAIRRO, { key: 'bairro', front: 7, sides: [-1], salt: 56, skip: fora([8180, 8690], [11800, 12080], [12560, 15400]) }),
      street(CASAS_BAIRRO, { key: 'bairro', front: 13.6, sides: [1], salt: 52, skip: (s) => s < 9080 || s > 15420 || inR(s, [11500, 11640]) }),
      street(CASAS_BAIRRO, { key: 'bairro', front: 40, sides: [1], salt: 57, prob: 0.8, skip: (s) => s < 9120 || s > 15300 || inR(s, [11450, 11700]) }),
      trees({ every: 16, offset: [4.6, 5.6], sides: [-1], prob: 0.6, salt: 27, size: [1.7, 2.6], trunk: [2.6, 3.6], skip: (s) => s < CAFUBA[0] + 60 || inR(s, ORLA), colors: rua }),
      trees({ every: 18, offset: [11.3, 12.2], sides: [1], prob: 0.6, salt: 38, size: [1.7, 2.4], trunk: [2.8, 3.6], skip: (s) => s < ORLA[1], colors: rua }),
      trees({ every: 17, offset: [28, 36], sides: [1], prob: 0.8, salt: 28, skip: (s) => s < 9080, colors: rua }),
      // Parque Orla: gramado, brejo e coqueiros entre a pista e a lagoa
      palms({ every: 24, offset: [8, 17], sides: [-1], prob: 0.7, salt: 29, height: [8, 12], skip: fora([8760, 11500], [15430, 15620]) }),
      verge({ every: 3, offset: [5, 9], sides: [-1], prob: 0.7, salt: 31, cap: 500, skip: fora(ORLA) }),
      verge({ every: 3, offset: [5.4, 8], sides: [-1], prob: 0.5, salt: 32, cap: 300, skip: (s) => !inR(s, FROES) || casaMar(s) }),
      { ...shrubs({ every: 6, offset: [3.2, 4.4], sides: [1], prob: 0.5, salt: 37, colors: ['#e05a8a', '#f2c84b', '#d9768a'] }), skip: (s) => !inR(s, [CONC[0], TUNNEL[0]], [CAFUBA[0], CONC[1]]) },
      lamps({ every: 40, offset: [2.9, 2.9], sides: [-1], height: 5, skip: (s) => inR(s, TUNNEL) }),
    ],
    landmarks: [
      { name: 'MAC Niterói', fact: 'Oscar Niemeyer, 1996', s: 115, build: (ctx) => noMapa(ctx, mac(), -1010, 466, 0, Math.PI) },
      { name: 'Praia das Flechas', s: 560, build: () => {} },
      { name: 'Pedra de Itapuca', fact: 'símbolo de Niterói', s: 945, build: (ctx) => { noMapa(ctx, itapuca(1.15), -356, 201, -0.2, 0.5); noMapa(ctx, itapuca(0.8), -200, 150, -0.2, 2); } },
      { name: 'Praia de Icaraí', s: 1330, build: () => {} },
      { name: 'Estrada Fróes', s: 2640, build: () => {} },
      { name: 'Praia de São Francisco', s: 4711, build: (ctx) => {
        // enseada com os barcos do Iate Clube
        for (let i = 0; i < 14; i++) noMapa(ctx, boat(i), 1960 + (i % 4) * 42 - i * 6, 1370 + i * 34, -0.2, i * 0.9);
      } },
      { name: 'Igreja de São Francisco Xavier', fact: 'do tempo dos jesuítas', s: 5479, build: (ctx, s) => {
        const m = mound(34, 7, '#6f8a4c', 2, 1);
        placeAt(ctx, m, s, 81, -0.4);
        placeAt(ctx, igreja({ torres: 1, W: 13, D: 22, trim: '#6f9ac4', porta: '#2f5d8a', seed: 97 }).mesh(true), s, 74, 5.6).rotation.y += Math.PI;
      } },
      { name: 'Praia de Charitas', s: 5700, build: () => {} },
      { name: 'Estação Hidroviária de Charitas', fact: 'Oscar Niemeyer, 2004', s: 6575, build: (ctx) => noMapa(ctx, charitas(), 1725, 3128, 0, 0.15) },
      { name: 'Túnel Charitas–Cafubá', s: TUNNEL[0], build: (ctx) => tunnel(ctx) },
      { name: 'Cafubá', s: 8240, build: () => {} },
      { name: 'Lagoa de Piratininga', s: 9500, build: () => {} },
      { name: 'Canal de Camboatá', s: 11540, build: (ctx) => ponte(ctx, 11562, 11596) },
      { name: 'Piratininga', s: 13400, build: () => {} },
      { name: 'Ilha do Tibau', s: 15440, build: (ctx) => ilhaTibau(ctx) },
      { name: 'Tibau', s: 15600, both: false, build: (ctx, s) => {
        ponte(ctx, 15632, 15680);
        // placa do bairro no retorno
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.4), new THREE.MeshBasicMaterial({ map: signTexture('TIBAU', '#1f4f6a') }));
        sign.position.set(0, 3.2, -0.03);
        sign.rotation.y = Math.PI; // de frente para quem chega
        const verso = sign.clone(); // e legível também para quem volta
        verso.rotation.y = 0;
        verso.position.z = 0.03;
        const g = new THREE.Group();
        g.add(box(0.2, 3, 0.2, lambert('#8d938d'), -2.6), box(0.2, 3, 0.2, lambert('#8d938d'), 2.6), sign, verso);
        placeAt(ctx, g, s, -7);
      } },
    ],
    decor(ctx) {
      agua(ctx);
      relevo(ctx);
      ctx.far = farScenery(ctx);
      ctx.paragliders = paragliders(ctx);
    },
    update(t, ctx, s) {
      updateFar(ctx, s);
      updateParagliders(ctx, t);
    },
  };
}

// Coloca um objeto na posição do mapa (x = leste, z = sul), com o giro em relação ao norte
function noMapa(ctx, o, x, z, y = 0, rot = 0) {
  o.position.set(x, y, z);
  o.rotation.y = rot;
  ctx.group.add(o);
  return o;
}

// ---------- Baía, mar, lagoa e areia, com o contorno do mapa ----------
function agua(ctx) {
  // reflexo do céu do fim de tarde: lilás com brilho laranja
  const mar = lambert('#5268c4', { emissive: '#8a5aa0', emissiveIntensity: 0.38 });
  for (const p of MAR) ctx.group.add(flatPoly(p, mar, -0.18));
  // a baía além do recorte, até o Rio e a ponte
  ctx.group.add(flatPoly([[[-1896, -9000], [-1896, 9000], [-16000, 9000], [-16000, -9000]]], mar, -0.18));
  const lagoa = lambert('#5a72c8', { emissive: '#8a62a8', emissiveIntensity: 0.4 });
  for (const p of LAGOA) ctx.group.add(flatPoly(p, lagoa, -0.18));
  const areia = lambert('#ecd3a8');
  for (const p of PRAIAS) ctx.group.add(flatPoly(p, areia, -0.06));
}
function flatPoly([fora_, ...ilhas], mat, y) {
  const V = (l) => l.map(([x, z]) => new THREE.Vector2(x, -z));
  const sh = new THREE.Shape(V(fora_));
  for (const i of ilhas) sh.holes.push(new THREE.Path(V(i)));
  const g = new THREE.ShapeGeometry(sh, 8);
  g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, mat);
  m.position.y = y;
  return m;
}

// ---------- Morros: a altura de verdade, do relevo por satélite ----------
const LETRAS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJ';
function altura(x, z) {
  const { x0, z0, passo, linhas } = RELEVO;
  const i = (x - x0) / passo, j = (z - z0) / passo, a = Math.floor(i), b = Math.floor(j);
  const h = (p, q) => (linhas[q]?.[p] ? LETRAS.indexOf(linhas[q][p]) * 7 : 0);
  const u = i - a, v = j - b;
  return (h(a, b) * (1 - u) + h(a + 1, b) * u) * (1 - v) + (h(a, b + 1) * (1 - u) + h(a + 1, b + 1) * u) * v;
}
function relevo(ctx) {
  const { axis } = ctx, p = new THREE.Vector3(), cel = 200, grade = new Map();
  for (let s = 0; s < axis.length; s += 15) {
    axis.at(s, 0, p);
    const k = `${Math.floor(p.x / cel)},${Math.floor(p.z / cel)}`;
    if (!grade.has(k)) grade.set(k, []);
    grade.get(k).push([p.x, p.z, inR(s, [TUNNEL[0] - 10, TUNNEL[1] + 10])]);
  }
  // quanto o morro recua para não cair em cima da pista (no túnel, quem cobre é a crista)
  const folga = (x, z) => {
    let d = 400, tun = false;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [px, pz, t] of grade.get(`${Math.floor(x / cel) + a},${Math.floor(z / cel) + b}`) || []) {
      const e = Math.hypot(px - x, pz - z);
      if (e < d) { d = e; tun = t; }
    }
    if (tun) return d < 150 ? 0 : 1;
    const t = Math.min(1, Math.max(0, (d - 80) / 70));
    return t * t * (3 - 2 * t);
  };
  const passo = 50, nx = (RELEVO.linhas[0].length - 1) * 2 + 1, nz = (RELEVO.linhas.length - 1) * 2 + 1;
  const pos = [], cor = [], idx = [], alt = [], c = new THREE.Color(), verdes = ['#5b7046', '#4f6a42', '#62764a', '#56704a'].map((k) => new THREE.Color(k));
  const ruido = (i, j) => { const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n); };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = RELEVO.x0 + i * passo, z = RELEVO.z0 + j * passo, h = altura(x, z) * folga(x, z), n = ruido(i, j);
    alt.push(h);
    pos.push(x + (n - 0.5) * 14, h > 1 ? h * (0.96 + n * 0.08) : -4, z + (ruido(j, i) - 0.5) * 14);
    c.copy(verdes[Math.floor(n * 4)]).multiplyScalar(0.94 + n * 0.12);
    cor.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + nx;
    if (Math.max(alt[a], alt[a + 1], alt[b], alt[b + 1]) > 1) idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const mat = lambert('#ffffff', { vertexColors: true, flatShading: true, side: THREE.DoubleSide });
  const malha = (P, C, I) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.userData.morro = true;
    ctx.group.add(m);
  };
  malha(pos, cor, idx);
  // crista sobre o túnel: a mesma altura do mapa, sem entrar no tubo
  const LATS = [-215, -165, -125, -95, -60, -30, -12, 0, 12, 30, 60, 95, 125, 165, 215], n = 48, P = [], C = [], I = [], m = LATS.length;
  for (let i = 0; i <= n; i++) {
    const s = TUNNEL[0] + 6 + (i / n) * (TUNNEL[1] - TUNNEL[0] - 12), e = Math.min(1, Math.min(i, n - i) / 6);
    LATS.forEach((lat, k) => {
      axis.at(s, lat, p);
      const boca = 13 * (1 - (lat / 215) ** 2) - 0.5, real = Math.max(Math.abs(lat) < 40 ? 15 : 0, altura(p.x, p.z) - 1);
      P.push(p.x, boca + (real - boca) * e, p.z);
      c.copy(verdes[(i + k) % 4]);
      C.push(c.r, c.g, c.b);
    });
    if (i < n) for (let k = 0; k < m - 1; k++) { const a = i * m + k, b = a + m; I.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  malha(P, C, I);
}

// ---------- Pontes baixas sobre os canais da lagoa e a Ilha do Tibau ----------
function ponte(ctx, a, b) {
  const { axis } = ctx, p = new THREE.Vector3(), g = new THREE.Group(), madeira = lambert('#e6dcc8'), n = Math.round((b - a) / 3);
  for (const e of [-3.4, 3.4]) {
    for (let i = 0; i <= n; i++) {
      const s = a + ((b - a) * i) / n, o = new THREE.Group();
      o.add(box(0.22, 1.2, 0.22, madeira));
      if (i < n) o.add(box(0.14, 0.14, 3.1, madeira, 0, 1.05, 1.5), box(0.1, 0.1, 3.1, madeira, 0, 0.55, 1.5));
      axis.at(s, e, p);
      o.position.copy(p);
      o.rotation.y = axis.heading(s + 1.5);
      g.add(o);
    }
  }
  ctx.group.add(g);
}
function ilhaTibau(ctx) {
  // ilha baixa com mata dentro da lagoa (o contorno é o do mapa)
  noMapa(ctx, mound(58, 8, '#5f7a44', 2, 0.75), 2100, 5038, -0.3);
  const copa = lambert('#4f7a40'), copa2 = lambert('#6a8a48'), tronco = lambert('#6f5a44');
  for (let i = 0; i < 34; i++) {
    const a = i * 2.4, r = 12 + ((i * 37) % 46), x = Math.cos(a) * r, z = Math.sin(a) * r * 0.7, y = Math.max(0, 7 * (1 - (r / 60) ** 2)), h = 3 + (i % 4);
    const t = new THREE.Group(), b = new THREE.Mesh(new THREE.IcosahedronGeometry(3 + (i % 3), 1), i % 3 ? copa : copa2);
    b.position.y = h + 2;
    t.add(box(0.5, h, 0.5, tronco), b);
    noMapa(ctx, t, 2100 + x, 5038 + z, y - 0.3);
  }
}

// ---------- Túnel Charitas–Cafubá (2017): tubo com teto em arco, luminárias e portais de concreto ----------
function tunnel(ctx) {
  const { axis } = ctx;
  const W = 7.5, H = 5.2, ARCH = 3.4;
  const prof = [];
  prof.push([-W, -0.2], [-W, H]);
  for (let k = 1; k < 8; k++) {
    const a = Math.PI - (k / 8) * Math.PI;
    prof.push([Math.cos(a) * W, H + Math.sin(a) * ARCH]);
  }
  prof.push([W, H], [W, -0.2]);
  const n = Math.ceil((TUNNEL[1] - TUNNEL[0]) / 8);
  const pos = [], col = [], idx = [];
  const p = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const s = TUNNEL[0] + (i / n) * (TUNNEL[1] - TUNNEL[0]);
    for (const [lat, y] of prof) {
      axis.at(s, lat, p);
      pos.push(p.x, y, p.z);
      // faixa clara de azulejo embaixo, concreto escuro em cima
      const c = y < 2.2 ? [0.78, 0.74, 0.68] : [0.36, 0.33, 0.36];
      col.push(...c);
    }
  }
  const m = prof.length;
  for (let i = 0; i < n; i++) for (let k = 0; k < m - 1; k++) {
    const a = i * m + k, b = a + m;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const tube = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: '#3a2614', emissiveIntensity: 0.5 }));
  ctx.group.add(tube);
  // luminárias amarelas no teto, dos dois lados
  const count = Math.floor((TUNNEL[1] - TUNNEL[0]) / 14) * 2;
  const lamp = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.18, 2.2), new THREE.MeshBasicMaterial({ color: '#ffd59a' }), count);
  const I4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
  let k = 0;
  for (let s = TUNNEL[0] + 7; s < TUNNEL[1] - 7 && k < count; s += 14) {
    for (const lat of [-3.2, 3.2]) {
      axis.at(s, lat, p);
      p.y = H + ARCH * 0.85;
      Q.setFromAxisAngle(up, axis.heading(s));
      lamp.setMatrixAt(k++, I4.compose(p, Q, S));
    }
  }
  lamp.count = k;
  ctx.group.add(lamp);
  // bocas: arcos de concreto com o nome, virados para quem chega
  for (const [s, flip, lado] of [[TUNNEL[0], Math.PI / 2, 1], [TUNNEL[1], -Math.PI / 2, -1]]) placeAt(ctx, bocaTunel('TÚNEL CHARITAS–CAFUBÁ', lado), s, 0).rotation.y += flip;
}

// ---------- Marcos ----------
function signTexture(text, bg) {
  const cv = document.createElement('canvas');
  cv.width = 768;
  cv.height = 112;
  const c = cv.getContext('2d');
  c.fillStyle = bg;
  c.fillRect(0, 0, 768, 112);
  c.strokeStyle = 'rgba(255,255,255,0.6)';
  c.lineWidth = 5;
  c.strokeRect(8, 8, 752, 96);
  c.fillStyle = '#ffffff';
  c.font = 'bold 60px Geist, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, 384, 60, 720);
  const t = textTex(new THREE.CanvasTexture(cv));
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function itapuca(k = 1) {
  // Pedra de Itapuca: rocha arredondada na beira do mar, entre a Praia das Flechas e a de Icaraí
  const g = new THREE.Group();
  g.scale.setScalar(k);
  const a = mound(9, 10, '#7a6a5e', 1, 0.8);
  const b = mound(6, 8, '#6e6054', 1, 1);
  b.position.set(9, 0, 3);
  const c = mound(5, 5, '#857565', 1, 1);
  c.position.set(-7, 0, -4);
  g.add(a, b, c);
  return g;
}

function charitas() {
  // Estação Hidroviária de Charitas (Niemeyer, 2004): restaurante em disco sobre uma haste,
  // prédio baixo branco, píer comprido e o catamarã atracado
  const g = new THREE.Group();
  const white = lambert('#f4f1ea');
  g.add(box(30, 6, 16, white), box(31, 0.6, 17, white, 0, 6));
  g.add(box(28, 2.6, 0.2, lambert('#40475a', { emissive: '#ffb070', emissiveIntensity: 0.4 }), 0, 2.2, 8.1));
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 9, 14), white);
  stem.position.set(-20, 4.5, -10);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(9, 4, 4, 28), white);
  disc.position.set(-20, 10, -10);
  const win = new THREE.Mesh(new THREE.CylinderGeometry(9.05, 8, 1.4, 28, 1, true), lambert('#40475a', { emissive: '#ffb070', emissiveIntensity: 0.5 }));
  win.position.set(-20, 11, -10);
  g.add(stem, disc, win);
  g.add(box(4, 0.6, 70, lambert('#cfc6b4'), 8, -0.2, -40));
  const cat = new THREE.Group();
  cat.add(box(5, 1.6, 26, lambert('#f4f1ea')), box(4, 2.2, 14, lambert('#2f6a8a'), 0, 1.6, -2));
  cat.position.set(14, -0.2, -58);
  g.add(cat);
  return g;
}

function boat(i) {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.6, 6, 8).rotateX(Math.PI / 2), lambert(['#f4f1ea', '#2b5fa0', '#d9a03a', '#c4513c'][i % 4]));
  hull.scale.y = 0.5;
  hull.position.y = 0.4;
  g.add(hull);
  if (i % 2 === 0) {
    g.add(box(0.14, 8, 0.14, lambert('#d9d6cf'), 0, 0.6, 0.3));
    const sail = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, 7), new THREE.Vector2(2.6, 0.5)])), lambert('#fbf3ea', { side: THREE.DoubleSide }));
    sail.rotation.y = Math.PI / 2;
    sail.position.set(0, 1, 0.3);
    g.add(sail);
  } else g.add(box(1.4, 1, 2, lambert('#f4f1ea'), 0, 0.6, -0.5));
  return g;
}

// ---------- O Rio do outro lado da baía (silhuetas contra o pôr do sol) ----------
// Ficam presas à câmera, mas cada uma no rumo real a partir de onde a ciclista está:
// a distância é encolhida para caber dentro do céu, e o tamanho junto, então o ângulo fica certo.
const FAR = [
  // [nome, x, z, raio, altura, achatamento] em metros reais a partir de Icaraí
  ['pao', -4138, 4950, 170, 396, 0.7],
  ['urca', -4896, 5073, 300, 220, 0.8],
  ['corcovado', -9659, 5317, 700, 710, 0.6],
  ['doisirmaos', -12681, 9443, 380, 530, 0.8],
  ['tijuca', -12500, 3000, 1500, 1020, 0.5],
  ['babilonia', -6500, 6300, 420, 240, 0.8],
];
function farScenery(ctx) {
  const holder = new THREE.Group();
  holder.userData.followCamera = true;
  const inner = new THREE.Group();
  holder.add(inner);
  const dusk = '#6a4f78';
  const items = [];
  FAR.forEach(([name, x, z, r, h, sq], i) => {
    const m = mound(1, 1, i % 2 ? dusk : '#5f4870', 2, sq);
    m.material.fog = false;
    m.material.emissive = new THREE.Color('#3a2440');
    m.material.emissiveIntensity = 0.5;
    const o = new THREE.Group();
    o.add(m);
    m.scale.set(r, h, r);
    inner.add(o);
    items.push({ o, x, z });
    if (name === 'corcovado') {
      const c = cristo(1.4);
      c.traverse((k) => k.material && (k.material = lambert('#f6d2b0', { emissive: '#e08a5a', emissiveIntensity: 0.4, fog: false })));
      c.position.y = h;
      // o Cristo é pequeno de verdade: aumentado para aparecer como ponto claro no alto do morro
      c.scale.setScalar(4);
      o.add(c);
    }
  });
  // centro do Rio e orla: fileira de prédios baixos na linha do horizonte
  const sky = new THREE.Group();
  const bm = lambert('#5a4468', { fog: false, emissive: '#2e1c38', emissiveIntensity: 0.5 });
  let a = 7;
  const r = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 60; i++) {
    const w = 60 + r() * 120, hh = 30 + r() * (i > 18 && i < 34 ? 150 : 60);
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, hh, 60), bm);
    b.position.set(-2400 + i * 80 + r() * 30, hh / 2, r() * 200);
    sky.add(b);
  }
  const city = new THREE.Group();
  city.add(sky);
  city.rotation.y = 1.25;
  inner.add(city);
  items.push({ o: city, x: -7000, z: 1200 });
  // Ponte Rio–Niterói ao norte: tabuleiro comprido sobre pilares, com o vão central mais alto
  const bridge = new THREE.Group();
  const bmat = lambert('#7a6488', { fog: false, emissive: '#3a2440', emissiveIntensity: 0.4 });
  bridge.add(new THREE.Mesh(new THREE.BoxGeometry(8000, 18, 30), bmat).translateY(60));
  for (let i = 0; i < 40; i++) {
    const x = -4000 + i * 205;
    const hgt = Math.abs(x - 600) < 400 ? 72 : 60;
    bridge.add(new THREE.Mesh(new THREE.BoxGeometry(14, hgt, 14), bmat).translateX(x).translateY(hgt / 2));
  }
  const bw = new THREE.Group();
  bw.add(bridge);
  bw.rotation.y = -0.05;
  inner.add(bw);
  items.push({ o: bw, x: -4700, z: -2900 });
  ctx.group.add(holder);
  return { holder, items, rider: new THREE.Vector3() };
}
function updateFar(ctx, s) {
  const f = ctx.far;
  if (!f) return;
  ctx.axis.at(s, 0, f.rider);
  for (const it of f.items) {
    const dx = it.x - f.rider.x, dz = it.z - f.rider.z;
    const D = Math.hypot(dx, dz);
    const k = 2300 / Math.max(D, 2400);
    it.o.position.set(dx * k, -2.5 * k, dz * k);
    it.o.scale.setScalar(k * 1.5); // um pouco maiores que o real, para lerem no pixel
  }
}

// ---------- Parapentes sobre o Parque da Cidade ----------
function paragliders(ctx) {
  const list = [];
  const cols = ['#ff6b4a', '#f2c84b', '#4a8ad8', '#e88fb4', '#2f9a8a'];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group();
    const wing = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 2.2, 12, 1, true, -0.9, 1.8).rotateZ(Math.PI / 2), lambert(cols[i], { side: THREE.DoubleSide }));
    wing.position.y = 4;
    const pilot = box(0.6, 1, 0.6, lambert('#2a2a32'), 0, -4);
    g.add(wing, pilot);
    ctx.group.add(g);
    list.push({ g, cx: 2500 + (i % 3) * 140, cz: 2620 + i * 60, r: 60 + i * 25, h: 260 + i * 30, ph: i * 1.3 });
  }
  return list;
}
function updateParagliders(ctx, t) {
  for (const p of ctx.paragliders || []) {
    const a = t * 0.05 + p.ph;
    p.g.position.set(p.cx + Math.cos(a) * p.r, p.h + Math.sin(t * 0.2 + p.ph) * 6, p.cz + Math.sin(a) * p.r);
    p.g.rotation.y = -a;
  }
}
