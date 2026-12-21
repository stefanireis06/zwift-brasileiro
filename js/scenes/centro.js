import * as THREE from '../../vendor/three.min.js';
import { buildCorridor, lambert, geo } from './corridor.js';
import { facadeMat } from './facade.js';
import { buildings, trees, lamps, people, placeAt, box, M } from './props.js';
import { mat, bx, windowRow, balustrade } from './arch.js';

// Centro de São Paulo pela rota da Stefani no Strava ("Vale do Anhangabaú via Avenida São João"):
// Viaduto do Chá, Sé, Pátio do Colégio, Farol Santander, São Bento, Luz, Pinacoteca, Arouche,
// República, Itália, Copan, Galeria do Rock e Theatro Municipal. Traçado tirado do GPX (metros,
// x para leste, z para sul), volta de 6,1 km.
const AXIS = [
  [0, 0], [56, 44], [112, 88], [126, 109], [119, 124], [119, 145], [92, 199], [64, 254], [67, 274],
  [68, 298], [71, 318], [78, 331], [133, 343], [188, 355], [199, 348], [268, 364], [338, 379], [407, 394],
  [418, 403], [394, 460], [434, 476], [449, 442], [512, 470], [575, 498], [608, 421], [647, 420], [638, 380],
  [621, 312], [604, 244], [599, 227], [588, 207], [526, 228], [514, 207], [510, 186], [507, 137], [499, 99],
  [491, 42], [483, -16], [475, -80], [466, -145], [422, -224], [414, -233], [448, -272], [370, -315],
  [303, -386], [236, -457], [169, -528], [171, -551], [182, -609], [190, -686], [204, -760], [217, -835],
  [222, -855], [231, -905], [240, -955], [261, -1060], [279, -1156], [258, -1161], [267, -1229],
  [258, -1238], [306, -1304], [241, -1323], [177, -1343], [163, -1344], [151, -1336], [129, -1344],
  [129, -1324], [116, -1278], [94, -1267], [19, -1272], [-56, -1276], [-132, -1281], [-187, -1291],
  [-223, -1342], [-260, -1393], [-315, -1356], [-257, -1266], [-269, -1256], [-257, -1232], [-312, -1192],
  [-366, -1151], [-420, -1111], [-493, -1055], [-566, -999], [-639, -943], [-712, -887], [-785, -830],
  [-797, -822], [-741, -785], [-685, -748], [-623, -712], [-552, -668], [-482, -624], [-411, -580],
  [-390, -569], [-310, -519], [-230, -469], [-149, -420], [-68, -371], [12, -322], [16, -308], [12, -289],
  [-16, -242], [-45, -195], [14, -153], [-15, -112], [-45, -71], [-56, -59], [-54, -41],
];

export const CENTRO = {
  id: 'centro',
  name: 'Centro de São Paulo',
  mode: 'run',
  lapKm: 6.14,
  goalKm: 6,
  short: 'voltas no centro',
  meta: 'sua rota do Strava, volta de 6,1 km',
  shape: AXIS,
  build: (scene) => buildCorridor(scene, spec()),
};

function spec() {
  const gray = ['#c9c4ba', '#b9b3a8', '#d6d0c4', '#a9aaa6', '#c2b8a6', '#9fa5a8', '#d9cdb6'];
  return {
    seed: 33,
    closed: true,
    oneWay: 6140,
    points: AXIS,
    palette: { sky: '#8db6d8', horizon: '#e6e2d6', fog: '#dcd8cc', ground: '#a9a49a', sun: '#ffe7c4', hemiGround: '#8c8a80' },
    fogNear: 60, fogFar: 520,
    bands: [
      { from: -9, to: 9, color: '#c8c1b3', y: 0.02 },
      { from: -10, to: -9, color: '#8f8a80', y: 0.03 },
      { from: 9, to: 10, color: '#8f8a80', y: 0.03 },
      // as ruas laterais param onde o vale do Anhangabaú passa por baixo do viaduto
      { from: 10, to: 18, color: '#5d5d5a', y: 0.01, s: [0, V0] },
      { from: 10, to: 18, color: '#5d5d5a', y: 0.01, s: [V1, 6140] },
      { from: -18, to: -10, color: '#5d5d5a', y: 0.01, s: [0, V0] },
      { from: -18, to: -10, color: '#5d5d5a', y: 0.01, s: [V1, 6140] },
    ],
    groundHole: (axis) => [[V0 + 2, -150], [V1 - 2, -150], [V1 - 2, 150], [V0 + 2, 150]].map(([s, l]) => {
      const p = axis.at(s, l);
      return [p.x, p.z];
    }),
    props: [
      buildings({ every: 22, offset: [30, 36], h: [24, 80], w: [16, 24], d: [16, 22], colors: gray, skip: clear, clearance: 24, styles: ['arch', 'grid', 'tall'] }),
      buildings({ every: 26, offset: [58, 110], h: [40, 120], colors: gray, salt: 12, skip: clear, clearance: 30, styles: ['grid', 'band', 'tall'] }),
      trees({ every: 18, offset: [6, 8], prob: 0.45, size: [1.8, 2.8], trunk: [2.5, 3.5], skip: overVale }),
      lamps({ every: 30, offset: [8.5, 8.5], sides: [-1, 1], color: '#26302b', height: 5, skip: overVale }),
      people({ every: 9, offset: [1, 8], prob: 0.6 }),
    ],
    landmarks: [
      { name: 'Viaduto do Chá', s: 85, build: (ctx, s) => viaduto(ctx, s) },
      { name: 'Catedral da Sé', s: 860, build: (ctx, s) => placeAt(ctx, catedral(), s, -62) },
      { name: 'Pátio do Colégio', s: 1370, build: (ctx, s) => placeAt(ctx, patio(), s, -40) },
      { name: 'Farol Santander', s: 1740, build: (ctx, s) => placeAt(ctx, farol(), s, 52) },
      { name: 'Edifício Martinelli', s: 1880, build: (ctx, s) => placeAt(ctx, martinelli(), s, 46) },
      { name: 'Mosteiro de São Bento', s: 2010, build: (ctx, s) => placeAt(ctx, saoBento(), s, -46) },
      { name: 'Estação da Luz', s: 3160, build: (ctx, s) => placeAt(ctx, luz(), s, -60) },
      { name: 'Pinacoteca', s: 3320, build: (ctx, s) => placeAt(ctx, pinacoteca(), s, -62) },
      { name: 'Largo do Arouche', s: 4970, build: (ctx, s) => arouche(ctx, s, -30) },
      { name: 'Praça da República', s: 5300, build: (ctx, s) => praca(ctx, s, -80) },
      { name: 'Edifício Itália', s: 5370, build: (ctx, s) => placeAt(ctx, italia(), s, -170) },
      { name: 'Copan', s: 5500, build: (ctx, s) => placeAt(ctx, copan(), s, -210) },
      { name: 'Galeria do Rock', s: 5590, build: (ctx, s) => placeAt(ctx, galeria(), s, -42) },
      { name: 'Theatro Municipal', s: 5990, build: (ctx, s) => placeAt(ctx, theatro(), s, -50) },
    ],
  };
}

// Viaduto do Chá: o tabuleiro vai de V0 a V1 (trecho reto do começo da volta)
const V0 = 30, V1 = 140;
const overVale = (s) => s > V0 - 2 && s < V1 + 2;

// Áreas abertas sem prédios repetidos (praças e marcos grandes)
function clear(s, side) {
  const zones = [[V0 - 4, V1 + 4, 0], [0, V0, -1], [V1, 190, -1], [6080, 6140, 0], [780, 950, -1], [1310, 1440, -1], [1680, 1950, 1], [1950, 2080, -1],
    [3080, 3250, -1], [3260, 3390, -1], [4920, 5030, -1], [5220, 5640, -1], [5930, 6060, -1]];
  return zones.some(([a, b, sd]) => s > a && s < b && (sd === 0 || sd === side));
}

function catedral() {
  // Catedral da Sé: neogótica, duas torres com agulhas verdes, rosácea e cúpula renascentista
  const g = new THREE.Group();
  const stone = facadeMat('#a7a497', { style: 'tall', cellW: 4, cellH: 7 });
  const plain = lambert('#9c9a90');
  const green = lambert('#5f8a7a');
  g.add(box(40, 30, 70, stone, 0, 0, 4));
  g.add(box(18, 34, 10, stone, 0, 0, -36));
  for (const x of [-13, 13]) {
    g.add(box(11, 62, 11, stone, x, 0, -36));
    g.add(box(12.5, 1.5, 12.5, plain, x, 62, -36));
    for (const [dx, dz] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) {
      const pin = new THREE.Mesh(new THREE.ConeGeometry(0.9, 7, 4), green);
      pin.position.set(x + dx, 67, -36 + dz);
      g.add(pin);
    }
    const spire = new THREE.Mesh(new THREE.ConeGeometry(5.5, 34, 8), green);
    spire.position.set(x, 80, -36);
    g.add(spire);
  }
  const rose = new THREE.Mesh(new THREE.CircleGeometry(5, 16), lambert('#3f5a6a', { emissive: '#2a3a4a', emissiveIntensity: 0.4 }));
  rose.position.set(0, 24, -41.2);
  rose.rotation.y = Math.PI;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.6, 6, 20), plain);
  ring.position.copy(rose.position);
  const doorLow = box(7, 11, 0.6, lambert('#3a3430'), 0, 0, -41.2);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 8, 20), stone);
  drum.position.set(0, 34, 14);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(11, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), green);
  dome.position.set(0, 38, 14);
  const lantern = new THREE.Mesh(new THREE.ConeGeometry(2, 8, 8), green);
  lantern.position.set(0, 53, 14);
  g.add(rose, ring, doorLow, drum, dome, lantern);
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(90, 120).rotateX(-Math.PI / 2), lambert('#bdb5a5'));
  plaza.position.set(0, 0.03, -10);
  g.add(plaza);
  for (let i = 0; i < 6; i++) {
    const t = new THREE.Mesh(geo.cyl(6), lambert('#8a7a66'));
    t.scale.set(0.6, 16, 0.6);
    t.position.set(i % 2 ? 30 : -30, 0, -52 + Math.floor(i / 2) * 14);
    const top = new THREE.Mesh(geo.ball(0), lambert('#4f7a37', { flatShading: true }));
    top.scale.set(6, 2.5, 6);
    top.position.set(t.position.x, 16.5, t.position.z);
    g.add(t, top);
  }
  return g;
}

function patio() {
  // Pátio do Colégio: casarão branco colonial com janelas em arco, torre e telhado de barro
  const g = new THREE.Group();
  const w = facadeMat('#f1ede2', { style: 'arch', cellW: 4, cellH: 5 });
  const tile = lambert('#a5553a');
  g.add(box(42, 10, 16, w));
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 9.5, 42, 4, 1).rotateZ(Math.PI / 2).rotateX(Math.PI / 4), tile);
  roof.scale.set(1, 0.42, 1);
  roof.position.y = 10;
  g.add(roof);
  g.add(box(10, 20, 10, w, 15, 0, 0));
  const top = new THREE.Mesh(new THREE.ConeGeometry(7.6, 6, 4), tile);
  top.position.set(15, 23, 0);
  top.rotation.y = Math.PI / 4;
  g.add(top);
  const cross = new THREE.Group();
  cross.add(box(0.4, 3, 0.4, M.dark()), box(1.6, 0.4, 0.4, M.dark(), 0, 2, 0));
  cross.position.set(15, 26, 0);
  g.add(cross);
  return g;
}

function farol() {
  // Farol Santander (antigo Banespa): escalonado como o Empire State, com mastro vermelho e branco
  const g = new THREE.Group();
  const m = facadeMat('#d8c9a8', { style: 'tall', cellW: 2.6, cellH: 3.2 });
  const trim = lambert('#c9b892');
  const tiers = [[38, 0, 64], [30, 64, 40], [22, 104, 24], [14, 128, 12], [8, 140, 6]];
  for (const [w, y, h] of tiers) {
    g.add(box(w, h, w, m, 0, y));
    g.add(box(w + 1, 1.2, w + 1, trim, 0, y + h - 0.6));
  }
  for (let i = 0; i < 8; i++) {
    const seg = new THREE.Mesh(geo.cyl(6), lambert(i % 2 ? '#f1eee6' : '#c8352c'));
    seg.scale.set(1.2 - i * 0.1, 3, 1.2 - i * 0.1);
    seg.position.y = 146 + i * 3;
    g.add(seg);
  }
  g.add(box(14.2, 2.4, 0.3, lambert('#c8352c', { emissive: '#7a1a14', emissiveIntensity: 0.4 }), 0, 133, -7.2));
  return g;
}

function martinelli() {
  // Edifício Martinelli (1929): o primeiro arranha-céu de São Paulo. Quarteirão inteiro em tom
  // rosado, base larga, torre central escalonada com cornijas brancas e o "palacete" no topo.
  // Posição aproximada: na esquina da São Bento com a São João, perto do Farol Santander.
  const g = new THREE.Group();
  const pink = facadeMat('#d9a48c', { style: 'arch', cellW: 3, cellH: 3.6 });
  const cream = lambert('#f1e8d8');
  const roof = lambert('#b8553f');
  g.add(box(46, 34, 30, pink, 0, 0));
  g.add(box(47.5, 1.4, 31.5, cream, 0, 33));
  g.add(box(30, 40, 22, pink, 0, 34));
  g.add(box(31.5, 1.4, 23.5, cream, 0, 73));
  g.add(box(20, 22, 16, pink, 0, 74));
  g.add(box(21.5, 1.2, 17.5, cream, 0, 95));
  // palacete do Comendador no topo: casa com telhado de quatro águas
  g.add(box(12, 6, 10, lambert('#e7d2bf'), 0, 96));
  const hip = new THREE.Mesh(new THREE.ConeGeometry(8.6, 4.2, 4), roof);
  hip.rotation.y = Math.PI / 4;
  hip.scale.set(1, 1, 0.84);
  hip.position.y = 104.1;
  g.add(hip);
  // marquise e letreiro na base
  g.add(box(46.5, 0.8, 3, cream, 0, 5, -16));
  return g;
}

function viaduto(ctx, s) {
  // Viaduto do Chá (1938): tabuleiro de concreto claro sobre arcos rasos, guarda-corpo art déco com
  // postes de luz, e o Vale do Anhangabaú 16 m abaixo, com o piso claro e os jatos d'água do Novo Anhangabaú.
  // Coordenadas locais: z ao longo da rota (tabuleiro de -55 a 55), x para a esquerda (norte).
  const g = new THREE.Group();
  const HL = (V1 - V0) / 2, VZ = HL - 2, FLOOR = -16, DW = 10.2;
  const conc = mat('#d8d0c0'), concDark = mat('#bdb4a3'), stone = mat('#cfc7b6');
  const I4 = new THREE.Matrix4();

  // piso do vale, com juntas da paginação
  bx(g, 300, 0.3, VZ * 2, mat('#d4cdbf'), 0, FLOOR - 0.3, 0);
  const joints = new THREE.InstancedMesh(new THREE.BoxGeometry(300, 0.04, 0.18), mat('#b3ab9c'), 24);
  for (let i = 0; i < 24; i++) joints.setMatrixAt(i, I4.makeTranslation(0, FLOOR + 0.02, -VZ + (i + 0.5) * (VZ * 2 / 24)));
  g.add(joints);
  // muros do vale: as bases dos prédios que descem até o piso do Anhangabaú
  const wallA = facadeMat('#bfb8aa', { style: 'tall', cellW: 4, cellH: 3.6 });
  const wallB = facadeMat('#a9a59c', { style: 'grid', cellW: 3.6, cellH: 3.4 });
  for (const z of [-VZ - 1, VZ + 1]) {
    g.add(box(136, 16, 2, wallA, -82, FLOOR, z));
    g.add(box(136, 16, 2, wallB, 82, FLOOR, z));
    g.add(box(28, 16, 2, concDark, 0, FLOOR, z)); // encontro do viaduto
  }
  for (const x of [-151, 151]) g.add(box(2, 16, VZ * 2 + 4, wallB, x, FLOOR, 0));

  // jatos d'água em dois campos, um de cada lado do viaduto
  const jets = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.14, 1, 5).translate(0, 0.5, 0),
    new THREE.MeshLambertMaterial({ color: '#e8f4f8', transparent: true, opacity: 0.7, emissive: '#9fc8d8', emissiveIntensity: 0.3 }), 96);
  let k = 0;
  for (const side of [-1, 1]) for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) {
    const h = 1.2 + ((i * 7 + j * 3) % 5) * 0.45;
    I4.makeTranslation(side * (34 + i * 5), FLOOR, -15 + j * 6).scale(new THREE.Vector3(1, h, 1));
    jets.setMatrixAt(k++, I4);
  }
  g.add(jets);
  // árvores nas bordas do vale
  const trunks = new THREE.InstancedMesh(geo.cyl(6), mat('#7a6650'), 28);
  const crowns = new THREE.InstancedMesh(geo.ball(1), mat('#5d8a3e'), 28);
  k = 0;
  for (const side of [-1, 1]) for (let i = 0; i < 7; i++) for (const z of [-VZ + 6, VZ - 6]) {
    const x = side * (28 + i * 17);
    trunks.setMatrixAt(k, I4.makeTranslation(x, FLOOR, z).scale(new THREE.Vector3(0.5, 4, 0.5)));
    crowns.setMatrixAt(k++, I4.makeTranslation(x, FLOOR + 5.5, z).scale(new THREE.Vector3(6, 4.6, 6)));
  }
  g.add(trunks, crowns);
  // gente passeando no vale
  const folks = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.28, 1.1, 3, 6).translate(0, 0.85, 0), mat('#ffffff'), 70);
  const tones = ['#2f4a6a', '#c8553d', '#e8e2d4', '#3a3a3a', '#f2c84b', '#6a8a4a', '#9a4a6a'];
  for (let i = 0; i < 70; i++) {
    const x = (ctx.rand() - 0.5) * 260, z = (ctx.rand() - 0.5) * (VZ * 2 - 10);
    folks.setMatrixAt(i, I4.makeTranslation(x, FLOOR, z));
    folks.setColorAt(i, new THREE.Color(tones[i % tones.length]));
  }
  g.add(folks);

  // tabuleiro: laje com frisos nas laterais
  bx(g, DW * 2, 2.2, HL * 2, conc, 0, -2.24, 0);
  for (const sx of [-1, 1]) {
    bx(g, 0.35, 0.28, HL * 2, stone, sx * (DW + 0.1), -0.7, 0);
    bx(g, 0.35, 0.22, HL * 2, stone, sx * (DW + 0.1), -2.3, 0);
  }
  // arcos rasos sob o tabuleiro: 4 vãos, três linhas de vigas, pilares curtos nas juntas
  const span = (HL * 2) / 4, top = -2.2, low = -11.5, crown = -3.6;
  const arch = new THREE.Shape();
  arch.moveTo(-span / 2, top);
  arch.lineTo(span / 2, top);
  arch.lineTo(span / 2, low);
  for (let i = 1; i <= 16; i++) {
    const u = span / 2 - (i / 16) * span;
    const t = (2 * u) / span;
    arch.lineTo(u, crown + (low - crown) * t * t);
  }
  arch.closePath();
  const archGeo = new THREE.ExtrudeGeometry(arch, { depth: 1.5, bevelEnabled: false }).translate(0, 0, -0.75).rotateY(Math.PI / 2);
  const arches = new THREE.InstancedMesh(archGeo, conc, 12);
  k = 0;
  for (let i = 0; i < 4; i++) for (const x of [-7, 0, 7]) arches.setMatrixAt(k++, I4.makeTranslation(x, 0, -HL + span * (i + 0.5)));
  g.add(arches);
  for (let i = 0; i <= 4; i++) {
    const z = -HL + span * i;
    const inner = i > 0 && i < 4;
    for (const x of [-7, 0, 7]) bx(g, 2.2, (inner ? low : low) - FLOOR + 0.5, inner ? 3.4 : 2, concDark, x, FLOOR, z);
    bx(g, 16.6, 1.2, inner ? 3.6 : 2.2, concDark, 0, low - 0.6, z); // travessa sobre os pilares
  }

  // guarda-corpo art déco: soco, grade de montantes, corrimão e pilastras com postes de luz
  const nb = Math.floor((HL * 2) / 0.42);
  const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.72, 0.12), stone, nb * 2);
  k = 0;
  for (const sx of [-1, 1]) {
    bx(g, 0.55, 0.38, HL * 2, stone, sx * 9.75, 0, 0);
    bx(g, 0.5, 0.14, HL * 2, stone, sx * 9.75, 0.74, 0); // travessa do meio
    bx(g, 0.62, 0.16, HL * 2, conc, sx * 9.75, 1.1, 0);
    for (let i = 0; i < nb; i++) bars.setMatrixAt(k++, I4.makeTranslation(sx * 9.75, 0.74, -HL + (i + 0.5) * 0.42));
  }
  g.add(bars);
  const npl = 9;
  const pil = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1.6, 1), stone, npl * 2);
  const pilCap = new THREE.InstancedMesh(new THREE.BoxGeometry(1.25, 0.22, 1.25), conc, npl * 2);
  const post = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.17, 6, 8).translate(0, 3, 0), mat('#2a332e'), npl * 2);
  const arm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.1, 2.2), mat('#2a332e'), npl * 2);
  const globe = new THREE.InstancedMesh(new THREE.SphereGeometry(0.32, 10, 8),
    mat('#fff6dc', { emissive: '#ffe6a8', emissiveIntensity: 0.55 }), npl * 6);
  k = 0;
  let gk = 0;
  for (const sx of [-1, 1]) for (let i = 0; i < npl; i++) {
    const z = -HL + 1 + i * ((HL * 2 - 2) / (npl - 1)), x = sx * 9.75;
    pil.setMatrixAt(k, I4.makeTranslation(x, 0.8, z));
    pilCap.setMatrixAt(k, I4.makeTranslation(x, 1.7, z));
    post.setMatrixAt(k, I4.makeTranslation(x, 1.8, z));
    arm.setMatrixAt(k, I4.makeTranslation(x, 7.0, z));
    k++;
    for (const [dy, dz] of [[6.75, -1.05], [6.75, 1.05], [8.1, 0]]) globe.setMatrixAt(gk++, I4.makeTranslation(x, dy, z + dz));
  }
  g.add(pil, pilCap, post, arm, globe);

  placeAt(ctx, g, s, 0, 0);
  placeAt(ctx, shoppingLight(), V0 - 18, -34);
  placeAt(ctx, matarazzo(), V1 + 18, -32);
}

function shoppingLight() {
  // Shopping Light (antigo prédio da Light, 1929): creme, base rusticada, pilastras de vários andares,
  // cornija forte e ático. Fica na cabeceira oeste do viaduto e desce até o vale pelo lado leste.
  const g = new THREE.Group();
  const cream = mat('#e2d2ab'), trim = mat('#efe4c8'), dark = mat('#c9b78f');
  const W = 40, D = 40, H = 26, B = -16; // W ao longo da rota (z), D para o lado (x)
  bx(g, D, H - B, W, cream, 0, B, 0);
  // rusticado da base (frisos horizontais) na rua e no vale
  for (let y = B + 1.2; y < 5.5; y += 1.1) {
    bx(g, 0.25, 0.12, W + 0.3, dark, D / 2 + 0.05, y, 0);
    bx(g, D + 0.3, 0.12, 0.25, dark, 0, y, W / 2 + 0.05);
  }
  bx(g, 0.6, 0.6, W + 0.8, trim, D / 2 + 0.2, 5.6, 0);
  bx(g, D + 0.8, 0.6, 0.6, trim, 0, 5.6, W / 2 + 0.2);
  // pilastras gigantes (andares 2 a 5)
  for (let i = 0; i <= 8; i++) {
    bx(g, 0.7, 15, 1.1, trim, D / 2 + 0.3, 6.2, -W / 2 + 1 + i * ((W - 2) / 8));
    bx(g, 1.1, 15, 0.7, trim, -D / 2 + 1 + i * ((D - 2) / 8), 6.2, W / 2 + 0.3);
  }
  // janelas
  const zs = [...Array(8)].map((_, i) => -W / 2 + 3.4 + i * ((W - 6.8) / 7));
  windowRow(g, { fx: D / 2, dir: 1, zs, ys: [7, 10.6, 14.2, 17.8], w: 1.8, h: 2.3, frame: '#f1e8cf', glass: '#3a4a50' });
  windowRow(g, { fx: D / 2, dir: 1, zs, ys: [1], w: 2.8, h: 3.2, kind: 'arch', frame: '#f1e8cf', glass: '#2c3a40' });
  windowRow(g, { fx: W / 2, dir: 1, zs, ys: [-14, -10, -6, -2, 1], w: 2.6, h: 2.6, kind: 'arch', frame: '#f1e8cf', glass: '#2c3a40', axis: 'x' });
  windowRow(g, { fx: W / 2, dir: 1, zs, ys: [7, 10.6, 14.2, 17.8], w: 1.8, h: 2.3, frame: '#f1e8cf', glass: '#3a4a50', axis: 'x' });
  // cornija, ático e balaustrada
  bx(g, D + 1.6, 1.1, W + 1.6, trim, 0, 21.2, 0);
  bx(g, D - 2, 4, W - 2, cream, 0, 22.3, 0);
  windowRow(g, { fx: D / 2 - 1, dir: 1, zs, ys: [23.2], w: 1.4, h: 1.5, frame: '#f1e8cf', glass: '#3a4a50', sill: false });
  bx(g, D - 1, 0.5, W - 1, trim, 0, 26.3, 0);
  balustrade(g, { x: D / 2 - 0.5, y: 26.8, len: W - 1, color: '#efe4c8' });
  // marquise da entrada pelo viaduto
  bx(g, 3, 0.4, 10, mat('#3a3f3a'), D / 2 + 1.5, 4.4, W / 2 - 8);
  // mastro com bandeira
  bx(g, 0.18, 7, 0.18, mat('#2a2a2a'), D / 2 - 2, 26.8, W / 2 - 2);
  bx(g, 0.05, 1.4, 2.2, mat('#2f8a4a'), D / 2 - 2, 32, W / 2 - 3.2);
  return g;
}

function matarazzo() {
  // Edifício Matarazzo (sede da Prefeitura, 1939): revestido de mármore claro, grade regular de janelas
  // pequenas, pórtico alto de pilares quadrados no térreo e jardim no terraço. Cabeceira leste, lado sul.
  const g = new THREE.Group();
  const marble = mat('#eceae2'), shade = mat('#d7d4ca');
  const W = 40, D = 36, H = 54, B = -16;
  bx(g, D, H - B, W, marble, 0, B, 0);
  // pórtico: pilares quadrados altos na fachada da rua (recuo escuro atrás)
  bx(g, 0.4, 7.5, W - 4, mat('#5a5a55'), D / 2 + 0.05, 0, 0);
  for (let i = 0; i < 9; i++) bx(g, 1.2, 8, 1.2, marble, D / 2 + 1.2, 0, -W / 2 + 2.5 + i * ((W - 5) / 8));
  bx(g, 2.6, 1, W, shade, D / 2 + 1.2, 8, 0);
  // grade de janelas pequenas: 12 andares na rua, mais 4 no vale
  const zs = [...Array(11)].map((_, i) => -W / 2 + 2.6 + i * ((W - 5.2) / 10));
  const ys = [...Array(11)].map((_, i) => 10.5 + i * 3.6);
  windowRow(g, { fx: D / 2, dir: 1, zs, ys, w: 1.3, h: 1.9, frame: '#f7f5ee', glass: '#34444c' });
  const xs = [...Array(10)].map((_, i) => -D / 2 + 2.6 + i * ((D - 5.2) / 9));
  windowRow(g, { fx: -W / 2, dir: -1, zs: xs, ys: [-13, -9.4, -5.8, -2.2, 1.4, 5, ...ys], w: 1.3, h: 1.9, frame: '#f7f5ee', glass: '#34444c', axis: 'x' });
  // frisos verticais na fachada (ritmo de mármore)
  for (let i = 0; i < 12; i++) bx(g, 0.25, H - 9.5, 0.35, shade, D / 2 + 0.1, 9.5, -W / 2 + 1 + i * ((W - 2) / 11));
  // coroamento e jardim suspenso
  bx(g, D + 0.8, 1, W + 0.8, shade, 0, H, 0);
  bx(g, D - 4, 0.6, W - 4, mat('#5f8a44'), 0, H + 1, 0);
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Mesh(geo.ball(1), mat('#4f7a38'));
    c.scale.set(3.4, 2.6, 3.4);
    c.position.set(-D / 2 + 6 + (i % 3) * 12, H + 2.8, i < 3 ? -W / 2 + 8 : W / 2 - 8);
    g.add(c);
  }
  bx(g, 10, 4, 10, marble, 0, H + 1, 0); // casa de máquinas
  return g;
}

function theatro() {
  // Theatro Municipal: fachada ocre com janelas em arco, colunata, cúpulas verdes e torreões
  const g = new THREE.Group();
  const m = facadeMat('#d9c39b', { style: 'arch', cellW: 4.5, cellH: 7 });
  const green = lambert('#6e9a7c');
  const white = M.white();
  g.add(box(50, 24, 64, m));
  g.add(box(52, 2, 66, lambert('#c8b28a'), 0, 24));
  g.add(box(32, 12, 34, m, 0, 26, 12));
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 5, 20), m);
  drum.position.set(0, 40, 12);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(11, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), green);
  dome.position.set(0, 42.5, 12);
  dome.scale.y = 1.25;
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2, 6, 8), green);
  lantern.position.set(0, 59, 12);
  g.add(drum, dome, lantern);
  for (const z of [-28, 28]) {
    g.add(box(10, 30, 10, m, -22, 0, z));
    const d = new THREE.Mesh(new THREE.SphereGeometry(5.5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), green);
    d.position.set(-22, 30, z);
    d.scale.y = 1.5;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.8, 5, 6), green);
    tip.position.set(-22, 40, z);
    g.add(d, tip);
  }
  for (let i = 0; i < 10; i++) {
    const c = new THREE.Mesh(geo.cyl(10), white);
    c.scale.set(1.3, 13, 1.3);
    c.position.set(-26, 6, -18 + i * 4);
    g.add(c);
  }
  g.add(box(3, 6, 42, m, -26, 0, 0));
  g.add(box(3, 2.4, 42, white, -26, 19, 0));
  return g;
}

function italia() {
  // Edifício Itália: torre de planta curva, 165 m, com o terraço escuro no topo e galeria na base
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(-20, -12);
  shape.lineTo(20, -12);
  shape.quadraticCurveTo(28, 0, 20, 12);
  shape.lineTo(-20, 12);
  shape.quadraticCurveTo(-28, 0, -20, -12);
  const ext = (h) => new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 10 }).rotateX(-Math.PI / 2);
  const body = new THREE.Mesh(ext(160), facadeMat('#b3bcbe', { style: 'grid', cellW: 2.2, cellH: 3.2 }));
  const top = new THREE.Mesh(ext(4), lambert('#3e4a50', { emissive: '#1a2228', emissiveIntensity: 0.3 }));
  top.position.y = 160;
  const crown = new THREE.Mesh(ext(1.5), lambert('#d9dcd8'));
  crown.position.y = 164;
  const base = box(70, 12, 46, facadeMat('#cfc8b8', { style: 'band', cellW: 4, cellH: 4 }), 0, 0, 0);
  g.add(base, body, top, crown);
  return g;
}

function copan() {
  // Fachada em S com brises horizontais: várias lâminas onduladas empilhadas
  const g = new THREE.Group();
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    pts.push(new THREE.Vector2(-60 + t * 120, Math.sin(t * Math.PI * 1.5) * 14));
  }
  const shape = new THREE.Shape();
  pts.forEach((p, i) => (i ? shape.lineTo(p.x, p.y) : shape.moveTo(p.x, p.y)));
  for (let i = pts.length - 1; i >= 0; i--) shape.lineTo(pts[i].x, pts[i].y + 16);
  const core = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 110, bevelEnabled: false }).rotateX(-Math.PI / 2), facadeMat('#8f9496', { style: 'band', cellW: 3, cellH: 3 }));
  g.add(core);
  const slab = new THREE.ExtrudeGeometry(shape, { depth: 0.9, bevelEnabled: false }).rotateX(-Math.PI / 2);
  slab.scale(1.03, 1, 1.12);
  const blades = new THREE.InstancedMesh(slab, M.white(), 36);
  const m = new THREE.Matrix4();
  for (let i = 0; i < 36; i++) {
    m.makeTranslation(0, 3 + i * 3, 0);
    blades.setMatrixAt(i, m);
  }
  g.add(blades);
  return g;
}

function praca(ctx, s, lat) {
  // Praça da República: gramado arborizado com lago e coreto
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(130, 130).rotateX(-Math.PI / 2), lambert('#6f9a4e'));
  placeAt(ctx, grass, s, lat, 0.01);
  const pond = new THREE.Mesh(new THREE.CircleGeometry(14, 20).rotateX(-Math.PI / 2), lambert('#4f8a96'));
  placeAt(ctx, pond, s + 20, lat - 10, 0.03);
  const kiosk = new THREE.Group();
  kiosk.add(box(8, 0.6, 8, M.stone()));
  for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) kiosk.add(box(0.3, 4, 0.3, M.white(), x, 0.6, z));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.5, 2.4, 8), lambert('#5f8a7a'));
  roof.position.y = 5.8;
  kiosk.add(roof);
  placeAt(ctx, kiosk, s - 20, lat + 15);
  const tr = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), lambert('#4f8040', { flatShading: true }), 40);
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.4, 1, 5).translate(0, 0.5, 0), lambert('#5b4636'), 40);
  const m = new THREE.Matrix4();
  const r = ctx.rand;
  for (let i = 0; i < 40; i++) {
    const p = ctx.axis.at(s - 60 + r() * 120, lat - 60 + r() * 120);
    const k = 3 + r() * 3;
    m.compose(p.clone().setY(4 + k * 0.6), new THREE.Quaternion(), new THREE.Vector3(k, k * 0.8, k));
    tr.setMatrixAt(i, m);
    m.compose(p.clone().setY(0), new THREE.Quaternion(), new THREE.Vector3(1, 4 + k * 0.3, 1));
    trunk.setMatrixAt(i, m);
  }
  ctx.group.add(tr, trunk);
}

function saoBento() {
  // Mosteiro de São Bento: fachada clara com janelas em arco, torre do relógio e cúpula
  const g = new THREE.Group();
  const m = facadeMat('#e3ddd0', { style: 'arch', cellW: 4, cellH: 6 });
  const roofC = lambert('#6e5a48');
  g.add(box(30, 20, 56, m));
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 56, 4).rotateX(Math.PI / 2).rotateZ(Math.PI / 4), roofC);
  roof.scale.set(1, 0.45, 1);
  roof.position.y = 20;
  g.add(roof);
  g.add(box(11, 44, 11, m, 0, 0, -30));
  const clock = new THREE.Mesh(new THREE.CircleGeometry(3, 16), lambert('#f1eee6'));
  clock.position.set(0, 34, -35.6);
  clock.rotation.y = Math.PI;
  const hand = box(0.3, 2.2, 0.1, M.dark(), 0, 33, -35.7);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(5, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), roofC);
  cap.position.set(0, 44, -30);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(1.2, 9, 6), roofC);
  spire.position.set(0, 52, -30);
  g.add(clock, hand, cap, spire);
  return g;
}


function luz() {
  // Estação da Luz: tijolinho vermelho com torre do relógio inspirada no Big Ben
  const g = new THREE.Group();
  const brick = facadeMat('#a65a3e', { style: 'arch', cellW: 4, cellH: 6 });
  const trim = lambert('#e6dccb');
  g.add(box(120, 14, 26, brick));
  g.add(box(122, 1.2, 28, trim, 0, 14));
  for (const x of [-60, 60]) g.add(box(14, 20, 28, brick, x, 0, 0));
  g.add(box(10, 52, 10, brick, 0, 0, -8));
  g.add(box(11, 1.4, 11, trim, 0, 52, -8));
  for (const side of [-1, 1]) {
    const clock = new THREE.Mesh(new THREE.CircleGeometry(3, 18), lambert('#f1eee6'));
    clock.position.set(0, 46, -8 + side * 5.05);
    clock.rotation.y = side > 0 ? 0 : Math.PI;
    g.add(clock);
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(7.5, 12, 4), lambert('#4f5a5a'));
  roof.position.set(0, 59.4, -8);
  roof.rotation.y = Math.PI / 4;
  g.add(roof);
  return g;
}

function pinacoteca() {
  // Pinacoteca: tijolo aparente, janelas em arco e cúpula de vidro no meio
  const g = new THREE.Group();
  const brick = facadeMat('#b0705a', { style: 'arch', cellW: 4.5, cellH: 6.5 });
  g.add(box(70, 18, 70, brick));
  g.add(box(72, 1.2, 72, lambert('#e6dccb'), 0, 18));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), lambert('#a9c2c4', { emissive: '#2a3a3c', emissiveIntensity: 0.3 }));
  dome.position.y = 19;
  dome.scale.y = 0.6;
  g.add(dome);
  return g;
}

function arouche(ctx, s, lat) {
  // Largo do Arouche: mercado de flores com barracas verdes e baldes coloridos
  const cols = ['#e05a6a', '#f2c84b', '#f0eee4', '#d88ac8', '#ef8a4a'];
  for (let i = 0; i < 8; i++) {
    const st = new THREE.Group();
    st.add(box(5, 2.6, 3, lambert('#2f6a4a')));
    st.add(box(5.6, 0.4, 3.6, lambert('#3f7a5a'), 0, 2.6));
    for (let k = 0; k < 4; k++) st.add(box(0.8, 0.8, 0.8, lambert(cols[(i + k) % cols.length]), -1.8 + k * 1.2, 0, 2));
    placeAt(ctx, st, s - 35 + i * 10, lat - (i % 2) * 8);
  }
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(40, 100).rotateX(-Math.PI / 2), lambert('#bdb5a5'));
  placeAt(ctx, plaza, s, lat - 4, 0.02).rotation.y += Math.PI / 2;
}

function galeria() {
  // Galeria do Rock: prédio de fachada curva em ondas, com lojas e o letreiro na entrada
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(-26, 0);
  for (let i = 0; i <= 20; i++) shape.lineTo(-26 + i * 2.6, -4 - Math.sin(i * 0.6) * 3);
  shape.lineTo(26, 18);
  shape.lineTo(-26, 18);
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 42, bevelEnabled: false, curveSegments: 4 }).rotateX(-Math.PI / 2), facadeMat('#cfc7b4', { style: 'band', cellW: 3, cellH: 3 }));
  g.add(body);
  g.add(box(16, 2, 0.4, lambert('#1d1d1d', { emissive: '#c8352c', emissiveIntensity: 0.5 }), 0, 4.5, -8));
  return g;
}
