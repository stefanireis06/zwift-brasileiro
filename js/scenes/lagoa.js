import * as THREE from '../../vendor/three.min.js';
import { buildCorridor, Axis, lambert, geo } from './corridor.js';
import { buildings, trees, palms, lamps, people, placeAt, box, mound, cristo, M } from './props.js';
import { mat, bx, windowRow } from './arch.js';

// Lagoa Rodrigo de Freitas: volta de 7,5 km pela ciclovia, com a água sempre de um lado
// e o Cristo no alto do Corcovado. Contorno estilizado.
const AXIS = [
  [0, 0], [420, -180], [900, -220], [1350, -60], [1600, 260], [1560, 700],
  [1300, 1060], [880, 1260], [420, 1200], [80, 980], [-140, 620], [-160, 260],
];
const LAP = 7500;

export const LAGOA = {
  id: 'lagoa',
  name: 'Lagoa Rodrigo de Freitas',
  mode: 'bike',
  lapKm: 7.5,
  goalKm: 15,
  short: 'voltas na Lagoa',
  shape: AXIS,
  build: (scene) => buildCorridor(scene, spec()),
};

// Descobre para que lado (lat + ou −) fica o miolo do contorno
function insideSign(points, length) {
  const ax = new Axis(points, length, true);
  const area = (lat) => {
    let a = 0;
    const n = 120;
    const p = [];
    for (let i = 0; i < n; i++) p.push(ax.at((i / n) * ax.length, lat));
    for (let i = 0; i < n; i++) {
      const q = p[i], w = p[(i + 1) % n];
      a += q.x * w.z - w.x * q.z;
    }
    return Math.abs(a);
  };
  return area(40) < area(-40) ? 1 : -1;
}

function spec() {
  const IN = insideSign(AXIS, LAP);
  const OUT = -IN;
  const cityCols = ['#efe7d8', '#e2dccf', '#d6d9d4', '#f0e2c6', '#d9cfc2', '#c8d0cf'];
  return {
    seed: 61,
    closed: true,
    oneWay: LAP,
    points: AXIS,
    palette: { sky: '#6fb0e2', horizon: '#eceee4', fog: '#e2e8e2', ground: '#78a052', sun: '#fff0d0', hemiGround: '#7f9a5a' },
    fogNear: 120, fogFar: 1400, ahead: 900,
    bands: [
      { from: IN * 3.2, to: IN * 1.6, color: '#b9b2a2', y: 0.02 },
      { from: IN * 1.6, to: OUT * 1.6, color: '#a5473a', y: 0.025 },
      { from: OUT * 1.6, to: OUT * 3.6, color: '#c9c1b0', y: 0.02 },
      { from: IN * 3.2, to: IN * 14, color: '#79a453', y: 0.0 },
      { from: OUT * 3.6, to: OUT * 9, color: '#80a858', y: 0.0 },
      { from: OUT * 9, to: OUT * 26, color: '#5c5b58', y: 0.01 },
      { from: OUT * 26, to: OUT * 31, color: '#cbc4b6', y: 0.03 },
    ],
    props: [
      palms({ every: 26, offset: [6, 9], sides: [IN], prob: 0.55, salt: 12 }),
      trees({ every: 14, offset: [5, 12], sides: [IN], prob: 0.5, size: [2.6, 4.4], salt: 13 }),
      trees({ every: 12, offset: [5, 8], sides: [OUT], prob: 0.7, size: [2.6, 4], salt: 14 }),
      lamps({ every: 40, offset: [3.4, 3.4], sides: [OUT], height: 6 }),
      people({ every: 18, offset: [2.2, 3.2], prob: 0.45, sides: [OUT, IN] }),
      buildings({ every: 26, offset: [38, 46], h: [14, 36], w: [16, 24], d: [16, 22], colors: cityCols, sides: [OUT], skip: clear(OUT), styles: ['balcony', 'grid'] }),
      buildings({ every: 34, offset: [70, 140], h: [20, 48], colors: cityCols, sides: [OUT], salt: 15, styles: ['balcony', 'band'] }),
    ],
    landmarks: [
      { name: 'Parque dos Patins', s: 300, build: (ctx, s) => {
        const rink = new THREE.Mesh(geo.disc(24), lambert('#9fb3b8'));
        rink.scale.set(30, 1, 18);
        placeAt(ctx, rink, s, OUT * 22, 0.04);
        for (let i = 0; i < 3; i++) {
          const k = new THREE.Group();
          k.add(box(5, 3, 5, M.white()));
          k.add(box(7, 0.4, 7, lambert('#2f8a7a'), 0, 3));
          placeAt(ctx, k, s - 30 + i * 30, OUT * 40);
        }
      } },
      { name: 'Estádio de Remo', s: 1400, build: (ctx, s) => {
        const g = new THREE.Group();
        g.add(box(90, 10, 22, M.white()));
        const roof = box(96, 1.2, 26, lambert('#d8d2c4'), 0, 14);
        roof.rotation.x = 0.12;
        g.add(roof);
        for (let i = 0; i < 6; i++) g.add(box(1, 4, 1, M.dark(), -40 + i * 16, 10, 10));
        placeAt(ctx, g, s, OUT * 30);
        // raias de remo na água
        for (let i = 0; i < 6; i++) {
          const lane = box(400, 0.15, 0.25, lambert('#f2c84b'), 0, -0.2, 0);
          placeAt(ctx, lane, s, IN * (30 + i * 12), -0.15).rotation.y += Math.PI / 2;
        }
      } },
      { name: 'Pedalinhos', s: 2600, build: (ctx, s) => {
        const pier = box(4, 0.4, 30, lambert('#8a6b4a'));
        placeAt(ctx, pier, s, IN * 20, 0).rotation.y += Math.PI / 2;
        for (let i = 0; i < 7; i++) {
          const swan = new THREE.Group();
          swan.add(box(2.2, 1, 3.2, M.white()));
          const neck = new THREE.Mesh(geo.cyl(5), M.white());
          neck.scale.set(0.35, 1.8, 0.35);
          neck.position.set(0, 0.9, 1.3);
          const beak = box(0.3, 0.3, 0.6, lambert('#ef8a4a'), 0, 2.5, 1.6);
          swan.add(neck, beak);
          placeAt(ctx, swan, s - 18 + i * 6, IN * (28 + (i % 3) * 7), -0.1);
          swan.rotation.y += i * 0.9;
        }
      } },
      { name: 'Parque da Catacumba', s: 3700, build: (ctx, s) => {
        // morro coberto de mata do lado de fora
        const hill = mound(160, 120, '#466f3a', 2, 0.8);
        hill.position.copy(ctx.axis.at(s, OUT * 190));
        const gate = new THREE.Group();
        gate.add(box(1.4, 4, 1.4, lambert('#8a7a62'), -5, 0, 0));
        gate.add(box(1.4, 4, 1.4, lambert('#8a7a62'), 5, 0, 0));
        gate.add(box(12, 1, 1.6, lambert('#8a7a62'), 0, 4, 0));
        placeAt(ctx, gate, s, OUT * 14);
        ctx.group.add(hill);
      } },
      { name: 'Corte do Cantagalo', s: 4700, build: (ctx, s) => {
        // paredão de pedra cortado ao lado da avenida
        for (let i = 0; i < 8; i++) {
          const rock = box(40, 26 + (i % 3) * 8, 18, lambert(i % 2 ? '#7d7466' : '#8a8172'));
          placeAt(ctx, rock, s - 140 + i * 40, OUT * 42);
        }
      } },
      { name: 'Clube Piraquê', s: 6000, build: (ctx, s) => {
        // o clube fica na beira da lagoa, entre a ciclovia e a água (lado de dentro)
        const g = placeAt(ctx, piraque(), s, IN * 14);
        if (IN < 0) g.rotation.y += Math.PI;
      } },
      { name: 'Vista do Cristo', s: 6900 },
    ],
    decor(ctx) {
      // espelho d'água: polígono do contorno puxado para dentro
      const pts = [];
      for (let i = 0; i < 160; i++) {
        const p = ctx.axis.at((i / 160) * ctx.axis.length, IN * 14);
        pts.push(new THREE.Vector2(p.x, -p.z));
      }
      const water = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts)).rotateX(-Math.PI / 2), lambert('#3f8fa6', { emissive: '#0b3a4a', emissiveIntensity: 0.35 }));
      water.position.y = -0.2;
      ctx.group.add(water);

      // centro da lagoa, para posicionar as montanhas em volta
      const c = new THREE.Vector3();
      for (const p of pts) c.add(new THREE.Vector3(p.x, 0, -p.y));
      c.divideScalar(pts.length);
      const around = (ang, dist) => new THREE.Vector3(c.x + Math.cos(ang) * dist, 0, c.z + Math.sin(ang) * dist);
      const corc = mound(520, 700, '#3f5f37', 2, 0.8);
      corc.position.copy(around(2.3, 2600));
      const cr = cristo(2.4);
      cr.position.copy(corc.position).setY(690);
      const dois = mound(220, 360, '#4f6b44', 2, 0.8);
      dois.position.copy(around(-0.4, 2400));
      const dois2 = mound(190, 310, '#56744a', 2, 0.8);
      dois2.position.copy(around(-0.2, 2700));
      const ring = [[1.2, 2200, 300], [3.4, 2300, 260], [4.4, 2500, 380], [0.6, 2700, 240]].map(([a, d, h]) => {
        const m = mound(h * 2, h, '#4a6a40', 2, 0.85);
        m.position.copy(around(a, d));
        return m;
      });
      ctx.group.add(corc, cr, dois, dois2, ...ring);
    },
  };
}

function clear(out) {
  return (s, side) => side === out && ((s > 200 && s < 420) || (s > 1300 && s < 1500) || (s > 4500 && s < 4900) || (s > 5900 && s < 6100));
}

// Clube Piraquê (aproximado): sede modernista branca com faixas azuis e brises, térreo em pilotis,
// galpão de barcos com cobertura em abóbada, piscina, quadra, rampa e píeres com veleiros atracados,
// mastros com bandeiras. A lagoa fica no lado +x local; a ciclovia passa na frente (-x).
function piraque() {
  const g = new THREE.Group();
  const white = mat('#f4f2ec'), blue = mat('#2f5d8a'), blueL = mat('#5f8fbf'), wood = mat('#9a7a58');
  const I4 = new THREE.Matrix4();
  // aterro do clube sobre a água, com gramado e piso
  bx(g, 30, 0.35, 130, mat('#7fa85a'), 15, -0.2, 0);
  bx(g, 4, 0.36, 130, mat('#d6d0c2'), 2, -0.2, 0);
  bx(g, 1.2, 0.5, 130, mat('#cfc8b8'), 30.4, -0.3, 0); // mureta da orla
  // muro baixo branco com faixa azul na frente da ciclovia
  bx(g, 0.4, 1.3, 120, white, 0.4, 0, 0);
  bx(g, 0.45, 0.25, 120, blue, 0.4, 1.05, 0);
  // sede: dois andares sobre pilotis, faixas de vidro e brises verticais, laje de cobertura em balanço
  const SZ = -8, SL = 56;
  bx(g, 12, 3.4, SL - 6, mat('#3a4a52'), 14, 0, SZ); // térreo recuado
  const pil = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.3, 3.4, 10).translate(0, 1.7, 0), white, 22);
  let k = 0;
  for (const x of [7.5, 20.5]) for (let i = 0; i < 11; i++) pil.setMatrixAt(k++, I4.makeTranslation(x, 0, SZ - SL / 2 + 2 + i * ((SL - 4) / 10)));
  g.add(pil);
  for (let f = 0; f < 2; f++) {
    const y = 3.4 + f * 3.6;
    bx(g, 14, 0.6, SL, white, 14, y, SZ);
    bx(g, 13.4, 3, SL - 0.6, mat('#4f7484', { emissive: '#10242c', emissiveIntensity: 0.25 }), 14, y + 0.6, SZ);
    bx(g, 14.1, 0.35, SL + 0.1, blue, 14, y + 0.25, SZ);
  }
  bx(g, 17, 0.7, SL + 4, white, 14, 10.6, SZ); // cobertura em balanço
  const fins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 6.6, 0.14), white, 44);
  k = 0;
  for (const x of [6.6, 21.4]) for (let i = 0; i < 22; i++) fins.setMatrixAt(k++, I4.makeTranslation(x, 7.3, SZ - SL / 2 + 1.3 + i * ((SL - 2.6) / 21)));
  g.add(fins);
  // escada externa em azul na ponta
  bx(g, 3, 0.3, 6, blueL, 14, 3.4, SZ - SL / 2 - 3);
  // galpão de barcos com abóbada
  const GZ = 40;
  bx(g, 14, 4, 22, white, 16, 0, GZ);
  const vault = new THREE.Mesh(new THREE.CylinderGeometry(7.4, 7.4, 23, 20, 1, false, -Math.PI / 2, Math.PI), mat('#b8c4cc'));
  vault.rotation.x = -Math.PI / 2;
  vault.position.set(16, 4, GZ);
  vault.scale.set(1, 1, 0.5);
  g.add(vault);
  bx(g, 0.2, 3.4, 9, mat('#2f3a40'), 23.1, 0, GZ); // portão para a água
  // rampa de barcos
  const ramp = bx(g, 8, 0.3, 9, mat('#bdb5a5'), 34, -0.6, GZ);
  ramp.rotation.z = -0.12;
  // piscina e quadra
  bx(g, 10, 0.1, 25, white, 26, 0.15, -20);
  bx(g, 8.6, 0.12, 23.6, mat('#3fb0d0', { emissive: '#0a4a60', emissiveIntensity: 0.4 }), 26, 0.17, -20);
  bx(g, 11, 0.08, 23, mat('#c8673e'), 10, 0.15, 25);
  for (const z of [13.5, 36.5]) bx(g, 11, 0.02, 0.12, white, 10, 0.24, z);
  for (const x of [4.6, 15.4]) bx(g, 0.12, 0.02, 23, white, x, 0.24, 25);
  bx(g, 11.4, 1, 0.06, mat('#eeeeee'), 10, 0.23, 25);
  // píeres e veleiros atracados
  bx(g, 2.4, 0.3, 70, wood, 33, 0.1, -5);
  const hs = new THREE.Shape();
  hs.moveTo(-1.1, -3.5); hs.lineTo(1.1, -3.5); hs.lineTo(1.1, 1.2); hs.quadraticCurveTo(0.9, 2.8, 0, 3.6); hs.quadraticCurveTo(-0.9, 2.8, -1.1, 1.2); hs.closePath();
  const hullGeo = new THREE.ExtrudeGeometry(hs, { depth: 0.8, bevelEnabled: false }).rotateX(-Math.PI / 2);
  const boatsHull = new THREE.InstancedMesh(hullGeo, white, 16);
  const boatsMast = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.09, 10, 5).translate(0, 5, 0), mat('#d8d8d8'), 16);
  const fingers = new THREE.InstancedMesh(new THREE.BoxGeometry(14, 0.25, 1.4), wood, 8);
  k = 0;
  for (let i = 0; i < 8; i++) {
    const z = -36 + i * 9;
    fingers.setMatrixAt(i, I4.makeTranslation(41, 0.15, z));
    for (const dz of [-2.4, 2.4]) {
      boatsHull.setMatrixAt(k, I4.makeRotationY(Math.PI / 2).setPosition(42 + (k % 3), 0.05, z + dz));
      boatsMast.setMatrixAt(k++, I4.makeTranslation(41.5 + (k % 3), 0.4, z + dz));
    }
  }
  g.add(boatsHull, boatsMast, fingers);
  // mastros com bandeiras: Brasil, Rio e o pavilhão azul e branco do clube
  const flags = ['#1f8a4c', '#f4f2ec', '#2f5d8a'];
  for (let i = 0; i < 3; i++) {
    bx(g, 0.16, 11, 0.16, mat('#e8e8e8'), 4, 0, 26 - i * 3);
    bx(g, 0.05, 1.4, 2.2, mat(flags[i]), 4, 9.4, 27.1 - i * 3);
  }
  // árvores do clube
  for (const [x, z] of [[6, -46], [24, -44], [6, 52], [26, 56], [24, 6]]) {
    bx(g, 0.5, 3.4, 0.5, mat('#6a5240'), x, 0, z);
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), mat('#4f8a3a'));
    c.scale.set(3.6, 3, 3.6);
    c.position.set(x, 5.4, z);
    g.add(c);
  }
  return g;
}

