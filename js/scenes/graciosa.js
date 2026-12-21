import * as THREE from '../../vendor/three.min.js';
import { buildCorridor, lambert, geo } from './corridor.js';
import { forest, shrubs, verge, people, placeAt, box, mound, M } from './props.js';

// Estrada da Graciosa (PR-410): calçamento de pedra no meio da Mata Atlântica da Serra do Mar,
// com hortênsias na beira e recantos de parada. Ida e volta de 30 km.
// O relevo é plano de propósito (é treino na bike parada); os paredões e a serra ficam em volta.
const AXIS = [
  [0, 0], [1200, 300], [2400, 100], [3500, 600], [4700, 500], [6000, 1100], [7200, 900],
  [8400, 1500], [9600, 1300], [10800, 1900], [12000, 1700], [13400, 2300], [15000, 2200],
];

export const GRACIOSA = {
  id: 'graciosa',
  name: 'Estrada da Graciosa',
  mode: 'bike',
  lapKm: 30,
  goalKm: 30,
  short: 'idas e voltas',
  meta: 'ida e volta de 30 km',
  shape: AXIS,
  closedShape: false,
  build: (scene) => buildCorridor(scene, spec()),
};

function spec() {
  return {
    seed: 81,
    oneWay: 15000,
    points: AXIS,
    lane: 1.7,
    palette: { sky: '#86b6d6', horizon: '#dde6dc', fog: '#cdd9cc', ground: '#3b5c33', sun: '#fff0cc', hemiSky: '#f2f5e8', hemiGround: '#3e5e36' },
    fogNear: 50, fogFar: 520, hemi: 1.55, ahead: 700,
    bands: [
      { from: -80, to: 80, color: '#46683a', y: -0.05, step: 12 },
      { from: -6.2, to: -4.2, color: '#6b5a42', y: -0.02, step: 8 },
      { from: 4.2, to: 6.2, color: '#6b5a42', y: -0.02, step: 8 },
      { from: -4.2, to: 4.2, material: new THREE.MeshLambertMaterial({ map: cobbleTexture() }), repeat: 2.4, repeatX: 2.4, y: 0.01, step: 8 },
    ],
    props: [
      forest({ every: 5, offset: [6.5, 18], prob: 0.92 }),
      forest({ every: 7, offset: [18, 70], prob: 0.95, salt: 28 }),
      shrubs({ every: 3.2, offset: [4.6, 6], prob: 0.75 }),
      people({ every: 300, offset: [5, 6], prob: 0.3 }),
      curbs(),
      verge({ every: 1.8, offset: [6.4, 14], prob: 0.9, flowers: ['#7f9fe0', '#e6a0b8', '#f2c84b', '#e2583e'] }),
      verge({ every: 3.2, offset: [14, 36], prob: 0.85, salt: 24 }),
    ],
    landmarks: [
      { name: 'Portal da Graciosa', s: 150, build: (ctx, s) => {
        const g = new THREE.Group();
        const wood = lambert('#7a5a3c');
        g.add(box(1.6, 8, 1.6, wood, -7, 0, 0), box(1.6, 8, 1.6, wood, 7, 0, 0));
        const roof = new THREE.Mesh(new THREE.ConeGeometry(10, 3.6, 4, 1).rotateY(Math.PI / 4), lambert('#8a4b33'));
        roof.scale.set(1, 1, 0.3);
        roof.position.y = 9.8;
        g.add(box(16, 1.4, 2, wood, 0, 8, 0), roof);
        placeAt(ctx, g, s, 0);
      } },
      { name: 'Mirante da Serra do Mar', s: 2600, build: (ctx, s) => {
        const deck = box(14, 0.5, 8, lambert('#8a6b4a'));
        placeAt(ctx, deck, s, -11);
        const rail = box(14, 1.1, 0.25, lambert('#e8e2cf'));
        placeAt(ctx, rail, s, -15);
      } },
      { name: 'Recanto Grota Funda', s: 5200, build: recanto('#c8352c') },
      { name: 'Recanto Mãe Catira', s: 8100, build: recanto('#2f8a7a') },
      { name: 'Ponte sobre o rio', s: 10600, build: (ctx, s) => {
        const river = new THREE.Mesh(new THREE.PlaneGeometry(16, 260).rotateX(-Math.PI / 2), lambert('#5a8f96', { emissive: '#103a40', emissiveIntensity: 0.3 }));
        placeAt(ctx, river, s, 0, -0.6).rotation.y += Math.PI / 2;
        const st = lambert('#9a9282');
        for (const side of [-1, 1]) {
          const wall = box(0.6, 1, 20, st);
          placeAt(ctx, wall, s, side * 4.6, 0);
        }
        for (let i = 0; i < 8; i++) {
          const rock = mound(1.4 + (i % 3), 1.2, '#7a7466', 1, 0.8);
          placeAt(ctx, rock, s + (i % 2 ? 9 : -9), -30 + i * 8, -0.6);
        }
      } },
      { name: 'Recanto Engenheiro Lacerda', s: 13400, build: recanto('#e9bd3c') },
      { name: 'Retorno', s: 14950, both: false },
    ],
    decor(ctx) {
      // paredões e picos da Serra do Mar dos dois lados
      const peaks = [];
      for (let i = 0; i < 16; i++) {
        const s = i * 1000 + 300;
        const side = i % 2 ? 1 : -1;
        const h = 380 + ((i * 97) % 5) * 90;
        const m = mound(h * 1.4, h, i % 3 ? '#3a5a33' : '#46663a', 2, 0.8);
        m.position.copy(ctx.axis.at(Math.min(15000, s), side * (900 + ((i * 53) % 4) * 250))).setY(-20);
        peaks.push(m);
        if (i % 4 === 0) {
          const rock = mound(h * 0.4, h * 0.35, '#7f7a6e', 1, 0.9);
          rock.position.set(m.position.x, h * 0.78, m.position.z);
          peaks.push(rock);
        }
      }
      // Pico Marumbi, maior, à frente no fim da ida
      const a = ctx.axis.heading(15000);
      const mar = mound(900, 1100, '#3c5c35', 2, 0.8);
      mar.position.copy(ctx.axis.at(15000, 300)).add(new THREE.Vector3(Math.sin(a) * 2600, -20, Math.cos(a) * 2600));
      ctx.group.add(...peaks, mar);
    },
  };
}

// Recanto: área de parada com quiosque de madeira, mesas e churrasqueira
function recanto(roofColor) {
  return (ctx, s) => {
    const g = new THREE.Group();
    const wood = lambert('#7a5a3c');
    for (const [x, z] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) g.add(box(0.5, 3.2, 0.5, wood, x, 0, z));
    const roof = new THREE.Mesh(new THREE.ConeGeometry(7.5, 3, 4).rotateY(Math.PI / 4), lambert(roofColor));
    roof.position.y = 4.7;
    g.add(roof);
    for (let i = 0; i < 3; i++) g.add(box(3, 0.9, 1.2, wood, -8 + i * 8, 0, 9));
    const clearing = new THREE.Mesh(geo.disc(20), lambert('#6f8f4a'));
    clearing.scale.set(34, 1, 28);
    g.add(clearing);
    placeAt(ctx, g, s, 16);
    const sign = box(3, 1.4, 0.2, lambert('#5a4030'));
    placeAt(ctx, sign, s - 20, 5.6, 1.4);
  };
}

// Guias de pedra na beira do calçamento
function curbs() {
  return {
    every: 2, offset: [4.25, 4.25], jitter: 0, salt: 86,
    parts: [{ geo: geo.box(), mat: lambert('#8f887a'), cap: 900 }],
    place(r, add) {
      add(0, 0, 0, 0, 0.3, 0.16, 1.9);
    },
  };
}

// Paralelepípedos: pedras irregulares cinza-azuladas com rejunte escuro
function cobbleTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = '#3e3c38';
  g.fillRect(0, 0, size, size);
  const rows = 8, cols = 6;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let r = 0; r < rows; r++) {
    const off = r % 2 ? 0.5 : 0;
    for (let k = -1; k < cols + 1; k++) {
      const w = size / cols, h = size / rows;
      const x = (k + off) * w, y = r * h;
      const l = 48 + rnd() * 20;
      g.fillStyle = `hsl(${30 + rnd() * 25}, ${6 + rnd() * 6}%, ${l}%)`;
      g.beginPath();
      g.roundRect(x + 2, y + 2, w - 4, h - 4, 5);
      g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
