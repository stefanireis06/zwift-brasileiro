import * as THREE from '../../vendor/three.min.js';
import { textTex } from '../pixel.js';
import { lambert, geo } from './corridor.js';
import { mulberry32 } from './common.js';
import { buildTrajeto } from './trajeto.js';
import { buildings, trees, lamps, shrubs, verge, street, placeAt } from './props.js';
import { PREDIOS_BAIXOS, CASAS_BAIRRO } from './marcos2.js';
import { pista, rampa, vao, corrimao, carros, monotrilho, trem17, pilaresPassarela, totem, panamericana, sallum, parquePovo, barragem, flutuante, ponteLilas } from './marcos5.js';
import { facadeMat } from './facade.js';
import { mat, bx, glassMat, slantBox } from './arch.js';
import { tuftGeo } from './plants.js';
import { jockey, usina, estacaoVL, pronto } from './marcos3.js';

// Ciclovia da Avenida Pedroso de Morais + Ciclovia do Rio Pinheiros, num traçado real de GPX.
// Pedroso de Morais, Praça Panamericana, passarela da Cidade Universitária, o ramal até o Jaguaré
// (Villa-Lobos e Roda Rico), e então o rio inteiro para o sul até a Avenida Miguel Yunes. Volta direto.
// Pontos em metros a partir da largada (x = leste, z = sul). A posição das pontes, estações e parques ao
// longo do caminho vem do OpenStreetMap (© colaboradores do OpenStreetMap, ODbL).
// Eixo RIO: s cresce para o sul. O rio fica à direita (lat negativo); trem, Marginal e cidade à esquerda.
const RUA = [[225, 109], [0, 0], [-112, -55], [-206, -112], [-259, -140], [-314, -164], [-412, -214], [-522, -274], [-590, -315], [-599, -318], [-613, -320], [-622, -324], [-660, -347], [-705, -368], [-736, -385], [-758, -396], [-767, -401], [-781, -413], [-789, -419], [-816, -432], [-855, -455], [-899, -478], [-907, -482], [-911, -482], [-914, -481], [-929, -464], [-937, -458], [-951, -451], [-965, -446], [-979, -444], [-989, -444], [-1004, -446], [-1013, -446], [-1020, -441], [-1027, -434], [-1033, -426], [-1040, -413], [-1118, -263], [-1124, -257], [-1140, -250], [-1147, -244], [-1149, -240], [-1153, -232], [-1159, -213], [-1168, -195], [-1232, -76], [-1239, -63], [-1251, -49]];
const RIO = [[-3632, -1463], [-3171, -1095], [-3131, -1065], [-3089, -1038], [-2341, -636], [-1483, -183], [-1318, -88], [-1173, -1], [-983, 87], [-930, 114], [-878, 145], [-821, 185], [-766, 228], [-722, 269], [-668, 328], [-620, 391], [-561, 484], [-538, 528], [-521, 564], [-491, 638], [-467, 704], [-349, 1076], [-310, 1178], [-272, 1270], [-225, 1391], [-209, 1428], [-191, 1463], [-158, 1513], [-112, 1565], [-75, 1598], [49, 1699], [180, 1822], [234, 1881], [281, 1945], [335, 2030], [375, 2099], [622, 2568], [757, 2836], [784, 2900], [799, 2947], [807, 2986], [813, 3036], [820, 3175], [820, 3215], [818, 3255], [808, 3314], [730, 3561], [688, 3684], [643, 3837], [629, 3892], [619, 3974], [605, 4029], [588, 4075], [526, 4222], [505, 4279], [455, 4441], [153, 5373], [129, 5470], [97, 5627], [37, 5941], [-50, 6383], [-68, 6450], [-105, 6554], [-119, 6601], [-129, 6650], [-143, 6739], [-154, 6787], [-170, 6834], [-187, 6870], [-207, 6904], [-235, 6945], [-259, 6977], [-293, 7014], [-336, 7055], [-382, 7094], [-429, 7131], [-469, 7160], [-512, 7186], [-566, 7211], [-895, 7329], [-951, 7352], [-995, 7375], [-1072, 7421], [-1146, 7473], [-1207, 7524], [-1278, 7595], [-1477, 7819], [-1725, 8107], [-1989, 8421], [-2179, 8640], [-2471, 8982], [-2521, 9044], [-2560, 9102], [-2596, 9162], [-2622, 9216], [-2661, 9308], [-2698, 9401], [-2721, 9467], [-2733, 9515], [-2739, 9564], [-2737, 9624], [-2725, 9713], [-2707, 9821], [-2688, 9909], [-2668, 9976], [-2646, 10032], [-2619, 10086], [-2593, 10128], [-2534, 10208], [-2149, 10694], [-2068, 10806], [-2036, 10843], [-1985, 10891], [-1930, 10935], [-1608, 11155], [-1560, 11190], [-1513, 11228], [-1461, 11274], [-1418, 11316], [-1331, 11413], [-1288, 11467], [-1265, 11500], [-1240, 11543], [-1175, 11678], [-1132, 11757], [-1091, 11826], [-1018, 11934], [-988, 11985], [-774, 12369], [-647, 12608], [-366, 13115], [-328, 13174], [-278, 13236], [-226, 13297], [-86, 13453], [12, 13567], [63, 13628], [104, 13685], [131, 13727], [170, 13797], [284, 14008], [311, 14061], [361, 14170], [468, 14386]];

const LARGA = 250, FIM_RUA = 1867; // o eixo da rua começa 250 m antes da largada
const NORTE = 420, JUNTA = 2777, SUL = 20002; // retorno do Jaguaré, chegada da passarela, retorno da Miguel Yunes
const ALTO = 5.6; // a passarela sobe para cruzar a Marginal e o trem
const curva = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const subidaRua = (s) => ALTO * curva((s - (FIM_RUA - 225)) / 140);
const subidaRio = (s) => ALTO * (1 - curva((Math.abs(s - JUNTA) - 8) / 115));
const cum = (P) => { let a = 0; return P.map((p, i) => (i ? (a += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1])) : 0)); };
const KR = cum(RIO), noRio = (a, b) => RIO.filter((_, i) => KR[i] >= a && KR[i] <= b);

export const PINHEIROS = {
  id: 'pinheiros',
  name: 'Ciclovia do Rio Pinheiros',
  mode: 'bike',
  lapKm: 42.4,
  hora: 'luzes da noite',
  goalKm: 42.4,
  short: 'idas e voltas',
  meta: 'Pedroso de Morais à Miguel Yunes, 42 km ida e volta',
  shape: [...RUA.slice(1), ...noRio(NORTE, JUNTA).reverse(), ...noRio(NORTE, SUL)],
  closedShape: false,
  build: (scene) => buildTrajeto(scene, spec()),
};

const RIVER = [5, 88];
// [nome, metro do eixo RIO] medidos no OpenStreetMap
const PONTES = [
  ['Ponte Eusébio Matoso', 4792], ['Ponte Cidade Jardim', 6704], ['Ponte Engenheiro Ary Torres', 7640],
  ['Ponte do Morumbi', 10547], ['Ponte Laguna', 12928], ['Ponte Itapaiúna', 14067], ['Ponte João Dias', 14371],
  ['Ponte Transamérica', 15311], ['Ponte do Socorro', 17237],
];
const ESTACOES = [
  ['Estação Pinheiros', 4131, 'PINHEIROS'], ['Estação Hebraica-Rebouças', 5048, 'HEBRAICA-REBOUÇAS'], ['Estação Cidade Jardim', 6540, 'CIDADE JARDIM'],
  ['Estação Vila Olímpia', 7457, 'VILA OLÍMPIA'], ['Estação Berrini', 8779, 'BERRINI'], ['Estação Morumbi', 10712, 'MORUMBI'], ['Estação Granja Julieta', 11978, 'GRANJA JULIETA'],
  ['Estação João Dias', 13783, 'JOÃO DIAS'], ['Estação Santo Amaro', 15894, 'SANTO AMARO'], ['Estação Socorro', 17034, 'SOCORRO'], ['Estação Jurubatuba', 18846, 'JURUBATUBA'],
];
const MONO = [9831, 11281]; // trecho da Linha 17 na beira do rio
const perto = (s, list, r) => list.some((x) => Math.abs(s - x) < r);
const PARADAS = [560, JUNTA - 55, ...ESTACOES.map((e) => e[1])];
const CRUZA = [...PONTES.map((p) => p[1]), 4705, 9694, 15778];

function spec() {
  const glass = ['#7f9cab', '#8aa7b4', '#6f8c9c', '#a6b9c2', '#5f7f90'];
  const claro = ['#e2dccf', '#d6d9d4', '#efe2c6', '#cfd5cf', '#e8e2d6'];
  const galpao = ['#c9c2b4', '#b9aa98', '#d6cfc0', '#a8b0b0', '#c99a7c'];
  const M = 17300; // depois da Ponte do Socorro a Marginal se afasta do rio
  const livre = (s) => Math.abs(s - JUNTA) > 128;
  const cidade = (a, b, x = 0) => (s) => s < a || s > b || (s > 380 && s < 1000) || (s > JUNTA - 130 && s < JUNTA + 90) || perto(s, CRUZA, 26) || (s > 6760 && s < 7010) || (s > 9200 && s < 9500) || (s > 10640 && s < 10950) || x;
  return {
    seed: 91,
    lane: 1.2,
    palette: { sky: '#36478c', horizon: '#ff9f7a', fog: '#b98a92', ground: '#6f8a5a', sun: '#ffb084', hemiSky: '#b0b0e4', hemiGround: '#74706c' },
    sunPos: [-0.88, 0.34, 0.3], sunGlow: 0.7, sunI: 1.8, hemi: 1.35, night: 1,
    fogNear: 90, fogFar: 1100, ahead: 900,
    pernas: [['rua', LARGA, FIM_RUA], ['rio', JUNTA, NORTE], ['rio', NORTE, SUL]],
    volta: [['rio', SUL, JUNTA], ['rua', FIM_RUA, LARGA]],
    update: (t, k, s, eixos) => { if (k === 'rio' && s < 2200) placeCabins(t); trem17(t, k, s, eixos.rio.axis, MONO); },
    eixos: {
      rua: {
        points: RUA, encontro: FIM_RUA, lift: subidaRua,
        bands: [
          ...pista(subidaRua),
          // canteiro central arborizado, as duas pistas e as calçadas
          ...[[0, 1262], [1422, 1652]].flatMap((t) => [-1, 1].flatMap((e) => [
            { s: t, from: e * 2.2, to: e * 5.6, color: '#8fb05f', tex: 'grass', texM: 8, y: 0 },
            { s: t, from: e * 5.6, to: e * 5.9, color: '#d8d2c4', y: 0.05 },
            { s: t, from: e * 5.9, to: e * 13.4, color: '#55575a', tex: 'asphalt', texM: 9, y: 0.01 },
            { s: t, from: e * 13.4, to: e * 17.6, color: '#cfc7b6', tex: 'slab', texM: 5, y: 0.03 },
          ])),
          ...[-1, 1].map((e) => ({ s: [1262, 1422], from: e * 2.2, to: e * 7, color: '#8fb05f', tex: 'grass', texM: 8, y: 0.005 })),
          ...rampa(subidaRua, [FIM_RUA - 224, FIM_RUA - 62], [-1, 1]),
          ...vao(subidaRua, [FIM_RUA - 62, FIM_RUA - 1.5], [-1, 1]),
          ...corrimao(subidaRua, [FIM_RUA - 210, FIM_RUA - 4], [-1, 1]),
        ],
        props: [
          trees({ every: 17, offset: [4.2, 4.8], prob: 0.75, size: [1.5, 2.5], trunk: [3.2, 4.6], salt: 13, skip: (s) => s > 1245 && s < 1440 || s > 1640 }),
          trees({ every: 15, offset: [16, 17], prob: 0.6, size: [2, 3], trunk: [2.6, 3.6], salt: 14, skip: (s) => (s > 1235 && s < 1450) || s > 1640 }),
          { ...verge({ every: 2.8, offset: [3.5, 5], prob: 0.6, cap: 500, skip: (s) => s > 1640 }), alley: 7 },
          shrubs({ every: 7, offset: [3.2, 4.6], prob: 0.45, colors: ['#e05a8a', '#f2c84b', '#8f6ad8'] }),
          lamps({ every: 42, offset: [2.8, 2.8], sides: [-1], height: 5, skip: (s) => s > 1640 }),
          carros({ every: 34, offset: [7.6, 11.6], skip: (s) => (s > 1235 && s < 1450) || s > 1630 }),
          street(PREDIOS_BAIXOS, { front: 18, key: 'baixos', skip: (s) => s > 720 }),
          street(CASAS_BAIRRO, { front: 20, key: 'bairro', salt: 55, skip: (s) => s < 730 || (s > 1190 && s < 1480) || s > 1640 }),
          buildings({ every: 30, offset: [48, 78], h: [16, 44], w: [14, 20], salt: 35, colors: claro, styles: ['balcony', 'grid'], clearance: 34, skip: (s) => s > 900 }),
          trees({ every: 13, offset: [36, 60], prob: 0.8, size: [3, 5], salt: 15, skip: (s) => s < 700 || (s > 1190 && s < 1480) || s > 1790 }),
          trees({ every: 14, offset: [8, 26], prob: 0.7, size: [2.6, 4], salt: 16, skip: (s) => s < 1650 || s > 1800 }),
        ],
        landmarks: [
          { name: 'Avenida Pedroso de Morais', s: LARGA + 330, build: (ctx, s) => totem(ctx, s, 4.3, 'AV. PEDROSO DE MORAIS') },
          { name: 'Praça Panamericana', s: 1343, build: (ctx, s) => panamericana(ctx, s, -76) },
          { name: 'Passarela da Cidade Universitária', s: 1775, look: false, build: (ctx) => pilaresPassarela(ctx, FIM_RUA, subidaRua) },
        ],
      },
      rio: {
        points: RIO, encontro: JUNTA, lift: subidaRio,
        bands: [
          ...pista(subidaRio),
          { from: -2.2, to: -5, color: '#8fb05f', tex: 'grass', texM: 8, y: 0.0 },
          // o rio, com margem de pedra, e a outra margem
          { from: -RIVER[0], to: -RIVER[0] - 1.5, color: '#b9b2a2', y: 0.0 },
          { from: -RIVER[0] - 1.5, to: -RIVER[1] + 1.5, color: '#4f8a8c', y: -0.18, emissive: '#0f3a3c', emissiveI: 0.3, step: 16 },
          { from: -RIVER[1] + 1.5, to: -RIVER[1], color: '#b9b2a2', y: 0.0 },
          { from: -RIVER[1], to: -RIVER[1] - 6, color: '#86a45c', tex: 'grass', texM: 8, y: 0.0 },
          { s: [0, 16900], from: -RIVER[1] - 6, to: -RIVER[1] - 30, color: '#55575a', tex: 'asphalt', texM: 9, y: 0.01, step: 16 },
          // à esquerda: canteiro, trilhos da linha 9 e a Marginal
          { from: 2.2, to: 6, color: '#8fb05f', tex: 'grass', texM: 8, y: 0.0 },
          { from: 6, to: 13, color: '#8d857a', y: 0.03 },
          { from: 8.0, to: 8.4, color: '#4a4440', y: 0.06 },
          { from: 10.6, to: 11.0, color: '#4a4440', y: 0.06 },
          { from: 13, to: 16, color: '#86a45c', tex: 'grass', texM: 8, y: 0.0 },
          { s: [0, M], from: 16, to: 40, color: '#55575a', tex: 'asphalt', texM: 9, y: 0.01 },
          { s: [0, M], from: 27.8, to: 28.4, color: '#d8d2c4', y: 0.05 },
          { s: [0, M], from: 40, to: 46, color: '#cfc7b6', tex: 'slab', texM: 5, y: 0.03 },
          ...rampa(subidaRio, [JUNTA - 122, JUNTA + 122], [-1]),
          ...rampa(subidaRio, [JUNTA - 122, JUNTA - 4], [1]), ...rampa(subidaRio, [JUNTA + 4, JUNTA + 122], [1]),
          ...corrimao(subidaRio, [JUNTA - 105, JUNTA + 105], [-1]),
          ...corrimao(subidaRio, [JUNTA - 105, JUNTA - 5], [1]), ...corrimao(subidaRio, [JUNTA + 5, JUNTA + 105], [1]),
        ],
        props: [
          trees({ every: 14, offset: [3.7, 4.4], sides: [-1], prob: 0.6, size: [1.4, 2.3], trunk: [2.8, 4], salt: 13, skip: (s) => !livre(s) || (s > 9470 && s < MONO[1] + 30) || perto(s, CRUZA, 14) }),
          { ...verge({ every: 2.6, offset: [3.5, 5.6], sides: [1], prob: 0.7, cap: 500, skip: (s) => !livre(s) }), alley: 7 },
          { ...verge({ every: 3, offset: [3.5, 4.6], sides: [-1], prob: 0.6, salt: 25, cap: 400, skip: (s) => !livre(s) }), alley: 7 },
          { ...shrubs({ every: 5, offset: [3.6, 4.4], sides: [1], prob: 0.5, colors: ['#e05a8a', '#f2c84b', '#8f6ad8'] }), skip: (s) => !livre(s) },
          lamps({ every: 45, offset: [2.7, 2.7], sides: [1], height: 5, skip: (s) => !livre(s) }),
          carros({ every: 42, offset: [18.5, 37], sides: [1], skip: (s) => s > M }),
          // cidade: prédios médios em Pinheiros, torres de vidro da Vila Olímpia à Chácara Santo Antônio, galpões no sul
          buildings({ every: 26, offset: [54, 70], h: [22, 56], sides: [1], colors: claro, styles: ['grid', 'balcony'], clearance: 30, skip: cidade(1000, 7300) }),
          buildings({ every: 24, offset: [56, 74], h: [40, 118], w: [20, 30], d: [20, 28], sides: [1], salt: 31, colors: glass, styles: ['tall', 'band'], clearance: 34, skip: cidade(7300, 13400) }),
          buildings({ every: 30, offset: [100, 150], h: [40, 100], w: [20, 30], sides: [1], salt: 38, colors: [...glass, ...claro], styles: ['tall', 'grid'], clearance: 40, skip: cidade(7700, 14200) }),
          buildings({ every: 28, offset: [56, 76], h: [9, 34], w: [18, 26], sides: [1], salt: 32, colors: galpao, styles: ['band', 'grid'], clearance: 30, skip: cidade(13400, M) }),
          buildings({ every: 34, offset: [46, 70], h: [6, 15], w: [20, 28], d: [18, 26], sides: [1], salt: 33, colors: galpao, styles: ['band'], clearance: 30, skip: cidade(M + 40, 30000) }),
          trees({ every: 12, offset: [20, 40], sides: [1], prob: 0.85, size: [3, 5], salt: 17, skip: (s) => s < M + 40 }),
          // outra margem: arborizada, com prédios ao fundo
          trees({ every: 13, offset: [90, 93], sides: [-1], prob: 0.8, size: [3, 4.6], salt: 18, skip: (s) => perto(s, CRUZA, 16) }),
          buildings({ every: 30, offset: [132, 170], h: [14, 60], sides: [-1], salt: 37, colors: claro, styles: ['grid', 'balcony'], clearance: 40, skip: (s) => (s > 2300 && s < 4300) || (s > 5400 && s < 5850) || s > 17400 }),
          ...monotrilho(MONO),
          trains(),
        ],
        landmarks: [
          { name: 'Ponte do Jaguaré', s: 75, placa: false, build: (ctx, s) => bridge(ctx, s, 'Ponte do Jaguaré') },
          { name: 'Roda Rico', s: 455, far: 2200, build: (ctx, s) => rodaRico(ctx, s) },
          { name: 'Estação Villa-Lobos–Jaguaré', s: 560, build: (ctx, s) => estacao(ctx, s, 'VILLA-LOBOS–JAGUARÉ') },
          { name: 'Parque Villa-Lobos', s: 720, build: (ctx, s) => { placeAt(ctx, villaLobos(), s + 20, 150).rotation.y += Math.PI; } },
          { name: 'Biblioteca Villa-Lobos', s: 767, at: [90, 12] },
          { name: 'Ponte Cidade Universitária', s: 2805, build: (ctx, s) => ponteUSP(ctx, s) },
          { name: 'Ciclopassarela Erika Sallum', s: 4700, build: (ctx, s) => sallum(ctx, s) },
          ...PONTES.map(([name, s]) => ({ name, s, build: (ctx) => bridge(ctx, s, name) })),
          ...ESTACOES.map(([name, s, t]) => ({ name, s, build: (ctx) => estacao(ctx, s, t) })),
          { name: 'Jockey Club', s: 5621, build: (ctx, s) => {
            const g = new THREE.Group();
            g.add(pronto(jockey()));
            const track = new THREE.Mesh(new THREE.RingGeometry(60, 70, 40).rotateX(-Math.PI / 2), lambert('#c9a77a'));
            track.scale.set(0.6, 1, 1.4);
            track.position.set(-62, 0.05, 0);
            g.add(track);
            placeAt(ctx, g, s, -136);
          } },
          { name: 'Parque do Povo', s: 6885, build: (ctx, s) => parquePovo(ctx, s) },
          { name: 'Usina de Traição', s: 7755, build: (ctx, s) => { placeAt(ctx, pronto(usina()), s, -58); barragem(ctx, s); } },
          { name: 'Torres da Berrini', s: 9350, far: 1700, build: (ctx, s) => berrini(ctx, s) },
          { name: 'Ponte Estaiada', s: 9694, far: 2200, build: (ctx, s) => estaiada(ctx, s) },
          { name: 'Linha 17-Ouro', s: 10130, look: false },
          { name: 'Rochaverá', s: 10790, far: 1500, build: (ctx, s) => rochavera(ctx, s) },
          { name: 'Ciclopassarela Flutuante', s: 12236, build: (ctx, s) => flutuante(ctx, s) },
          { name: 'Ponte da Linha 5-Lilás', s: 15778, build: (ctx, s) => ponteLilas(ctx, s) },
          { name: 'Retorno da Miguel Yunes', s: SUL - 60, look: false, build: (ctx, s) => totem(ctx, s + 30, 4.6, 'AV. MIGUEL YUNES') },
        ],
      },
    },
  };
}

// Placa com o nome da ponte, presa na lateral do tabuleiro (as pontes se reconhecem pelo nome)
function plaque(text) {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 96;
  const x = cv.getContext('2d');
  x.fillStyle = '#1f4f8f';
  x.fillRect(0, 0, 1024, 96);
  x.fillStyle = '#ffffff';
  x.font = 'bold 58px Geist, sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(text.toUpperCase(), 512, 52);
  const t = textTex(new THREE.CanvasTexture(cv));
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(22, 2.1), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }));
}

// Pontes do Pinheiros: cada uma com um tipo de estrutura, cor de guarda-corpo e placa com o nome.
// Os tipos são aproximados (estilo de ponte de concreto paulistana), não cópias exatas.
const BRIDGE_STYLE = {
  'Ponte Eusébio Matoso': { piers: 'wall', rail: '#2f6fb8', deckW: 22, girder: 'box' },
  'Ponte Cidade Jardim': { piers: 'v', rail: '#e3ddd0', deckW: 18, girder: 'haunch' },
  'Ponte do Morumbi': { piers: 'round', rail: '#c8352c', deckW: 16, girder: 'box' },
  'Ponte Engenheiro Ary Torres': { piers: 'twin', rail: '#8a949a', deckW: 20, girder: 'box' },
  'Ponte Laguna': { piers: 'round', rail: '#f2c84b', deckW: 18, girder: 'haunch' },
  'Ponte Itapaiúna': { piers: 'v', rail: '#3f8a9a', deckW: 14, girder: 'box' },
  'Ponte Transamérica': { piers: 'round', rail: '#e3ddd0', deckW: 22, girder: 'haunch' },
  'Ponte do Socorro': { piers: 'wall', rail: '#c8703c', deckW: 20, girder: 'box' },
  'Ponte do Jaguaré': { piers: 'twin', rail: '#2f6fb8', deckW: 20, girder: 'box' },
  'Ponte João Dias': { piers: 'twin', rail: '#3f8a5a', deckW: 20, girder: 'haunch' },
};

function bridge(ctx, s, name = '') {
  const st = BRIDGE_STYLE[name] || { piers: 'wall', rail: '#e3ddd0', deckW: 16, girder: 'box' };
  const g = new THREE.Group();
  const conc = mat('#c9c3b6'), concD = mat('#b0a99c'), railM = mat(st.rail);
  const X0 = -58, X1 = 100, TOP = 10.4, W = st.deckW, PIERS = [-46, -20, 4, 32, 60, 88];
  // tabuleiro e viga
  if (st.girder === 'haunch') {
    const prof = new THREE.Shape();
    const depth = (x) => { let d = 1.2; for (const p of PIERS) d = Math.max(d, 3.4 - Math.abs(x - p) * 0.16); return d; };
    prof.moveTo(X0, TOP); prof.lineTo(X1, TOP);
    for (let x = X1; x >= X0; x -= 2) prof.lineTo(x, TOP - depth(x));
    prof.closePath();
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(prof, { depth: W - 3, bevelEnabled: false }).translate(0, 0, -(W - 3) / 2), conc);
    g.add(m);
  } else {
    bx(g, X1 - X0, 1.8, W - 2, conc, (X0 + X1) / 2, TOP - 1.8, 0);
  }
  bx(g, X1 - X0, 0.5, W, conc, (X0 + X1) / 2, TOP, 0);
  bx(g, X1 - X0, 0.06, W - 3, mat('#4f5052'), (X0 + X1) / 2, TOP + 0.5, 0);
  for (const e of [-1, 1]) {
    bx(g, X1 - X0, 0.9, 0.4, conc, (X0 + X1) / 2, TOP + 0.5, e * (W / 2 - 0.2)); // barreira
    bx(g, X1 - X0, 0.12, 0.12, railM, (X0 + X1) / 2, TOP + 1.7, e * (W / 2 - 0.2)); // corrimão colorido
    const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.8, 0.1), railM, 60);
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < 60; i++) posts.setMatrixAt(i, m4.makeTranslation(X0 + 1 + i * ((X1 - X0 - 2) / 59), TOP + 1.3, e * (W / 2 - 0.2)));
    g.add(posts);
    bx(g, X1 - X0, 0.35, 0.2, railM, (X0 + X1) / 2, TOP - 0.2, e * (W / 2 + 0.05)); // faixa na lateral
  }
  // pilares conforme o tipo
  for (const x of PIERS) {
    const h = TOP - (st.girder === 'haunch' ? 3.4 : 1.8);
    if (st.piers === 'wall') bx(g, 2, h, W - 4, concD, x, 0, 0);
    else if (st.piers === 'round') for (const z of [-W / 4, W / 4]) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1, h, 14).translate(0, h / 2, 0), concD);
      c.position.set(x, 0, z);
      g.add(c);
    } else if (st.piers === 'twin') for (const z of [-W / 2 + 2.5, W / 2 - 2.5]) bx(g, 1.6, h, 2.4, concD, x, 0, z);
    else { // em V
      for (const sz of [-1, 1]) {
        const leg = bx(g, 1.4, h * 1.08, 1.6, concD, x, 0, 0);
        leg.geometry.translate(0, 0, 0);
        leg.rotation.x = sz * 0.32;
        leg.position.set(x, h * 0.5, sz * h * 0.16);
        leg.geometry.translate(0, -h * 0.54 + h * 0.54, 0);
      }
    }
    bx(g, 2.8, 0.7, W - 1, conc, x, h - 0.7, 0); // capitel
  }
  // postes de luz
  for (let x = X0 + 10; x < X1; x += 22) for (const e of [-1, 1]) {
    bx(g, 0.18, 7, 0.18, mat('#5a5f60'), x, TOP + 0.5, e * (W / 2 - 0.6));
    bx(g, 0.5, 0.22, 1.4, mat('#fff2d0', { emissive: '#ffe2a0', emissiveIntensity: 0.4 }), x, TOP + 7.3, e * (W / 2 - 1.2));
  }
  // placas com o nome nos dois lados, sobre a ciclovia
  if (name) for (const e of [-1, 1]) {
    const pl = plaque(name);
    pl.position.set(0, TOP - 0.9, e * (W / 2 + 0.25));
    pl.rotation.y = e > 0 ? 0 : Math.PI;
    g.add(pl);
  }
  // a ponte cruza a rota: o lado comprido (x local) passa sobre o rio, à direita de quem vai para o sul
  placeAt(ctx, g, s, 0).rotation.y += Math.PI;
}

// Texto em canvas para placas (fica nítido por cima do pixel, ver js/pixel.js)
function signTexture(text, { w = 1024, h = 160, bg = '#2f6a3a', fg = '#f4f0e6', size = 84 } = {}) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d');
  c.fillStyle = bg;
  c.fillRect(0, 0, w, h);
  c.strokeStyle = fg;
  c.globalAlpha = 0.5;
  c.lineWidth = 6;
  c.strokeRect(10, 10, w - 20, h - 20);
  c.globalAlpha = 1;
  c.fillStyle = fg;
  c.font = `bold ${size}px Geist, sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, w / 2, h / 2 + 4, w - 60);
  const tex = textTex(new THREE.CanvasTexture(cv));
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Parque Villa-Lobos (o grupo fica a 150 m à direita da ciclovia; x local = para a ciclovia, z = sentido da ida).
// Gramados grandes, caminhos sinuosos, lago com chafariz, a concha acústica, a Biblioteca Parque Villa-Lobos,
// quadras, orquidário, playground, bosque com ipês, gente no gramado e o letreiro na entrada.
// Posições aproximadas: a ordem e o clima do parque, não a planta exata.
function villaLobos() {
  const g = new THREE.Group();
  const I4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();
  bx(g, 270, 0.1, 280, mat('#86b45a'), -25, 0, 0);
  // caminhos sinuosos (faixas claras) e a ciclovia interna (vermelha)
  const walk = (pts, r, color) => {
    const path = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], 0.14, p[1])));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(path, 90, r, 4, false), mat(color));
    tube.scale.y = 0.05;
    g.add(tube);
  };
  walk([[96, -130], [60, -90], [40, -20], [-10, 30], [10, 90], [-40, 130]], 2.2, '#e3d9c2');
  walk([[-130, -100], [-80, -60], [-60, 0], [-100, 60], [-60, 120]], 1.8, '#e3d9c2');
  walk([[100, 120], [70, 80], [-20, 70], [-120, 90], [-150, 20], [-130, -80], [-60, -125], [40, -120], [96, -60]], 1.6, '#c0614c');
  // lago com chafariz e deque
  const lake = new THREE.Mesh(new THREE.CircleGeometry(26, 32).rotateX(-Math.PI / 2), mat('#4f9aae', { emissive: '#0b3a4a', emissiveIntensity: 0.3 }));
  lake.scale.set(1.5, 1, 1);
  lake.position.set(-30, 0.16, -40);
  const edge = new THREE.Mesh(new THREE.RingGeometry(26, 27.4, 40).rotateX(-Math.PI / 2), mat('#d8d0bc'));
  edge.scale.set(1.5, 1, 1);
  edge.position.set(-30, 0.17, -40);
  const jet = new THREE.Mesh(new THREE.ConeGeometry(1.2, 7, 10, 1, true), new THREE.MeshLambertMaterial({ color: '#eaf6fa', transparent: true, opacity: 0.6, emissive: '#9fc8d8', emissiveIntensity: 0.4 }));
  jet.rotation.x = Math.PI;
  jet.position.set(-30, 3.6, -40);
  g.add(lake, edge, jet);
  const wood = mat('#9a7350');
  bx(g, 14, 0.5, 6, wood, 9, 0, -40);
  for (const z of [-42.6, -37.4]) bx(g, 14, 0.9, 0.15, wood, 9, 0.5, z);
  // concha acústica, com o palco e a plateia em degraus no gramado
  const shell = new THREE.Mesh(new THREE.SphereGeometry(14, 24, 12, 0, Math.PI, 0, Math.PI / 2), mat('#f2f0ea', { side: THREE.DoubleSide }));
  shell.rotation.y = -Math.PI / 2;
  shell.scale.set(1, 0.75, 0.8);
  shell.position.set(-110, 0, 40);
  g.add(shell);
  bx(g, 10, 1.2, 26, mat('#d8d0bc'), -104, 0, 40);
  for (let k = 0; k < 4; k++) {
    const step = new THREE.Mesh(new THREE.RingGeometry(26 + k * 5, 28 + k * 5, 24, 1, -Math.PI / 2.6, Math.PI / 1.3).rotateX(-Math.PI / 2), mat('#cfc6b0'));
    step.position.set(-104, 0.2 + k * 0.25, 40);
    g.add(step);
  }
  // Biblioteca Parque Villa-Lobos: bloco baixo e comprido, vidro no térreo, laje branca em balanço e letreiro
  const lib = new THREE.Group();
  const white = mat('#f3f0e8'), glass = mat('#6f97a8', { emissive: '#1d3440', emissiveIntensity: 0.25 });
  bx(lib, 22, 4.2, 44, glass, 0, 0, 0);
  bx(lib, 22.4, 0.6, 44.4, white, 0, 4.2, 0);
  bx(lib, 20, 4.4, 40, mat('#d9cdb8'), -1, 4.8, 0);
  for (let z = -18; z <= 18; z += 1.6) bx(lib, 0.3, 4.4, 0.6, mat('#9a7350'), 9.2, 4.8, z); // brises de madeira
  bx(lib, 28, 0.7, 52, white, 0, 9.2, 0);
  for (const z of [-24, -8, 8, 24]) for (const x of [-12, 12]) bx(lib, 0.6, 9.2, 0.6, white, x, 0, z);
  bx(lib, 6, 0.2, 10, mat('#cfc6b4'), 14, 0, 0); // rampa de entrada
  const libSign = new THREE.Mesh(new THREE.PlaneGeometry(18, 2.2), new THREE.MeshBasicMaterial({ map: signTexture('BIBLIOTECA VILLA-LOBOS', { bg: '#f3f0e8', fg: '#2f5a3a', size: 70 }) }));
  libSign.position.set(14.05, 10.6, 0);
  libSign.rotation.y = Math.PI / 2;
  bx(lib, 0.3, 2.6, 19, white, 13.8, 9.3, 0);
  lib.add(libSign);
  lib.position.set(62, 0, 18);
  g.add(lib);
  // quadras de esporte (basquete e tênis), com alambrado
  const court = (x, z, floor, line) => {
    bx(g, 18, 0.12, 30, mat(floor), x, 0, z);
    bx(g, 14, 0.14, 0.3, mat(line), x, 0, z);
    for (const zz of [-13, 13]) bx(g, 14, 0.14, 0.3, mat(line), x, 0, z + zz);
    for (const xx of [-7, 7]) bx(g, 0.3, 0.14, 26, mat(line), x + xx, 0, z);
    const fence = new THREE.MeshLambertMaterial({ color: '#3d4a44', transparent: true, opacity: 0.35 });
    for (const xx of [-9, 9]) bx(g, 0.1, 3.5, 30, fence, x + xx, 0, z);
  };
  court(70, -70, '#3f7fa8', '#f4f0e6');
  court(70, -102, '#c0614c', '#f4f0e6');
  for (const z of [-82, -58]) bx(g, 0.2, 3.2, 0.2, mat('#e8e4da'), 70, 0, z);
  // orquidário: estufa de vidro com telhado em arco
  const orq = new THREE.Group();
  bx(orq, 14, 3, 26, new THREE.MeshLambertMaterial({ color: '#cfe6e4', transparent: true, opacity: 0.55, emissive: '#5a8a86', emissiveIntensity: 0.2 }), 0, 0, 0);
  const vault = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 26, 16, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#d9eeec', transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
  vault.rotation.y = Math.PI / 2;
  vault.scale.y = 0.55;
  vault.position.y = 3;
  orq.add(vault);
  for (let z = -12; z <= 12; z += 4) bx(orq, 14.2, 0.2, 0.2, mat('#f3f0e8'), 0, 3, z);
  orq.position.set(30, 0, 105);
  g.add(orq);
  // playground colorido
  const cols = ['#e2583e', '#f2c84b', '#4a8ad8', '#5fb05a'];
  bx(g, 20, 0.12, 16, mat('#e8c98e'), 25, 0, 62);
  for (let i = 0; i < 6; i++) bx(g, 2.5, 2 + (i % 3), 2.5, mat(cols[i % 4]), 20 + (i % 3) * 5, 0, 58 + Math.floor(i / 3) * 6);
  const slide = bx(g, 1.2, 0.2, 6, mat('#e2583e'), 30, 1.6, 72);
  slide.rotation.x = 0.45;
  // quiosques
  for (const [x, z, c] of [[88, -20, '#e2583e'], [-8, 8, '#2f8a7a'], [-70, 100, '#f2c84b']]) {
    bx(g, 4, 2.8, 4, mat('#f4f2ec'), x, 0, z);
    bx(g, 5.6, 0.4, 5.6, mat(c), x, 2.8, z);
  }
  // bosque: copas lisas, com ipês amarelos e rosas no meio
  const n = 150;
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.45, 1, 6).translate(0, 0.5, 0), mat('#6a5240'), n);
  const crowns = new THREE.InstancedMesh(tuftGeo(11, 42).clone().scale(2, 2, 2), new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true }), n);
  const greens = ['#4f8a3a', '#5f9a48', '#3f7a32', '#6fa452', '#4f8a3a', '#5f9a48', '#f2c84b', '#e88fb4'];
  let seed = 5;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const busy = (x, z) =>
    Math.hypot((x + 30) / 1.5, z + 40) < 32 || // lago
    (x > 12 && x < 42 && z > 50 && z < 80) || // playground
    (x > 46 && x < 84 && z > -10 && z < 46) || // biblioteca
    (x > 56 && x < 84 && z > -122 && z < -50) || // quadras
    (x > 18 && x < 42 && z > 88 && z < 122) || // orquidário
    (x > -140 && x < -70 && z > 10 && z < 74) || // concha
    x > 96;
  for (let i = 0; i < n; i++) {
    let x, z;
    do { x = -155 + r() * 250; z = -135 + r() * 270; } while (busy(x, z));
    const k = 3 + r() * 3;
    trunks.setMatrixAt(i, I4.makeTranslation(x, 0, z).scale(V.set(1, k * 0.9, 1)));
    crowns.setMatrixAt(i, I4.compose(V.set(x, k * 0.9 + k * 0.6, z), Q, S.set(k, k * 0.8, k)));
    crowns.setColorAt(i, new THREE.Color(greens[i % greens.length]));
  }
  g.add(trunks, crowns);
  // gente no gramado: cangas coloridas e pessoas sentadas ou em pé
  const blank = new THREE.InstancedMesh(new THREE.BoxGeometry(2.2, 0.05, 1.6), mat('#ffffff'), 24);
  const body = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.28, 0.7, 2, 6).translate(0, 0.63, 0), mat('#ffffff'), 48);
  const head = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 8, 6), mat('#ffffff'), 48);
  const cloth = ['#e2583e', '#f2c84b', '#4a8ad8', '#f4f0e6', '#e88fb4', '#2f8a7a'];
  const skin = ['#8a5a3c', '#c99878', '#6b4430', '#e0b48e'];
  let bi = 0, pi = 0;
  for (let i = 0; i < 24; i++) {
    let x, z;
    do { x = -120 + r() * 200; z = -120 + r() * 240; } while (busy(x, z));
    const a = r() * Math.PI;
    blank.setMatrixAt(bi, I4.compose(V.set(x, 0.12, z), Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), a), S.set(1, 1, 1)));
    blank.setColorAt(bi++, new THREE.Color(cloth[i % cloth.length]));
    for (let k = 0; k < 2 && pi < 48; k++) {
      const sit = r() < 0.6;
      const px = x + (k - 0.5) * 1.1, pz = z + (r() - 0.5);
      body.setMatrixAt(pi, I4.compose(V.set(px, sit ? -0.35 : 0, pz), Q.identity(), S.set(1, 1, 1)));
      body.setColorAt(pi, new THREE.Color(cloth[(i + k + 2) % cloth.length]));
      head.setMatrixAt(pi, I4.makeTranslation(px, sit ? 1.15 : 1.5, pz));
      head.setColorAt(pi++, new THREE.Color(skin[(i + k) % skin.length]));
    }
  }
  body.count = head.count = pi;
  g.add(blank, body, head);
  // letreiro na entrada, perto da ciclovia
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.5), new THREE.MeshBasicMaterial({ map: signTexture('PARQUE VILLA-LOBOS') }));
  sign.position.set(104, 2.6, 0);
  sign.rotation.y = Math.PI / 2;
  bx(g, 0.8, 2, 17, mat('#8a7a62'), 103.6, 0, 0);
  g.add(sign);
  return g;
}

// Roda Rico, no Parque Cândido Portinari, colado ao Villa-Lobos: roda-gigante de 91 m,
// estrutura branca, duas pernas em A de cada lado e 42 cabines de vidro. Gira devagar.
// O plano da roda fica de viés para a ciclovia, para aparecer redonda de longe nas duas mãos.
const WHEEL = { rim: null, cabins: null, R: 40, hubY: 48 };
function rodaRico(ctx, s) {
  const g = new THREE.Group();
  const { R, hubY } = WHEEL;
  // sem neblina: a roda é o marco mais alto do caminho e precisa aparecer de longe
  const white = mat('#f6f4ee', { fog: false }), steel = mat('#d9dde0', { fog: false });
  // pernas em A (frente e trás da roda)
  for (const z of [-5, 5]) {
    for (const x of [-22, 22]) {
      const len = Math.hypot(x, hubY);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.3, len, 8), white);
      leg.position.set(x / 2, hubY / 2, z);
      leg.rotation.z = Math.atan2(x, hubY);
      g.add(leg);
    }
    bx(g, 26, 1, 1.2, white, 0, 14, z);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 11, 16).rotateX(Math.PI / 2), steel);
  hub.position.y = hubY;
  g.add(hub);
  // aro duplo, raios em cabos e travessas
  const rim = new THREE.Group();
  rim.position.y = hubY;
  for (const z of [-2.2, 2.2]) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(R, 1.0, 6, 72), white);
    t.position.z = z;
    rim.add(t);
    const inner = new THREE.Mesh(new THREE.TorusGeometry(R * 0.86, 0.55, 5, 64), white);
    inner.position.z = z;
    rim.add(inner);
  }
  const spoke = new THREE.CylinderGeometry(0.22, 0.22, R, 4).translate(0, R / 2, 0);
  for (let i = 0; i < 28; i++) {
    for (const z of [-2.2, 2.2]) {
      const m = new THREE.Mesh(spoke, steel);
      m.rotation.z = (i / 28) * Math.PI * 2;
      m.position.z = z * 0.6;
      rim.add(m);
    }
  }
  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * Math.PI * 2;
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 4.6), white);
    tie.position.set(Math.cos(a) * R, Math.sin(a) * R, 0);
    rim.add(tie);
  }
  g.add(rim);
  WHEEL.rim = rim;
  // cabines: cápsulas de vidro penduradas no aro (atualizadas para ficar sempre de pé)
  const cab = new THREE.Group();
  const capsule = new THREE.CapsuleGeometry(1.5, 1.6, 4, 10).rotateX(Math.PI / 2);
  const cabins = new THREE.InstancedMesh(capsule, mat('#7fb4c8', { emissive: '#24485a', emissiveIntensity: 0.25, fog: false }), 42);
  const roofs = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.2, 1.5, 0.5, 10), white, 42);
  cab.add(cabins, roofs);
  cab.position.y = hubY;
  g.add(cab);
  WHEEL.cabins = [cabins, roofs];
  placeCabins(0);
  // bilheteria e base
  bx(g, 30, 0.3, 20, mat('#cfc6b4'), 0, 0, 0);
  bx(g, 12, 3.5, 6, mat('#e8e2d4'), 0, 0, 11);
  bx(g, 13, 0.5, 7, mat('#2f6a8a'), 0, 3.5, 11);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.6), new THREE.MeshBasicMaterial({ map: signTexture('RODA RICO', { bg: '#2f6a8a', fg: '#ffffff', w: 640, h: 128, size: 76 }) }));
  sign.position.set(0, 4.8, 14.6);
  g.add(sign);
  placeAt(ctx, g, s, 118);
  g.rotation.y += Math.PI + 0.9; // de viés para a ciclovia
  return g;
}
function placeCabins(t) {
  if (!WHEEL.cabins) return;
  const I4 = new THREE.Matrix4(), V = new THREE.Vector3();
  const rot = t * ((Math.PI * 2) / 1200); // uma volta a cada 20 min
  if (WHEEL.rim) WHEEL.rim.rotation.z = rot;
  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * Math.PI * 2 + rot;
    V.set(Math.cos(a) * WHEEL.R, Math.sin(a) * WHEEL.R - 2.6, 0);
    WHEEL.cabins[0].setMatrixAt(i, I4.makeTranslation(V.x, V.y, V.z));
    WHEEL.cabins[1].setMatrixAt(i, I4.makeTranslation(V.x, V.y + 2.4, V.z));
  }
  WHEEL.cabins[0].instanceMatrix.needsUpdate = WHEEL.cabins[1].instanceMatrix.needsUpdate = true;
}

// Estação da linha 9: plataforma, cobertura, letreiro e a passarela que cruza a Marginal
function estacao(ctx, s, nome) {
  const g = new THREE.Group();
  const white = mat('#ecebe6'), dark = mat('#3b4a52');
  g.add(pronto(estacaoVL()));
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.1), new THREE.MeshBasicMaterial({ map: signTexture(nome, { bg: '#1f3f6a', fg: '#ffffff', w: 768, h: 112, size: 56 }), side: THREE.DoubleSide }));
  sign.position.set(2.5, 3.7, 0);
  sign.rotation.y = Math.PI / 2;
  g.add(sign);
  // passarela: torre de escada na plataforma, vão sobre a Marginal e rampa no parque
  bx(g, 4, 8, 5, white, -1, 0, 20);
  const span = new THREE.Group();
  bx(span, 36, 0.8, 3.4, white, 0, 0, 0);
  bx(span, 36, 1.2, 0.15, mat('#9fb4bc'), 0, 0.8, 1.6);
  bx(span, 36, 1.2, 0.15, mat('#9fb4bc'), 0, 0.8, -1.6);
  span.position.set(-20.5, 7.2, 20);
  g.add(span);
  for (const x of [-12, -27]) bx(g, 1, 7.2, 1, white, x, 0, 20);
  bx(g, 5, 8, 5, white, -39, 0, 20);
  placeAt(ctx, g, s, 12.6).rotation.y += Math.PI;
}

// Ponte Estaiada: mastro em X de 138 m, duas pistas que se cruzam dentro dele, uma mais alta que a
// outra, e os cabos amarelos em leque. O mastro fica na beira do rio, com a ciclovia passando ao lado.
function estaiada(ctx, s) {
  const g = new THREE.Group();
  const white = lambert('#f3f1ea', { emissive: '#3a3a36', emissiveIntensity: 0.15 });
  const H = 138, base = 21, topo = 17, legs = [];
  for (const e of [-1, 1]) {
    const dz = -e * (base + topo), len = Math.hypot(H, dz);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(6, len, 5), white);
    leg.position.set(-e * 1.6, H / 2, e * base + dz / 2);
    leg.rotation.x = Math.atan2(dz, H);
    g.add(leg);
    legs.push((y) => new THREE.Vector3(-e * 1.6, y, e * base + (dz * y) / H));
  }
  bx(g, 9, 5, 34, white, 0, 60, 0); // travessa no cruzamento
  for (const e of [-1, 1]) bx(g, 10, 1.4, 9, mat('#c9c3b6'), 0, 0, e * base);
  const cabo = new THREE.LineBasicMaterial({ color: '#f2c84b' });
  for (const side of [-1, 1]) {
    const y = side > 0 ? 12.5 : 22;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-165, y - 2, side * 84), new THREE.Vector3(-70, y, side * 32), new THREE.Vector3(0, y, side * 2),
      new THREE.Vector3(70, y, side * -32), new THREE.Vector3(165, y - 2, side * -84),
    ]);
    const n = 36, deck = [], borda = [];
    for (let i = 0; i < n; i++) {
      const p = curve.getPoint((i + 0.5) / n), t = curve.getTangent((i + 0.5) / n), len = curve.getLength() / n + 0.5;
      for (const [list, w, h, dy, off] of [[deck, 11, 1.5, 0, 0], [borda, 0.4, 1, 1.5, 5.3], [borda, 0.4, 1, 1.5, -5.3]]) {
        list.push(new THREE.Matrix4().makeRotationY(Math.atan2(t.x, t.z)).setPosition(p.x + Math.cos(Math.atan2(t.x, t.z)) * off, p.y + dy, p.z - Math.sin(Math.atan2(t.x, t.z)) * off).scale(new THREE.Vector3(w, h, len)));
      }
    }
    for (const [list, c] of [[deck, '#cfcac0'], [borda, '#e8e4da']]) {
      const m = new THREE.InstancedMesh(geo.box(), mat(c), list.length);
      list.forEach((x, i) => m.setMatrixAt(i, x));
      g.add(m);
    }
    const pts = [];
    for (let i = 0; i < 18; i++) for (const e of [-1, 1]) {
      const p = curve.getPoint(0.5 + e * (0.07 + (i / 17) * 0.4));
      pts.push(legs[e > 0 ? 0 : 1](84 + i * 2.9), p.setY(p.y + 1.6));
    }
    g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), cabo));
  }
  placeAt(ctx, g, s, -9);
}

// Trem da linha 9 passando de vez em quando nos trilhos ao lado
function trains() {
  return {
    every: 900, offset: [9.5, 9.5], sides: [1], skip: (s) => PARADAS.some((x) => s > x - 60 && s < x + 150), salt: 97, jitter: 0.3,
    parts: [
      { geo: geo.box(), mat: lambert('#d8dcde'), cap: 40 },
      { geo: geo.box(), mat: lambert('#3e6fa8'), cap: 40 },
      { geo: geo.box(), mat: lambert('#2b3a44', { emissive: '#0d1a22', emissiveIntensity: 0.4 }), cap: 40 },
    ],
    place(r, add) {
      for (let i = 0; i < 4; i++) {
        const z = -i * 21;
        add(0, 0, 0.6, z, 3, 3.4, 20);
        add(1, 0, 1.0, z, 3.05, 0.5, 20.05);
        add(2, 0, 2.2, z, 3.1, 0.9, 18);
      }
    },
  };
}

// Ponte Cidade Universitária (aproximada): duas pistas paralelas sobre vigas de concreto de altura
// variável (mais altas nos pilares), pilares-parede, barreiras e postes, e a estação Cidade Universitária
// da linha 9 logo ao lado, com cobertura curva e passarela até a ponte. Diferente das pontes comuns.
// Fica mais alta que as outras porque a passarela da ciclovia chega ao rio bem ao lado dela.
function ponteUSP(ctx, s) {
  const g = new THREE.Group(), alta = new THREE.Group(); // alta: a ponte; g: a estação
  const conc = mat('#cdc7ba'), concD = mat('#b3ac9e'), barrier = mat('#e6e1d6');
  const TOP = 10.6, PIERS = [-42, 4, 46, 88], X0 = -58, X1 = 100;
  // vigas: perfil em mísula, extrudado ao longo da largura de cada pista
  const prof = new THREE.Shape();
  const depth = (x) => {
    let d = 1.3;
    for (const p of PIERS) d = Math.max(d, 4.2 - Math.abs(x - p) * 0.13);
    return d;
  };
  prof.moveTo(X0, TOP);
  prof.lineTo(X1, TOP);
  for (let x = X1; x >= X0; x -= 2) prof.lineTo(x, TOP - depth(x));
  prof.closePath();
  const girder = new THREE.ExtrudeGeometry(prof, { depth: 7.4, bevelEnabled: false });
  for (const z of [-8.6, 1.2]) {
    const m = new THREE.Mesh(girder, conc);
    m.position.z = z;
    alta.add(m);
    // laje um pouco mais larga, barreiras e faixa de asfalto
    bx(alta, X1 - X0, 0.45, 9, conc, (X0 + X1) / 2, TOP, z + 3.7);
    bx(alta, X1 - X0, 0.06, 7.6, mat('#4f5052'), (X0 + X1) / 2, TOP + 0.45, z + 3.7);
    for (const e of [-4.3, 4.3]) bx(alta, X1 - X0, 1, 0.45, barrier, (X0 + X1) / 2, TOP + 0.45, z + 3.7 + e);
  }
  // pilares-parede sob as duas pistas
  for (const x of PIERS) {
    bx(alta, 2.4, TOP - 4.2, 17, concD, x, 0, 0);
    bx(alta, 3.4, 0.8, 18, conc, x, TOP - 4.6, 0);
  }
  // postes de luz no canteiro central
  for (let x = X0 + 8; x < X1; x += 18) {
    bx(alta, 0.2, 8, 0.2, mat('#5a5f60'), x, TOP + 0.45, 0);
    bx(alta, 0.15, 0.15, 3.6, mat('#5a5f60'), x, TOP + 8.3, 0);
    for (const dz of [-1.8, 1.8]) bx(alta, 0.5, 0.25, 0.8, mat('#fff2d0', { emissive: '#ffe2a0', emissiveIntensity: 0.4 }), x, TOP + 8.1, dz);
  }
  // carros parados no trânsito
  const carCols = ['#c8402e', '#e8e8e8', '#2f4a6a', '#3a3a3a', '#d8b04a'];
  for (let i = 0; i < 10; i++) {
    const z = (i % 2 ? -4.9 : 4.9) + (i % 4 < 2 ? -1.6 : 1.6);
    bx(alta, 4.2, 1.4, 1.8, mat(carCols[i % 5]), X0 + 12 + i * 14, TOP + 0.5, z);
  }
  alta.scale.y = 1.35;
  // rampa de terra e muro ligando a ponte à avenida, do lado da cidade
  const r = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, 14.9), new THREE.Vector2(-112, 0)]);
  const ramp = new THREE.Mesh(new THREE.ExtrudeGeometry(r, { depth: 19, bevelEnabled: false }).translate(X0, 0, -9), concD);
  const asf = new THREE.Mesh(new THREE.PlaneGeometry(113, 17).rotateX(-Math.PI / 2), mat('#4f5052'));
  asf.rotation.z = Math.atan2(14.9, 112);
  asf.position.set(X0 - 56, 7.55, 0.4);
  g.add(alta, ramp, asf);
  // estação Cidade Universitária: plataforma sobre os trilhos (lado da cidade), cobertura curva metálica
  const SX = -9.4, SZ0 = 46, SL = 78;
  bx(g, 3.2, 1, SL, mat('#cfc8b8'), SX, 0, SZ0 + SL / 2);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, SL, 24, 1, true, -0.55, 1.1), mat('#c9d2d6', { side: THREE.DoubleSide }));
  roof.rotation.x = -Math.PI / 2;
  roof.position.set(SX, -0.6, SZ0 + SL / 2);
  g.add(roof);
  for (let i = 0; i <= 7; i++) for (const dx of [-3.6, 3.6]) bx(g, 0.25, 7.6, 0.25, mat('#6a7478'), SX + dx, 0, SZ0 + i * (SL / 7));
  // passarela coberta da estação até a ponte
  bx(g, 3, 0.4, 15, conc, SX, 5.2, 39);
  bx(g, 3, 3.2, 15, glassMat('#8fb0bc', { cellW: 1.2, cellH: 3.6, w: 15, h: 3.2 }), SX, 5.6, 39);
  bx(g, 3, 7.5, 3, mat('#d8d2c4'), SX, 0, SZ0 + 1.5); // torre de escada
  placeAt(ctx, g, s, 0).rotation.y += Math.PI;
}

// Torres da Berrini (aproximadas, do lado da cidade): torres de vidro diferentes entre si, como na
// paisagem real da Marginal: o Centro Empresarial Nações Unidas (torre norte alta de vidro verde e
// duas mais baixas) e uma torre de coroa recortada.
function torres(ctx, s) {
  const tower = (geo, m, sOff, lat, rot = 0) => {
    const t = new THREE.Mesh(geo, m);
    placeAt(ctx, t, s + sOff, lat).rotation.y += rot;
    return t;
  };
  const glass = (tint, w, h, mul = '#dfe7ea', cellW = 1.5) => glassMat(tint, { cellW, cellH: 3.8, w, h, mullion: mul });
  // salas acesas nos dois lados que se veem da ciclovia
  const acesas = (w, h, d, sOff, lat, rot = 0) => {
    const M = new THREE.Matrix4(), list = [], r = mulberry32(Math.round(h * 7 + sOff));
    for (let y = 7; y < h - 8; y += 3.8) for (const [n, face] of [[d, 0], [w, 1], [w, 2]]) for (let z = -n / 2 + 2.5; z < n / 2 - 2; z += 3) if (r() < 0.2) {
      if (face === 0) list.push(M.clone().makeScale(0.12, 1.7, 2.4).setPosition(-w / 2, y, z));
      else list.push(M.clone().makeScale(2.4, 1.7, 0.12).setPosition(z, y, (face === 1 ? 1 : -1) * d / 2));
    }
    const m = new THREE.InstancedMesh(geo.box(), new THREE.MeshBasicMaterial({ color: '#ffd98a' }), list.length);
    list.forEach((x, i) => m.setMatrixAt(i, x));
    placeAt(ctx, m, s + sOff, lat).rotation.y += rot;
  };
  return { tower, glass, acesas };
}
function berrini(ctx, s) {
  const { tower, glass, acesas } = torres(ctx, s);
  // CENU: torre norte de planta triangular, verde, 158 m, com coroa de vidro
  const tri = new THREE.Shape();
  tri.moveTo(-20, -14); tri.lineTo(20, -14); tri.lineTo(4, 18); tri.lineTo(-4, 18); tri.closePath();
  const triGeo = new THREE.ExtrudeGeometry(tri, { depth: 158, bevelEnabled: false }).rotateX(-Math.PI / 2);
  tower(triGeo, glass('#4f8a7a', 1, 1, '#cfe0d8'), -62, 128); // extrusão tem UV em metros
  const crown = new THREE.ExtrudeGeometry(tri, { depth: 10, bevelEnabled: false }).rotateX(-Math.PI / 2).scale(0.8, 1, 0.8).translate(0, 158, 0);
  tower(crown, mat('#9fc8bc', { transparent: true, opacity: 0.6 }), -62, 128);
  for (const [o, l, h] of [[-14, 150, 112], [32, 122, 96]]) {
    tower(new THREE.BoxGeometry(32, h, 26).translate(0, h / 2, 0), glass('#5f9488', 32, h, '#cfe0d8'), o, l);
    tower(new THREE.BoxGeometry(20, 6, 16).translate(0, h + 3, 0), mat('#dfe5e2'), o, l);
    acesas(32, h, 26, o, l);
  }
  // torre de coroa recortada com heliponto
  tower(new THREE.BoxGeometry(30, 130, 30).translate(0, 65, 0), glass('#7d97a8', 30, 130, '#e8eef0', 2), 98, 150, 0.4);
  tower(new THREE.BoxGeometry(22, 8, 22).translate(0, 134, 0), glass('#a8c0cc', 22, 8), 98, 150, 0.4);
  tower(new THREE.CylinderGeometry(9, 9, 0.6, 20).translate(0, 138.3, 0), mat('#d8d8d0'), 98, 150);
  acesas(30, 130, 30, 98, 150, 0.4);
  // embasamento de pedra clara
  tower(new THREE.BoxGeometry(60, 6, 40).translate(0, 3, 0), mat('#d9d3c6'), -62, 128);
}

// Rochaverá: quatro torres de vidro azul com o topo cortado em diagonal, ao lado da estação Morumbi
function rochavera(ctx, s) {
  const { tower, glass, acesas } = torres(ctx, s);
  [[-75, 100, 74], [-25, 128, 66], [25, 102, 74], [75, 130, 60]].forEach(([o, l, h], i) => {
    tower(slantBox(28, h, 24, 14), glass('#5a7f9e', 28, h, '#e6edf2'), o, l, i % 2 ? Math.PI : 0);
    acesas(28, h - 14, 24, o, l);
  });
  for (const o of [-50, 50]) tower(new THREE.BoxGeometry(34, 5, 78).translate(0, 3, 0), mat('#d9d3c6'), o, 114);
}

