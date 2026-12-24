import * as THREE from '../../vendor/three.min.js';
import { buildCorridor, lambert, geo } from './corridor.js';
import { shrubs, verge, placeAt, box, mound, street } from './props.js';
import { vila, mirante } from './marcos2.js';
import { rochedos, cascata, pronto } from './marcos3.js';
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
  hora: 'nascer do sol',
  goalKm: 24,
  short: 'idas e voltas',
  meta: 'do km 12 ao Mirante, 24 km ida e volta',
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
    palette: { sky: '#5a90da', horizon: '#ffdcb4', fog: '#ecd8c6', ground: '#6f8f4e', sun: '#ffdba6', hemiSky: '#fff0e2', hemiGround: '#6c7c4c' },
    sunPos: [0.25, 0.5, 0.82], sunGlow: 0.45, night: 0.3,
    fogNear: 70, fogFar: 900, hemi: 1.5, ahead: 800, groundY: -150,
    bands: [
      { from: -4, to: 4, color: '#4b4d50', tex: 'asphalt', texM: 9, y: 0.01 },
      { from: -0.12, to: 0.12, color: '#f2c84b', y: 0.02 },
      { from: -3.8, to: -3.6, color: '#efebe1', y: 0.02 },
      { from: 3.6, to: 3.8, color: '#efebe1', y: 0.02 },
      // acostamento e capim de altitude dos dois lados
      { from: 4, to: 9, color: '#8a8f63', y: 0.0 },
      { from: 9, to: 70, color: '#7f9a55', tex: 'grass', texM: 8, y: -0.05, step: 10 },
      { from: -4, to: -8, color: '#7f9a55', tex: 'grass', texM: 8, y: 0.0 },
      // a encosta despenca para o vale: rocha no começo, mata lá embaixo
      { from: -8, to: -34, color: '#8a7a68', y: 0.0, yTo: -48, step: 8 },
      { from: -34, to: -90, color: '#4f6f40', y: -48, yTo: -110, step: 10 },
      { from: -90, to: -300, color: '#5f7f6a', y: -110, yTo: -140, step: 14 },
      { from: -44, to: -1400, y: -38, step: 24, material: new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#dfe8ee', emissiveIntensity: 0.55, transparent: true, opacity: 0.62, depthWrite: false }) },
    ],
    props: [
      street(rochedos, { key: 'rochedos', front: 13.4, sides: [1], salt: 3, loose: true, reach: 95, skip: (s) => s < 235 || (s > 10659 && s < 10692) }),
      guardrail(),
      araucarias({ every: 12, offset: [22, 60], sides: [1], prob: 0.55 }),
      
      verge({ every: 2.4, offset: [4.6, 8.6], sides: [1], prob: 0.8, greens: ['#6f9a4a', '#7fa855', '#5f8a42', '#8aa860'], flowers: ['#f2c84b', '#f4f1e6', '#e6a0b8'] }),
      shrubs({ every: 4, offset: [5, 7.5], sides: [1], prob: 0.6, colors: ['#e9d8f0', '#f2c84b', '#f4f1e6', '#c9a3e0'], size: [0.5, 0.9] }),
    ],
    landmarks: [
      { name: 'Mirante do 12', fact: 'faltam 12 km até o alto', s: 120, build: (ctx, s) => {
        const vs = vila([['#f2e2c4', '#5f7f6a', 1], ['#e8866c', '#4a5f6a', 2], ['#8fc0d8', '#f4eedd', 1], ['#f6efdc', '#8a5a3c', 2], ['#a6cf96', '#3f5f7a', 1]]).map((v) => v.mesh(true));
        for (let i = 0; i < 10; i++) placeAt(ctx, vs[i % 5].clone(), s - 95 + i * 15, 15 + (i % 2) * 2).rotation.y += Math.PI;
        placeAt(ctx, mirante({ W: 18, D: 9 }).mesh(true), s, -11).rotation.y += Math.PI;
      } },
      { name: 'Cascata da Serra', s: 10680, build: (ctx, s) => {
        // queda d'água descendo o paredão
        placeAt(ctx, pronto(cascata()), s, 15).rotation.y += Math.PI;
        const pool = new THREE.Mesh(new THREE.CircleGeometry(6, 16).rotateX(-Math.PI / 2), lambert('#7fc3cc'));
        placeAt(ctx, pool, s, 10, 0.05);
      } },
      { name: 'Curvas da Serra', s: 8600, build: () => {} },
      { name: 'Mirante da Serra', s: 11900, both: false, build: (ctx, s) => {
        placeAt(ctx, mirante({ W: 26, D: 13 }).mesh(true), s, -11).rotation.y += Math.PI;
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
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(2200, 900), new THREE.MeshBasicMaterial({ map: serraTexture(), transparent: true, fog: false }));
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
  // três cristas, da mais longe e clara para a mais perto e escura, com copas miúdas na borda
  let sd = 11;
  const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const crista = (pts, tons) => {
    const yAt = (x) => { let k = 0; while (k < pts.length - 2 && pts[k + 1][0] < x) k++; const [a, b] = [pts[k], pts[k + 1]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); };
    for (let x = 0; x < 1024; x += 8) { const y = yAt(x) + Math.sin(x * 0.05) * 5 + (r() - 0.5) * 7; g.fillStyle = tons[1]; g.fillRect(x, y, 8, 420 - y); g.fillStyle = tons[0]; g.fillRect(x, y, 8, 7 + r() * 12); }
    for (let i = 0; i < 520; i++) { const x = r() * 1016, y = yAt(x) + 12 + r() * 330; g.fillStyle = tons[2 + (i % 2)]; g.fillRect(x, y, 10 + r() * 16, 4 + r() * 7); }
  };
  crista([[0, 190], [180, 120], [360, 70], [520, 52], [700, 74], [880, 128], [1024, 180]], ['#c3d2ae', '#98b094', '#a6bb9c', '#8aa58c']);
  // a estrada em curvas fechadas: muro de arrimo embaixo, pista clara e guarda-corpo
  const curvas = [];
  for (let i = 0; i < 10; i++) curvas.push([i % 2 ? 402 + i * 7 : 640 - i * 9, 396 - i * 33]);
  for (const [dy, w, cor] of [[5, 13, '#7d8478'], [0, 9, '#efe6d2'], [0, 2, '#d8b86a']]) {
    g.strokeStyle = cor; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath();
    curvas.forEach(([x, y], i) => { if (!i) g.moveTo(x, y + dy); else { const [px, py] = curvas[i - 1]; g.bezierCurveTo(px + (x - px) * 0.3, py - 4 + dy, x - (x - px) * 0.15, y + 16 + dy, x, y + dy); } });
    g.stroke();
  }
  crista([[0, 300], [160, 330], [330, 400], [520, 418], [720, 402], [880, 330], [1024, 280]], ['#93ab7c', '#6f8f68', '#7c9b70', '#638460']);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
