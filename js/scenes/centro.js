import * as THREE from '../../vendor/three.min.js';
import { textTex } from '../pixel.js';
import { buildCorridor, lambert, geo } from './corridor.js';
import { facadeMat } from './facade.js';
import { buildings, trees, lamps, street, pieces, placeAt, box, M } from './props.js';
import { ecletico, deco, moderno, tree, lamp, cafe, bench, stall, theatro2 } from './vox.js';
import { se, patio, farol, martinelli, saoBento, luz, julioPrestes, pinacoteca, direito, barBrahma as bar, telhado } from './marcos.js';
import { igreja } from './marcos2.js';
import { italia } from './marcos4.js';
import { mat, bx, windowRow, balustrade, column, pediment, hipRoof, gableRoof, tileMat } from './arch.js';

// Centro de São Paulo ("Vale do Anhangabaú via Avenida São João"):
// Viaduto do Chá, Sé, Pátio do Colégio, Farol Santander, São Bento, Luz, Pinacoteca, Arouche,
// República, Itália, Copan, Galeria do Rock e Theatro Municipal. Traçado tirado do GPX (metros,
// x para leste, z para sul), volta de 6,1 km. Posição dos marcos: © colaboradores do OpenStreetMap.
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
  hora: 'fim de tarde',
  goalKm: 6,
  short: 'voltas no centro',
  meta: 'volta de 6,1 km',
  shape: AXIS,
  build: (scene) => buildCorridor(scene, spec()),
};

// Coloca um prédio na posição do mapa (x = leste, z = sul)
function noMapa(ctx, o, x, z, rot) {
  o.position.set(x, 0, z);
  o.rotation.y = rot;
  ctx.group.add(o);
  return o;
}

function spec() {
  const gray = ['#c9c4ba', '#b9b3a8', '#d6d0c4', '#a9aaa6', '#c2b8a6', '#9fa5a8', '#d9cdb6'];
  return {
    seed: 33,
    closed: true,
    oneWay: 6140,
    points: AXIS,
    // fim de tarde: sol baixo e quente, com as vitrines acesas
    palette: { sky: '#7fb0d6', horizon: '#f6dcb4', fog: '#ecd2b4', ground: '#a9a49a', sun: '#ffd49a', hemiGround: '#8c8a80' },
    sunPos: [0.62, 0.66, -0.72], sunGlow: 0.25, night: 0.55,
    fogNear: 60, fogFar: 1100,
    bands: [
      { from: -12.6, to: 12.6, color: '#d9d0c1', y: 0.02, tex: 'slab', texM: 5, s: [0, I0] },
      { from: -7, to: 7, color: '#d9d0c1', y: 0.02, tex: 'slab', texM: 5, s: [I0, I1] },
      { from: -12.6, to: 12.6, color: '#d9d0c1', y: 0.02, tex: 'slab', texM: 5, s: [I1, 6140] },
      { from: 4.4, to: 6.8, color: '#ffffff', y: 0.04, tex: 'mosaic', texM: 4.8 },
      { from: -6.8, to: -4.4, color: '#ffffff', y: 0.04, tex: 'mosaic', texM: 4.8 },
      // o piso dos largos para onde o vale do Anhangabaú passa por baixo do viaduto
      ...[[0, V0], [V1, I0], [I1, 6140]].flatMap((r) => [
        { from: 12.6, to: 34, color: '#c9bfb0', y: 0, tex: 'slab', texM: 6, s: r },
        { from: -34, to: -12.6, color: '#c9bfb0', y: 0, tex: 'slab', texM: 6, s: r },
      ]),
    ],
    groundHole: bordaVale,
    props: [
      street(PREDIOS, { key: 'centro', front: 12.6, skip: clear, salt: 41 }),
      buildings({ every: 26, offset: [48, 110], h: [30, 110], colors: gray, salt: 12, skip: clear, clearance: 34, styles: ['grid', 'band', 'tall'] }),
      trees({ every: 21, offset: [7.6, 7.6], prob: 0.6, size: [1.7, 2.4], trunk: [3, 3.8], skip: overVale }),
      trees({ every: 7, offset: [17, 70], sides: [-1], prob: 0.9, salt: 43, size: [2.6, 4.4], trunk: [4, 7], skip: (s) => s < 3345 || s > 3500 }), // Parque da Luz
      lamps({ every: 21, offset: [7.8, 7.8], sides: [-1, 1], model: 'classic', height: 5, skip: overVale }),
      pieces(() => [bench()], { key: 'banco', every: 27, offset: [8.2, 8.2], prob: 0.5, skip: overVale }),
      pieces(() => [cafe()], { key: 'cafe', every: 40, offset: [9.8, 9.8], prob: 0.55, skip: clear, salt: 66 }),
    ],
    landmarks: [
      { name: 'Viaduto do Chá', fact: 'sobre o Anhangabaú', s: 85, build: (ctx, s) => viaduto(ctx, s) },
      { name: 'Praça do Patriarca', s: 168, build: (ctx, s) => placeAt(ctx, patriarca(), s, 34) },
      { name: 'Faculdade de Direito', s: 475, build: (ctx, s) => placeAt(ctx, direito(), s, -62) },
      { name: 'Catedral da Sé', fact: 'neogótica, inaugurada em 1954', s: 850, build: (ctx, s) => placeAt(ctx, se(), s, -58) },
      { name: 'Pátio do Colégio', fact: 'onde a cidade nasceu, em 1554', s: 1500, build: (ctx, s) => placeAt(ctx, patio(), s + 2, -39) },
      { name: 'Farol Santander', fact: 'antigo Banespa, 1947', s: 1765, build: (ctx) => noMapa(ctx, farol(), 418, -76, 0.55) },
      { name: 'Edifício Martinelli', fact: 'de 1929', s: 1860, build: (ctx) => noMapa(ctx, martinelli(), 306, -103, 0.53) },
      { name: 'Mosteiro de São Bento', s: 2000, build: (ctx, s) => placeAt(ctx, saoBento(), s, -30) },
      { name: 'Viaduto Santa Ifigênia', fact: 'de ferro, veio da Bélgica em 1913', s: 2150, at: [40, 6], build: (ctx) => {
        placeAt(ctx, santaIfigenia(), (I0 + I1) / 2, 0);
      } },
      { name: 'Igreja de Santa Ifigênia', s: 2405, build: (ctx, s) => placeAt(ctx, igreja({ c: '#e2d6c0', trim: '#c9b48e', W: 18, D: 30, torres: 1, seed: 96 }).mesh(true), s, 32).rotation.y += Math.PI },
      { name: 'Estação da Luz', fact: 'de 1901', s: 3145, build: (ctx, s) => placeAt(ctx, luz(), s, -44) },
      { name: 'Pinacoteca', s: 3262, build: (ctx) => noMapa(ctx, pinacoteca(), 412, -1338, -2.83) },
      { name: 'Sala São Paulo', fact: 'na Estação Júlio Prestes, de 1938', s: 3790, build: (ctx, s) => placeAt(ctx, julioPrestes(), s, -50) },
      { name: 'Largo do Arouche', s: 4940, build: (ctx, s) => arouche(ctx, s, -34) },
      { name: 'Copan', fact: 'Oscar Niemeyer, 1966', s: 5210, build: (ctx) => noMapa(ctx, copan(), -637, 15, 2.5) },
      { name: 'Praça da República', s: 5316, build: (ctx, s) => praca(ctx, s, -190) },
      { name: 'Edifício Itália', fact: '165 m de altura', s: 5360, build: (ctx) => noMapa(ctx, italia(), -546, -103, 0.93) },
      { name: 'Bar Brahma', s: 5434, build: (ctx, s) => placeAt(ctx, barBrahma(), s, -26) },
      { name: 'Galeria do Rock', s: 5672, build: (ctx, s) => {
        placeAt(ctx, galeria(), s, -42);
        // Largo do Paissandu, em frente: a igreja amarela do Rosário dos Homens Pretos
        placeAt(ctx, igreja({ c: '#f0cd6e', trim: '#fbf3dc', W: 14, D: 22, torres: 1, seed: 98 }).mesh(true), 5692, 46).rotation.y += Math.PI;
        for (const [d, l] of [[-30, 26], [-14, 40], [36, 30], [44, 48]]) placeAt(ctx, tree(140 + d, 6, 3).mesh(true), s + d, l);
      } },
      { name: 'Theatro Municipal', s: 5990, fact: 'inaugurado em 1911', build: (ctx, s) => ramos(ctx, s) },
    ],
    decor: pracaSe,
  };
}

// Prédios da rua, montados uma vez e repetidos em ordem sorteada
const LOJAS = {
  a: { name: 'LIVRARIA', awn: '#2f6a5a' }, b: { name: 'CAFÉ', awn: '#c0492f' }, c: { name: 'CHAPELARIA', awn: '#3f5f8a' },
  d: { name: 'FLORES', awn: '#d9963a' }, e: { name: 'ALFAIATE', awn: '#7a4a5a' }, f: { name: 'DISCOS', awn: '#e0b040' }, g: { name: 'PADARIA', awn: '#a85a34' },
  h: { name: 'PAPELARIA', awn: '#4f8a9a' }, i: { name: 'ANTIGUIDADES', awn: '#6a5a3a' }, j: { name: 'RESTAURANTE', awn: '#a8433a' }, k: { name: 'FARMÁCIA', awn: '#4a7a9a' },
};
const PREDIOS = () => {
  const L = LOJAS;
  return [
    ecletico({ W: 16, c: '#df9a72', seed: 1, list: [L.b, L.a, L.c], cap: 'dome', shutter: '#3f6f62' }),
    deco({ W: 15, seed: 2, list: [L.f, L.h] }),
    ecletico({ W: 15, c: '#e8c98a', floors: 2, seed: 3, list: [L.d, L.g, L.e], cap: 'tile', shutter: '#6a4a3a' }),
    moderno({ W: 17, seed: 4, list: [L.k, L.j, L.f] }),
    ecletico({ W: 16, c: '#a9bfae', seed: 5, list: [L.c, L.i, L.a], cap: 'mans', shutter: '#5a6a72' }),
    deco({ W: 15, c: '#e2cdb6', c2: '#b89a86', floors: 9, seed: 6, list: [L.g, L.e] }),
    ecletico({ W: 16, c: '#ecd9ae', seed: 11, list: [L.e, L.d, L.h], cap: 'bal', shutter: '#4a7a70' }),
    ecletico({ W: 15, c: '#c9786a', floors: 2, seed: 13, list: [L.b, L.j, L.k], cap: 'tile', shutter: '#3a5a5a' }),
    moderno({ W: 17, acc: '#c9744a', floors: 8, seed: 15, list: [L.d, L.i, L.g] }),
  ];
};

// Viaduto do Chá: o tabuleiro vai de V0 a V1 (trecho reto do começo da volta)
const V0 = 30, V1 = 140;
// Viaduto Santa Ifigênia: a rota passa por cima dele, 490 m ao norte, no mesmo vale
const I0 = 2084, I1 = 2328, FUNDO = -16;
const overVale = (s) => (s > V0 - 2 && s < V1 + 2) || (s > I0 - 2 && s < I1 + 2);
// Contorno do Vale do Anhangabaú, de um viaduto ao outro
function bordaVale(axis) {
  const at = (s, l) => { const p = axis.at(s, l); return [p.x, p.z]; };
  return [at(V0 + 2, -150), at(V1 - 2, -150), at(V1 - 2, 40), [252, -40], [318, -170], at(I0 + 2, 30), at(I0 + 2, -95), at(I1 - 2, -95), at(I1 - 2, 30), [160, -330], [122, -190], [106, -70], at(V0 + 2, 40)];
}

// Áreas abertas sem prédios repetidos (praças e marcos grandes)
function clear(s, side) {
  const zones = [[V0 - 4, V1 + 4, 0], [0, V0, -1], [V1, 215, -1], [V1, 205, 1], [430, 540, -1], [6060, 6140, 0], [780, 950, -1], [752, 1090, 1], [1435, 1570, -1], [1690, 1950, 1], [1950, I0, 0], [I0, I1 + 8, 0],
    [2375, 2435, 1], [3070, 3190, -1], [3190, 3510, -1], [3720, 3860, -1], [3880, 4040, 1], [4890, 5000, -1], [5150, 5500, -1], [5632, 5715, -1], [5632, 5745, 1], [5930, 6060, -1]];
  return zones.some(([a, b, sd]) => s > a && s < b && (sd === 0 || sd === side));
}

function pracaSe(ctx) {
  // Praça da Sé: o largo comprido em frente à catedral, com palmeiras e canteiros
  const g = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale(62, 1, 66), lambert('#cfc6b6'));
  noMapa(ctx, g, 536, 414, 0.4).position.y = 0.012;
  for (const [x, z] of [[498, 432], [520, 446], [545, 458], [500, 402], [528, 408], [556, 424], [582, 440], [532, 378], [560, 392], [586, 404]]) noMapa(ctx, tree(x, 6, 3).mesh(true), x, z, x);
}

function vale(ctx) {
  // Vale do Anhangabaú, 16 m abaixo dos viadutos: piso claro, árvores, gente e os jatos d'água do Novo Anhangabaú
  const b = bordaVale(ctx.axis), g = new THREE.Group(), I4 = new THREE.Matrix4(), r = ctx.rand;
  const sh = new THREE.Shape(b.map(([x, z]) => new THREE.Vector2(x, -z)));
  const piso = new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2), mat('#d4cdbf'));
  piso.position.y = FUNDO;
  g.add(piso);
  const dentro = (x, z) => { let c = false; for (let i = 0, j = b.length - 1; i < b.length; j = i++) if (b[i][1] > z !== b[j][1] > z && x < ((b[j][0] - b[i][0]) * (z - b[i][1])) / (b[j][1] - b[i][1]) + b[i][0]) c = !c; return c; };
  let n = 0;
  // prédios em volta do vale: do alto dos viadutos se vê o paredão dos dois lados
  const cores = ['#e0cfae', '#c4bbae', '#d6c2a2', '#b4c0c8', '#e2bb9c'];
  const blocos = new THREE.InstancedMesh(geo.box(), facadeMat('#ffffff', { style: 'grid', cellW: 5, cellH: 4.6, some: [300, 620] }), 80), eixoY = new THREE.Vector3(0, 1, 0);
  const bloco = (x, y, z, W, H, D, rot, cor) => { blocos.setMatrixAt(n, I4.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(eixoY, rot), new THREE.Vector3(W, H, D))); blocos.setColorAt(n++, new THREE.Color(cor)); };
  const rota = []; for (let s = 0; s < ctx.axis.length; s += 12) rota.push(ctx.axis.at(s));
  const livre = (x, z) => !dentro(x, z) && rota.every((p) => Math.hypot(p.x - x, p.z - z) > 38) && Math.hypot(x - 306, z + 103) > 62 && Math.hypot(x - 418, z + 76) > 55;
  b.forEach(([x, z], i) => {
    const [x2, z2] = b[(i + 1) % b.length], L = Math.hypot(x2 - x, z2 - z), ux = (x2 - x) / L, uz = (z2 - z) / L;
    for (let d = 18; d < L - 10; d += 36) {
      const e = dentro(x + ux * d - uz * 4, z + uz * d + ux * 4) ? -1 : 1, X = x + ux * d - uz * 18 * e, Z = z + uz * d + ux * 18 * e;
      if (!livre(X, Z)) continue;
      const H = 34 + r() * 44, rot = -Math.atan2(uz, ux);
      bloco(X, 0, Z, 33, H, 30, rot, cores[n % 5]);
      g.add(noMapa(ctx, box(12, 4, 10, mat('#b8b0a2'), 0, H, 0), X, Z, rot).translateY(H + 2));
    }
  });
  b.forEach(([x, z], i) => { const [x2, z2] = b[(i + 1) % b.length]; bloco((x + x2) / 2, FUNDO, (z + z2) / 2, Math.hypot(x2 - x, z2 - z) + 2, 15.9, 2, -Math.atan2(z2 - z, x2 - x), i % 2 ? '#c9c0b0' : '#b8b0a2'); });
  // Mirante do Vale, o vizinho altíssimo do Viaduto Santa Ifigênia
  bloco(292, FUNDO, -482, 38, 176, 62, -0.82, '#a9bcc6');
  const solto = (folga) => { for (;;) { const x = -80 + r() * 480, z = -480 + r() * 660; if (dentro(x, z) && dentro(x + folga, z) && dentro(x - folga, z) && dentro(x, z + folga) && dentro(x, z - folga)) return [x, z]; } };
  const nt = 70, trunks = new THREE.InstancedMesh(geo.cyl(6), mat('#7a6650'), nt), crowns = new THREE.InstancedMesh(geo.ball(1), mat('#5d8a3e'), nt);
  for (let i = 0; i < nt; i++) {
    const [x, z] = solto(12), k = 6 + r() * 4;
    trunks.setMatrixAt(i, I4.makeTranslation(x, FUNDO, z).scale(new THREE.Vector3(0.5, 5, 0.5)));
    crowns.setMatrixAt(i, I4.makeTranslation(x, FUNDO + 6, z).scale(new THREE.Vector3(k, k * 0.75, k)));
  }
  const nf = 130, folks = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.28, 1.1, 3, 6).translate(0, 0.85, 0), mat('#ffffff'), nf), tones = ['#2f4a6a', '#c8553d', '#e8e2d4', '#3a3a3a', '#f2c84b', '#6a8a4a', '#9a4a6a'];
  for (let i = 0; i < nf; i++) {
    const [x, z] = solto(5);
    folks.setMatrixAt(i, I4.makeTranslation(x, FUNDO, z));
    folks.setColorAt(i, new THREE.Color(tones[i % tones.length]));
  }
  // dois campos de jatos: um perto de cada viaduto
  const jets = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.14, 1, 5).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: '#e8f4f8', transparent: true, opacity: 0.7, emissive: '#9fc8d8', emissiveIntensity: 0.3 }), 96);
  let k = 0;
  for (const [x, z] of [[118, -20], [236, -330]]) for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) {
    const h = 1.2 + ((i * 7 + j * 3) % 5) * 0.45;
    jets.setMatrixAt(k++, I4.makeTranslation(x + i * 5, FUNDO, z + j * 6).scale(new THREE.Vector3(1, h, 1)));
  }
  blocos.count = n;
  g.add(trunks, crowns, folks, jets, blocos);
  ctx.group.add(g);
}

function viaduto(ctx, s) {
  // Viaduto do Chá (1938): tabuleiro de concreto claro sobre arcos rasos, guarda-corpo art déco com
  // postes de luz, e o Vale do Anhangabaú 16 m abaixo, com o piso claro e os jatos d'água do Novo Anhangabaú.
  // Coordenadas locais: z ao longo da rota (tabuleiro de -55 a 55), x para a esquerda (norte).
  const g = new THREE.Group();
  const HL = (V1 - V0) / 2, VZ = HL - 2, FLOOR = -16, DW = 10.2;
  const conc = mat('#d8d0c0'), concDark = mat('#bdb4a3'), stone = mat('#cfc7b6');
  const I4 = new THREE.Matrix4();

  vale(ctx);
  let k = 0;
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
  placeAt(ctx, matarazzo(), V1 + 14, -36);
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

function ramos(ctx, s) {
  // Praça Ramos de Azevedo com o Theatro Municipal (1911) ao fundo
  placeAt(ctx, theatro2(), s, -56);
  const put = (v, ds, lat) => placeAt(ctx, v.mesh(true), s + ds, lat);
  for (let i = 0; i < 6; i++) put(lamp(), -32 + i * 13, -37).userData.lamp = 0;
  put(tree(46, 6, 3), -44, -22); put(tree(137, 6, 3), 47, -22);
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
  const core = new THREE.Mesh(new THREE.ExtrudeGeometry(band(0), { depth: H - 8, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, 8, 0), mat('#6d828a'));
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
  for (const [d, l] of [[-46, -22], [-30, -52], [-12, -20], [4, -50], [20, -58], [34, -24], [-20, -68], [12, -72], [44, -50]]) placeAt(ctx, tree(90 + d, 6, 3).mesh(true), s + d, l);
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
  g.add(new THREE.Mesh(mk(shapeOf(0), H - 5, 5), mat('#7d9098')));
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
  x.fillText('GALERIA DO ROCK', 256, 50, 440);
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
  return bar(sign);
}


function santaIfigenia() {
  // Viaduto Santa Ifigênia (1913): ferro art nouveau belga, arcos treliçados sob o tabuleiro de pedestres,
  // guarda-corpo de ferro e postes. A rota passa por cima dele, de ponta a ponta.
  const g = new THREE.Group();
  const iron = mat('#6f6a5a'), ironL = mat('#8a8470');
  const HL = (I1 - I0) / 2, FLOOR = FUNDO, LG = 7.1;
  bx(g, LG * 2, 0.6, HL * 2, mat('#bdb5a5'), 0, -0.62, 0);
  for (const sx of [-1, 1]) {
    bx(g, 0.3, 0.9, HL * 2, ironL, sx * LG, -1.4, 0);
    // guarda-corpo com montantes
    bx(g, 0.12, 0.1, HL * 2, iron, sx * (LG - 0.2), 1.1, 0);
    const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 1.1, 0.06), iron, 300);
    const m = new THREE.Matrix4();
    for (let i = 0; i < 300; i++) posts.setMatrixAt(i, m.makeTranslation(sx * (LG - 0.2), 0.55, -HL + (i + 0.5) * (HL * 2 / 300)));
    g.add(posts);
  }
  // três arcos treliçados em cada lado
  const spans = 4, sp = (HL * 2) / spans;
  for (const sx of [-5.4, 5.4]) for (let k = 0; k < spans; k++) {
    const z0 = -HL + sp * k;
    const arc = new THREE.Mesh(new THREE.TorusGeometry(sp / 2, 0.45, 6, 24, Math.PI), iron);
    arc.rotation.y = Math.PI / 2;
    arc.scale.set(1, 0.27, 1);
    arc.position.set(sx, -9, z0 + sp / 2);
    g.add(arc);
    // montantes entre o arco e o tabuleiro
    for (let i = 1; i < 12; i++) {
      const u = -sp / 2 + (i / 12) * sp;
      const yA = -9 + 0.27 * Math.sqrt(Math.max(0, (sp / 2) ** 2 - u * u));
      bx(g, 0.18, -1.0 - yA, 0.18, ironL, sx, yA, z0 + sp / 2 + u);
    }
  }
  // pilares de ferro
  for (let k = 1; k < spans; k++) for (const sx of [-5.4, 5.4]) bx(g, 1.1, -9 - FLOOR, 1.1, iron, sx, FLOOR, -HL + sp * k);
  // postes art nouveau
  for (let i = 0; i < 13; i++) for (const sx of [-1, 1]) {
    bx(g, 0.14, 4.4, 0.14, iron, sx * (LG - 0.2), 1.1, -HL + 8 + i * 18);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), mat('#fff6dc', { emissive: '#ffe6a8', emissiveIntensity: 0.5 }));
    gl.position.set(sx * (LG - 0.2), 5.7, -HL + 8 + i * 18);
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
