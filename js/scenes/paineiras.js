import * as THREE from '../../vendor/three.min.js';
import { PAINEIRAS as AXIS } from './tracados.js';
import { buildCorridor, lambert, geo } from './corridor.js';
import { forest, shrubs, verge, people, placeAt, box, mound, cristo, longe, M } from './props.js';
import { chale, mirante } from './marcos2.js';
import { bloco, telhado, pronto } from './marcos.js';
import { Vox, bush } from './vox.js';

// Estrada das Paineiras, no Parque Nacional da Tijuca: asfalto estreito no meio
// da Mata Atlântica, fechado para carros, com o Cristo aparecendo entre as árvores.
// Ida e volta de 6 km a partir do Centro de Visitantes. Traçado do OpenStreetMap; Cristo e Sete Quedas nas posições reais, bica e bambuzal aproximados.

export const PAINEIRAS = {
  id: 'paineiras',
  name: 'Estrada das Paineiras',
  mode: 'run',
  lapKm: 6,
  hora: 'neblina da manhã',
  goalKm: 6,
  short: 'idas e voltas',
  meta: 'ida e volta de 6 km',
  shape: AXIS,
  closedShape: false,
  build: (scene) => buildCorridor(scene, spec()),
};

// clareiras onde a mata abre para a vista (Cristo e Lagoa ficam à esquerda na ida)
const vista = (s, side) => (side < 0 && ((s > 385 && s < 450) || (s > 1985 && s < 2055))) || side > 0 && ((s > 280 && s < 480) || (s > 1985 && s < 2075));

function spec() {
  return {
    seed: 55,
    oneWay: 3000,
    points: AXIS,
    lane: 1.8,
    palette: { sky: '#8cc0dc', horizon: '#eef0dc', fog: '#d3e0cc', ground: '#3f5f34', sun: '#ffeab8', hemiSky: '#f4f7e8', hemiGround: '#40603a' },
    sunPos: [-0.2, 0.62, 0.8], sunGlow: 0.15, night: 0.3,
    fogNear: 40, fogFar: 420, hemi: 1.55, ahead: 520,
    bands: [
      { from: -60, to: 60, color: '#4a6b3a', tex: 'grass', texM: 8, y: -0.05, step: 10 },
      { from: -7, to: -4.4, color: '#6a5a44', y: -0.02, step: 6 },
      { from: 4.4, to: 7, color: '#6a5a44', y: -0.02, step: 6 },
      { from: -4.4, to: 4.4, color: '#5c5a55', tex: 'asphalt', texM: 9, y: 0.01, step: 6 },
      { from: -4.2, to: -4.0, color: '#e8e2cf', y: 0.02, step: 6 },
      { from: 4.0, to: 4.2, color: '#e8e2cf', y: 0.02, step: 6 },
    ],
    props: [
      forest({ every: 5, offset: [6, 16], prob: 0.9, skip: vista }),
      forest({ every: 7, offset: [16, 60], prob: 0.95, salt: 18, skip: vista }),
      shrubs({ every: 4, offset: [4.8, 6.4], prob: 0.55, colors: ['#e9d36a', '#e6a0b8', '#f0eee4'], size: [0.6, 1.1] }),
      kmStones(),
      // sub-bosque da Mata Atlântica: a mata fecha até a beira da estrada
      verge({ every: 1.6, offset: [7.2, 14], prob: 0.95, cap: 900, skip: vista }),
      verge({ every: 3, offset: [14, 40], prob: 0.9, salt: 23, cap: 900, skip: vista }),
    ],
    landmarks: [
      { name: 'Centro de Visitantes Paineiras', s: 50, build: (ctx, s) => {
        const v = new Vox(120), y = bloco(v, { W: 40, D: 16, floors: [{ h: 5.4, sill: 0.4, w: 2.8, wh: 4, step: 4.6, arch: true }, { h: 4.4, sill: 0.9, w: 1.6, wh: 2.4, step: 4.6, shutter: true, balcony: 3 }], c: '#f4e8cf', trim: '#fffaf0', shutter: '#5a7a5a', base: '#a89c88', seed: 6, lit: 0.4 });
        telhado(v, 0, y, 0, 40, 16, 5); for (let i = 0; i < 9; i++) bush(v, 10, 0, -18 + i * 4.5, 1, 16);
        const g = pronto(v); g.rotation.y = 0;
        placeAt(ctx, g, s, 24).rotation.y += Math.PI;
      } },
      { name: 'Vista do Cristo', fact: 'o Corcovado, a 710 m', s: 430, build: (ctx, s) => {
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
      { name: 'Mirante da Lagoa', fact: 'a Lagoa e os Dois Irmãos', at: [60, 22], s: 2030, build: (ctx, s) => {
        placeAt(ctx, mirante({ W: 18, D: 9 }).mesh(true), s, 11);
      } },
      { name: 'Retorno', s: 2960, both: false },
    ],
    decor(ctx) {
      // Corcovado com o Cristo, à esquerda e à frente durante toda a ida
      const cp = new THREE.Vector3(466, 0, -341), ar = '#cfe0d6';
      ctx.vistas = { 'Vista do Cristo': cp.clone().setY(262) };
      const corcovado = longe(mound(340, 225, '#3f7038', 3, 0.8), ar, 0.3), pico = longe(mound(52, 60, '#8a8272', 3, 0.9), ar, 0.3);
      pico.position.copy(cp).setY(173);
      corcovado.position.copy(cp).setY(-5);
      const c = longe(cristo(4.5), ar);
      c.position.copy(cp).setY(228);
      c.lookAt(ctx.axis.at(430, 0).setY(228));
      ctx.group.add(pico);
      // a Lagoa ao pé do mirante, com a cidade na outra margem e os Dois Irmãos atrás
      const lagoa = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), lambert('#6fb4c4', { emissive: '#2f6f80', emissiveIntensity: 0.4, fog: false }));
      lagoa.scale.set(330, 1, 420);
      placeAt(ctx, lagoa, 2030, 420, 0.06);
      const predios = new THREE.InstancedMesh(geo.box(), lambert('#ffffff', { emissive: '#8a9490', emissiveIntensity: 0.4, fog: false }), 150), o = new THREE.Object3D(), cor = new THREE.Color();
      for (let i = 0; i < 150; i++) {
        const a = (i / 150) * Math.PI * 0.86 + Math.PI * 0.57, k = 1.03 + ((i * 7) % 5) * 0.035;
        o.position.copy(ctx.axis.at(2030, 420)).add(new THREE.Vector3(-Math.cos(a) * 340 * k, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), ctx.axis.heading(2030))).add(new THREE.Vector3(0, 0, Math.sin(a) * 430 * k).applyAxisAngle(new THREE.Vector3(0, 1, 0), ctx.axis.heading(2030)));
        o.scale.set(11 + (i % 4) * 3, 14 + ((i * 13) % 7) * 6, 12); o.rotation.y = i; o.updateMatrix();
        predios.setMatrixAt(i, o.matrix); predios.setColorAt(i, cor.set(['#e6e8de', '#dfe2da', '#efe6d6', '#d6dedc'][i % 4]));
      }
      for (const [ds, lat, r, h] of [[330, 1150, 150, 270], [200, 1120, 120, 200]]) { const m = longe(mound(r, h, '#4f7a50', 3, 0.9), ar, 0.4); placeAt(ctx, m, 2030 + ds, lat, -5); }
      ctx.group.add(predios);
      // morros em volta
      const hills = [[1500, -900, 300], [2700, -900, 320], [500, -1000, 300], [3000, 800, 240]].map(([s, lat, h]) => {
        const m = longe(mound(h * 1.8, h, '#3d5f35', 2, 0.85), ar, 0.5);
        m.position.copy(ctx.axis.at(Math.min(3000, s), lat)).setY(-10);
        return m;
      });
      ctx.group.add(corcovado, c, ...hills);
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
