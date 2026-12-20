import * as THREE from '../../vendor/three.min.js';
import { buildCorridor, lambert, geo } from './corridor.js';
import { trees, palms, shrubs, forest, people, placeAt, box, mound, cristo, M } from './props.js';

// Jardim Botânico do Rio: volta de 5 km pelas aleias de saibro, com as palmeiras
// imperiais, o chafariz, o lago das vitórias-régias, o orquidário, o cactário e o
// jardim japonês. O Corcovado fica por cima de tudo. Percurso estilizado.
const AXIS = [
  [0, 0], [0, 420], [60, 760], [300, 900], [620, 860], [820, 640],
  [860, 320], [700, 60], [460, -120], [200, -140],
];
const LAP = 5000;
const ALEIA = [80, 520]; // trecho reto das palmeiras imperiais

export const JARDIM = {
  id: 'jardim',
  name: 'Jardim Botânico',
  mode: 'bike',
  lapKm: 5,
  goalKm: 15,
  short: 'voltas no jardim',
  shape: AXIS,
  build: (scene) => buildCorridor(scene, spec()),
};

const inAleia = (s) => s > ALEIA[0] && s < ALEIA[1];

function spec() {
  return {
    seed: 71,
    closed: true,
    oneWay: LAP,
    points: AXIS,
    palette: { sky: '#79b4dc', horizon: '#e6ecdc', fog: '#dbe5d4', ground: '#5f8a45', sun: '#fff0cc', hemiSky: '#f6f6e6', hemiGround: '#557a3e' },
    fogNear: 60, fogFar: 600, hemi: 1.5,
    bands: [
      { from: -40, to: 40, color: '#6a9a4c', y: -0.02 },
      { from: -3.4, to: 3.4, color: '#d6c39a', y: 0.02 },
      { from: -3.6, to: -3.4, color: '#a99a7a', y: 0.03 },
      { from: 3.4, to: 3.6, color: '#a99a7a', y: 0.03 },
    ],
    props: [
      // palmeiras imperiais: troncos retos e altíssimos dos dois lados da aleia
      imperial(),
      trees({ every: 11, offset: [7, 18], prob: 0.6, skip: (s) => inAleia(s), size: [3, 5], trunk: [3, 6] }),
      forest({ every: 8, offset: [24, 70], prob: 0.9, salt: 19 }),
      shrubs({ every: 6, offset: [4.2, 5.4], prob: 0.5, colors: ['#e05a6a', '#f2c84b', '#f0eee4', '#d88ac8'], salt: 17, size: [0.6, 1] }),
      people({ every: 22, offset: [1, 3], prob: 0.4 }),
    ],
    landmarks: [
      { name: 'Portão principal', s: 30, build: (ctx, s) => {
        const g = new THREE.Group();
        const st = lambert('#e8e0cc');
        g.add(box(2.4, 7, 2.4, st, -6, 0, 0), box(2.4, 7, 2.4, st, 6, 0, 0));
        g.add(box(14.4, 1.4, 2.6, st, 0, 7, 0));
        for (let i = 0; i < 9; i++) g.add(box(0.12, 5, 0.12, M.dark(), -4 + i, 0, 0));
        placeAt(ctx, g, s, 0);
        g.children.slice(3).forEach((b) => (b.visible = false)); // portão aberto
      } },
      { name: 'Aleia das Palmeiras Imperiais', s: ALEIA[0] + 10 },
      { name: 'Chafariz das Musas', s: ALEIA[1] + 30, build: (ctx, s) => {
        const g = new THREE.Group();
        const st = lambert('#d9d2c2');
        const basin = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 1, 24), st);
        basin.position.y = 0.5;
        const water = new THREE.Mesh(new THREE.CylinderGeometry(8.4, 8.4, 0.2, 24), lambert('#5a9aa8', { emissive: '#1a4a54', emissiveIntensity: 0.3 }));
        water.position.y = 1;
        const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 1.2, 1, 16), st);
        tier1.position.y = 3.6;
        const col = new THREE.Mesh(geo.cyl(10), st);
        col.scale.set(1.4, 6.5, 1.4);
        const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 0.6, 0.7, 14), st);
        tier2.position.y = 6.2;
        const top = new THREE.Mesh(geo.ball(1), st);
        top.position.y = 7.4;
        g.add(basin, water, col, tier1, tier2, top);
        placeAt(ctx, g, s, 14);
      } },
      { name: 'Lago Frei Leandro', s: 1300, build: (ctx, s) => {
        const lake = new THREE.Mesh(geo.disc(28), lambert('#4f8a86', { emissive: '#103a38', emissiveIntensity: 0.3 }));
        lake.scale.set(70, 1, 44);
        placeAt(ctx, lake, s, -42, 0.03);
        // vitórias-régias: discos com borda levantada
        const leaf = new THREE.CylinderGeometry(1, 1, 0.25, 14);
        for (let i = 0; i < 26; i++) {
          const l = new THREE.Mesh(leaf, lambert(i % 4 ? '#4f8a35' : '#6a9a3a'));
          const k = 0.8 + ((i * 37) % 10) / 10;
          l.scale.set(k, 1, k);
          placeAt(ctx, l, s - 26 + ((i * 13) % 52), -42 + (((i * 7) % 30) - 15), 0.1);
        }
        const island = mound(6, 4, '#4f7a3a', 1, 1);
        placeAt(ctx, island, s + 8, -48, 0);
      } },
      { name: 'Orquidário', s: 1900, build: (ctx, s) => {
        const g = new THREE.Group();
        g.add(box(30, 6, 14, lambert('#dfe8e2', { transparent: true, opacity: 0.85 })));
        const roof = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 30, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), lambert('#cfe0d8', { transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
        roof.position.y = 6;
        g.add(roof);
        for (let i = 0; i < 10; i++) g.add(box(1, 1, 1, lambert(i % 2 ? '#d88ac8' : '#f0eee4'), -12 + i * 2.6, 1, 0));
        placeAt(ctx, g, s, 22);
      } },
      { name: 'Cactário', s: 2500, build: (ctx, s) => {
        const sand = new THREE.Mesh(geo.disc(20), lambert('#d9c79a'));
        sand.scale.set(40, 1, 30);
        placeAt(ctx, sand, s, -24, 0.04);
        const mat = lambert('#5f8a4a', { flatShading: true });
        for (let i = 0; i < 18; i++) {
          const h = 1.5 + ((i * 29) % 10) * 0.45;
          const c = new THREE.Mesh(geo.cyl(7), mat);
          c.scale.set(0.7, h, 0.7);
          placeAt(ctx, c, s - 15 + ((i * 11) % 30), -24 + (((i * 7) % 22) - 11), 0);
          if (i % 3 === 0) {
            const arm = new THREE.Mesh(geo.cyl(6), mat);
            arm.scale.set(0.45, h * 0.4, 0.45);
            arm.position.set(c.position.x + 0.6, h * 0.45, c.position.z);
            ctx.group.add(arm);
          }
        }
      } },
      { name: 'Jardim Japonês', s: 3200, build: (ctx, s) => {
        const pond = new THREE.Mesh(geo.disc(20), lambert('#4f8a86'));
        pond.scale.set(24, 1, 16);
        placeAt(ctx, pond, s, 26, 0.03);
        // pontezinha vermelha arqueada
        const bridge = new THREE.Mesh(new THREE.TorusGeometry(6, 0.5, 6, 16, Math.PI), lambert('#c8352c'));
        placeAt(ctx, bridge, s, 26, 0);
        bridge.rotation.y += Math.PI / 2;
        const tori = new THREE.Group();
        const red = lambert('#c8352c');
        tori.add(box(0.6, 5, 0.6, red, -2.4, 0, 0), box(0.6, 5, 0.6, red, 2.4, 0, 0), box(7, 0.6, 0.8, red, 0, 5, 0), box(5.6, 0.4, 0.5, red, 0, 4, 0));
        placeAt(ctx, tori, s - 20, 10);
        tori.rotation.y += Math.PI / 2;
      } },
      { name: 'Bromeliário', s: 3900, build: (ctx, s) => {
        const g = new THREE.Group();
        g.add(box(22, 5, 12, lambert('#e6ebe2', { transparent: true, opacity: 0.85 })));
        g.add(box(24, 0.6, 14, lambert('#7a8c80'), 0, 5));
        placeAt(ctx, g, s, -20);
      } },
      { name: 'Aqueduto da Levada', s: 4500, build: (ctx, s) => {
        const st = lambert('#b8ad98');
        for (let i = 0; i < 7; i++) {
          const pier = box(2, 7, 2, st);
          placeAt(ctx, pier, s - 30 + i * 10, 18);
        }
        const top = box(2.4, 1.6, 64, st);
        placeAt(ctx, top, s, 18, 7);
      } },
    ],
    decor(ctx) {
      // Corcovado e Cristo no alto, sempre visíveis por cima das copas
      const cp = ctx.axis.at(500, 1400);
      const corc = mound(520, 680, '#3b5d34', 2, 0.8);
      corc.position.copy(cp);
      const c = cristo(2.2);
      c.position.copy(cp).setY(670);
      const ring = [[2000, -900, 280], [3500, 1100, 320], [4600, -1200, 240]].map(([s, lat, h]) => {
        const m = mound(h * 2, h, '#3f6237', 2, 0.85);
        m.position.copy(ctx.axis.at(s, lat));
        return m;
      });
      ctx.group.add(corc, c, ...ring);
    },
  };
}

function imperial() {
  const p = palms({ every: 9, offset: [5.2, 5.2], sides: [-1, 1], prob: 1, height: [24, 28], straight: true, salt: 77 });
  return { ...p, jitter: 0, skip: (s) => !inAleia(s), parts: p.parts.map((x) => ({ ...x, cap: 140 })) };
}
