import * as THREE from '../../vendor/three.min.js';
import { buildCorridor, lambert, geo } from './corridor.js';
import { buildings, trees, lamps, people, shrubs, verge, placeAt, box } from './props.js';
import { facadeMat } from './facade.js';
import { mat, bx, glassMat, slantBox } from './arch.js';

// Ciclovia do Rio Pinheiros: margem oeste, do Villa-Lobos à Ponte João Dias (10 km) e volta.
// Indo para o sul, o rio fica à esquerda; à direita, a linha do trem e a Marginal.
// Do outro lado do rio, as torres da Berrini e a Ponte Estaiada.
const AXIS = [[0, 0], [260, 900], [380, 1900], [300, 2900], [520, 3900], [900, 4800], [1100, 5800], [1050, 6800], [1250, 7800], [1600, 8800], [1750, 9700], [1800, 10000]];

export const PINHEIROS = {
  id: 'pinheiros',
  name: 'Ciclovia do Rio Pinheiros',
  mode: 'bike',
  lapKm: 20,
  goalKm: 20,
  short: 'idas e voltas',
  meta: 'Villa-Lobos à Ponte João Dias, 20 km ida e volta',
  shape: AXIS,
  closedShape: false,
  build: (scene) => buildCorridor(scene, spec()),
};

const RIVER = [5, 88];
const BRIDGES = [
  ['Ponte Cidade Universitária', 1300],
  ['Ponte Eusébio Matoso', 2700],
  ['Ponte Cidade Jardim', 3900],
  ['Ponte do Morumbi', 8600],
];

function spec() {
  const glass = ['#7f9cab', '#8aa7b4', '#6f8c9c', '#a6b9c2', '#5f7f90'];
  const west = ['#e2dccf', '#d6d9d4', '#efe2c6', '#cfd5cf', '#e8e2d6'];
  return {
    seed: 91,
    oneWay: 10000,
    points: AXIS,
    lane: 1.2,
    palette: { sky: '#79b2df', horizon: '#ece9dc', fog: '#e3e1d4', ground: '#86a45c', sun: '#ffeccb', hemiGround: '#8a9a62' },
    fogNear: 90, fogFar: 1100, ahead: 900,
    bands: [
      { from: -2.2, to: 2.2, color: '#b5483a', y: 0.025 },
      { from: 2.2, to: 5, color: '#8fb05f', y: 0.0 },
      // o rio, com margem de pedra
      { from: RIVER[0], to: RIVER[0] + 1.5, color: '#b9b2a2', y: 0.0 },
      { from: RIVER[0] + 1.5, to: RIVER[1] - 1.5, color: '#4f8a8c', y: -0.18, emissive: '#0f3a3c', emissiveI: 0.3, step: 16 },
      { from: RIVER[1] - 1.5, to: RIVER[1], color: '#b9b2a2', y: 0.0 },
      { from: RIVER[1], to: RIVER[1] + 6, color: '#86a45c', y: 0.0 },
      { from: RIVER[1] + 6, to: RIVER[1] + 30, color: '#55575a', y: 0.01 },
      // à direita: canteiro, trilhos da linha 9 e a Marginal
      { from: -2.2, to: -6, color: '#8fb05f', y: 0.0 },
      { from: -6, to: -13, color: '#8d857a', y: 0.03 },
      { from: -8.4, to: -8.0, color: '#4a4440', y: 0.06 },
      { from: -11.0, to: -10.6, color: '#4a4440', y: 0.06 },
      { from: -13, to: -16, color: '#86a45c', y: 0.0 },
      { from: -16, to: -40, color: '#55575a', y: 0.01 },
      { from: -40, to: -46, color: '#cfc7b6', y: 0.03 },
    ],
    props: [
      trees({ every: 11, offset: [3.2, 4.2], sides: [1], prob: 0.6, size: [1.8, 3], trunk: [2, 3.5], salt: 13 }),
      verge({ every: 2.6, offset: [2.8, 5.4], sides: [-1], prob: 0.7, cap: 500 }),
      verge({ every: 3, offset: [2.8, 4.4], sides: [1], prob: 0.6, salt: 25, cap: 400 }),
      shrubs({ every: 5, offset: [3.6, 4.4], sides: [-1], prob: 0.5, colors: ['#e05a8a', '#f2c84b', '#8f6ad8'] }),
      lamps({ every: 45, offset: [2.7, 2.7], sides: [-1], height: 5 }),
      people({ every: 70, offset: [0.6, 1.4], prob: 0.4, sides: [1, -1] }),
      // margem oeste: prédios médios; leste: torres de vidro
      buildings({ every: 26, offset: [54, 70], h: [22, 50], sides: [-1], colors: west, styles: ['grid', 'balcony'], clearance: 30 }),
      buildings({ every: 22, offset: [130, 150], h: [50, 120], w: [22, 34], d: [22, 30], sides: [1], salt: 31, colors: glass, styles: ['tall', 'band'], clearance: 40 }),
      buildings({ every: 30, offset: [170, 260], h: [30, 70], sides: [1], salt: 37, colors: west, styles: ['grid', 'band'], clearance: 40 }),
      trains(),
    ],
    landmarks: [
      { name: 'Parque Villa-Lobos', s: 160, build: (ctx, s) => {
        const lawn = new THREE.Mesh(new THREE.PlaneGeometry(260, 300).rotateX(-Math.PI / 2), lambert('#7fae55'));
        placeAt(ctx, lawn, s, -180, 0.02);
        for (let i = 0; i < 26; i++) {
          const t = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), lambert(['#4f8a40', '#5f9a48', '#3f7a3a'][i % 3], { flatShading: true }));
          const k = 4 + (i % 4);
          t.scale.set(k, k * 0.8, k);
          placeAt(ctx, t, s - 120 + (i % 7) * 40, -70 - Math.floor(i / 7) * 45, k * 0.9);
          const trunk = box(0.6, k, 0.6, lambert('#5b4636'));
          placeAt(ctx, trunk, s - 120 + (i % 7) * 40, -70 - Math.floor(i / 7) * 45, 0);
        }
      } },
      ...BRIDGES.map(([name, s]) => ({ name, s, build: (ctx) => (s === 1300 ? ponteUSP(ctx, s) : bridge(ctx, s)) })),
      { name: 'Jockey Club', s: 4300, build: (ctx, s) => {
        const g = new THREE.Group();
        g.add(box(120, 10, 26, facadeMat('#efe7d4', { style: 'arch', ground: 4 })));
        const roof = box(124, 1.2, 32, lambert('#4a7f9a'), 0, 10);
        g.add(roof);
        const track = new THREE.Mesh(new THREE.RingGeometry(60, 70, 40).rotateX(-Math.PI / 2), lambert('#c9a77a'));
        track.scale.z = 0.5;
        track.position.set(0, 0.05, -50);
        g.add(track);
        placeAt(ctx, g, s, 150).rotation.y += Math.PI / 2;
      } },
      { name: 'Usina de Traição', s: 5600, build: (ctx, s) => {
        const g = new THREE.Group();
        const brick = lambert('#b0654a');
        g.add(box(30, 14, 40, brick));
        const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 24, 6, 4).rotateY(Math.PI / 4), lambert('#6e3f30'));
        roof.scale.set(0.9, 1, 1.2);
        roof.position.y = 17;
        g.add(roof, box(6, 24, 6, brick, 18, 0, 14));
        placeAt(ctx, g, s, -62);
      } },
      { name: 'Ponte Estaiada', s: 7000, build: (ctx, s) => estaiada(ctx, s) },
      { name: 'Torres da Berrini', s: 7600, build: (ctx, s) => berrini(ctx, s) },
      { name: 'Ponte João Dias', s: 9900, both: false, build: (ctx) => bridge(ctx, 9900) },
    ],
  };
}

// Ponte comum: tabuleiro de concreto sobre o rio e por cima da ciclovia
function bridge(ctx, s) {
  const g = new THREE.Group();
  const conc = lambert('#c4bfb3');
  g.add(box(150, 1.6, 16, conc, 20, 9));
  g.add(box(150, 1.1, 0.5, lambert('#e3ddd0'), 20, 10.6, 7.8), box(150, 1.1, 0.5, lambert('#e3ddd0'), 20, 10.6, -7.8));
  for (const x of [-48, -20, 4, 30, 58, 86]) g.add(box(2.2, 9, 6, conc, x, 0));
  // a ponte cruza a rota: o comprimento (x local) fica atravessado
  placeAt(ctx, g, s, 0);
}

// Ponte Estaiada: mastro em X de 138 m com cabos em leque segurando duas pistas curvas
function estaiada(ctx, s) {
  const g = new THREE.Group();
  const white = lambert('#f3f1ea', { emissive: '#3a3a36', emissiveIntensity: 0.15 });
  const H = 138;
  const legA = new THREE.Mesh(new THREE.BoxGeometry(4, H, 6).translate(0, H / 2, 0), white);
  legA.rotation.z = 0.11;
  const legB = legA.clone();
  legB.rotation.z = -0.11;
  g.add(legA, legB);
  // duas pistas em curva, uma de cada lado do mastro
  for (const side of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-150, 10, side * 60), new THREE.Vector3(-60, 10, side * 24), new THREE.Vector3(0, 10, side * 10),
      new THREE.Vector3(60, 10, side * 24), new THREE.Vector3(150, 10, side * 60),
    ]);
    const deck = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 4, 4, false), lambert('#cfcac0'));
    deck.scale.y = 0.35;
    deck.position.y = 6.5;
    g.add(deck);
    const mat = new THREE.LineBasicMaterial({ color: '#f8f6f0' });
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const p = curve.getPoint(0.08 + (i / 14) * 0.84);
      pts.push(new THREE.Vector3(0, H * 0.62 + i * 1.6, side * 2), p.clone().setY(10));
    }
    g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), mat));
  }
  placeAt(ctx, g, s, RIVER[1] / 2).rotation.y += Math.PI / 2;
}

// Trem da linha 9 passando de vez em quando nos trilhos ao lado
function trains() {
  return {
    every: 900, offset: [9.5, 9.5], sides: [-1], salt: 97, jitter: 0.3,
    parts: [
      { geo: geo.box(), mat: lambert('#d8dcde'), cap: 40 },
      { geo: geo.box(), mat: lambert('#3e6fa8'), cap: 40 },
      { geo: geo.box(), mat: lambert('#2b3a44', { emissive: '#0d1a22', emissiveIntensity: 0.4 }), cap: 40 },
    ],
    place(r, add) {
      for (let i = 0; i < 4; i++) {
        const z = -i * 21;
        add(0, 0, 0.6, z, 3, 3.4, 20);
        add(1, 0, 1.0, z, 3.05, 0.5, 20.05);
        add(2, 0, 2.2, z, 3.1, 0.9, 18);
      }
    },
  };
}

// Ponte Cidade Universitária (aproximada): duas pistas paralelas sobre vigas de concreto de altura
// variável (mais altas nos pilares), pilares-parede, barreiras e postes, e a estação Cidade Universitária
// da linha 9 logo ao lado, com cobertura curva e passarela até a ponte. Diferente das pontes comuns.
function ponteUSP(ctx, s) {
  const g = new THREE.Group();
  const conc = mat('#cdc7ba'), concD = mat('#b3ac9e'), barrier = mat('#e6e1d6');
  const TOP = 10.6, PIERS = [-42, 4, 46, 88], X0 = -58, X1 = 100;
  // vigas: perfil em mísula, extrudado ao longo da largura de cada pista
  const prof = new THREE.Shape();
  const depth = (x) => {
    let d = 1.3;
    for (const p of PIERS) d = Math.max(d, 4.2 - Math.abs(x - p) * 0.13);
    return d;
  };
  prof.moveTo(X0, TOP);
  prof.lineTo(X1, TOP);
  for (let x = X1; x >= X0; x -= 2) prof.lineTo(x, TOP - depth(x));
  prof.closePath();
  const girder = new THREE.ExtrudeGeometry(prof, { depth: 7.4, bevelEnabled: false });
  for (const z of [-8.6, 1.2]) {
    const m = new THREE.Mesh(girder, conc);
    m.position.z = z;
    g.add(m);
    // laje um pouco mais larga, barreiras e faixa de asfalto
    bx(g, X1 - X0, 0.45, 9, conc, (X0 + X1) / 2, TOP, z + 3.7);
    bx(g, X1 - X0, 0.06, 7.6, mat('#4f5052'), (X0 + X1) / 2, TOP + 0.45, z + 3.7);
    for (const e of [-4.3, 4.3]) bx(g, X1 - X0, 1, 0.45, barrier, (X0 + X1) / 2, TOP + 0.45, z + 3.7 + e);
  }
  // pilares-parede sob as duas pistas
  for (const x of PIERS) {
    bx(g, 2.4, TOP - 4.2, 17, concD, x, 0, 0);
    bx(g, 3.4, 0.8, 18, conc, x, TOP - 4.6, 0);
  }
  // postes de luz no canteiro central
  for (let x = X0 + 8; x < X1; x += 18) {
    bx(g, 0.2, 8, 0.2, mat('#5a5f60'), x, TOP + 0.45, 0);
    bx(g, 0.15, 0.15, 3.6, mat('#5a5f60'), x, TOP + 8.3, 0);
    for (const dz of [-1.8, 1.8]) bx(g, 0.5, 0.25, 0.8, mat('#fff2d0', { emissive: '#ffe2a0', emissiveIntensity: 0.4 }), x, TOP + 8.1, dz);
  }
  // carros parados no trânsito
  const carCols = ['#c8402e', '#e8e8e8', '#2f4a6a', '#3a3a3a', '#d8b04a'];
  for (let i = 0; i < 10; i++) {
    const z = (i % 2 ? -4.9 : 4.9) + (i % 4 < 2 ? -1.6 : 1.6);
    bx(g, 4.2, 1.4, 1.8, mat(carCols[i % 5]), X0 + 12 + i * 14, TOP + 0.5, z);
  }
  // estação Cidade Universitária: plataforma sobre os trilhos (lado direito), cobertura curva metálica
  const SX = -9.4, SZ0 = 12, SL = 70;
  bx(g, 3.2, 1, SL, mat('#cfc8b8'), SX, 0, SZ0 + SL / 2);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, SL, 24, 1, true, -0.55, 1.1), mat('#c9d2d6', { side: THREE.DoubleSide }));
  roof.rotation.x = -Math.PI / 2;
  roof.position.set(SX, -0.6, SZ0 + SL / 2);
  g.add(roof);
  for (let i = 0; i <= 7; i++) for (const dx of [-3.6, 3.6]) bx(g, 0.25, 7.6, 0.25, mat('#6a7478'), SX + dx, 0, SZ0 + i * (SL / 7));
  // passarela coberta da estação até a ponte
  bx(g, 3, 0.4, 3.5, conc, SX, TOP - 0.2, 9.2);
  bx(g, 3, 3.6, 3.5, glassMat('#8fb0bc', { cellW: 1.2, cellH: 3.6, w: 3.5, h: 3.6 }), SX, TOP + 0.2, 9.2);
  bx(g, 3, 7.5, 3, mat('#d8d2c4'), SX, 0, SZ0 + 1.5); // torre de escada
  placeAt(ctx, g, s, 0);
}

// Torres da Berrini (aproximadas, do lado da cidade): torres de vidro diferentes entre si, como na
// paisagem real da Marginal: o Centro Empresarial Nações Unidas (torre norte alta de vidro verde e
// duas mais baixas), as quatro torres do Rochaverá com topo inclinado e uma torre de coroa recortada.
function berrini(ctx, s) {
  const tower = (geo, m, sOff, lat, rot = 0) => {
    const t = new THREE.Mesh(geo, m);
    placeAt(ctx, t, s + sOff, lat).rotation.y += rot;
    return t;
  };
  const glass = (tint, w, h, mul = '#dfe7ea', cellW = 1.5) => glassMat(tint, { cellW, cellH: 3.8, w, h, mullion: mul });
  // CENU: torre norte de planta triangular, verde, 158 m, com coroa de vidro
  const tri = new THREE.Shape();
  tri.moveTo(-20, -14); tri.lineTo(20, -14); tri.lineTo(4, 18); tri.lineTo(-4, 18); tri.closePath();
  const triGeo = new THREE.ExtrudeGeometry(tri, { depth: 158, bevelEnabled: false }).rotateX(-Math.PI / 2);
  tower(triGeo, glass('#4f8a7a', 1, 1, '#cfe0d8'), -80, 130); // extrusão tem UV em metros
  const crown = new THREE.ExtrudeGeometry(tri, { depth: 10, bevelEnabled: false }).rotateX(-Math.PI / 2).scale(0.8, 1, 0.8).translate(0, 158, 0);
  tower(crown, mat('#9fc8bc', { transparent: true, opacity: 0.6 }), -80, 130);
  for (const [o, l, h] of [[-150, 150, 110], [-20, 170, 100]]) {
    tower(new THREE.BoxGeometry(32, h, 26).translate(0, h / 2, 0), glass('#5f9488', 32, h, '#cfe0d8'), o, l);
    tower(new THREE.BoxGeometry(20, 6, 16).translate(0, h + 3, 0), mat('#dfe5e2'), o, l);
  }
  // Rochaverá: quatro torres de vidro azul com o topo cortado em diagonal
  [[60, 125, 115], [110, 150, 100], [160, 128, 92], [210, 155, 80]].forEach(([o, l, h], i) => {
    tower(slantBox(28, h, 24, 14), glass('#5a7f9e', 28, h, '#e6edf2'), o, l, i % 2 ? Math.PI : 0);
  });
  // torre de coroa recortada com heliponto
  tower(new THREE.BoxGeometry(30, 130, 30).translate(0, 65, 0), glass('#7d97a8', 30, 130, '#e8eef0', 2), 300, 140, 0.4);
  tower(new THREE.BoxGeometry(22, 8, 22).translate(0, 134, 0), glass('#a8c0cc', 22, 8), 300, 140, 0.4);
  tower(new THREE.CylinderGeometry(9, 9, 0.6, 20).translate(0, 138.3, 0), mat('#d8d8d0'), 300, 140);
  // embasamentos de pedra clara
  for (const [o, l] of [[-80, 130], [135, 140], [300, 140]]) tower(new THREE.BoxGeometry(60, 6, 40).translate(0, 3, 0), mat('#d9d3c6'), o, l);
}

