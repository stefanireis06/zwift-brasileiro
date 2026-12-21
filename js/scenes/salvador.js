import * as THREE from '../../vendor/three.min.js';
import { buildCorridor, lambert, geo } from './corridor.js';
import { buildings, palms, lamps, people, umbrellas, shrubs, placeAt, box, mound, cristo } from './props.js';
import { mat, bx, windowRow, hipRoof, gableRoof, tileMat } from './arch.js';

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
      { name: 'Casa de Iemanjá', s: 5250, build: (ctx, s) => placeAt(ctx, casaIemanja(), s, -30) },
      { name: 'Largo de Santana', s: 5440, both: false, build: (ctx, s) => placeAt(ctx, largoSantana(), s + 20, 40) },
    ],
  };
}

// Forte de Santo Antônio da Barra: muralha clara em estrela com baluartes em ponta, cordão de pedra,
// guaritas cilíndricas com cúpula nas pontas e rampa de entrada
function fort(r, h, color) {
  const g = new THREE.Group();
  const sh = new THREE.Shape();
  const N = 6;
  for (let i = 0; i < N * 2; i++) {
    const a = (i / (N * 2)) * Math.PI * 2;
    const rr = i % 2 ? r * 0.72 : r * 1.08;
    i ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  sh.closePath();
  const wall = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2), lambert(color));
  const cord = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: false }).rotateX(-Math.PI / 2).scale(1.03, 1, 1.03).translate(0, h - 1.4, 0), lambert('#d9cdb0'));
  const parapet = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false }).rotateX(-Math.PI / 2).scale(1, 1, 1).translate(0, h, 0), lambert('#eee6cf'));
  const yard = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: false }).rotateX(-Math.PI / 2).scale(0.9, 1, 0.9).translate(0, h + 0.05, 0), lambert('#c9bfa8'));
  g.add(wall, cord, parapet, yard);
  // guaritas nas pontas dos baluartes
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const x = Math.cos(a) * r * 1.04, z = Math.sin(a) * r * 1.04;
    const gt = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.8, 3, 10), lambert('#f6efdc'));
    gt.position.set(x, h + 1.5, z);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), lambert('#f6efdc'));
    dome.position.set(x, h + 3, z);
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.2, 0.3), lambert('#2a2a2a'));
    slit.position.set(Math.cos(a) * (r * 1.04 + 1), h + 1.7, Math.sin(a) * (r * 1.04 + 1));
    g.add(gt, dome, slit);
  }
  // casa do faroleiro / museu dentro do forte
  const house = new THREE.Mesh(new THREE.BoxGeometry(14, 4, 8), lambert('#f6efdc'));
  house.position.set(-8, h + 2, -6);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4), lambert('#b9573c'));
  roof.scale.set(15, 2.4, 9);
  roof.position.set(-8, h + 5.2, -6);
  g.add(house, roof);
  return g;
}

// Farol: torre afunilada em faixas pretas e brancas, com lanterna amarela no alto
function farol() {
  // Farol da Barra: torre cônica com faixas pretas e brancas, varanda com guarda-corpo, lanterna de vidro
  // com montantes e cúpula
  const g = new THREE.Group();
  const H = 22, n = 6;
  for (let i = 0; i < n; i++) {
    const r0 = 3 - (i / n) * 1.1, r1 = 3 - ((i + 1) / n) * 1.1;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, H / n, 20), lambert(i % 2 ? '#1f2326' : '#f7f5ee'));
    seg.position.y = (i + 0.5) * (H / n);
    g.add(seg);
  }
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(3, 2.4, 0.6, 20), lambert('#1f2326'));
  deck.position.y = H + 0.3;
  g.add(deck);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1, 0.08), lambert('#1f2326'));
    p.position.set(Math.cos(a) * 2.9, H + 1.1, Math.sin(a) * 2.9);
    g.add(p);
  }
  const rail = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.06, 4, 24), lambert('#1f2326'));
  rail.rotation.x = Math.PI / 2;
  rail.position.y = H + 1.6;
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 2.4, 12), lambert('#ffe27a', { emissive: '#f2c84b', emissiveIntensity: 0.8, transparent: true, opacity: 0.85 }));
  lamp.position.y = H + 1.8;
  g.add(rail, lamp);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.4, 0.12), lambert('#1f2326'));
    m.position.set(Math.cos(a) * 1.52, H + 1.8, Math.sin(a) * 1.52);
    g.add(m);
  }
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1.7, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), lambert('#c4513c'));
  cap.position.y = H + 3;
  const vane = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.4, 6), lambert('#1f2326'));
  vane.position.y = H + 5.2;
  g.add(cap, vane);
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

// Casa de Iemanjá (Rio Vermelho): casinha branca de barras azuis junto às pedras, telhado de telha,
// porta em arco, varandinha com guarda-corpo azul, flores de oferenda e a sereia sobre um pedestal
// nas pedras olhando o mar. Proporções aproximadas. A casa fica de frente para a rua (+x local).
function casaIemanja() {
  const g = new THREE.Group();
  const white = mat('#f6f7f4'), blue = mat('#2f6fb8'), blueL = mat('#7fb2e0');
  bx(g, 22, 0.6, 20, mat('#d8d2c2'), 2, 0, 0); // patamar
  bx(g, 10, 5.4, 13, white, 0, 0.6, 0);
  bx(g, 10.3, 0.5, 13.3, blue, 0, 0.6, 0); // barra azul do rodapé
  bx(g, 10.4, 0.35, 13.4, blue, 0, 5.7, 0); // friso no beiral
  hipRoof(g, 12.4, 15.4, 3.4, tileMat('#b9573c'), 0, 6, 0);
  // porta em arco e janelas com moldura azul na frente (+x) e nas laterais
  bx(g, 0.2, 3, 2.2, mat('#1f4f8f'), 5.05, 0.6, 0);
  const arc = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.2, 14, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateY(Math.PI / 2), mat('#1f4f8f'));
  arc.position.set(5.05, 3.6, 0);
  g.add(arc);
  windowRow(g, { fx: 5, dir: 1, zs: [-4, 4], ys: [2], w: 1.5, h: 1.8, frame: '#2f6fb8', glass: '#1d2c3a' });
  windowRow(g, { fx: 6.5, dir: 1, zs: [-2.5, 2.5], ys: [2], w: 1.5, h: 1.8, frame: '#2f6fb8', glass: '#1d2c3a', axis: 'x' });
  windowRow(g, { fx: -6.5, dir: -1, zs: [-2.5, 2.5], ys: [2], w: 1.5, h: 1.8, frame: '#2f6fb8', glass: '#1d2c3a', axis: 'x' });
  // letreiro e varandinha
  bx(g, 0.15, 0.8, 5, blueL, 5.1, 4.4, 0);
  bx(g, 3, 0.15, 13, white, 6.5, 0.6, 0);
  for (let i = 0; i < 14; i++) bx(g, 0.08, 1, 0.08, blue, 8, 0.75, -6.3 + i * 0.97);
  bx(g, 0.12, 0.1, 13, blue, 8, 1.75, 0);
  // flores de oferenda na porta
  const fl = ['#ffffff', '#7fb2e0', '#f2c84b', '#e88fb0'];
  for (let i = 0; i < 10; i++) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 5), mat(fl[i % 4]));
    f.position.set(6 + (i % 2) * 0.5, 0.95, -2 + i * 0.4);
    g.add(f);
  }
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
  // igreja: nave, frontispício, torre
  const CX = 20;
  bx(g, 16, 11, 26, white, CX + 13, 0, 0);
  gableRoof(g, 16, 26, 4.5, tileMat('#b9573c'), CX + 13, 11, 0);
  bx(g, 1.2, 15, 17, white, CX + 4.4, 0, 0); // frontispício
  for (const z of [-8, 8]) bx(g, 1.5, 15, 1.2, ochre, CX + 3.9, 0, z); // cunhais
  bx(g, 1.7, 0.7, 18, ochre, CX + 3.8, 10.5, 0); // cornija
  // frontão de volutas: miolo e volutas laterais
  const fr = new THREE.Shape();
  fr.moveTo(-8, 0);
  fr.quadraticCurveTo(-7, 3, -3.5, 3.4);
  fr.quadraticCurveTo(-1.6, 3.5, -1.4, 5.4);
  fr.lineTo(1.4, 5.4);
  fr.quadraticCurveTo(1.6, 3.5, 3.5, 3.4);
  fr.quadraticCurveTo(7, 3, 8, 0);
  fr.closePath();
  const front = new THREE.Mesh(new THREE.ExtrudeGeometry(fr, { depth: 1.1, bevelEnabled: false }), white);
  front.rotation.y = -Math.PI / 2;
  front.position.set(CX + 4.4, 11.2, 0);
  g.add(front);
  const cross = bx(g, 0.25, 2, 0.25, ochre, CX + 3.9, 16.6, 0);
  bx(g, 0.25, 0.25, 1.2, ochre, CX + 3.9, 17.7, 0);
  // portas e janelas do coro
  windowRow(g, { fx: CX + 3.8, dir: -1, zs: [0], ys: [0], w: 2.6, h: 4.2, kind: 'arch', frame: '#d9a441', glass: '#5a3a26', sill: false });
  windowRow(g, { fx: CX + 3.8, dir: -1, zs: [-4.5, 4.5], ys: [0], w: 1.6, h: 3.2, kind: 'arch', frame: '#d9a441', glass: '#5a3a26', sill: false });
  windowRow(g, { fx: CX + 3.8, dir: -1, zs: [-4.5, 0, 4.5], ys: [6.6], w: 1.3, h: 2.2, kind: 'arch', frame: '#d9a441', glass: '#2c3a40' });
  const rose = new THREE.Mesh(new THREE.CircleGeometry(0.9, 16), mat('#2c3a40'));
  rose.rotation.y = -Math.PI / 2;
  rose.position.set(CX + 3.75, 13.3, 0);
  g.add(rose);
  // torre sineira ao lado (z +), com sineira em arco e cobertura piramidal de azulejo
  const TZ = 11.5;
  bx(g, 5, 19, 5, white, CX + 6.5, 0, TZ);
  for (const dz of [-2.4, 2.4]) bx(g, 5.3, 19, 0.6, ochre, CX + 6.5, 0, TZ + dz);
  bx(g, 5.8, 0.6, 5.8, ochre, CX + 6.5, 14, TZ);
  windowRow(g, { fx: CX + 3.95, dir: -1, zs: [TZ], ys: [15.2], w: 1.8, h: 2, kind: 'arch', frame: '#d9a441', glass: '#1d1612', sill: false });
  bx(g, 5.8, 0.6, 5.8, ochre, CX + 6.5, 19, TZ);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(3.6, 5.5, 4).rotateY(Math.PI / 4), mat('#3f7fb8', { emissive: '#163a5a', emissiveIntensity: 0.25 }));
  spire.position.set(CX + 6.5, 22.4, TZ);
  g.add(spire);
  bx(g, 0.2, 1.6, 0.2, ochre, CX + 6.5, 25.1, TZ);
  // escadaria
  for (let i = 0; i < 3; i++) bx(g, 1, 0.25 * (i + 1), 10, mat('#cfc6b2'), CX + 3.3 - i, 0, 0);
  // amendoeiras na praça
  for (const [x, z] of [[-8, -16], [-8, 16], [4, -18], [4, 18], [-14, 0]]) {
    bx(g, 0.5, 3.6, 0.5, mat('#6a5240'), x, 0, z);
    for (let k = 0; k < 3; k++) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(3.6 - k * 0.9, 3.9 - k * 0.9, 0.9, 10), mat(k ? '#5d9a44' : '#4c8a3a'));
      c.position.set(x, 3.8 + k * 0.9, z);
      g.add(c);
    }
  }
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
  const cols = ['#f2c94c', '#f28fa0', '#7fb8d8', '#9ad08a', '#f4a35c', '#c9a0dc'];
  for (let i = 0; i < 6; i++) {
    const side = i < 3 ? -1 : 1, j = i % 3;
    const z = side * 30, x = -6 + j * 9;
    const h = 7 + (j % 2) * 3.4;
    bx(g, 8.6, h, 9, mat(cols[i]), x, 0, z);
    hipRoof(g, 9.4, 9.8, 2, tileMat('#b9573c'), x, h, z);
    windowRow(g, { fx: z - side * 4.5, dir: -side, zs: [x - 2.4, x, x + 2.4], ys: h > 9 ? [1, 4.6] : [1, 4.2], w: 1.2, h: 2, frame: '#ffffff', glass: '#2c3a40', axis: 'x' });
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
