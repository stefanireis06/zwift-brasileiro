import * as THREE from '../../vendor/three.min.js';
import { buildCorridor, lambert, geo } from './corridor.js';
import { buildings, trees, lamps, people, shrubs, verge, placeAt, box } from './props.js';
import { facadeMat } from './facade.js';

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
      ...BRIDGES.map(([name, s]) => ({ name, s, build: (ctx) => bridge(ctx, s) })),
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
      { name: 'Torres da Berrini', s: 7600, build: (ctx, s) => {
        const tones = ['#5f8199', '#7a97a8', '#4f6f86', '#93aab7'];
        for (let i = 0; i < 7; i++) {
          const h = 90 + ((i * 37) % 70);
          const t = new THREE.Mesh(geo.box(), facadeMat(tones[i % 4], { style: 'tall', ground: 6 }));
          t.scale.set(26, h, 26);
          placeAt(ctx, t, s - 300 + i * 95, 118 + (i % 2) * 40);
        }
      } },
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
  placeAt(ctx, g, s, 0).rotation.y += Math.PI / 2;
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
