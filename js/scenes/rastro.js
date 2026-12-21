import * as THREE from '../../vendor/three.min.js';
import { buildCorridor, lambert, geo } from './corridor.js';
import { shrubs, verge, placeAt, box, mound } from './props.js';
import { swayMaterial } from '../look.js';

// Serra do Rio do Rastro (SC-390): de Lauro Müller ao Mirante, 12 km de curvas, e volta.
// Plana de propósito (bike parada); o que dá a sensação de serra é o paredão de arenito em camadas
// de um lado, o vale com mar de nuvens do outro e as curvas famosas ao fundo, no alto.
const AXIS = [
  [0, 0], [480, 180], [960, 80], [1440, 260], [1920, 160], [2400, 340], [2880, 240], [3360, 420], [3840, 320], [4320, 500], [4800, 400], [5280, 580], [5760, 480], [6240, 660], [6720, 560], [7200, 740], [7680, 640],
];

export const RASTRO = {
  id: 'rastro',
  name: 'Serra do Rio do Rastro',
  mode: 'bike',
  lapKm: 24,
  goalKm: 24,
  short: 'idas e voltas',
  meta: 'Lauro Müller ao Mirante, 24 km ida e volta',
  shape: AXIS,
  closedShape: false,
  build: (scene) => buildCorridor(scene, spec()),
};

function spec() {
  return {
    seed: 101,
    oneWay: 12000,
    points: AXIS,
    lane: 1.7,
    palette: { sky: '#5da2d8', horizon: '#e6ebe6', fog: '#d9e2de', ground: '#6f8f4e', sun: '#fff1d2', hemiSky: '#f4f7ee', hemiGround: '#5c7444' },
    fogNear: 70, fogFar: 900, hemi: 1.5, ahead: 800, groundY: -150,
    bands: [
      { from: -4, to: 4, color: '#4b4d50', y: 0.01 },
      { from: -0.12, to: 0.12, color: '#f2c84b', y: 0.02 },
      { from: -3.8, to: -3.6, color: '#efebe1', y: 0.02 },
      { from: 3.6, to: 3.8, color: '#efebe1', y: 0.02 },
      // acostamento e capim de altitude dos dois lados
      { from: 4, to: 9, color: '#8a8f63', y: 0.0 },
      { from: 9, to: 70, color: '#7f9a55', y: -0.05, step: 10 },
      { from: -4, to: -8, color: '#7f9a55', y: 0.0 },
      // a encosta despenca para o vale: rocha no começo, mata lá embaixo
      { from: -8, to: -34, color: '#8a7a68', y: 0.0, yTo: -48, step: 8 },
      { from: -34, to: -90, color: '#4f6f40', y: -48, yTo: -110, step: 10 },
      { from: -90, to: -300, color: '#5f7f6a', y: -110, yTo: -140, step: 14 },
      { from: -44, to: -1400, y: -38, step: 24, material: new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#dfe8ee', emissiveIntensity: 0.55, transparent: true, opacity: 0.62, depthWrite: false }) },
    ],
    props: [
      cliff(),
      guardrail(),
      araucarias({ every: 12, offset: [22, 60], sides: [1], prob: 0.55 }),
      
      verge({ every: 2.4, offset: [4.6, 8.6], sides: [1], prob: 0.8, greens: ['#6f9a4a', '#7fa855', '#5f8a42', '#8aa860'], flowers: ['#f2c84b', '#f4f1e6', '#e6a0b8'] }),
      shrubs({ every: 4, offset: [5, 7.5], sides: [1], prob: 0.6, colors: ['#e9d8f0', '#f2c84b', '#f4f1e6', '#c9a3e0'], size: [0.5, 0.9] }),
    ],
    landmarks: [
      { name: 'Lauro Müller', s: 120, build: (ctx, s) => {
        const cols = ['#f2e2c4', '#e8735a', '#7fb8d8', '#f4f1e6', '#9ad08a'];
        for (let i = 0; i < 8; i++) {
          const h = box(8, 5 + (i % 3) * 2, 9, lambert(cols[i % 5]));
          placeAt(ctx, h, s - 80 + i * 22, 18 + (i % 2) * 14);
          const roof = new THREE.Mesh(new THREE.ConeGeometry(6.6, 3, 4).rotateY(Math.PI / 4), lambert('#9a4a33'));
          roof.scale.z = 1.1;
          placeAt(ctx, roof, s - 80 + i * 22, 18 + (i % 2) * 14, 6.5 + (i % 3) * 2);
        }
      } },
      { name: 'Cascata da Serra', s: 3200, build: (ctx, s) => {
        // queda d'água descendo o paredão
        const water = new THREE.Mesh(new THREE.PlaneGeometry(4, 46), lambert('#dff4f6', { emissive: '#9fd8e0', emissiveIntensity: 0.5, side: THREE.DoubleSide }));
        placeAt(ctx, water, s, 13.2, 23).rotation.y += Math.PI / 2;
        const pool = new THREE.Mesh(new THREE.CircleGeometry(6, 16).rotateX(-Math.PI / 2), lambert('#7fc3cc'));
        placeAt(ctx, pool, s, 10, 0.05);
      } },
      { name: 'Curvas da Serra', s: 6400, build: () => {} },
      { name: 'Mirante da Serra', s: 11900, both: false, build: (ctx, s) => {
        const g = new THREE.Group();
        g.add(box(26, 0.6, 14, lambert('#8a6b4a'), 0, 0, -4));
        g.add(box(26, 1.2, 0.3, lambert('#e8e2cf'), 0, 0.6, -11));
        for (let i = 0; i < 6; i++) g.add(box(0.3, 2, 0.3, lambert('#e8e2cf'), -12 + i * 4.8, 0, -11));
        placeAt(ctx, g, s, -10, 0).rotation.y += Math.PI / 2;
      } },
    ],
    decor(ctx) {
      // mar de nuvens no vale: placas brancas translúcidas abaixo da estrada
      const cl = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#e8eef2', emissiveIntensity: 0.5, transparent: true, opacity: 0.7, depthWrite: false });
      for (let i = 0; i < 90; i++) {
        const s = (i / 90) * 12000;
        const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), cl);
        m.scale.set(60 + (i % 5) * 20, 14, 50);
        placeAt(ctx, m, s, -120 - (i % 3) * 80, -40);
      }
      // a serra com as curvas no fim: paredão alto com a estrada em zigue-zague pintada
      const end = ctx.axis.at(12000, 0);
      const a = ctx.axis.heading(12000);
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(2200, 900), new THREE.MeshLambertMaterial({ map: serraTexture(), transparent: true, fog: false }));
      wall.position.set(end.x + Math.sin(a) * 1500, 380, end.z + Math.cos(a) * 1500);
      wall.rotation.y = a + Math.PI;
      ctx.group.add(wall);
      // e montanhas de cada lado
      for (const [lat, ds, r, h, c] of [[900, 400, 700, 520, '#5f7a52'], [-1400, 1200, 900, 300, '#7a8f6a'], [1800, -2000, 900, 600, '#56704a']]) {
        const m = mound(r, h, c, 2, 0.8);
        m.position.copy(ctx.axis.at(Math.max(0, 6000 + ds), lat));
        m.position.y = -40;
        ctx.group.add(m);
      }
    },
  };
}

// Paredão de arenito em camadas (cinza, ocre e vermelho), colado na estrada do lado da serra
function cliff() {
  const layers = ['#8c7f73', '#b07a52', '#9c6a50', '#7a756c', '#c29266'].map((c) => new THREE.Color(c));
  const moss = new THREE.Color('#6f8f4e');
  const rock = new THREE.DodecahedronGeometry(0.62, 0).translate(0, 0.5, 0);
  return {
    every: 7, offset: [12.5, 15], sides: [1], salt: 3, jitter: 0.3,
    parts: [
      { geo: rock, mat: lambert('#ffffff', { flatShading: true }), cap: 900 },
      { geo: geo.ball(1), mat: lambert('#ffffff', { flatShading: true }), cap: 300 },
    ],
    place(r, add) {
      // blocos de arenito empilhados e recuando: cada camada uma cor, topo com capim
      let y = -1;
      const n = 3 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) {
        const h = 5 + r() * 10;
        add(0, (r() - 0.2) * 3 + i * 2.6, y, (r() - 0.5) * 3, 7 + r() * 5, h, 9 + r() * 6, r() * 6, layers[(i + Math.floor(r() * 5)) % 5]);
        y += h * 0.82;
      }
      add(1, n * 2.6 + 2, y - 1, 0, 9, 3, 9, r() * 6, moss);
    },
  };
}

// Defensa metálica do lado do vale
function guardrail() {
  return {
    every: 4, offset: [4.6, 4.6], sides: [-1], salt: 5, jitter: 0,
    parts: [
      { geo: geo.box(), mat: lambert('#c9ccc9', { emissive: '#2a2c2a', emissiveIntensity: 0.2 }), cap: 500 },
      { geo: geo.box(), mat: lambert('#6b6e6b'), cap: 500 },
    ],
    place(r, add) {
      add(0, 0, 0.55, 0, 0.12, 0.32, 4.05);
      add(1, 0, 0, 0, 0.12, 0.7, 0.12);
    },
  };
}

// Araucária: tronco reto e copa em candelabro, bem característica da serra catarinense
export function araucarias({ every = 14, offset = [10, 60], sides, prob = 0.6, salt = 9, y = 0 }) {
  const crown = new THREE.CylinderGeometry(0.5, 0.35, 0.18, 9).translate(0, 0.09, 0);
  return {
    every, offset, sides, prob, salt,
    parts: [
      { geo: geo.cyl(6), mat: lambert('#5a4334'), cap: 260 },
      { geo: crown, mat: swayMaterial(lambert('#3d5f34', { flatShading: true }), 0.02), cap: 780 },
    ],
    place(r, add) {
      const h = 12 + r() * 10;
      add(0, 0, y, 0, 0.5, h, 0.5);
      const w = 7 + r() * 4;
      add(1, 0, y + h - 1.2, 0, w, 3, w, r() * 3);
      add(1, 0, y + h - 2.6, 0, w * 0.85, 2.4, w * 0.85, r() * 3);
      add(1, 0, y + h, 0, w * 0.6, 2, w * 0.6, r() * 3);
    },
  };
}

// Pintura da serra com as curvas: silhueta escura, faixa de campo no topo e a estrada em zigue-zague
function serraTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 420;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 1024, 420);
  const grd = g.createLinearGradient(0, 40, 0, 420);
  grd.addColorStop(0, '#7f9f6a');
  grd.addColorStop(0.3, '#5f7f52');
  grd.addColorStop(1, '#48623e');
  g.fillStyle = grd;
  g.beginPath();
  g.moveTo(0, 420);
  const ridge = [[0, 170], [120, 120], [260, 90], [380, 60], [520, 52], [640, 64], [780, 96], [900, 130], [1024, 160]];
  for (const [x, y] of ridge) g.lineTo(x, y);
  g.lineTo(1024, 420);
  g.closePath();
  g.fill();
  // camadas de rocha
  g.globalAlpha = 0.25;
  for (let i = 0; i < 6; i++) {
    g.fillStyle = i % 2 ? '#b07a52' : '#8c7f73';
    g.fillRect(200, 150 + i * 34, 640, 10);
  }
  g.globalAlpha = 1;
  // a estrada em zigue-zague
  g.strokeStyle = '#e9e6dc';
  g.lineWidth = 5;
  g.lineJoin = 'round';
  g.beginPath();
  let x = 420, y = 400;
  g.moveTo(x, y);
  for (let i = 0; i < 9; i++) {
    x = i % 2 ? 380 + i * 6 : 620 - i * 6;
    y -= 34;
    g.lineTo(x, y);
  }
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
