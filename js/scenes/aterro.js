import * as THREE from '../../vendor/three.min.js';
import { buildCorridor, waveTexture, lambert, geo } from './corridor.js';
import { buildings, trees, palms, lamps, people, umbrellas, street, pieces, placeAt, box, mound, cristo } from './props.js';
import { PREDIOS_ORLA, copaPalace, outeiro, quiosque } from './marcos2.js';
import { pracinhas, mamRio, pronto } from './marcos3.js';
import { facadeMat } from './facade.js';
import { mat, bx, windowRow, balustrade, column, pediment, glassMat } from './arch.js';

// Aterro do Flamengo: de Copacabana, por Botafogo e pelo Aterro
// até o Santos Dumont (10,9 km) e volta. Eixo tirado do GPX (x = leste, z = sul, em metros).
// O mar fica sempre à direita na ida: praia em Copacabana, enseada em Botafogo, baía no Aterro.
const AXIS = [[0, 0], [-35, -140], [-51, -270], [-45, -406], [-26, -530], [0, -634], [36, -744], [79, -856], [129, -964], [197, -1087], [272, -1207], [348, -1311], [435, -1412], [535, -1512], [640, -1605], [757, -1696], [871, -1779], [961, -1839], [1037, -1888], [1127, -1941], [1243, -2003], [1376, -2073], [1502, -2141], [1576, -2211], [1571, -2303], [1517, -2423], [1454, -2549], [1398, -2660], [1336, -2785], [1267, -2923], [1216, -3046], [1192, -3166], [1190, -3286], [1216, -3392], [1274, -3495], [1345, -3603], [1377, -3711], [1330, -3805], [1234, -3875], [1115, -3926], [989, -3959], [891, -4004], [825, -4085], [780, -4188], [763, -4287], [774, -4386], [810, -4493], [871, -4590], [947, -4665], [1032, -4705], [1134, -4692], [1256, -4630], [1374, -4575], [1485, -4574], [1595, -4626], [1698, -4704], [1793, -4792], [1873, -4885], [1923, -4979], [1939, -5073], [1918, -5171], [1858, -5270], [1773, -5353], [1694, -5424], [1639, -5503], [1606, -5601], [1594, -5717], [1610, -5853], [1646, -6000], [1684, -6132], [1712, -6235], [1737, -6324], [1761, -6412], [1786, -6501], [1810, -6589], [1835, -6678], [1858, -6769], [1873, -6864], [1865, -6962], [1828, -7061], [1761, -7153], [1674, -7234], [1582, -7320], [1509, -7420], [1474, -7534], [1475, -7652], [1500, -7761], [1552, -7865], [1634, -7974], [1726, -8061], [1815, -8109], [1911, -8133], [2010, -8155], [2076, -8161]];
const ONE = 10916;

// Morro da Glória fica livre de prédios para a igreja aparecer
const gloria = (s) => s > 9430 && s < 9760;

export const ATERRO = {
  id: 'aterro',
  name: 'Aterro do Flamengo',
  mode: 'bike',
  lapKm: 21.8,
  hora: 'amanhecer',
  goalKm: 22,
  short: 'idas e voltas',
  meta: 'Copacabana ao Santos Dumont, 22 km ida e volta',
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
    palette: { sky: '#6fa6e0', horizon: '#ffd2b4', fog: '#f4d3c0', ground: '#7fa858', sun: '#ffdcae', hemiSky: '#ffe9e2', hemiGround: '#8aa35e' },
    sunPos: [0.85, 0.5, 0.32], sunGlow: 0.4, night: 0.35,
    fogNear: 120, fogFar: 1300, ahead: 900,
    bands: [
      // ciclovia e calçada
      { from: -2.4, to: 2.4, color: '#b5483a', tex: 'path', texM: 4, y: 0.025 },
      { from: 2.4, to: 6, color: '#d8d1c2', tex: 'slab', texM: 5, y: 0.02 },
      // lado esquerdo: avenida, canteiro e calçada dos prédios
      { from: 6, to: 22, color: '#56585b', tex: 'asphalt', texM: 9, y: 0.01 },
      { from: 22, to: 30, color: '#cfc7b6', tex: 'slab', texM: 5, y: 0.03 },
      // Copacabana: calçadão em ondas, areia e mar aberto
      { s: COPA, from: -2.4, to: -9, material: new THREE.MeshLambertMaterial({ map: waveTexture('#2b2a27', '#efebe1') }), repeat: 3.2, repeatX: 2.2, swapUV: true, y: 0.02 },
      { s: COPA, from: -9, to: -70, color: '#ecdcb5', tex: 'sand', texM: 6, y: -0.1, step: 20 },
      { s: COPA, from: -68, to: -76, color: '#eaf4f1', y: -0.2, step: 20 },
      { s: COPA, from: -74, to: -900, color: '#3b93ad', y: -0.25, emissive: '#0b3a4a', emissiveI: 0.35, step: 20 },
      // passagem por Botafogo: rua dos dois lados
      { s: CITY, from: -2.4, to: -22, color: '#56585b', tex: 'asphalt', texM: 9, y: 0.01 },
      { s: CITY, from: -22, to: -30, color: '#cfc7b6', tex: 'slab', texM: 5, y: 0.03 },
      // enseada e Aterro: gramado do parque e baía
      { s: BAY, from: -2.4, to: -6, color: '#d8d1c2', tex: 'slab', texM: 5, y: 0.02 },
      // Botafogo: canteiro com jardim, faixa de areia da praia e a enseada
      { s: BOTA, from: -6, to: -22, color: '#79a453', tex: 'grass', texM: 8, y: 0.0, step: 16 },
      { s: BOTA, from: -22, to: -62, color: '#ecdcb5', tex: 'sand', texM: 6, y: -0.05, step: 16 },
      { s: BOTA, from: -61, to: -66, color: '#eaf4f1', y: -0.18, step: 16 },
      { s: BOTA, from: -65, to: -1400, color: '#3f8fa6', y: -0.25, emissive: '#0b3a4a', emissiveI: 0.3, step: 24 },
      // Aterro do Flamengo: gramado do parque, mureta e baía
      { s: FLAM, from: -6, to: -96, color: '#79a453', tex: 'grass', texM: 8, y: 0.0, step: 16 },
      { s: FLAM, from: -96, to: -104, color: '#e3dccb', tex: 'slab', texM: 5, y: 0.0, step: 16 },
      { s: FLAM, from: -104, to: -1400, color: '#3f8fa6', y: -0.25, emissive: '#0b3a4a', emissiveI: 0.3, step: 24 },
    ],
    props: [
      palms({ every: 15, offset: [8, 10], sides: [-1], prob: 0.85, skip: (s) => !inR(s, COPA) }),
      umbrellas({ every: 8, offset: [16, 60], prob: 0.55, skip: (s) => !inR(s, COPA) }),
      street(PREDIOS_ORLA, { key: 'orla', front: 30.6, sides: [1], salt: 47, skip: (s) => gloria(s) || (s > 2255 && s < 2345) || (s > 5299 && s < 5399), reach: 130 }),
      buildings({ every: 30, offset: [70, 110], h: [30, 60], sides: [1], salt: 9, colors: cityCols, styles: ['balcony', 'band'], clearance: 30, skip: gloria }),
      street(PREDIOS_ORLA, { key: 'orla', front: 30.6, sides: [-1], salt: 48, skip: (s) => !inR(s, CITY), reach: 130 }),
      pieces(() => [quiosque('#2f8a7a'), quiosque('#d8583e')], { key: 'quiosque', every: 210, offset: [12, 12], sides: [-1], salt: 44, skip: (s) => !inR(s, COPA) }),
      // Aterro: árvores do parque de Burle Marx, palmeiras imperiais em fila
      trees({ every: 14, offset: [9, 18], sides: [-1], prob: 0.7, salt: 27, skip: (s) => !inR(s, BOTA), colors: ['#3f7a3a', '#4f8a40', '#5f9a48'] }),
      umbrellas({ every: 9, offset: [28, 56], prob: 0.4, salt: 29, skip: (s) => !inR(s, BOTA) }),
      trees({ every: 9, offset: [10, 90], sides: [-1], prob: 0.7, salt: 21, skip: (s) => !inR(s, FLAM), colors: ['#3f7a3a', '#4f8a40', '#5f9a48', '#6fa452', '#2f6a34'] }),
      palms({ every: 12, offset: [5, 5.5], sides: [-1], prob: 0.9, salt: 23, straight: true, height: [12, 16], skip: (s) => !inR(s, BAY) }),
      lamps({ every: 40, offset: [2.9, 2.9], sides: [1, -1], height: 5 }),
    ],
    landmarks: [
      { name: 'Praia de Copacabana', s: 80, build: () => {} },
      { name: 'Copacabana Palace', fact: 'de 1923', s: 2300, build: (ctx, s) => { placeAt(ctx, copaPalace(), s, 46).rotation.y += Math.PI; } },
      { name: 'Praia de Botafogo', s: 4850, build: (ctx, s) => {
        // redes de vôlei e futevôlei na areia, quiosques na calçada
        for (let i = 0; i < 4; i++) {
          const net = new THREE.Group();
          for (const z of [-4.5, 4.5]) net.add(box(0.12, 2.5, 0.12, lambert('#eeeeee'), 0, 0, z));
          net.add(box(0.04, 0.9, 9, lambert('#f4f2ec', { transparent: true, opacity: 0.7 }), 0, 1.5, 0));
          placeAt(ctx, net, s - 120 + i * 90, -42);
        }
        ['#2f8a7a', '#d8583e', '#e0a83a'].forEach((c, i) => placeAt(ctx, quiosque(c).mesh(true), s - 80 + i * 80, -14));
      } },
      { name: 'Botafogo Praia Shopping', s: 5349, build: (ctx, s) => placeAt(ctx, botafogoShopping(), s, 52) },
      { name: 'Enseada de Botafogo', s: 5750, build: (ctx, s) => {
        // a enseada cheia de veleiros e lanchas ancorados, com o Pão de Açúcar ao fundo
        for (let i = 0; i < 26; i++) {
          const b = sailboat(i);
          placeAt(ctx, b, s - 500 + (i % 13) * 75 + (i > 12 ? 30 : 0), -110 - (i > 12 ? 90 : 0) - (i % 3) * 25, -0.2);
          b.rotation.y += 0.6 + (i % 5) * 0.08; // todos apontam para o vento
        }
      } },
      { name: 'Praia do Flamengo', s: 7400, build: () => {} },
      { name: 'Monumento a Estácio de Sá', fact: 'fundador da cidade', s: 7120, build: (ctx, s) => {
        // pirâmide de granito do Aterro, sobre uma praça de pedra
        const g = new THREE.Group(), pir = new THREE.Mesh(new THREE.ConeGeometry(6.4, 17, 3).translate(0, 8.5, 0), lambert('#c9c2b4', { flatShading: true }));
        const base = new THREE.Mesh(new THREE.CylinderGeometry(19, 19, 0.4, 32), lambert('#ddd4c2')), deg = new THREE.Mesh(new THREE.CylinderGeometry(10, 10.6, 0.9, 32), lambert('#b8b0a0'));
        deg.position.y = 0.6; pir.position.y = 1; g.add(base, deg, pir);
        placeAt(ctx, g, s, -46);
      } },
      { name: 'Outeiro da Glória', s: 9590, build: (ctx, s) => {
        // Posição aproximada
        placeAt(ctx, outeiro(), s, 62).rotation.y += Math.PI;
      } },
      { name: 'Marina da Glória', s: 9337, build: (ctx, s) => {
        const pier = box(4, 0.6, 120, lambert('#c9bfa9'));
        placeAt(ctx, pier, s, -120, -0.1).rotation.y += Math.PI / 2;
        for (let i = 0; i < 12; i++) placeAt(ctx, sailboat(i + 3), s - 55 + i * 10, -112 - (i % 2) * 16, -0.2);
      } },
      { name: 'Monumento aos Pracinhas', s: 9950, build: (ctx, s) => {
        placeAt(ctx, pronto(pracinhas()), s, -40);
      } },
      { name: 'MAM Rio', s: 10478, build: (ctx, s) => {
        // bloco de vidro suspenso por pórticos em V
        placeAt(ctx, pronto(mamRio()), s, -46);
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
      // a câmera da chegada olha para o terminal, não para a pista de pouso
      ctx.vistas = { 'Santos Dumont': ctx.axis.at(10900, -140, new THREE.Vector3()).setY(14) };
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
  const FWD = 1;
  // aterro do aeroporto (o terminal e a pista ficam sobre terra, não sobre a baía)
  bx(g, 170, 0.5, 960, mat('#9aa07c'), -60, -0.3, FWD * 340); // só adiante do terminal: para trás passaria por cima da ciclovia
  // pátio, pista e aviões
  bx(g, 70, 0.1, 260, mat('#8a8c88'), -55, 0, 10);
  bx(g, 45, 0.12, 900, mat('#5a5c5e'), -115, 0, FWD * 340);
  const marks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.02, 12), mat('#f2f2ee'), 30);
  for (let i = 0; i < 30; i++) marks.setMatrixAt(i, I4.makeTranslation(-115, 0.14, FWD * 340 - 430 + i * 30));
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

