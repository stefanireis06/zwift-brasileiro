import * as THREE from '../../vendor/three.min.js';
import { SALVADOR as AXIS } from './tracados.js';
import { buildCorridor, lambert, geo } from './corridor.js';
import { CASAS, PREDIOS_ORLA, igreja } from './marcos2.js';
import { buildings, palms, lamps, street, umbrellas, shrubs, placeAt, box, mound } from './props.js';
import { mat, bx } from './arch.js';
import { morroCristo } from './marcos4.js';
import { forte, casaIemanja as casaVox, tree, casa, pronto } from './marcos3.js';

// Orla de Salvador: do Porto da Barra, contornando o Farol, pela Av. Oceânica até o Rio Vermelho (5,6 km)
// e volta. Traçado e marcos nas posições do OpenStreetMap. O mar fica sempre à direita na ida; à esquerda, casario colorido e prédios da orla.

export const SALVADOR = {
  id: 'salvador',
  name: 'Orla de Salvador',
  mode: 'run',
  lapKm: 11.2,
  hora: 'tarde dourada',
  goalKm: 6,
  short: 'idas e voltas',
  meta: 'Barra ao Rio Vermelho, 11,2 km ida e volta',
  shape: AXIS,
  closedShape: false,
  build: (scene) => buildCorridor(scene, spec()),
};

// trecho do Farol fica livre de prédios (o forte ocupa a ponta)
const clear = (s, side) => (s > 740 && s < 1080) || (side > 0 && s > 5520);

function spec() {
  return {
    seed: 71,
    oneWay: 5603,
    points: AXIS,
    lane: 2.4,
    palette: { sky: '#3fa2ea', horizon: '#ffeecb', fog: '#f6e6c6', ground: '#d8c59c', sun: '#ffe2a6', hemiSky: '#fff4dc', hemiGround: '#d2b47a' },
    sunPos: [0.42, 0.72, -0.8], sunGlow: 0.2, night: 0.25,
    fogNear: 120, fogFar: 1000, sunI: 2.2,
    bands: [
      { from: -900, to: -52, color: '#23a3b5', y: -0.25, emissive: '#06404c', emissiveI: 0.4, step: 20 },
      { from: -54, to: -46, color: '#e9f6f2', y: -0.2, step: 20 },
      { from: -47, to: -8, color: '#efdcae', tex: 'sand', texM: 6, y: -0.1, step: 20 },
      { from: -8, to: 6, color: '#d9cbb3', tex: 'slab', texM: 5, y: 0.02 },
      { from: -8, to: -7.4, color: '#2b6f8a', y: 0.03 },
      { from: 6, to: 8.2, color: '#c4513c', tex: 'path', texM: 4, y: 0.02 },
      { from: 8.2, to: 22, color: '#55575a', tex: 'asphalt', texM: 9, y: 0.01 },
      { from: 22, to: 27, color: '#d2c7b2', tex: 'slab', texM: 5, y: 0.03 },
    ],
    props: [
      palms({ every: 14, offset: [7, 9], sides: [-1], prob: 0.8 }),
      palms({ every: 20, offset: [24, 26], sides: [1], prob: 0.55, salt: 33 }),
      // casario colorido baixo na frente, prédios da orla atrás
      street(CASAS, { key: 'casas', front: 27.4, sides: [1], skip: clear, salt: 45 }),
      buildings({ every: 26, offset: [52, 64], h: [26, 48], w: [18, 26], d: [18, 24], sides: [1], salt: 9, skip: clear, clearance: 30,
        colors: ['#f3ecdc', '#e8e0cc', '#d7e3e6', '#f1e2c4', '#e6d3c8'], styles: ['balcony', 'grid'] }),
      lamps({ every: 34, offset: [6.8, 6.8], sides: [-1], height: 6 }),
      umbrellas({ every: 8, offset: [16, 40], prob: 0.5, salt: 61 }),
      shrubs({ every: 6, offset: [23, 24], sides: [1], prob: 0.6, colors: ['#e05a8a', '#f2a33a', '#c34a9b', '#f2c84b'] }),
      baianas(),
    ],
    landmarks: [
      { name: 'Porto da Barra', s: 154, build: (ctx, s) => {
        // Forte de Santa Maria, pequeno, na ponta da praia
        const g = pronto(forte({ r: 16, h: 5, seed: 131 }));
        placeAt(ctx, g, s, -66);
        const boat = saveiro('#e8735a');
        placeAt(ctx, boat, s + 90, -120, -0.1);
        const boat2 = saveiro('#3f7fbf');
        placeAt(ctx, boat2, s + 40, -170, -0.1).rotation.y += 0.8;
      } },
      { name: 'Farol da Barra', s: 897, build: (ctx, s) => {
        placeAt(ctx, pronto(forte({ r: 34, h: 7, farol: true })), s, -60);
      } },
      { name: 'Cristo da Barra', s: 1862, build: (ctx, s) => {
        placeAt(ctx, morroCristo(), s, -46);
      } },
      { name: 'Praia de Ondina', s: 3480, build: (ctx, s) => {
        for (const [ds, lat, r, h] of [[-20, -70, 14, 7], [10, -88, 20, 9], [40, -66, 10, 5], [70, -95, 16, 8]]) {
          const m = mound(r, h, '#5e5850', 1, 0.8);
          placeAt(ctx, m, s + ds, lat, -0.4);
        }
      } },
      { name: 'Alto da Sereia', s: 4547, build: (ctx, s) => {
        // casinhas coloridas no morrinho de pedra entre a avenida e o mar
        const m = mound(62, 15, '#5f8f4a', 2, 0.8);
        placeAt(ctx, m, s, -82, -1);
        const cs = CASAS().map((v) => v.mesh(true));
        for (let i = 0; i < 12; i++) placeAt(ctx, cs[i % cs.length].clone(), s - 42 + (i % 6) * 14 + (i > 5 ? 5 : 0), i > 5 ? -70 : -50, i > 5 ? 13 : 9.5);
        for (const [ds, lat, r, h] of [[-40, -118, 14, 6], [0, -128, 18, 8], [38, -116, 12, 6]]) placeAt(ctx, mound(r, h, '#5e5850', 1, 0.8), s + ds, lat, -0.4);
      } },
      { name: 'Praia da Paciência', s: 4970, build: () => {} },
      { name: 'Casa de Iemanjá', s: 5490, build: (ctx, s) => placeAt(ctx, casaIemanja(), s, -30) },
      { name: 'Largo de Santana', s: 5555, both: false, build: (ctx, s) => placeAt(ctx, largoSantana(), s + 20, 40) },
    ],
  };
}

// Saveiro: barco de pesca com vela triangular
function saveiro(color) {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 0.9, 7, 8, 1).rotateX(Math.PI / 2), lambert(color));
  hull.scale.y = 0.5;
  hull.position.y = 0.5;
  const mast = box(0.2, 7, 0.2, lambert('#5b4636'), 0, 0.6, 0.5);
  const sailShape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, 6), new THREE.Vector2(3.6, 0.4)]);
  const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape), lambert('#f4eedd', { side: THREE.DoubleSide }));
  sail.rotation.y = Math.PI / 2;
  sail.position.set(0, 1.4, 0.5);
  g.add(hull, mast, sail);
  return g;
}

// Casa de Iemanjá (Rio Vermelho): casinha branca de barras azuis junto às pedras, telhado de telha,
// porta em arco, varandinha com guarda-corpo azul, flores de oferenda e a sereia sobre um pedestal
// nas pedras olhando o mar. Proporções aproximadas. A casa fica de frente para a rua (+x local).
function casaIemanja() {
  const g = new THREE.Group();
  const white = mat('#f6f7f4'), blue = mat('#2f6fb8'), fl = ['#ffffff', '#7fb2e0', '#f2c84b', '#e88fb0'];
  g.add(pronto(casaVox()));
  // pedras e a sereia, entre a casa e o mar (-x)
  const rock = mound(9, 3.4, '#5e5850', 1, 0.9);
  rock.position.set(-14, 0, 6);
  const rock2 = mound(6, 2.2, '#6a635a', 1, 0.9);
  rock2.position.set(-19, 0, -2);
  g.add(rock, rock2);
  bx(g, 3.6, 1.6, 3.6, white, -14, 2.8, 6);
  bx(g, 4, 0.3, 4, blue, -14, 4.4, 6);
  const sr = sereia();
  sr.position.set(-14.6, 4.45, 6);
  sr.rotation.y = -Math.PI / 2; // de frente para o mar
  g.add(sr);
  // barquinhos de oferenda na água
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new THREE.ConeGeometry(0.6, 2.2, 4).rotateZ(Math.PI / 2).scale(1, 0.4, 1), mat('#f4f0e6'));
    b.position.set(-30 - i * 6, 0.1, -4 + i * 5);
    const fb = new THREE.Mesh(new THREE.SphereGeometry(0.35, 6, 5), mat(fl[i + 1]));
    fb.position.set(b.position.x, 0.5, b.position.z);
    g.add(b, fb);
  }
  return g;
}

// Iemanjá como sereia: tronco, braços abertos, cabelo longo, coroa prateada e cauda de peixe azul
// enrolada no pedestal. A frente é +z local.
function sereia() {
  const g = new THREE.Group();
  const blue = mat('#2f6fb8'), blueL = mat('#6fa8dc'), skin = mat('#9a6a48'), hair = mat('#1d1612'), silver = mat('#e6e8ec', { emissive: '#6a7078', emissiveIntensity: 0.3 });
  // cauda: segmentos que afinam ao longo de uma curva (desce e enrola para trás), nadadeira no fim
  const up = new THREE.Vector3(0, 1, 0);
  const P = (t) => new THREE.Vector3(0, 1.85 - 1.55 * t, -1.5 * t * t);
  const N = 12;
  for (let i = 0; i < N; i++) {
    const t = i / N, t2 = (i + 1) / N;
    const a0 = P(t), a1 = P(t2);
    const len = a0.distanceTo(a1) + 0.08;
    const r0 = 0.74 - t * 0.55, r1 = 0.74 - t2 * 0.55;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, len, 14), i % 3 === 2 ? blueL : blue);
    seg.position.copy(a0).add(a1).multiplyScalar(0.5);
    seg.quaternion.setFromUnitVectors(up, a0.clone().sub(a1).normalize());
    g.add(seg);
  }
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.9, 3).scale(1.5, 1, 0.22), blueL);
  fin.position.copy(P(1)).add(new THREE.Vector3(0, -0.1, -0.35));
  fin.rotation.x = -Math.PI / 2 - 0.5;
  g.add(fin);
  // quadril e tronco
  const hip = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.78, 1.1, 14), blue);
  hip.position.y = 2.3;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.6, 1.4, 14), skin);
  torso.position.y = 3.5;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.4, 14), blueL);
  top.position.y = 3.7;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.35, 8), skin);
  neck.position.y = 4.35;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), skin);
  head.position.y = 4.85;
  head.scale.set(0.9, 1.08, 0.95);
  // cabelo longo caindo nas costas
  const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.47, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), hair);
  hairTop.position.set(0, 4.92, -0.05);
  const hairBack = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.6, 1.9, 12, 1, true, Math.PI * 0.6, Math.PI * 0.8), hair);
  hairBack.material = hair.clone();
  hairBack.material.side = THREE.DoubleSide;
  hairBack.position.set(0, 3.95, -0.12);
  hairBack.rotation.y = Math.PI;
  // coroa
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.32, 10, 1, true), silver);
  crown.material.side = THREE.DoubleSide;
  crown.position.y = 5.32;
  for (let i = 0; i < 5; i++) {
    const p = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 4), silver);
    const a = (i / 5) * Math.PI * 2;
    p.position.set(Math.cos(a) * 0.32, 5.6, Math.sin(a) * 0.32);
    g.add(p);
  }
  // braços abertos, levemente para cima, mãos estendidas
  for (const sx of [-1, 1]) {
    const upA = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.1, 8), skin);
    upA.position.set(sx * 0.98, 4.47, 0.05);
    upA.rotation.z = -sx * 1.05;
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 1, 8), skin);
    fore.position.set(sx * 1.77, 5.13, 0.12);
    fore.rotation.z = -sx * 0.7;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), skin);
    hand.position.set(sx * 2.1, 5.55, 0.14);
    g.add(upA, fore, hand);
  }
  g.add(hip, torso, top, neck, head, hairTop, hairBack, crown);
  g.scale.setScalar(1.15);
  return g;
}

// Largo de Santana (Rio Vermelho), aproximado: Igreja de Sant'Ana branca com cunhais ocre, frontão de
// volutas e torre sineira com cobertura de azulejo; praça com amendoeiras, tabuleiros de acarajé com
// guarda-sol e baianas, e sobrados coloridos em volta. A igreja fica de frente para a rua (-x local).
function largoSantana() {
  const g = new THREE.Group();
  const white = mat('#f6f2e8'), ochre = mat('#d9a441'), dark = mat('#4a3a2c');
  // praça
  bx(g, 30, 0.2, 46, mat('#d6cbb4'), -2, 0, 0);
  // igreja de cunhais ocre, com uma torre (frente em -x local)
  const ig = pronto(igreja({ torres: 1, W: 14, D: 26, trim: '#dba648', cob: ['#5f93b8', '#74a6c6', '#4f82a8'] }));
  ig.position.set(24, 0, 0);
  ig.rotation.y = Math.PI;
  g.add(ig);
  // amendoeiras na praça
  [[-13, -20], [-13, 20], [8, -17], [8, 17]].forEach(([x, z], i) => { const t = tree(60 + i, 4.6, 3.6).mesh(true); t.position.set(x, 0, z); g.add(t); });
  // tabuleiros de acarajé com guarda-sol e baianas de branco
  for (const [x, z, col] of [[-12, -8, '#e8735a'], [-12, 9, '#f2c84b']]) {
    bx(g, 2.4, 0.9, 1.4, mat('#a87b4f'), x, 0, z);
    bx(g, 2.2, 0.12, 1.2, mat('#d9a441'), x, 0.9, z);
    bx(g, 0.08, 2.6, 0.08, mat('#eeeeee'), x, 0, z);
    const um = new THREE.Mesh(new THREE.ConeGeometry(2, 0.8, 10), mat(col));
    um.position.set(x, 2.9, z);
    const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.3, 12).translate(0, 0.65, 0), mat('#f8f6f0'));
    skirt.position.set(x + 1.6, 0, z);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.6, 8), mat('#f8f6f0'));
    body.position.set(x + 1.6, 1.55, z);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), mat('#6b4430'));
    head.position.set(x + 1.6, 2.0, z);
    const turban = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat('#ffffff'));
    turban.position.set(x + 1.6, 2.08, z);
    g.add(um, skirt, body, head, turban);
  }
  // sobrados coloridos nas laterais do largo, com janelas e telhado de telha
  const cols = [['#f2c94c', '#3f6f8a'], ['#f28fa0', '#4f7a6a'], ['#7fb8d8', '#f4eedd'], ['#9ad08a', '#3f5f7a'], ['#f4a35c', '#3f6a5a'], ['#c9a0dc', '#5a4a6a']];
  for (let i = 0; i < 6; i++) {
    const side = i < 3 ? -1 : 1, c = pronto(casa({ W: 9, D: 9, c: cols[i][0], shut: cols[i][1], floors: 2 + (i % 2), cap: i % 2 ? 'plati' : 'tile', seed: 140 + i }));
    c.position.set(-6 + (i % 3) * 9.2, 0, side * 26);
    c.rotation.y = i % 3 ? side * Math.PI / 2 : Math.PI; // a primeira casa olha para a rua
    g.add(c);
  }
  return g;
}

// Baianas de acarajé pela orla: tabuleiro, guarda-sol e saia rodada branca
function baianas() {
  return {
    every: 420, offset: [5.5, 5.5], sides: [1], salt: 77, jitter: 0.4,
    parts: [
      { geo: geo.cone(10), mat: lambert('#f8f6f0'), cap: 30 },
      { geo: geo.ball(1), mat: lambert('#6b4430'), cap: 30 },
      { geo: geo.box(), mat: lambert('#a87b4f'), cap: 30 },
      { geo: new THREE.ConeGeometry(0.5, 0.25, 10).translate(0, 0.12, 0), mat: lambert('#e8735a'), cap: 30 },
      { geo: geo.cyl(5), mat: lambert('#f2f0ea'), cap: 30 },
    ],
    place(r, add) {
      add(0, 0, 0, 0, 1.3, 1.4, 1.3);
      add(1, 0, 1.6, 0, 0.42, 0.42, 0.42);
      add(4, 0, 1.75, 0, 0.5, 0.35, 0.5);
      add(2, 0, 0, 1.4, 1.6, 0.9, 0.8);
      add(4, 0.9, 0, 1.4, 0.06, 2.4, 0.06);
      add(3, 0.9, 2.4, 1.4, 3, 0.8, 3);
    },
  };
}
