import * as THREE from '../../vendor/three.min.js';
import { buildCorridor, lambert, geo } from './corridor.js';
import { lamps, mound, cristo, box, M } from './props.js';

// Ponte Rio-Niterói: 13 km sobre a Baía de Guanabara, ida e volta.
// Pão de Açúcar e Cristo do lado do Rio, MAC no fim, em Niterói.
const AXIS = [[0, 0], [3000, -200], [6500, -150], [9500, 300], [13000, 700]];
const WATER = -32;

export const PONTE = {
  id: 'ponte',
  name: 'Ponte Rio-Niterói',
  mode: 'run',
  lapKm: 26,
  goalKm: 10,
  short: 'travessias',
  meta: 'ida e volta de 26 km',
  shape: AXIS,
  closedShape: false,
  build: (scene) => buildCorridor(scene, spec()),
};

const central = (s) => s > 6300 && s < 7200;

function spec() {
  return {
    seed: 44,
    oneWay: 13000,
    points: AXIS,
    lane: 3,
    groundY: WATER,
    palette: { sky: '#6aa9dc', horizon: '#e9ecea', fog: '#dfe6e6', ground: '#3d7f96', sun: '#fff0d0', hemiGround: '#5f8a9a' },
    fogNear: 200, fogFar: 2600, ahead: 900,
    bands: [
      { from: -3000, to: 3000, color: '#3d7f96', y: WATER + 0.5, emissive: '#0b3a4a', emissiveI: 0.35, step: 40 },
      { from: -13, to: 13, color: '#5b5b59', y: 0, step: 10 },
      { from: -0.6, to: 0.6, color: '#d9d4c8', y: 0.02, step: 10 },
      { from: -13.6, to: -13, color: '#e3ded2', y: 0.6, step: 10 },
      { from: 13, to: 13.6, color: '#e3ded2', y: 0.6, step: 10 },
      { from: -13, to: 13, color: '#8a96a0', y: -3.5, step: 10 },
    ],
    props: [
      pillars(),
      guard(),
      lanes(),
      lamps({ every: 50, offset: [0.6, 0.6], sides: [1], height: 9 }),
      ships(),
    ],
    landmarks: [
      { name: 'Início da ponte', s: 150 },
      { name: 'Vista da Ilha Fiscal', s: 1800, build: (ctx, s) => {
        const isle = mound(60, 6, '#5f7a4a', 1, 0.8);
        isle.position.copy(ctx.axis.at(s, -900)).setY(WATER);
        const castle = box(30, 16, 14, lambert('#7fa58a'), 0, 0, 0);
        castle.position.copy(ctx.axis.at(s, -900)).setY(WATER + 5);
        const tower = new THREE.Mesh(new THREE.ConeGeometry(5, 12, 4), lambert('#4f7a62'));
        tower.position.copy(castle.position).setY(WATER + 27);
        ctx.group.add(isle, castle, tower);
      } },
      { name: 'Vão central', s: 6750, build: (ctx, s) => {
        // vigas de aço mais altas no vão central
        for (const side of [-1, 1]) {
          for (let i = 0; i < 18; i++) {
            const seg = box(1.2, 8, 50, lambert('#5d7f9a'));
            seg.position.copy(ctx.axis.at(s - 450 + i * 50, side * 13.5)).setY(-8);
            seg.rotation.y = ctx.axis.heading(s - 450 + i * 50);
            ctx.group.add(seg);
          }
        }
      } },
      { name: 'Ilha do Mocanguê', s: 9500, build: (ctx, s) => {
        const isle = mound(260, 22, '#6b7f52', 2, 0.6);
        isle.position.copy(ctx.axis.at(s, 120)).setY(WATER);
        ctx.group.add(isle);
      } },
      { name: 'Niterói', s: 12900, both: false },
    ],
    decor(ctx) {
      const pao = mound(170, 395, '#5f6a50', 2, 0.85);
      pao.position.copy(ctx.axis.at(4500, -5200)).setY(WATER);
      const urca = mound(180, 220, '#5a6a4a', 2, 0.85);
      urca.position.copy(ctx.axis.at(4000, -4700)).setY(WATER);
      const corcovado = mound(420, 700, '#4d6743', 2, 0.8);
      const cp = ctx.axis.at(-1500, -6500);
      corcovado.position.copy(cp).setY(WATER);
      const c = cristo(2.2);
      c.position.copy(cp).setY(WATER + 690);
      // MAC Niterói: disco sobre base no fim da ponte
      const mac = new THREE.Group();
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(25, 9, 14, 28), M.white());
      disc.position.y = 22;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(5, 6, 16, 16), M.white());
      stem.position.y = 8;
      mac.add(disc, stem);
      mac.position.copy(ctx.axis.at(13000, -1400)).setY(WATER + 12);
      const rock = mound(90, 14, '#6b6455', 1, 0.8);
      rock.position.copy(mac.position).setY(WATER);
      // morros de Niterói
      const nit = [[13500, 900, 260], [14500, -300, 200], [12500, 1700, 220]].map(([s, lat, h]) => {
        const m = mound(h * 1.6, h, '#5a7048', 2, 0.8);
        m.position.copy(ctx.axis.at(Math.min(13000, s), lat)).setY(WATER);
        return m;
      });
      ctx.group.add(pao, urca, corcovado, c, mac, rock, ...nit);
    },
  };
}

function pillars() {
  return {
    every: 80, offset: [0, 0], sides: [1], jitter: 0, salt: 51,
    parts: [{ geo: geo.box(), mat: lambert('#b9b6ad'), cap: 30 }],
    place(r, add, { s }) {
      const w = central(s) ? 10 : 7;
      add(0, -4, WATER, 0, w, -WATER - 3.5, 4);
      add(0, 4, WATER, 0, w, -WATER - 3.5, 4);
    },
  };
}

function guard() {
  return {
    every: 4, offset: [13.3, 13.3], jitter: 0, salt: 52,
    parts: [{ geo: geo.box(), mat: lambert('#d9d4c8'), cap: 600 }],
    place(r, add) {
      add(0, 0, 0, 0, 0.25, 1.1, 0.25);
    },
  };
}

function lanes() {
  return {
    every: 12, offset: [6.5, 6.5], jitter: 0, salt: 53,
    parts: [{ geo: geo.box(), mat: lambert('#efeae0'), cap: 300 }],
    place(r, add) {
      add(0, 0, 0.01, 0, 0.18, 0.02, 4);
    },
  };
}

function ships() {
  return {
    every: 900, offset: [300, 1600], prob: 0.7, salt: 54,
    parts: [
      { geo: geo.box(), mat: lambert('#2f3b44'), cap: 20 },
      { geo: geo.box(), mat: lambert('#e9e4d8'), cap: 20 },
    ],
    place(r, add) {
      const L = 60 + r() * 120;
      const rot = r() * Math.PI;
      add(0, 0, WATER + 0.5, 0, 16, 7, L, rot);
      add(1, 0, WATER + 7.5, 0, 12, 8, 14, rot);
    },
  };
}
