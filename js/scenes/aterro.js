import * as THREE from '../../vendor/three.min.js';
import { buildCorridor, waveTexture, lambert, geo } from './corridor.js';
import { buildings, trees, palms, lamps, people, umbrellas, placeAt, box, mound, cristo } from './props.js';
import { facadeMat } from './facade.js';
import { mat, bx, windowRow, balustrade, column, pediment, glassMat } from './arch.js';

// Aterro do Flamengo pela rota do Strava da Stefani: de Copacabana, por Botafogo e pelo Aterro
// até o Santos Dumont (10,9 km) e volta. Eixo tirado do GPX (x = leste, z = sul, em metros).
// O mar fica sempre à direita na ida: praia em Copacabana, enseada em Botafogo, baía no Aterro.
const AXIS = [[0, 0], [-35, -140], [-51, -270], [-45, -406], [-26, -530], [0, -634], [36, -744], [79, -856], [129, -964], [197, -1087], [272, -1207], [348, -1311], [435, -1412], [535, -1512], [640, -1605], [757, -1696], [871, -1779], [961, -1839], [1037, -1888], [1127, -1941], [1243, -2003], [1376, -2073], [1502, -2141], [1576, -2211], [1571, -2303], [1517, -2423], [1454, -2549], [1398, -2660], [1336, -2785], [1267, -2923], [1216, -3046], [1192, -3166], [1190, -3286], [1216, -3392], [1274, -3495], [1345, -3603], [1377, -3711], [1330, -3805], [1234, -3875], [1115, -3926], [989, -3959], [891, -4004], [825, -4085], [780, -4188], [763, -4287], [774, -4386], [810, -4493], [871, -4590], [947, -4665], [1032, -4705], [1134, -4692], [1256, -4630], [1374, -4575], [1485, -4574], [1595, -4626], [1698, -4704], [1793, -4792], [1873, -4885], [1923, -4979], [1939, -5073], [1918, -5171], [1858, -5270], [1773, -5353], [1694, -5424], [1639, -5503], [1606, -5601], [1594, -5717], [1610, -5853], [1646, -6000], [1684, -6132], [1712, -6235], [1737, -6324], [1761, -6412], [1786, -6501], [1810, -6589], [1835, -6678], [1858, -6769], [1873, -6864], [1865, -6962], [1828, -7061], [1761, -7153], [1674, -7234], [1582, -7320], [1509, -7420], [1474, -7534], [1475, -7652], [1500, -7761], [1552, -7865], [1634, -7974], [1726, -8061], [1815, -8109], [1911, -8133], [2010, -8155], [2076, -8161]];
const ONE = 10916;

// Morro da Glória fica livre de prédios para a igreja aparecer
const gloria = (s) => s > 8960 && s < 9290;

export const ATERRO = {
  id: 'aterro',
  name: 'Aterro do Flamengo',
  mode: 'bike',
  lapKm: 21.8,
  goalKm: 22,
  short: 'idas e voltas',
  meta: 'sua rota do Strava, Copacabana ao Santos Dumont',
  shape: AXIS,
  closedShape: false,
  build: (scene) => buildCorridor(scene, spec()),
};

// trechos da rota
const COPA = [0, 2350], CITY = [2350, 4300], BAY = [4300, ONE];
const BOTA = [4300, 6200], FLAM = [6200, ONE]; // orla de Botafogo (praia) e Aterro (gramado)
const inR = (s, [a, b]) => s >= a && s < b;

function spec() {
  const cityCols = ['#f2ede2', '#e7dfcf', '#d9e0dc', '#efe2c9', '#e0d6cc', '#cdd6d6', '#e9d7c0'];
  return {
    seed: 83,
    oneWay: ONE,
    points: AXIS,
    lane: 1.2,
    palette: { sky: '#5aa9e2', horizon: '#eef0e6', fog: '#e6ece6', ground: '#7fa858', sun: '#fff0d0', hemiGround: '#8aa35e' },
    fogNear: 120, fogFar: 1300, ahead: 900,
    bands: [
      // ciclovia e calçada
      { from: -2.4, to: 2.4, color: '#b5483a', y: 0.025 },
      { from: 2.4, to: 6, color: '#d8d1c2', y: 0.02 },
      // lado esquerdo: avenida, canteiro e calçada dos prédios
      { from: 6, to: 22, color: '#56585b', y: 0.01 },
      { from: 22, to: 30, color: '#cfc7b6', y: 0.03 },
      // Copacabana: calçadão em ondas, areia e mar aberto
      { s: COPA, from: -2.4, to: -9, material: new THREE.MeshLambertMaterial({ map: waveTexture('#2b2a27', '#efebe1') }), repeat: 3.2, repeatX: 2.2, swapUV: true, y: 0.02 },
      { s: COPA, from: -9, to: -70, color: '#ecdcb5', y: -0.1, step: 20 },
      { s: COPA, from: -68, to: -76, color: '#eaf4f1', y: -0.2, step: 20 },
      { s: COPA, from: -74, to: -900, color: '#3b93ad', y: -0.25, emissive: '#0b3a4a', emissiveI: 0.35, step: 20 },
      // passagem por Botafogo: rua dos dois lados
      { s: CITY, from: -2.4, to: -22, color: '#56585b', y: 0.01 },
      { s: CITY, from: -22, to: -30, color: '#cfc7b6', y: 0.03 },
      // enseada e Aterro: gramado do parque e baía
      { s: BAY, from: -2.4, to: -6, color: '#d8d1c2', y: 0.02 },
      // Botafogo: canteiro com jardim, faixa de areia da praia e a enseada
      { s: BOTA, from: -6, to: -22, color: '#79a453', y: 0.0, step: 16 },
      { s: BOTA, from: -22, to: -62, color: '#ecdcb5', y: -0.05, step: 16 },
      { s: BOTA, from: -61, to: -66, color: '#eaf4f1', y: -0.18, step: 16 },
      { s: BOTA, from: -65, to: -1400, color: '#3f8fa6', y: -0.25, emissive: '#0b3a4a', emissiveI: 0.3, step: 24 },
      // Aterro do Flamengo: gramado do parque, mureta e baía
      { s: FLAM, from: -6, to: -96, color: '#79a453', y: 0.0, step: 16 },
      { s: FLAM, from: -96, to: -104, color: '#e3dccb', y: 0.0, step: 16 },
      { s: FLAM, from: -104, to: -1400, color: '#3f8fa6', y: -0.25, emissive: '#0b3a4a', emissiveI: 0.3, step: 24 },
    ],
    props: [
      palms({ every: 15, offset: [8, 10], sides: [-1], prob: 0.85, skip: (s) => !inR(s, COPA) }),
      umbrellas({ every: 8, offset: [16, 60], prob: 0.55, skip: (s) => !inR(s, COPA) }),
      buildings({ every: 22, offset: [36, 42], h: [24, 44], w: [18, 26], d: [18, 24], sides: [1], colors: cityCols, styles: ['balcony', 'grid'], clearance: 26, skip: gloria }),
      buildings({ every: 30, offset: [70, 110], h: [30, 60], sides: [1], salt: 9, colors: cityCols, styles: ['balcony', 'band'], clearance: 30, skip: gloria }),
      buildings({ every: 24, offset: [34, 40], h: [18, 36], sides: [-1], salt: 15, colors: cityCols, styles: ['grid', 'balcony'], clearance: 26, skip: (s) => !inR(s, CITY) }),
      // Aterro: árvores do parque de Burle Marx, palmeiras imperiais em fila
      trees({ every: 14, offset: [9, 18], sides: [-1], prob: 0.7, salt: 27, skip: (s) => !inR(s, BOTA), colors: ['#3f7a3a', '#4f8a40', '#5f9a48'] }),
      umbrellas({ every: 9, offset: [28, 56], prob: 0.4, salt: 29, skip: (s) => !inR(s, BOTA) }),
      trees({ every: 9, offset: [10, 90], sides: [-1], prob: 0.7, salt: 21, skip: (s) => !inR(s, FLAM), colors: ['#3f7a3a', '#4f8a40', '#5f9a48', '#6fa452', '#2f6a34'] }),
      palms({ every: 12, offset: [5, 5.5], sides: [-1], prob: 0.9, salt: 23, straight: true, height: [12, 16], skip: (s) => !inR(s, BAY) }),
      lamps({ every: 40, offset: [2.9, 2.9], sides: [1, -1], height: 5 }),
      people({ every: 16, offset: [3.5, 6], prob: 0.45, sides: [1, -1] }),
    ],
    landmarks: [
      { name: 'Praia de Copacabana', s: 80, build: () => {} },
      { name: 'Copacabana Palace', s: 2300, build: (ctx, s) => placeAt(ctx, copaPalace(), s, 50) },
      { name: 'Praia de Botafogo', s: 4700, build: (ctx, s) => {
        // redes de vôlei e futevôlei na areia, quiosques na calçada
        for (let i = 0; i < 4; i++) {
          const net = new THREE.Group();
          for (const z of [-4.5, 4.5]) net.add(box(0.12, 2.5, 0.12, lambert('#eeeeee'), 0, 0, z));
          net.add(box(0.04, 0.9, 9, lambert('#f4f2ec', { transparent: true, opacity: 0.7 }), 0, 1.5, 0));
          placeAt(ctx, net, s - 120 + i * 90, -42);
        }
        for (let i = 0; i < 3; i++) {
          const k = new THREE.Group();
          k.add(box(4, 2.8, 4, lambert('#f4f2ec')), box(5.5, 0.4, 5.5, lambert(['#2f8a7a', '#e2583e', '#f2c84b'][i]), 0, 2.8));
          placeAt(ctx, k, s - 80 + i * 160, -16);
        }
      } },
      { name: 'Botafogo Praia Shopping', s: 4980, build: (ctx, s) => placeAt(ctx, botafogoShopping(), s, 52) },
      { name: 'Enseada de Botafogo', s: 5300, build: (ctx, s) => {
        // a enseada cheia de veleiros e lanchas ancorados, com o Pão de Açúcar ao fundo
        for (let i = 0; i < 26; i++) {
          const b = sailboat(i);
          placeAt(ctx, b, s - 500 + (i % 13) * 75 + (i > 12 ? 30 : 0), -110 - (i > 12 ? 90 : 0) - (i % 3) * 25, -0.2);
          b.rotation.y += 0.6 + (i % 5) * 0.08; // todos apontam para o vento
        }
      } },
      { name: 'Praia do Flamengo', s: 7400, build: () => {} },
      { name: 'Outeiro da Glória', s: 9120, build: (ctx, s) => {
        // Igreja de Nossa Senhora da Glória do Outeiro: pequena igreja barroca branca, nave
        // octogonal e torre única, no alto de um morrinho verde do lado da cidade. Posição aproximada.
        const g = new THREE.Group();
        const hill = new THREE.Mesh(new THREE.SphereGeometry(30, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), lambert('#5f8f47', { flatShading: true }));
        hill.scale.set(1, 0.55, 0.8);
        g.add(hill);
        const white = lambert('#f4f1e8'), stone = lambert('#9c9488');
        const nave = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 7, 8), white);
        nave.position.y = 16.5 + 3.5;
        g.add(nave);
        const dome = new THREE.Mesh(new THREE.ConeGeometry(4.6, 3, 8), lambert('#7a8e8f'));
        dome.position.y = 16.5 + 8.5;
        g.add(dome);
        g.add(box(3.4, 12, 3.4, white, 0, 16.5, 5.6));
        g.add(box(3.8, 0.6, 3.8, stone, 0, 28.5, 5.6));
        const spire = new THREE.Mesh(new THREE.ConeGeometry(1.9, 4, 4), lambert('#7a8e8f'));
        spire.rotation.y = Math.PI / 4;
        spire.position.set(0, 31, 5.6);
        g.add(spire);
        for (const y of [16.5, 23.5]) g.add(box(8.8, 0.5, 8.8, stone, 0, y, 0));
        placeAt(ctx, g, s, 72);
      } },
      { name: 'Marina da Glória', s: 9300, build: (ctx, s) => {
        const pier = box(4, 0.6, 120, lambert('#c9bfa9'));
        placeAt(ctx, pier, s, -120, -0.1).rotation.y += Math.PI / 2;
        for (let i = 0; i < 12; i++) placeAt(ctx, sailboat(i + 3), s - 55 + i * 10, -112 - (i % 2) * 16, -0.2);
      } },
      { name: 'Monumento aos Pracinhas', s: 9660, build: (ctx, s) => {
        const g = new THREE.Group();
        const c = lambert('#d9d3c4');
        g.add(box(16, 1.2, 16, lambert('#bdb5a3')));
        g.add(box(2.6, 30, 1.6, c, -3.2, 1.2), box(2.6, 30, 1.6, c, 3.2, 1.2));
        g.add(box(10, 2.4, 4, c, 0, 31));
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.6, 8), lambert('#ffb347', { emissive: '#ff8a1f', emissiveIntensity: 0.8 }));
        flame.position.y = 2.2;
        g.add(flame);
        placeAt(ctx, g, s, -40);
      } },
      { name: 'MAM Rio', s: 10500, build: (ctx, s) => {
        // caixa longa de concreto erguida sobre pórticos em V
        const g = new THREE.Group();
        const conc = lambert('#b8b4aa');
        g.add(box(26, 6, 130, conc, 0, 7));
        g.add(box(24, 1, 128, lambert('#5f7a7c', { emissive: '#1d2f33', emissiveIntensity: 0.3 }), 0, 6.2));
        for (let i = 0; i < 9; i++) {
          for (const side of [-1, 1]) {
            const leg = box(1.2, 8.4, 1.2, conc, side * 10, 0, -60 + i * 15);
            leg.rotation.z = side * 0.42;
            g.add(leg);
          }
        }
        placeAt(ctx, g, s, -70).rotation.y += Math.PI / 2;
      } },
      { name: 'Santos Dumont', s: 10860, both: false, build: (ctx, s) => placeAt(ctx, santosDumont(), s + 40, -140) },
    ],
    decor(ctx) {
      // Pão de Açúcar e Morro da Urca, Cristo no Corcovado: nas posições reais
      const pao = mound(150, 360, '#5f6f55', 2, 0.75);
      pao.position.set(3330, -1, -4050);
      pao.scale.set(1, 1, 1.25);
      const urca = mound(240, 200, '#56744a', 2, 0.8);
      urca.position.set(2850, -1, -3750);
      const corc = mound(520, 520, '#4f6b44', 2, 0.7);
      corc.position.set(-2190, -1, -3680);
      const cr = cristo(1.3);
      cr.position.set(-2190, 512, -3680);
      const viuva = mound(160, 110, '#5c7a4c', 2, 0.8);
      viuva.position.set(1620, -1, -5240);
      ctx.group.add(pao, urca, corc, cr, viuva);
    },
  };
}

function sailboat(i) {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 0.7, 7, 8).rotateX(Math.PI / 2), lambert(['#f4f1ea', '#2b5fa0', '#f4f1ea', '#c4513c'][i % 4]));
  hull.scale.y = 0.5;
  hull.position.y = 0.4;
  const mast = box(0.16, 10, 0.16, lambert('#d9d6cf'), 0, 0.6, 0.3);
  const sail = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, 9), new THREE.Vector2(3.2, 0.5)])), lambert('#fbf8f0', { side: THREE.DoubleSide }));
  sail.rotation.y = Math.PI / 2;
  sail.position.set(0, 1, 0.3);
  g.add(hull, mast, sail);
  g.rotation.y = i * 1.3;
  return g;
}

function copaPalace() {
  // Copacabana Palace (1923): fachada branca neoclássica de uns 90 m na Avenida Atlântica, simétrica,
  // com pavilhão central e pavilhões nas pontas um pouco à frente e mais altos, térreo em arcos,
  // janelas com sacadas de balaústre, cornijas fortes, frontão no centro, marquise e bandeiras.
  // Fachada voltada para a praia (lado -x local).
  const g = new THREE.Group();
  const white = mat('#f7f4ec'), trim = mat('#ece6d6'), shade = mat('#ddd6c4');
  const L = 88, D = 24, GF = 5.6, FL = 4.1, NF = 5;
  const top = GF + NF * FL;
  const FX = -D / 2;
  bx(g, D, top, L, white, 0, 0, 0);
  // pavilhões: centro e pontas, avançados e com um andar a mais de ático
  const pav = [[0, 22, 1.4], [-L / 2 + 6.5, 13, 1.8], [L / 2 - 6.5, 13, 1.8]];
  for (const [z, w, adv] of pav) {
    bx(g, D + adv * 2, top + 3.4, w, white, 0, 0, z);
    bx(g, 0.5, top + 3.4, 0.8, trim, FX - adv - 0.1, 0, z - w / 2 + 0.4); // cunhais
    bx(g, 0.5, top + 3.4, 0.8, trim, FX - adv - 0.1, 0, z + w / 2 - 0.4);
  }
  // base rusticada e arcos do térreo
  for (let y = 0.9; y < GF - 0.4; y += 0.9) bx(g, 0.2, 0.1, L - 1, shade, FX - 0.08, y, 0);
  const zsMain = [];
  for (let z = -L / 2 + 15; z <= -13; z += 3.6) zsMain.push(z, -z);
  windowRow(g, { fx: FX, dir: -1, zs: zsMain, ys: [0.6], w: 2.4, h: 3, kind: 'arch', frame: '#f2ede0', glass: '#2e3c42', sill: false });
  for (const [z, w, adv] of pav) {
    const n = Math.floor((w - 3) / 3.4) + 1;
    const zs = [...Array(n)].map((_, i) => z - ((n - 1) * 3.4) / 2 + i * 3.4);
    windowRow(g, { fx: FX - adv, dir: -1, zs, ys: [0.6], w: 2.4, h: 3, kind: 'arch', frame: '#f2ede0', glass: '#2e3c42', sill: false });
    const ys = [...Array(NF)].map((_, i) => GF + 0.7 + i * FL);
    windowRow(g, { fx: FX - adv, dir: -1, zs, ys: [...ys, top + 0.6], w: 1.5, h: 2.4, frame: '#f2ede0', glass: '#34444a', balcony: true, balconyColor: '#f4f0e6' });
  }
  const ys = [...Array(NF)].map((_, i) => GF + 0.7 + i * FL);
  windowRow(g, { fx: FX, dir: -1, zs: zsMain, ys, w: 1.5, h: 2.4, frame: '#f2ede0', glass: '#34444a', balcony: true, balconyColor: '#f4f0e6' });
  // laterais
  const xs = [-8, -4, 0, 4, 8];
  for (const zf of [-L / 2, L / 2]) {
    windowRow(g, { fx: zf, dir: Math.sign(zf), zs: xs, ys, w: 1.5, h: 2.4, frame: '#f2ede0', glass: '#34444a', axis: 'x' });
  }
  // cornijas: sobre o térreo e no topo, com balaustrada na cobertura
  bx(g, D + 1.6, 0.7, L + 1.2, trim, -0.8, GF - 0.1, 0);
  bx(g, D + 2.2, 1, L + 1.6, trim, -1.1, top, 0);
  for (const [z, w, adv] of pav) bx(g, D + adv * 2 + 1.4, 0.9, w + 1.2, trim, 0, top + 3.4, z);
  balustrade(g, { x: FX - 0.6, y: top + 1, len: L - 2, color: '#f4f0e6' });
  for (const [z, w, adv] of pav) balustrade(g, { x: FX - adv - 0.4, y: top + 4.3, z0: z, len: w - 1, color: '#f4f0e6' });
  // frontão do pavilhão central e cobertura de telhado baixo
  pediment(g, { fx: FX - 1.4 + 0.6, y: top + 4.3, z: 0, w: 16, h: 3.6, depth: 1.2, color: '#f4f0e6' });
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4), mat('#8f9aa0'));
  roof.scale.set(D - 3, 3.2, L - 10);
  roof.position.set(1, top + 1.6, 0);
  g.add(roof);
  // marquise da entrada principal sobre colunas finas, com o nome em dourado
  bx(g, 6.5, 0.5, 12, white, FX - 1.4 - 3.25, GF - 1.2, 0);
  bx(g, 0.2, 0.7, 6, mat('#c9a24a', { emissive: '#6a4a10', emissiveIntensity: 0.3 }), FX - 1.4 - 6.5, GF - 1.1, 0);
  for (const dz of [-5.4, 5.4]) column(g, FX - 1.4 - 6, 0, dz, GF - 1.2, 0.22, '#f4f0e6');
  // bandeiras no topo do pavilhão central
  const flags = ['#1f8a4c', '#2b4a8a', '#c8402e'];
  for (let i = 0; i < 3; i++) {
    const z = -6 + i * 6;
    bx(g, 0.14, 6, 0.14, mat('#3a3a3a'), FX + 1, top + 4.3, z);
    bx(g, 0.05, 1.3, 2, mat(flags[i]), FX + 1, top + 8.8, z + 1.05);
  }
  // jardim da frente com palmeiras baixas em vasos
  bx(g, 6, 0.25, L - 4, mat('#cfc7b6'), FX - 5, 0, 0);
  return g;
}

function santosDumont() {
  // Aeroporto Santos Dumont: terminal modernista de 1947 (irmãos Roberto), longo e baixo, com vidro
  // corrido entre lajes brancas e pilotis; o terminal novo de vidro ao lado, torre de controle e
  // aviões no pátio entre o terminal e a pista na beira da baía. Frente para a rota (+x local).
  const g = new THREE.Group();
  const white = mat('#f2f0ea'), shade = mat('#dcd8cc');
  const I4 = new THREE.Matrix4();
  // terminal antigo
  const L = 110, D = 30;
  bx(g, D - 6, 5, L - 6, mat('#3a4a52'), 0, 0, -20);
  const pil = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.4, 0.4, 5, 10).translate(0, 2.5, 0), white, 24);
  for (let i = 0; i < 24; i++) pil.setMatrixAt(i, I4.makeTranslation(i % 2 ? D / 2 - 1 : -D / 2 + 1, 0, -20 - L / 2 + 3 + Math.floor(i / 2) * ((L - 6) / 11)));
  g.add(pil);
  for (let f = 0; f < 2; f++) {
    bx(g, D, 1, L, white, 0, 5 + f * 4.6, -20);
    bx(g, D - 0.6, 3.6, L - 0.6, glassMat('#6f93a8', { cellW: 1.4, cellH: 3.6, w: L, h: 3.6 }), 0, 6 + f * 4.6, -20);
  }
  bx(g, D + 2, 1.2, L + 2, white, 0, 14.2, -20);
  // brises verticais na fachada da cidade
  const fins = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, 8.2, 0.16), white, 40);
  for (let i = 0; i < 40; i++) fins.setMatrixAt(i, I4.makeTranslation(D / 2 + 0.6, 10.1, -20 - L / 2 + 2 + i * ((L - 4) / 39)));
  g.add(fins);
  // terminal novo de vidro
  bx(g, 26, 16, 60, glassMat('#7fa3b4', { cellW: 2, cellH: 4, w: 60, h: 16 }), 0, 0, 68);
  bx(g, 30, 1, 64, white, 0, 16, 68);
  bx(g, 6, 0.5, 40, white, 16, 5, 68); // marquise do embarque
  // torre de controle
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3, 30, 12).translate(0, 15, 0), shade);
  shaft.position.set(-26, 0, 40);
  const cab = new THREE.Mesh(new THREE.CylinderGeometry(5, 3.6, 5, 10).translate(0, 32.5, 0), mat('#4f7484', { emissive: '#10242c', emissiveIntensity: 0.3 }));
  cab.position.set(-26, 0, 40);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 0.8, 10).translate(0, 35.4, 0), white);
  cap.position.set(-26, 0, 40);
  g.add(shaft, cab, cap);
  // aterro do aeroporto (o terminal e a pista ficam sobre terra, não sobre a baía)
  bx(g, 170, 0.5, 960, mat('#9aa07c'), -60, -0.3, 0);
  // pátio, pista e aviões
  bx(g, 70, 0.1, 260, mat('#8a8c88'), -55, 0, 10);
  bx(g, 45, 0.12, 900, mat('#5a5c5e'), -115, 0, 0);
  const marks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.02, 12), mat('#f2f2ee'), 30);
  for (let i = 0; i < 30; i++) marks.setMatrixAt(i, I4.makeTranslation(-115, 0.14, -430 + i * 30));
  g.add(marks);
  for (const [z, rot] of [[-60, 0.2], [-10, 0], [40, -0.15]]) {
    const plane = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(1.9, 26, 4, 10).rotateZ(Math.PI / 2), white);
    body.position.y = 3.2;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(5, 0.4, 30), white);
    wing.position.set(-1, 2.4, 0);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(3.2, 5, 0.4), mat('#2f6fb8'));
    tail.position.set(-13, 6, 0);
    const stab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.3, 10), white);
    stab.position.set(-13.4, 3.6, 0);
    for (const dz of [-6, 6]) {
      const eng = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 3.6, 10).rotateZ(Math.PI / 2), shade);
      eng.position.set(0.6, 1.6, dz);
      plane.add(eng);
    }
    plane.add(body, wing, tail, stab);
    plane.rotation.y = Math.PI / 2 + rot;
    plane.position.set(-50, 0, z);
    g.add(plane);
  }
  return g;
}

function botafogoShopping() {
  // Botafogo Praia Shopping (aproximado): prédio largo de vidro azulado e concreto claro de frente para
  // a enseada, com faixas horizontais e um volume curvo no topo. Fachada voltada para a rota (-x local).
  const g = new THREE.Group();
  bx(g, 30, 36, 60, glassMat('#7fa3b4', { cellW: 2, cellH: 3.6, w: 60, h: 36 }), 0, 0, 0);
  for (let i = 0; i <= 9; i++) bx(g, 30.6, 0.6, 60.6, mat('#f2f0ea'), 0, i * 3.6, 0);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(12, 12, 58, 24, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), mat('#e8e6de'));
  crown.rotation.y = 0;
  crown.position.set(0, 36, 0);
  crown.scale.set(1, 0.35, 1);
  g.add(crown);
  bx(g, 6, 0.6, 40, mat('#f2f0ea'), -18, 5, 0); // marquise
  return g;
}

