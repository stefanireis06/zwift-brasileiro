import * as THREE from '../../vendor/three.min.js';
import { textTex } from '../pixel.js';
import { buildCorridor, lambert, geo } from './corridor.js';
import { facadeMat } from './facade.js';
import { buildings, trees, lamps, people, placeAt, box, M } from './props.js';
import { mat, bx, windowRow, balustrade, column, pediment, hipRoof, gableRoof, tileMat } from './arch.js';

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
    ],
    landmarks: [
      { name: 'Viaduto do Chá', s: 85, build: (ctx, s) => viaduto(ctx, s) },
      { name: 'Praça do Patriarca', s: 168, build: (ctx, s) => placeAt(ctx, patriarca(), s, 34) },
      { name: 'Faculdade de Direito', s: 491, build: (ctx, s) => placeAt(ctx, direito(), s, -110) },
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
      { name: 'Bar Brahma', s: 5470, build: (ctx, s) => placeAt(ctx, barBrahma(), s, -38) },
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
  const zones = [[V0 - 4, V1 + 4, 0], [0, V0, -1], [V1, 190, -1], [V1, 200, 1], [440, 540, -1], [6080, 6140, 0], [780, 950, -1], [1310, 1440, -1], [1680, 1950, 1], [1950, 2080, -1],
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
  // contrafortes com pináculos e janelas ogivais ao longo da nave
  for (let z = -24; z <= 34; z += 9.6) for (const sx of [-1, 1]) {
    g.add(box(2.4, 26, 3, plain, sx * 21.2, 0, z));
    const pn = new THREE.Mesh(new THREE.ConeGeometry(1.1, 6, 4), green);
    pn.position.set(sx * 21.2, 29, z);
    g.add(pn);
  }
  for (const sx of [-1, 1]) windowRow(g, { fx: sx * 20, dir: sx, zs: [-19.2, -9.6, 0, 9.6, 19.2, 28.8], ys: [8], w: 2.6, h: 10, kind: 'arch', frame: '#b8b4a6', glass: '#3a4a6a' });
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
    // nervuras verticais art déco nas quatro faces e cunhais chanfrados
    const n = Math.max(2, Math.round(w / 4.5));
    for (let i = 0; i <= n; i++) {
      const u = -w / 2 + (i / n) * w;
      g.add(box(0.7, h - 1.2, 0.6, trim, u, y, w / 2 + 0.2), box(0.7, h - 1.2, 0.6, trim, u, y, -w / 2 - 0.2));
      g.add(box(0.6, h - 1.2, 0.7, trim, w / 2 + 0.2, y, u), box(0.6, h - 1.2, 0.7, trim, -w / 2 - 0.2, y, u));
    }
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

  const si = santaIfigenia();
  si.position.x = 112; // ao norte, no mesmo vale (distância real ~250 m, aqui encurtada)
  g.add(si);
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
  // Theatro Municipal (1911, inspirado na Ópera de Paris): pedra creme, térreo rusticado com portas em
  // arco, loggia de colunas pareadas com janelões em arco, ático com balaustrada e estátuas, pavilhões
  // de canto com cúpulas verdes e a cúpula principal com lanterna. Fachada voltada para a rota (+x).
  const g = new THREE.Group();
  const stone = mat('#d9c19a'), trim = mat('#ecdcbc'), green = mat('#6e9a7c'), greenD = mat('#55806a'), bronze = mat('#7a6a4a');
  const W = 52, D = 46, FX = D / 2;
  bx(g, D, 20, W, stone, 0, 0, 0);
  // térreo rusticado e portas em arco
  for (let y = 0.8; y < 6; y += 0.8) bx(g, 0.2, 0.1, W - 1, mat('#c8ad84'), FX + 0.05, y, 0);
  const zs7 = [-18, -12, -6, 0, 6, 12, 18];
  windowRow(g, { fx: FX, dir: 1, zs: zs7, ys: [0.4], w: 2.6, h: 3.6, kind: 'arch', frame: '#ecdcbc', glass: '#3a2e24', sill: false });
  bx(g, 2, 0.6, W, trim, FX + 0.6, 6, 0);
  // loggia: colunas pareadas e janelões em arco atrás
  bx(g, 3.4, 0.5, W - 12, trim, FX + 1.6, 6.4, 0);
  windowRow(g, { fx: FX, dir: 1, zs: zs7, ys: [7.4], w: 2.8, h: 5.2, kind: 'arch', frame: '#ecdcbc', glass: '#2c3a40', sill: false });
  for (const z of [-21, -15, -9, -3, 3, 9, 15, 21]) for (const dz of [-0.7, 0.7]) column(g, FX + 2.6, 6.9, z + dz, 9.6, 0.42, '#efe2c6');
  bx(g, 4, 1.2, W - 10, trim, FX + 1.2, 16.5, 0); // entablamento
  // ático, balaustrada e estátuas
  bx(g, D - 2, 3, W - 2, stone, 0, 17.7, 0);
  bx(g, D + 1, 0.8, W + 1, trim, 0, 20.4, 0);
  balustrade(g, { x: FX + 0.2, y: 21.2, len: W - 14, color: '#efe2c6' });
  for (const z of [-15, -5, 5, 15]) {
    const st = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 1.6, 3, 8), bronze);
    st.position.set(FX + 0.2, 23.4, z);
    g.add(st);
  }
  // frontão central com grupo escultórico
  pediment(g, { fx: FX + 1.2, y: 17.7, z: 0, w: 14, h: 3.4, depth: 1.4, color: '#efe2c6' });
  const grp = new THREE.Mesh(new THREE.SphereGeometry(1.6, 10, 8), bronze);
  grp.scale.set(0.8, 1, 2);
  grp.position.set(FX + 0.6, 22.6, 0);
  g.add(grp);
  // pavilhões de canto com cúpulas
  for (const z of [-W / 2 - 1, W / 2 + 1]) {
    bx(g, 14, 27, 13, stone, FX - 5, 0, z);
    windowRow(g, { fx: FX + 2, dir: 1, zs: [z], ys: [0.4, 7.4, 14.6], w: 2.4, h: 4, kind: 'arch', frame: '#ecdcbc', glass: '#2c3a40' });
    bx(g, 15, 0.8, 14, trim, FX - 5, 27, z);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5, 2.6, 16), trim);
    drum.position.set(FX - 5, 29.1, z);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(4.6, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), green);
    dome.scale.y = 1.5;
    dome.position.set(FX - 5, 30.4, z);
    const lan = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 2.4, 8), greenD);
    lan.position.set(FX - 5, 38.5, z);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.4, 2.4, 8), greenD);
    tip.position.set(FX - 5, 40.9, z);
    g.add(drum, dome, lan, tip);
  }
  // corpo central alto, tambor com óculos e cúpula principal
  bx(g, 30, 12, 32, stone, -4, 20, 0);
  bx(g, 31, 0.8, 33, trim, -4, 32, 0);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(11, 11.5, 6, 24), stone);
  drum.position.set(-4, 35.8, 0);
  g.add(drum);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const o = new THREE.Mesh(new THREE.CircleGeometry(1, 12), mat('#2c3a40'));
    o.position.set(-4 + Math.cos(a) * 11.6, 35.8, Math.sin(a) * 11.6);
    o.lookAt(-4 + Math.cos(a) * 30, 35.8, Math.sin(a) * 30);
    g.add(o);
  }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(11, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), green);
  dome.scale.y = 1.15;
  dome.position.set(-4, 38.8, 0);
  g.add(dome);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(11.05, 0.18, 4, 16, Math.PI / 2), greenD);
    rib.scale.y = 1.15;
    rib.position.set(-4, 38.8, 0);
    rib.rotation.y = a;
    g.add(rib);
  }
  const lan = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2, 4, 10), greenD);
  lan.position.set(-4, 53.4, 0);
  const lanTop = new THREE.Mesh(new THREE.ConeGeometry(1.8, 3, 10), green);
  lanTop.position.set(-4, 56.9, 0);
  g.add(lan, lanTop);
  // escadaria e postes
  for (let i = 0; i < 4; i++) bx(g, 2, 0.22 * (i + 1), 20, trim, FX + 8 - i * 1.2, 0, 0);
  for (const z of [-12, 12]) {
    bx(g, 0.3, 4.6, 0.3, mat('#2a332e'), FX + 9, 0, z);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), mat('#fff6dc', { emissive: '#ffe6a8', emissiveIntensity: 0.5 }));
    gl.position.set(FX + 9, 5, z);
    g.add(gl);
  }
  // janelas laterais
  for (const zf of [-W / 2, W / 2]) windowRow(g, { fx: zf, dir: Math.sign(zf), zs: [-14, -7, 0, 7, 14], ys: [0.4, 7.4], w: 2.4, h: 4, kind: 'arch', frame: '#ecdcbc', glass: '#2c3a40', axis: 'x' });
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
  // Copan (Niemeyer, 1966): fachada em S com brises horizontais brancos contínuos em todos os 38 andares,
  // térreo de galeria comercial com vidro escuro e a cobertura com casas de máquinas.
  const g = new THREE.Group();
  const pts = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    pts.push(new THREE.Vector2(-60 + t * 120, Math.sin(t * Math.PI * 1.5) * 14));
  }
  const band = (depth) => {
    const sh = new THREE.Shape();
    pts.forEach((p, i) => (i ? sh.lineTo(p.x, p.y - depth) : sh.moveTo(p.x, p.y - depth)));
    for (let i = pts.length - 1; i >= 0; i--) sh.lineTo(pts[i].x, pts[i].y + 16);
    return sh;
  };
  const H = 112;
  const core = new THREE.Mesh(new THREE.ExtrudeGeometry(band(0), { depth: H - 8, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, 8, 0), mat('#46545a', { emissive: '#0d1a20', emissiveIntensity: 0.2 }));
  g.add(core);
  // galeria do térreo, recuada
  g.add(new THREE.Mesh(new THREE.ExtrudeGeometry(band(-2.5), { depth: 8, bevelEnabled: false }).rotateX(-Math.PI / 2), mat('#2f3a3e')));
  // brises: uma lâmina branca a cada andar, saindo 1,1 m da fachada
  const slab = new THREE.ExtrudeGeometry(band(1.1), { depth: 0.55, bevelEnabled: false }).rotateX(-Math.PI / 2);
  const n = 38;
  const blades = new THREE.InstancedMesh(slab, mat('#f2f0ea'), n);
  const m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) blades.setMatrixAt(i, m.makeTranslation(0, 9 + i * ((H - 10) / n), 0));
  g.add(blades);
  // marquise ondulada sobre a galeria e cobertura
  g.add(new THREE.Mesh(new THREE.ExtrudeGeometry(band(3), { depth: 0.6, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, 8, 0), mat('#e8e6de')));
  g.add(new THREE.Mesh(new THREE.ExtrudeGeometry(band(0.4), { depth: 0.8, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, H, 0), mat('#e8e6de')));
  for (const x of [-35, 0, 35]) g.add(box(12, 5, 8, mat('#dedad0'), x, H + 0.8, 8 + Math.sin(((x + 60) / 120) * Math.PI * 1.5) * 14));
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
  // Estação da Luz (1901): tijolo inglês vermelho com frisos de pedra clara, duas fileiras de janelas em
  // arco, pavilhões nas pontas, torre do relógio com quatro mostradores e agulha, e a gare de ferro e
  // vidro atrás. Fachada voltada para a rota (+x).
  const g = new THREE.Group();
  const brick = mat('#a4553a'), stoneW = mat('#efe6d4'), slate = mat('#4a5558'), iron = mat('#5f6a68');
  const L = 124, D = 22, FX = D / 2;
  bx(g, D, 15, L, brick, 0, 0, 0);
  for (const y of [0, 7.2, 14.4]) bx(g, D + 0.4, 0.6, L + 0.4, stoneW, 0, y, 0);
  const zs = [];
  for (let z = -L / 2 + 14; z <= L / 2 - 14; z += 4.4) if (Math.abs(z) > 7) zs.push(z);
  windowRow(g, { fx: FX, dir: 1, zs, ys: [1, 8.2], w: 2, h: 3.6, kind: 'arch', frame: '#efe6d4', glass: '#2c3a40' });
  // pavilhões das pontas com telhado de ardósia
  for (const z of [-L / 2 + 6, L / 2 - 6]) {
    bx(g, D + 3, 19, 14, brick, 0, 0, z);
    for (const y of [0, 7.2, 14.4, 18.6]) bx(g, D + 3.4, 0.6, 14.4, stoneW, 0, y, z);
    windowRow(g, { fx: FX + 1.5, dir: 1, zs: [z - 3, z + 3], ys: [1, 8.2, 14.8], w: 2, h: 3.2, kind: 'arch', frame: '#efe6d4', glass: '#2c3a40' });
    hipRoof(g, D + 3, 14, 5, slate, 0, 19.2, z);
  }
  hipRoof(g, D, L - 24, 4, slate, 0, 15, 0);
  // torre do relógio
  const TX = 2, TW = 10;
  bx(g, TW, 50, TW, brick, TX, 0, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, 1, 50, 1, stoneW, TX + sx * (TW / 2 - 0.3), 0, sz * (TW / 2 - 0.3));
  for (const y of [15, 28, 38]) bx(g, TW + 0.8, 0.7, TW + 0.8, stoneW, TX, y, 0);
  windowRow(g, { fx: TX + TW / 2, dir: 1, zs: [0], ys: [17, 23], w: 1.6, h: 3.6, kind: 'arch', frame: '#efe6d4', glass: '#2c3a40' });
  // mostradores nos quatro lados
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const face = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.3, 24).rotateX(Math.PI / 2), stoneW);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(2.8, 24), mat('#f8f4e8', { emissive: '#8a8270', emissiveIntensity: 0.2 }));
    disc.position.z = 0.17;
    const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.2, 0.05), mat('#1d1d1d'));
    h1.position.set(0, 0.9, 0.22);
    const h2 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.2, 0.05), mat('#1d1d1d'));
    h2.position.set(0.7, 0, 0.22);
    face.add(ring, disc, h1, h2);
    face.position.set(TX + Math.sin(a) * (TW / 2 + 0.1), 33, Math.cos(a) * (TW / 2 + 0.1));
    face.rotation.y = a;
    g.add(face);
  }
  // sineira, cornija, pináculos e agulha
  bx(g, TW + 1.2, 1, TW + 1.2, stoneW, TX, 49.5, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.ConeGeometry(0.6, 3.6, 4), slate);
    p.position.set(TX + sx * (TW / 2), 52.3, sz * (TW / 2));
    g.add(p);
  }
  const spire = new THREE.Mesh(new THREE.ConeGeometry(6.6, 14, 4).rotateY(Math.PI / 4), slate);
  spire.position.set(TX, 57.5, 0);
  g.add(spire);
  bx(g, 0.2, 3, 0.2, iron, TX, 64.5, 0);
  // gare de ferro e vidro atrás
  const shed = new THREE.Mesh(new THREE.CylinderGeometry(17, 17, L - 10, 24, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), mat('#9fb0b4', { side: THREE.DoubleSide, emissive: '#1a2a2e', emissiveIntensity: 0.2 }));
  shed.position.set(-FX - 18, 6, 0);
  shed.scale.set(1, 0.7, 1);
  g.add(shed);
  for (let i = 0; i < 12; i++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(17, 0.35, 4, 18, Math.PI), iron);
    rib.scale.y = 0.7;
    rib.position.set(-FX - 18, 6, -L / 2 + 6 + i * ((L - 12) / 11));
    g.add(rib);
  }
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
  // Galeria do Rock (Grandes Galerias, 1962): fachada côncava em curva para a Av. São João, com brises
  // horizontais ondulados em cada andar, térreo aberto de lojas e o letreiro. Frente para a rota (+x).
  const g = new THREE.Group();
  const front = (u) => 6 - (u * u) / 90 + Math.sin(u * 0.45) * 0.8; // curva côncava com ondulação
  const shapeOf = (out) => {
    const sh = new THREE.Shape();
    sh.moveTo(-24, -16);
    sh.lineTo(24, -16);
    for (let i = 0; i <= 32; i++) {
      const u = 24 - i * 1.5;
      sh.lineTo(u, front(u) + out);
    }
    sh.closePath();
    return sh;
  };
  // mapeia (u ao longo da rota, v para a rua) e extruda para cima
  const mk = (sh, h, y) => new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2).translate(0, y, 0);
  const H = 26;
  g.add(new THREE.Mesh(mk(shapeOf(0), H - 5, 5), mat('#5a6a70', { emissive: '#0d1a20', emissiveIntensity: 0.2 })));
  g.add(new THREE.Mesh(mk(shapeOf(-2), 5, 0), mat('#2c3236')));
  const fin = mk(shapeOf(1.3), 0.45, 0);
  const fins = new THREE.InstancedMesh(fin, mat('#ece8de'), 7);
  const m = new THREE.Matrix4();
  for (let i = 0; i < 7; i++) fins.setMatrixAt(i, m.makeTranslation(0, 5 + i * 3.1, 0));
  g.add(fins);
  g.add(new THREE.Mesh(mk(shapeOf(0.3), 1.2, H), mat('#ece8de')));
  // letreiro aceso
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 96;
  const x = cv.getContext('2d');
  x.fillStyle = '#141414';
  x.fillRect(0, 0, 512, 96);
  x.fillStyle = '#ff4a3a';
  x.font = 'bold 58px Geist, sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText('GALERIA DO ROCK', 256, 50);
  const tex = textTex(new THREE.CanvasTexture(cv));
  tex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.6), new THREE.MeshBasicMaterial({ map: tex }));
  sign.position.set(front(0) + 2.2, 4.1, 0);
  sign.rotation.y = Math.PI / 2;
  g.add(sign);
  // marquise das lojas
  g.add(box(2.4, 0.4, 30, mat('#3a3f42'), front(0) + 1, 3.6, 0));
  return g;
}

function barBrahma() {
  // Bar Brahma (1948), na esquina da Ipiranga com a São João: sobrado creme de esquina chanfrada,
  // toldos vermelhos, letreiro e mesas na calçada. Posição aproximada pela esquina real.
  const g = new THREE.Group();
  const cream = mat('#eadfc6'), red = mat('#b8322a');
  bx(g, 18, 9, 22, cream, 0, 0, 0);
  bx(g, 18.6, 0.6, 22.6, mat('#d9cba8'), 0, 9, 0);
  windowRow(g, { fx: 9, dir: 1, zs: [-7, -3.5, 0, 3.5, 7], ys: [5.2], w: 1.6, h: 2.4, frame: '#f6eedc', glass: '#3a3028' });
  windowRow(g, { fx: 9, dir: 1, zs: [-7, -2.4, 2.4, 7], ys: [0.4], w: 3, h: 3, frame: '#5a2a20', glass: '#4a3a2a', sill: false });
  for (const z of [-7, -2.4, 2.4, 7]) {
    const aw = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 3.4), red);
    aw.position.set(9.9, 3.7, z);
    aw.rotation.z = -0.35;
    g.add(aw);
  }
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 96;
  const c = cv.getContext('2d');
  c.fillStyle = '#b8322a';
  c.fillRect(0, 0, 512, 96);
  c.fillStyle = '#fff4dc';
  c.font = 'bold 60px Geist, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('BAR BRAHMA', 256, 50);
  const tex = textTex(new THREE.CanvasTexture(cv));
  tex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.7), new THREE.MeshBasicMaterial({ map: tex }));
  sign.position.set(9.06, 4.6, 0);
  sign.rotation.y = Math.PI / 2;
  g.add(sign);
  for (let i = 0; i < 6; i++) {
    const z = -8 + i * 3.2;
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.08, 10), mat('#f2f0ea'));
    t.position.set(11.6, 0.75, z);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.75, 6).translate(0, 0.375, 0), mat('#3a3a3a'));
    leg.position.set(11.6, 0, z);
    g.add(t, leg);
  }
  return g;
}

function direito() {
  // Faculdade de Direito do Largo São Francisco (aproximada, uns 140 m da rota): fachada neocolonial
  // clara com torre e as igrejas de São Francisco ao lado.
  const g = new THREE.Group();
  const white = mat('#ece6d6'), stone = mat('#cdbf9f');
  bx(g, 20, 14, 50, white, 0, 0, 0);
  windowRow(g, { fx: 10, dir: 1, zs: [-18, -12, -6, 6, 12, 18], ys: [1, 7.6], w: 1.8, h: 3.4, kind: 'arch', frame: '#cdbf9f', glass: '#2c3a40' });
  bx(g, 2, 14, 10, stone, 10, 0, 0);
  bx(g, 10, 30, 10, white, 0, 0, 0);
  bx(g, 11, 0.8, 11, stone, 0, 30, 0);
  const top = new THREE.Mesh(new THREE.ConeGeometry(6.4, 6, 4).rotateY(Math.PI / 4), tileMat('#b9573c'));
  top.position.set(0, 33.8, 0);
  g.add(top);
  gableRoof(g, 20, 50, 4, tileMat('#b9573c'), 0, 14, 0);
  // igrejas de São Francisco, brancas com frontão
  bx(g, 14, 13, 24, white, 0, 0, -40);
  pediment(g, { fx: 7.2, y: 13, z: -40, w: 14, h: 4, depth: 1, color: '#ece6d6' });
  bx(g, 5, 22, 5, white, 2, 0, -50);
  return g;
}

function santaIfigenia() {
  // Viaduto Santa Ifigênia (1913): ferro art nouveau belga, arcos treliçados sob o tabuleiro de pedestres,
  // guarda-corpo de ferro e postes. Atravessa o mesmo vale, ao norte do Viaduto do Chá (distância encurtada).
  const g = new THREE.Group();
  const iron = mat('#6f6a5a'), ironL = mat('#8a8470');
  const HL = 53, FLOOR = -16;
  bx(g, 12, 0.6, HL * 2, mat('#bdb5a5'), 0, -0.6, 0);
  for (const sx of [-1, 1]) {
    bx(g, 0.3, 0.9, HL * 2, ironL, sx * 6, -1.4, 0);
    // guarda-corpo com montantes
    bx(g, 0.12, 0.1, HL * 2, iron, sx * 5.8, 1.1, 0);
    const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 1.1, 0.06), iron, 120);
    const m = new THREE.Matrix4();
    for (let i = 0; i < 120; i++) posts.setMatrixAt(i, m.makeTranslation(sx * 5.8, 0.55, -HL + (i + 0.5) * (HL * 2 / 120)));
    g.add(posts);
  }
  // três arcos treliçados em cada lado
  const spans = 3, sp = (HL * 2) / spans;
  for (const sx of [-4.6, 4.6]) for (let k = 0; k < spans; k++) {
    const z0 = -HL + sp * k;
    const arc = new THREE.Mesh(new THREE.TorusGeometry(sp / 2, 0.45, 6, 24, Math.PI), iron);
    arc.rotation.y = Math.PI / 2;
    arc.scale.set(1, 0.42, 1);
    arc.position.set(sx, -9, z0 + sp / 2);
    g.add(arc);
    // montantes entre o arco e o tabuleiro
    for (let i = 1; i < 12; i++) {
      const u = -sp / 2 + (i / 12) * sp;
      const yA = -9 + 0.42 * Math.sqrt(Math.max(0, (sp / 2) ** 2 - u * u));
      bx(g, 0.18, -1.0 - yA, 0.18, ironL, sx, yA, z0 + sp / 2 + u);
    }
  }
  // pilares de ferro
  for (let k = 1; k < spans; k++) for (const sx of [-4.6, 4.6]) bx(g, 1.1, -9 - FLOOR, 1.1, iron, sx, FLOOR, -HL + sp * k);
  // postes art nouveau
  for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) {
    bx(g, 0.14, 4.4, 0.14, iron, sx * 5.8, 1.1, -HL + 8 + i * 18);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), mat('#fff6dc', { emissive: '#ffe6a8', emissiveIntensity: 0.5 }));
    gl.position.set(sx * 5.8, 5.7, -HL + 8 + i * 18);
    g.add(gl);
  }
  return g;
}

function patriarca() {
  // Praça do Patriarca: cobertura de chapa de aço branca de Paulo Mendes da Rocha pendurada num pórtico,
  // piso de pedra e a Igreja de Santo Antônio ao fundo. Cabeceira leste do Viaduto do Chá, lado norte.
  const g = new THREE.Group();
  bx(g, 36, 0.12, 40, mat('#cfc8ba'), 0, 0, 0);
  const steel = mat('#f2f2ee'), dark = mat('#5a5f62');
  // pórtico: dois pilares e a viga
  for (const z of [-11, 11]) bx(g, 1.2, 12, 1.2, dark, -4, 0, z);
  bx(g, 1.4, 1.6, 24, dark, -4, 12, 0);
  // cobertura curva (chapa) pendurada na viga
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(30, 30, 20, 24, 1, true, -0.28, 0.56), steel);
  canopy.material = steel.clone();
  canopy.material.side = THREE.DoubleSide;
  canopy.rotation.x = Math.PI / 2;
  canopy.rotation.z = Math.PI / 2;
  canopy.position.set(-4, 40.5, 0);
  g.add(canopy);
  for (const dx of [-6, 6]) for (const z of [-8, 8]) bx(g, 0.08, 2.6, 0.08, dark, -4 + dx, 9.8, z);
  // Igreja de Santo Antônio, pequena e branca, ao fundo
  bx(g, 12, 11, 16, mat('#f1ece0'), 14, 0, -6);
  pediment(g, { fx: 8, y: 11, z: -6, w: 12, h: 3.4, depth: 1, color: '#f1ece0', dir: -1 });
  bx(g, 4.5, 19, 4.5, mat('#f1ece0'), 12, 0, 6);
  const t = new THREE.Mesh(new THREE.ConeGeometry(3.4, 4, 4).rotateY(Math.PI / 4), mat('#6e8a8a'));
  t.position.set(12, 21, 6);
  g.add(t);
  return g;
}
