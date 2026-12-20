import * as THREE from '../../vendor/three.min.js';
import { buildCorridor, lambert, geo } from './corridor.js';
import { buildings, trees, lamps, people, placeAt, box, M } from './props.js';

// Centro de São Paulo, volta de 5 km pelos calçadões: Sé, Pátio do Colégio,
// Farol Santander, Viaduto do Chá, Theatro Municipal, Edifício Itália, Copan,
// Praça da República e São Bento. Traçado estilizado.
const AXIS = [
  [0, 0], [260, -60], [520, -40], [700, 80], [760, 300], [700, 520], [520, 640],
  [300, 660], [120, 560], [-20, 420], [-120, 260], [-90, 100],
];

export const CENTRO = {
  id: 'centro',
  name: 'Centro de São Paulo',
  mode: 'run',
  lapKm: 5,
  goalKm: 5,
  short: 'voltas no centro',
  shape: AXIS,
  build: (scene) => buildCorridor(scene, spec()),
};

function spec() {
  const gray = ['#c9c4ba', '#b9b3a8', '#d6d0c4', '#a9aaa6', '#c2b8a6', '#9fa5a8', '#d9cdb6'];
  return {
    seed: 33,
    closed: true,
    oneWay: 5000,
    points: AXIS,
    palette: { sky: '#8db6d8', horizon: '#e6e2d6', fog: '#dcd8cc', ground: '#a9a49a', sun: '#ffe7c4', hemiGround: '#8c8a80' },
    fogNear: 60, fogFar: 520,
    bands: [
      { from: -9, to: 9, color: '#c8c1b3', y: 0.02 },
      { from: -10, to: -9, color: '#8f8a80', y: 0.03 },
      { from: 9, to: 10, color: '#8f8a80', y: 0.03 },
      { from: 10, to: 20, color: '#5d5d5a', y: 0.01 },
      { from: -20, to: -10, color: '#5d5d5a', y: 0.01 },
    ],
    props: [
      buildings({ every: 22, offset: [28, 34], h: [24, 80], w: [16, 24], d: [16, 26], colors: gray, skip: clear }),
      buildings({ every: 26, offset: [55, 120], h: [40, 120], colors: gray, salt: 12, skip: clear }),
      trees({ every: 18, offset: [6, 8], prob: 0.45, size: [1.8, 2.8], trunk: [2.5, 3.5] }),
      lamps({ every: 30, offset: [8.5, 8.5], sides: [-1, 1], color: '#26302b', height: 5 }),
      people({ every: 9, offset: [1, 8], prob: 0.6 }),
    ],
    landmarks: [
      { name: 'Catedral da Sé', s: 120, build: (ctx, s) => placeAt(ctx, catedral(), s, 60) },
      { name: 'Pátio do Colégio', s: 640, build: (ctx, s) => placeAt(ctx, patio(), s, -36) },
      { name: 'Farol Santander', s: 1150, build: (ctx, s) => placeAt(ctx, farol(), s, 44) },
      { name: 'Viaduto do Chá', s: 1750, build: (ctx, s) => viaduto(ctx, s) },
      { name: 'Theatro Municipal', s: 2250, build: (ctx, s) => placeAt(ctx, theatro(), s, -44) },
      { name: 'Edifício Itália', s: 2900, build: (ctx, s) => placeAt(ctx, italia(), s, 46) },
      { name: 'Copan', s: 3300, build: (ctx, s) => placeAt(ctx, copan(), s, -70) },
      { name: 'Praça da República', s: 3800, build: (ctx, s) => praca(ctx, s) },
      { name: 'Mosteiro de São Bento', s: 4500, build: (ctx, s) => placeAt(ctx, saoBento(), s, -40) },
    ],
  };
}

// Áreas abertas sem prédios repetidos (praças e marcos grandes)
function clear(s, side) {
  const zones = [[60, 200, 1], [560, 720, -1], [1080, 1220, 1], [1640, 1860, 0], [2170, 2330, -1], [2830, 2970, 1], [3200, 3420, -1], [3680, 3960, 0], [4430, 4580, -1]];
  return zones.some(([a, b, sd]) => s > a && s < b && (sd === 0 || sd === side));
}

function catedral() {
  const g = new THREE.Group();
  const stone = lambert('#9c9a90');
  g.add(box(40, 26, 70, stone, 0, 0, 0));
  for (const x of [-12, 12]) {
    g.add(box(10, 60, 10, stone, x, 0, -36));
    const spire = new THREE.Mesh(new THREE.ConeGeometry(6, 32, 4), lambert('#5f7f74'));
    spire.position.set(x, 76, -36);
    spire.rotation.y = Math.PI / 4;
    g.add(spire);
  }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(13, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), lambert('#5f7f74'));
  dome.position.set(0, 26, 10);
  g.add(dome);
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(90, 110).rotateX(-Math.PI / 2), lambert('#bdb5a5'));
  plaza.position.set(0, 0.03, 0);
  g.add(plaza);
  return g;
}

function patio() {
  const g = new THREE.Group();
  const w = M.white();
  g.add(box(40, 10, 16, w));
  g.add(box(9, 18, 9, w, 14, 0, 0));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(7, 5, 4), lambert('#a5553a'));
  roof.position.set(14, 20.5, 0);
  roof.rotation.y = Math.PI / 4;
  g.add(roof);
  return g;
}

function farol() {
  const g = new THREE.Group();
  const m = lambert('#d8c9a8');
  g.add(box(36, 60, 36, m));
  g.add(box(28, 40, 28, m, 0, 60));
  g.add(box(18, 30, 18, m, 0, 100));
  g.add(box(10, 12, 10, m, 0, 130));
  const mast = new THREE.Mesh(geo.cyl(6), lambert('#c8352c'));
  mast.scale.set(1, 16, 1);
  mast.position.y = 142;
  g.add(mast);
  return g;
}

function viaduto(ctx, s) {
  // O vale passa por baixo: gramado do Anhangabaú dos dois lados e grade do viaduto
  const vale = new THREE.Mesh(new THREE.PlaneGeometry(120, 220).rotateX(-Math.PI / 2), lambert('#7f9a5a'));
  placeAt(ctx, vale, s, 0, -0.2).rotation.y += Math.PI / 2;
  for (const side of [-1, 1]) {
    const rail = box(0.3, 1.1, 220, lambert('#3a3f39'));
    placeAt(ctx, rail, s, side * 9.5, 0);
  }
  for (let i = -3; i <= 3; i++) {
    const lamp = box(0.25, 5, 0.25, lambert('#26302b'));
    placeAt(ctx, lamp, s + i * 28, 10.5, 0);
  }
}

function theatro() {
  const g = new THREE.Group();
  const m = lambert('#d9c39b');
  g.add(box(50, 24, 60, m));
  g.add(box(30, 10, 30, m, 0, 24, 10));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(11, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), lambert('#6e9a7c'));
  dome.position.set(0, 34, 10);
  g.add(dome);
  for (const z of [-26, 26]) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(5, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), lambert('#6e9a7c'));
    d.position.set(-18, 24, z);
    g.add(d);
  }
  // colunas da fachada
  for (let i = 0; i < 8; i++) g.add(box(1.2, 14, 1.2, M.white(), -25.6, 4, -14 + i * 4));
  return g;
}

function italia() {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(-20, -12);
  shape.lineTo(20, -12);
  shape.quadraticCurveTo(28, 0, 20, 12);
  shape.lineTo(-20, 12);
  shape.quadraticCurveTo(-28, 0, -20, -12);
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 165, bevelEnabled: false }).rotateX(-Math.PI / 2), lambert('#a8b3b6'));
  g.add(body);
  return g;
}

function copan() {
  // Fachada em S com brises horizontais: várias lâminas onduladas empilhadas
  const g = new THREE.Group();
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    pts.push(new THREE.Vector2(-60 + t * 120, Math.sin(t * Math.PI * 1.5) * 14));
  }
  const shape = new THREE.Shape();
  pts.forEach((p, i) => (i ? shape.lineTo(p.x, p.y) : shape.moveTo(p.x, p.y)));
  for (let i = pts.length - 1; i >= 0; i--) shape.lineTo(pts[i].x, pts[i].y + 16);
  const core = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 110, bevelEnabled: false }).rotateX(-Math.PI / 2), lambert('#8f9496'));
  g.add(core);
  const slab = new THREE.ExtrudeGeometry(shape, { depth: 0.9, bevelEnabled: false }).rotateX(-Math.PI / 2);
  slab.scale(1.03, 1, 1.12);
  const blades = new THREE.InstancedMesh(slab, M.white(), 36);
  const m = new THREE.Matrix4();
  for (let i = 0; i < 36; i++) {
    m.makeTranslation(0, 3 + i * 3, 0);
    blades.setMatrixAt(i, m);
  }
  g.add(blades);
  return g;
}

function praca(ctx, s) {
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(140, 140).rotateX(-Math.PI / 2), lambert('#6f9a4e'));
  placeAt(ctx, grass, s, 0, -0.05);
  const pond = new THREE.Mesh(new THREE.CircleGeometry(14, 20).rotateX(-Math.PI / 2), lambert('#4f8a96'));
  placeAt(ctx, pond, s + 20, 40, 0.02);
  const tr = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), lambert('#4f8040', { flatShading: true }), 40);
  const m = new THREE.Matrix4();
  const r = ctx.rand;
  for (let i = 0; i < 40; i++) {
    const lat = (r() < 0.5 ? -1 : 1) * (14 + r() * 50);
    const p = ctx.axis.at(s - 60 + r() * 120, lat);
    const k = 3 + r() * 3;
    m.compose(p.setY(4 + k * 0.5), new THREE.Quaternion(), new THREE.Vector3(k, k * 0.8, k));
    tr.setMatrixAt(i, m);
  }
  ctx.group.add(tr);
}

function saoBento() {
  const g = new THREE.Group();
  const m = lambert('#e3ddd0');
  g.add(box(30, 18, 50, m));
  g.add(box(10, 40, 10, m, 0, 0, -26));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(7.5, 10, 4), lambert('#6e5a48'));
  roof.position.set(0, 45, -26);
  roof.rotation.y = Math.PI / 4;
  g.add(roof);
  return g;
}
