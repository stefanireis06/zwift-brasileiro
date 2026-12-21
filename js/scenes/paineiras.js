import * as THREE from '../../vendor/three.min.js';
import { buildCorridor, lambert, geo } from './corridor.js';
import { forest, shrubs, verge, people, placeAt, box, mound, cristo, M } from './props.js';

// Estrada das Paineiras, no Parque Nacional da Tijuca: asfalto estreito no meio
// da Mata Atlântica, fechado para carros, com o Cristo aparecendo entre as árvores.
// Ida e volta de 6 km a partir do Centro de Visitantes. Traçado e alguns pontos estilizados.
const AXIS = [
  [0, 0], [300, 120], [520, 40], [800, 180], [1050, 90], [1300, 260],
  [1600, 210], [1850, 380], [2150, 330], [2450, 470], [2750, 400], [3000, 520],
];

export const PAINEIRAS = {
  id: 'paineiras',
  name: 'Estrada das Paineiras',
  mode: 'run',
  lapKm: 6,
  goalKm: 6,
  short: 'idas e voltas',
  meta: 'ida e volta de 6 km',
  shape: AXIS,
  closedShape: false,
  build: (scene) => buildCorridor(scene, spec()),
};

function spec() {
  return {
    seed: 55,
    oneWay: 3000,
    points: AXIS,
    lane: 1.8,
    palette: { sky: '#7fb6d9', horizon: '#dfe8dc', fog: '#cfdccc', ground: '#3f5f34', sun: '#fff0cc', hemiSky: '#f4f7e8', hemiGround: '#40603a' },
    fogNear: 40, fogFar: 420, hemi: 1.55, ahead: 520,
    bands: [
      { from: -60, to: 60, color: '#4a6b3a', y: -0.05, step: 10 },
      { from: -7, to: -4.4, color: '#6a5a44', y: -0.02, step: 6 },
      { from: 4.4, to: 7, color: '#6a5a44', y: -0.02, step: 6 },
      { from: -4.4, to: 4.4, color: '#5c5a55', y: 0.01, step: 6 },
      { from: -4.2, to: -4.0, color: '#e8e2cf', y: 0.02, step: 6 },
      { from: 4.0, to: 4.2, color: '#e8e2cf', y: 0.02, step: 6 },
    ],
    props: [
      forest({ every: 5, offset: [6, 16], prob: 0.9 }),
      forest({ every: 7, offset: [16, 60], prob: 0.95, salt: 18 }),
      shrubs({ every: 4, offset: [4.8, 6.4], prob: 0.55, colors: ['#e9d36a', '#e6a0b8', '#f0eee4'], size: [0.6, 1.1] }),
      people({ every: 40, offset: [0.6, 3.6], prob: 0.4 }),
      kmStones(),
      // sub-bosque da Mata Atlântica: a mata fecha até a beira da estrada
      verge({ every: 1.6, offset: [7.2, 14], prob: 0.95, cap: 900 }),
      verge({ every: 3, offset: [14, 40], prob: 0.9, salt: 23, cap: 900 }),
    ],
    landmarks: [
      { name: 'Centro de Visitantes Paineiras', s: 80, build: (ctx, s) => {
        const g = new THREE.Group();
        g.add(box(44, 9, 18, lambert('#efe7d6')));
        g.add(box(48, 1.2, 22, lambert('#8a4b33'), 0, 9));
        for (let i = 0; i < 8; i++) g.add(box(3.2, 4.5, 0.3, M.glass(), -18 + i * 5.2, 2.5, -9.2));
        placeAt(ctx, g, s + 20, 26);
      } },
      { name: 'Vista do Cristo', s: 600, build: (ctx, s) => {
        // clareira à esquerda: a mata abre e o Corcovado aparece
        const rail = box(30, 1, 0.3, lambert('#e8e2cf'));
        placeAt(ctx, rail, s, -7.4).rotation.y += Math.PI / 2;
      } },
      { name: 'Bica d’água', s: 1150, build: (ctx, s) => {
        const rock = mound(9, 6, '#6f6a5c', 1, 0.8);
        placeAt(ctx, rock, s, 10, -0.5);
        const fall = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 5), lambert('#d9eef2', { emissive: '#6fa7b8', emissiveIntensity: 0.35, transparent: true, opacity: 0.85 }));
        placeAt(ctx, fall, s, 8.6, 0.4).rotation.y += Math.PI / 2;
        fall.position.y = 2.5;
        const pool = new THREE.Mesh(geo.disc(), lambert('#4f8a96'));
        pool.scale.set(5, 1, 5);
        placeAt(ctx, pool, s, 7.5, 0.03);
      } },
      { name: 'Túnel de bambu', s: 1700, build: (ctx, s) => {
        // arco de bambus que se fecha sobre a estrada
        const mat = lambert('#8fae4a');
        for (let i = 0; i < 26; i++) {
          for (const side of [-1, 1]) {
            const b = new THREE.Mesh(geo.cyl(5), mat);
            b.scale.set(0.22, 13, 0.22);
            placeAt(ctx, b, s - 60 + i * 5, side * 5.4, 0);
            b.rotation.z = side * 0.42 * ctx.axis.flip;
            const top = new THREE.Mesh(geo.ball(0), lambert('#6c9a3a', { flatShading: true }));
            top.scale.set(4, 2.4, 5);
            placeAt(ctx, top, s - 60 + i * 5, side * 1.2, 11.5);
          }
        }
      } },
      { name: 'Mirante da Lagoa', s: 2300, build: (ctx, s) => {
        const deck = box(16, 0.5, 9, lambert('#8a6b4a'));
        placeAt(ctx, deck, s, -11, 0);
        const rail = box(16, 1.1, 0.25, lambert('#e8e2cf'));
        placeAt(ctx, rail, s, -15.4, 0);
      } },
      { name: 'Retorno', s: 2960, both: false },
    ],
    decor(ctx) {
      // Corcovado com o Cristo, à esquerda e à frente durante toda a ida
      const cp = ctx.axis.at(900, -900);
      const corcovado = mound(260, 520, '#35552f', 2, 0.75);
      corcovado.position.copy(cp).setY(-5);
      const c = cristo(1.6);
      c.position.copy(cp).setY(512);
      // Lagoa lá embaixo, vista do mirante
      const lagoa = new THREE.Mesh(new THREE.CircleGeometry(700, 24).rotateX(-Math.PI / 2), lambert('#4c8aa0', { emissive: '#103a48', emissiveIntensity: 0.3 }));
      lagoa.position.copy(ctx.axis.at(2300, -1500)).setY(-160);
      // morros em volta
      const hills = [[1500, 700, 260], [2800, 900, 320], [400, 1100, 300], [3200, -600, 240]].map(([s, lat, h]) => {
        const m = mound(h * 1.8, h, '#3d5f35', 2, 0.85);
        m.position.copy(ctx.axis.at(Math.min(3000, s), lat)).setY(-10);
        return m;
      });
      ctx.group.add(corcovado, c, lagoa, ...hills);
    },
  };
}

// Marcos de quilômetro brancos na beira da estrada
function kmStones() {
  return {
    every: 250, offset: [5, 5], sides: [1], jitter: 0, salt: 56,
    parts: [{ geo: geo.box(), mat: lambert('#efeae0'), cap: 20 }],
    place(r, add) {
      add(0, 0, 0, 0, 0.5, 0.8, 0.25);
    },
  };
}
