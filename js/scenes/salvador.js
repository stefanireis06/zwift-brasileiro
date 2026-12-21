import * as THREE from '../../vendor/three.min.js';
import { buildCorridor, lambert, geo } from './corridor.js';
import { buildings, palms, lamps, people, umbrellas, shrubs, placeAt, box, mound, cristo } from './props.js';

// Orla de Salvador: do Porto da Barra, contornando o Farol, pela Av. Oceânica até o Rio Vermelho (5,5 km)
// e volta. O mar fica sempre à direita na ida; à esquerda, casario colorido e prédios da orla.
const AXIS = [[-120, -720], [-40, -330], [0, 0], [380, 90], [900, 50], [1500, 130], [2200, 70], [2900, 190], [3500, 150], [4150, 40], [4800, -50], [5300, -130]];

export const SALVADOR = {
  id: 'salvador',
  name: 'Orla de Salvador',
  mode: 'run',
  lapKm: 11,
  goalKm: 6,
  short: 'idas e voltas',
  meta: 'Barra ao Rio Vermelho, 11 km ida e volta',
  shape: AXIS,
  closedShape: false,
  build: (scene) => buildCorridor(scene, spec()),
};

// trecho do Farol fica livre de prédios (o forte ocupa a ponta)
const clear = (s, side) => (s > 430 && s < 900) || (side < 0 && s < 380) || (s > 5150 && s < 5500 && side < 0);

function spec() {
  return {
    seed: 71,
    oneWay: 5500,
    points: AXIS,
    lane: 2.4,
    palette: { sky: '#4fa8e6', horizon: '#f1ede0', fog: '#ecebe0', ground: '#d8c59c', sun: '#fff1cf', hemiSky: '#fff8e8', hemiGround: '#c9b27e' },
    fogNear: 120, fogFar: 1000, sunI: 2.2,
    bands: [
      { from: -900, to: -52, color: '#23a3b5', y: -0.25, emissive: '#06404c', emissiveI: 0.4, step: 20 },
      { from: -54, to: -46, color: '#e9f6f2', y: -0.2, step: 20 },
      { from: -47, to: -8, color: '#efdcae', y: -0.1, step: 20 },
      { from: -8, to: 6, color: '#d9cbb3', y: 0.02 },
      { from: -8, to: -7.4, color: '#2b6f8a', y: 0.03 },
      { from: 6, to: 8.2, color: '#c4513c', y: 0.02 },
      { from: 8.2, to: 22, color: '#55575a', y: 0.01 },
      { from: 22, to: 27, color: '#d2c7b2', y: 0.03 },
    ],
    props: [
      palms({ every: 14, offset: [7, 9], sides: [-1], prob: 0.8 }),
      palms({ every: 20, offset: [24, 26], sides: [1], prob: 0.55, salt: 33 }),
      // casario colorido baixo na frente, prédios da orla atrás
      buildings({ every: 16, offset: [31, 34], h: [7, 14], w: [10, 15], d: [10, 14], sides: [1], skip: clear, clearance: 20,
        colors: ['#f2c94c', '#f28fa0', '#7fb8d8', '#9ad08a', '#f4a35c', '#efe6d0', '#e8735a', '#5fb3a6'], styles: ['arch', 'balcony'] }),
      buildings({ every: 26, offset: [52, 64], h: [26, 48], w: [18, 26], d: [18, 24], sides: [1], salt: 9, skip: clear, clearance: 30,
        colors: ['#f3ecdc', '#e8e0cc', '#d7e3e6', '#f1e2c4', '#e6d3c8'], styles: ['balcony', 'grid'] }),
      lamps({ every: 34, offset: [6.8, 6.8], sides: [-1], height: 6 }),
      people({ every: 13, offset: [2, 5], prob: 0.45, sides: [-1, 1] }),
      umbrellas({ every: 8, offset: [16, 40], prob: 0.5, salt: 61 }),
      shrubs({ every: 6, offset: [23, 24], sides: [1], prob: 0.6, colors: ['#e05a8a', '#f2a33a', '#c34a9b', '#f2c84b'] }),
      baianas(),
    ],
    landmarks: [
      { name: 'Porto da Barra', s: 120, build: (ctx, s) => {
        // Forte de Santa Maria, pequeno, na ponta da praia
        const g = fort(16, 5, '#f3ead3');
        placeAt(ctx, g, s + 160, -62);
        const boat = saveiro('#e8735a');
        placeAt(ctx, boat, s + 40, -120, -0.1);
        const boat2 = saveiro('#3f7fbf');
        placeAt(ctx, boat2, s - 30, -170, -0.1).rotation.y += 0.8;
      } },
      { name: 'Farol da Barra', s: 650, build: (ctx, s) => {
        const g = new THREE.Group();
        g.add(fort(34, 6, '#f6efdc'));
        const tower = farol();
        tower.position.set(0, 6, 4);
        g.add(tower);
        placeAt(ctx, g, s, -52);
      } },
      { name: 'Cristo da Barra', s: 1400, build: (ctx, s) => {
        const hill = mound(38, 14, '#6f9a52', 2, 0.9);
        placeAt(ctx, hill, s, -46, -0.5);
        const c = cristo(0.32);
        placeAt(ctx, c, s, -46, 12.5);
      } },
      { name: 'Pedras de Ondina', s: 2900, build: (ctx, s) => {
        for (const [ds, lat, r, h] of [[-20, -70, 14, 7], [10, -88, 20, 9], [40, -66, 10, 5], [70, -95, 16, 8]]) {
          const m = mound(r, h, '#5e5850', 1, 0.8);
          placeAt(ctx, m, s + ds, lat, -0.4);
        }
      } },
      { name: 'Morro da Paciência', s: 4300, build: (ctx, s) => {
        const m = mound(120, 46, '#5f8f4a', 2, 0.8);
        placeAt(ctx, m, s, 150, -1);
        for (let i = 0; i < 9; i++) {
          const h = box(8, 6 + (i % 3) * 3, 8, lambert(['#f2c94c', '#f28fa0', '#7fb8d8', '#9ad08a', '#f4a35c'][i % 5]));
          placeAt(ctx, h, s - 60 + i * 14, 70 + (i % 2) * 12, 0);
        }
      } },
      { name: 'Casa de Iemanjá', s: 5250, build: (ctx, s) => {
        const g = new THREE.Group();
        g.add(box(12, 6, 9, lambert('#f4f6f8')));
        const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 8.6, 3.4, 4, 1).rotateY(Math.PI / 4), lambert('#3f7fbf'));
        roof.scale.z = 0.75;
        roof.position.y = 7.7;
        g.add(roof);
        g.add(box(2.2, 3.4, 0.3, lambert('#2b5fa0'), 0, 0, -4.6));
        // estátua de Iemanjá sobre as pedras, olhando o mar
        const rock = mound(7, 3, '#5e5850', 1, 0.9);
        rock.position.set(-10, 0, 14);
        const statue = sereia();
        statue.position.set(-10, 2.6, 14);
        g.add(rock, statue);
        placeAt(ctx, g, s, -30);
      } },
      { name: 'Largo de Santana', s: 5440, both: false, build: (ctx, s) => {
        const g = new THREE.Group();
        g.add(box(14, 9, 20, lambert('#f6efe0')));
        g.add(box(6, 18, 6, lambert('#f2c94c'), 0, 0, -8));
        const top = new THREE.Mesh(new THREE.ConeGeometry(3.4, 5, 4).rotateY(Math.PI / 4), lambert('#4a7fa8'));
        top.position.set(0, 20.5, -8);
        g.add(top);
        placeAt(ctx, g, s + 20, 40);
      } },
    ],
  };
}

// Forte em estrela baixa: muralha poligonal clara com ameias simples
function fort(r, h, color) {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.08, h, 8, 1), lambert(color));
  wall.position.y = h / 2;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.96, r * 0.96, 0.4, 8, 1), lambert('#d9cdb0'));
  top.position.y = h + 0.2;
  g.add(wall, top);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const b = box(2.4, 1.6, 2.4, lambert(color), Math.cos(a) * r * 0.98, h, Math.sin(a) * r * 0.98);
    g.add(b);
  }
  return g;
}

// Farol: torre afunilada em faixas pretas e brancas, com lanterna amarela no alto
function farol() {
  const g = new THREE.Group();
  const H = 22, n = 6;
  for (let i = 0; i < n; i++) {
    const r0 = 3 - (i / n) * 1.1, r1 = 3 - ((i + 1) / n) * 1.1;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, H / n, 14), lambert(i % 2 ? '#1f2326' : '#f7f5ee'));
    seg.position.y = (i + 0.5) * (H / n);
    g.add(seg);
  }
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.5, 14), lambert('#1f2326'));
  deck.position.y = H + 0.25;
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 2, 10), lambert('#ffe27a', { emissive: '#f2c84b', emissiveIntensity: 0.8 }));
  lamp.position.y = H + 1.5;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1.6, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), lambert('#c4513c'));
  cap.position.y = H + 2.5;
  g.add(deck, lamp, cap);
  return g;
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

// Iemanjá estilizada: corpo em cone azul, braços abertos, cabelo longo escuro
function sereia() {
  const g = new THREE.Group();
  const blue = lambert('#3f7fbf'), skin = lambert('#8a5a3c'), hair = lambert('#1d1612');
  const body = new THREE.Mesh(new THREE.ConeGeometry(1.3, 4, 10).translate(0, 2, 0), blue);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), skin);
  head.position.y = 4.4;
  const hairM = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.7), hair);
  hairM.position.set(0, 4.5, -0.08);
  const arms = box(3.6, 0.3, 0.3, skin, 0, 3.5);
  g.add(body, head, hairM, arms);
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
