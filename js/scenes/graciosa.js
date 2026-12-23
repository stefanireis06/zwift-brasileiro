import * as THREE from '../../vendor/three.min.js';
import { buildCorridor, lambert, geo } from './corridor.js';
import { forest, shrubs, verge, people, placeAt, box, mound, M, longe } from './props.js';
import { mirante } from './marcos2.js';
import { serraCamadas } from './marcos4.js';
import { portalSerra, recanto } from './marcos3.js';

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
  hora: 'manhã limpa',
  goalKm: 30,
  short: 'idas e voltas',
  meta: 'ida e volta de 30 km',
  shape: AXIS,
  closedShape: false,
  build: (scene) => buildCorridor(scene, spec()),
};

// clareiras: os recantos à esquerda e a vista da serra à direita
const clareira = (s, side) => (side > 0 ? [5200, 8100, 13400].some((p) => Math.abs(s - p) < 30) : s > 2555 && s < 2650);

function spec() {
  return {
    seed: 81,
    oneWay: 15000,
    points: AXIS,
    lane: 1.7,
    palette: { sky: '#5fb0e2', horizon: '#e6f0dc', fog: '#cfe0cc', ground: '#3b5c33', sun: '#fff2c8', hemiSky: '#f2f5e8', hemiGround: '#46683c' },
    sunPos: [0.35, 0.8, 0.6], night: 0.2,
    fogNear: 50, fogFar: 520, hemi: 1.55, ahead: 700,
    bands: [
      { from: -80, to: 80, color: '#46683a', tex: 'grass', texM: 8, y: -0.05, step: 12 },
      { from: -6.2, to: -4.2, color: '#6b5a42', y: -0.02, step: 8 },
      { from: 4.2, to: 6.2, color: '#6b5a42', y: -0.02, step: 8 },
      { from: -4.2, to: 4.2, material: new THREE.MeshLambertMaterial({ map: cobbleTexture() }), repeat: 2.4, repeatX: 2.4, y: 0.01, step: 8 },
    ],
    props: [
      forest({ every: 5, offset: [6.5, 18], prob: 0.92, skip: clareira }),
      forest({ every: 7, offset: [18, 70], prob: 0.95, salt: 28, skip: clareira }),
      shrubs({ every: 3.2, offset: [4.6, 6], prob: 0.75 }),
      people({ every: 300, offset: [5, 6], prob: 0.3 }),
      curbs(),
      verge({ every: 1.8, offset: [6.4, 14], prob: 0.9, skip: clareira, flowers: ['#7f9fe0', '#e6a0b8', '#f2c84b', '#e2583e'] }),
      verge({ every: 3.2, offset: [14, 36], prob: 0.85, salt: 24, skip: clareira }),
    ],
    landmarks: [
      { name: 'Portal da Graciosa', s: 150, build: (ctx, s) => {
        placeAt(ctx, portalSerra('ESTRADA DA GRACIOSA'), s, 0);
      } },
      { name: 'Mirante da Serra do Mar', at: [-60, 34], s: 2600, build: (ctx, s) => {
        placeAt(ctx, mirante({ W: 16, D: 8 }).mesh(true), s, -11).rotation.y += Math.PI;
        ctx.serra = placeAt(ctx, serraCamadas(), s, -11);
        ctx.serra.rotation.y += Math.PI;
      } },
      { name: 'Recanto Grota Funda', s: 5200, build: parada('#e9d6b4', 'RECANTO GROTA FUNDA', 180) },
      { name: 'Recanto Mãe Catira', s: 8100, build: parada('#d9e0c8', 'RECANTO MÃE CATIRA', 184) },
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
      { name: 'Recanto Engenheiro Lacerda', s: 13400, build: parada('#efc9a0', 'RECANTO ENG. LACERDA', 188) },
      { name: 'Retorno', s: 14950, both: false },
    ],
    decor(ctx) {
      // paredões e picos da Serra do Mar dos dois lados
      const peaks = [];
      for (let i = 0; i < 16; i++) {
        const s = i * 1000 + 300;
        const side = i % 2 ? 1 : -1;
        if (i === 2) continue; // aqui a vista é a do mirante
        const h = 380 + ((i * 97) % 5) * 90;
        const m = longe(mound(h * 1.4, h, i % 3 ? '#3a5a33' : '#46663a', 3, 0.8), '#c4dce0', 0.42);
        m.position.copy(ctx.axis.at(Math.min(15000, s), side * (900 + ((i * 53) % 4) * 250))).setY(-20);
        peaks.push(m);
        if (i % 4 === 0) {
          const rock = longe(mound(h * 0.4, h * 0.35, '#7f7a6e', 1, 0.9), '#c4dce0', 0.42);
          rock.position.set(m.position.x, h * 0.78, m.position.z);
          peaks.push(rock);
        }
      }
      // Pico Marumbi, maior, à frente no fim da ida
      const a = ctx.axis.heading(15000);
      const mar = longe(mound(900, 1100, '#3c5c35', 3, 0.8), '#c4dce0', 0.55);
      mar.position.copy(ctx.axis.at(15000, 300)).add(new THREE.Vector3(Math.sin(a) * 2600, -20, Math.cos(a) * 2600));
      ctx.group.add(...peaks, mar);
      ctx.serra.visible = false;
    },
    update(t, ctx, s) {
      ctx.serra.visible = s > 2380 && s < 2720;
    },
  };
}

// Recanto: casa de parada numa clareira, com quiosque, churrasqueira e mesas
function parada(cor, nome, seed) {
  return (ctx, s) => {
    const clearing = new THREE.Mesh(new THREE.PlaneGeometry(40, 58).rotateX(-Math.PI / 2), lambert('#7fa354'));
    placeAt(ctx, clearing, s, 27, 0.005);
    placeAt(ctx, recanto(cor, nome, seed), s, 23).rotation.y += Math.PI;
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
