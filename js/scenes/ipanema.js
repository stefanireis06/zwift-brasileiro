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
        // pedra comprida e lisa entrando no mar, com o topo arredondado onde o pessoal vê o pôr do sol
        const g = new THREE.Group();
        const rock = mound(1, 1, '#7a6f62', 3, 1);
        rock.scale.set(70, 28, 34);
        const hump = mound(1, 1, '#6f655a', 2, 1);
        hump.scale.set(30, 40, 22);
        hump.position.set(18, 0, 0);
        const low = mound(1, 1, '#857a6c', 2, 1);
        low.scale.set(40, 10, 26);
        low.position.set(-55, 0, 8);
        for (const m of [rock, hump, low]) m.material = lambert(m.material.color.getStyle()); // pedra lisa, sem facetas
        g.add(rock, hump, low);
        const tones = ['#2f4a6a', '#c8553d', '#e8e2d4', '#f2c84b'];
        for (let i = 0; i < 14; i++) {
          const p = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 1.1, 2, 6), lambert(tones[i % 4]));
          p.position.set(4 + (i % 7) * 3.4, 38.5 - Math.abs((i % 7) - 3) * 0.6, -4 + Math.floor(i / 7) * 4);
          g.add(p);
        }
        g.position.copy(ctx.axis.at(-120, -150));
        g.rotation.y = ctx.axis.heading(0) + 0.5;
        ctx.group.add(g);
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
      // Dois Irmãos: o irmão maior com a face íngreme virada para o mar e o menor atrás, e o Vidigal
      // subindo a encosta com casinhas coloridas
      const peak = (r, h, color) => {
        const m = mound(1, 1, color, 3, 1);
        const p = m.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
          const k = Math.pow(Math.max(0, y), 1.4); // pico mais pontudo
          p.setXYZ(i, x * (1 - 0.35 * k) * r, k * h, z * (1 - 0.35 * k) * r);
        }
        m.geometry.computeVertexNormals();
        return m;
      };
      const d1 = peak(170, 330, '#4f6b44');
      d1.position.copy(ctx.axis.at(4000, 60)).add(farAhead(ctx, 320));
      const d2 = peak(150, 270, '#56744a');
      d2.position.copy(ctx.axis.at(4000, 200)).add(farAhead(ctx, 480));
      const cliff = mound(1, 1, '#7d7468', 2, 1);
      cliff.scale.set(90, 220, 60);
      cliff.position.copy(d1.position).add(new THREE.Vector3().copy(ctx.axis.at(4000, -60)).sub(ctx.axis.at(4000, 0)).setY(0));
      const vid = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), lambert('#ffffff'), 220);
      const hc = ['#f2c94c', '#f28fa0', '#7fb8d8', '#e8e2d4', '#c8553d', '#9ad08a', '#d9cdb6'];
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
      for (let i = 0; i < 220; i++) {
        const a = -1.2 + (i % 22) * 0.06, rr = 120 + Math.floor(i / 22) * 9;
        const x = d1.position.x + Math.cos(a) * rr, z = d1.position.z + Math.sin(a) * rr;
        const y = Math.max(0, 330 * Math.pow(Math.max(0, 1 - rr / 175), 1.4) * 0.9);
        sc.set(5 + (i % 3) * 2, 4 + (i % 4) * 1.5, 5 + (i % 2) * 2);
        m4.compose(new THREE.Vector3(x, y, z), q, sc);
        vid.setMatrixAt(i, m4);
        vid.setColorAt(i, new THREE.Color(hc[i % hc.length]));
      }
      ctx.group.add(vid, cliff);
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
