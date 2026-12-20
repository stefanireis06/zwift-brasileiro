import * as THREE from '../../vendor/three.min.js';
import { buildCorridor, waveTexture, lambert, geo } from './corridor.js';
import { buildings, palms, lamps, people, umbrellas, placeAt, box, mound, M } from './props.js';

// Calçadão de Ipanema e Leblon: do Arpoador ao Mirante do Leblon e volta (8 km).
// Indo para o Leblon, o mar fica à esquerda e os prédios à direita. Morro Dois Irmãos cresce no fim.
const AXIS = [[0, 0], [800, 60], [1600, 90], [2400, 80], [3200, 40], [4000, -40]];

export const IPANEMA = {
  id: 'ipanema',
  name: 'Ipanema e Leblon',
  mode: 'run',
  lapKm: 8,
  goalKm: 8,
  short: 'idas e voltas',
  meta: 'ida e volta de 8 km',
  shape: AXIS,
  closedShape: false,
  build: (scene) => buildCorridor(scene, spec()),
};

function spec() {
  const posto = (n) => (ctx, s) => {
    const g = new THREE.Group();
    const legs = new THREE.Mesh(geo.box(), lambert('#d9d4c8'));
    legs.scale.set(2.6, 3, 2.6);
    const cab = new THREE.Mesh(geo.box(), lambert('#f1eee6'));
    cab.scale.set(4, 2.6, 4);
    cab.position.y = 3;
    const roof = new THREE.Mesh(geo.box(), lambert('#d8312c'));
    roof.scale.set(4.6, 0.4, 4.6);
    roof.position.y = 5.6;
    const sign = numberSign(n);
    sign.position.set(0, 4.3, -2.05);
    sign.rotation.y = Math.PI;
    g.add(legs, cab, roof, sign);
    placeAt(ctx, g, s, -14);
  };
  return {
    seed: 21,
    mirror: true,
    oneWay: 4000,
    points: AXIS,
    lane: 2.4,
    palette: { sky: '#6fb2e6', horizon: '#eef0e6', fog: '#e8eee8', ground: '#cfc5b3', sun: '#fff0d0', hemiGround: '#c2b48f' },
    fogNear: 120, fogFar: 900,
    bands: [
      { from: -700, to: -60, color: '#3f8fa6', y: -0.25, emissive: '#0b3a4a', emissiveI: 0.35, step: 20 },
      { from: -62, to: -55, color: '#e7f1ef', y: -0.2, step: 20 },
      { from: -56, to: -7, color: '#e9dcbc', y: -0.1, step: 20 },
      { from: -7, to: 7, material: new THREE.MeshLambertMaterial({ map: waveTexture('#2b2a27', '#efebe1') }), repeat: 3.2, repeatX: 2.2, swapUV: true, y: 0.02 },
      { from: 7, to: 9.5, color: '#b64a3a', y: 0.02 },
      { from: 9.5, to: 24, color: '#5a5a58', y: 0.01 },
      { from: 24, to: 30, color: '#cbc4b6', y: 0.03 },
    ],
    props: [
      palms({ every: 16, offset: [8.5, 10], sides: [-1], prob: 0.85 }),
      palms({ every: 22, offset: [26.5, 27.5], sides: [1], prob: 0.6, salt: 31 }),
      buildings({ every: 24, offset: [38, 44], h: [24, 42], w: [18, 26], d: [18, 26], sides: [1], colors: ['#f2ede2', '#e7dfcf', '#d9e0dc', '#efe2c9', '#e0d6cc', '#cdd6d6'], styles: ['balcony', 'grid'] }),
      buildings({ every: 30, offset: [70, 110], h: [30, 55], sides: [1], salt: 9, styles: ['balcony', 'band'] }),
      lamps({ every: 36, offset: [7.5, 7.5], sides: [-1], height: 6 }),
      people({ every: 14, offset: [2, 6], prob: 0.45, sides: [-1, 1] }),
      umbrellas({ every: 7, offset: [20, 50], prob: 0.55 }),
      kiosks(),
    ],
    landmarks: [
      { name: 'Pedra do Arpoador', s: 60, build: (ctx) => {
        const rock = mound(90, 34, '#7a6f62', 2, 0.7);
        rock.position.copy(ctx.axis.at(-120, -150));
        ctx.group.add(rock);
      } },
      { name: 'Posto 8', s: 420, build: posto(8) },
      { name: 'Posto 9', s: 1150, build: posto(9) },
      { name: 'Posto 10', s: 1800, build: posto(10) },
      { name: 'Jardim de Alah', s: 2350, build: (ctx, s) => {
        // canal que separa Ipanema do Leblon, com pontezinha
        const water = new THREE.Mesh(new THREE.PlaneGeometry(14, 140).rotateX(-Math.PI / 2), lambert('#3f7f86'));
        placeAt(ctx, water, s, 70, 0.05).rotation.y += Math.PI / 2;
        const rail = new THREE.Mesh(geo.box(), lambert('#efe8d6'));
        rail.scale.set(16, 1, 0.3);
        placeAt(ctx, rail, s, 10.5, 0).rotation.y += Math.PI / 2;
        const garden = new THREE.Mesh(new THREE.PlaneGeometry(40, 140).rotateX(-Math.PI / 2), lambert('#7aa354'));
        placeAt(ctx, garden, s + 30, 70, 0.04).rotation.y += Math.PI / 2;
      } },
      { name: 'Posto 11', s: 2900, build: posto(11) },
      { name: 'Posto 12', s: 3500, build: posto(12) },
      { name: 'Mirante do Leblon', s: 3960, both: false, build: (ctx, s) => {
        const deck = box(30, 2, 18, M.stone(), 0, 0, 0);
        placeAt(ctx, deck, s + 60, -30, 0);
      } },
    ],
    decor(ctx) {
      // Morro Dois Irmãos e Pedra da Gávea no fim do Leblon
      const d1 = mound(170, 300, '#4f6b44', 2, 0.8);
      d1.position.copy(ctx.axis.at(4000, 60)).add(farAhead(ctx, 320));
      const d2 = mound(150, 250, '#56744a', 2, 0.8);
      d2.position.copy(ctx.axis.at(4000, 200)).add(farAhead(ctx, 480));
      const gavea = mound(320, 380, '#5f6a58', 2, 0.9);
      gavea.position.copy(ctx.axis.at(4000, 900)).add(farAhead(ctx, 1100));
      const top = mound(160, 60, '#8a8577', 1, 0.9);
      top.position.set(gavea.position.x, 360, gavea.position.z);
      // Ilhas Cagarras no mar
      const ilhas = [[-1500, 2400], [-1700, 2900], [-1300, 3200]].map(([lat, s], i) => {
        const m = mound(110 - i * 25, 60 - i * 10, '#6b7a5c', 1, 0.7);
        m.position.copy(ctx.axis.at(s, lat));
        return m;
      });
      ctx.group.add(d1, d2, gavea, top, ...ilhas);
    },
  };
}

// Vetor apontando além do fim da rota (o eixo não passa de 4 km)
function farAhead(ctx, m) {
  const a = ctx.axis.heading(4000);
  return new THREE.Vector3(Math.sin(a) * m, 0, Math.cos(a) * m);
}

function kiosks() {
  return {
    every: 260, offset: [12, 12], sides: [-1], salt: 41, jitter: 0.3,
    parts: [
      { geo: geo.cyl(8), mat: lambert('#f1eee6'), cap: 40 },
      { geo: new THREE.ConeGeometry(0.5, 0.3, 8).translate(0, 0.15, 0), mat: lambert('#2f8a7a'), cap: 40 },
    ],
    place(r, add) {
      add(0, 0, 0, 0, 3.6, 2.6, 3.6);
      add(1, 0, 2.6, 0, 6, 2, 6);
    },
  };
}

function numberSign(n) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#f2c84b';
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#2a2005';
  g.font = '600 84px Geist, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(n), 64, 70);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), new THREE.MeshBasicMaterial({ map: t }));
}
