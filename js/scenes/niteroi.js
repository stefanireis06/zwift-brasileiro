import * as THREE from '../../vendor/three.min.js';
import { textTex } from '../pixel.js';
import { buildCorridor, lambert } from './corridor.js';
import { buildings, trees, palms, lamps, people, umbrellas, verge, shrubs, placeAt, box, mound, cristo } from './props.js';

// Niterói ao pôr do sol, pela rota do Strava da Stefani: de Icaraí, pela Estrada Fróes, São Francisco
// e Charitas, pelo túnel Charitas–Cafubá e pela avenida de Piratininga até o Tibau (≈9,9 km) e volta.
// Eixo tirado do GPX (x = leste, z = sul, em metros a partir do começo da rota).
// Fim de tarde de verão: sol baixo a oeste, atrás do Rio, céu laranja e lilás.
// A baía fica à direita na ida (Icaraí a Charitas); a Lagoa de Piratininga, à direita no fim.
const AXIS = [[0, 0], [76, 48], [147, 102], [213, 164], [276, 228], [339, 292], [401, 357], [462, 423], [521, 491], [573, 564], [617, 642], [654, 724], [685, 808], [701, 893], [689, 976], [643, 1042], [578, 1093], [541, 1149], [571, 1201], [646, 1220], [730, 1226], [808, 1230], [882, 1212], [960, 1184], [1043, 1165], [1126, 1148], [1206, 1117], [1287, 1088], [1372, 1078], [1459, 1063], [1544, 1040], [1631, 1024], [1716, 1027], [1799, 1052], [1884, 1078], [1964, 1106], [2029, 1157], [2085, 1220], [2141, 1281], [2183, 1354], [2206, 1439], [2221, 1528], [2235, 1617], [2248, 1706], [2248, 1793], [2220, 1873], [2186, 1952], [2185, 2032], [2205, 2112], [2211, 2197], [2197, 2286], [2171, 2371], [2138, 2453], [2108, 2536], [2083, 2621], [2050, 2704], [2005, 2781], [1953, 2854], [1916, 2932], [1901, 3015], [1909, 3093], [1949, 3154], [2019, 3200], [2101, 3237], [2184, 3271], [2267, 3306], [2350, 3341], [2433, 3376], [2516, 3410], [2599, 3445], [2682, 3480], [2766, 3512], [2852, 3537], [2940, 3557], [3029, 3571], [3118, 3579], [3208, 3585], [3298, 3591], [3387, 3600], [3474, 3614], [3557, 3628], [3641, 3634], [3712, 3653], [3757, 3712], [3794, 3792], [3842, 3859], [3911, 3889], [3992, 3878], [4065, 3833], [4127, 3769], [4188, 3705], [4258, 3675], [4333, 3691], [4404, 3731], [4469, 3782], [4534, 3841], [4600, 3897], [4671, 3939], [4750, 3971], [4830, 4008], [4911, 4032], [4994, 4047], [5067, 4087], [5132, 4148], [5197, 4209], [5270, 4261], [5339, 4314], [5393, 4383], [5437, 4461], [5484, 4538], [5531, 4614], [5573, 4693], [5612, 4773], [5658, 4851], [5702, 4928], [5737, 5010]];
const ONE = 9880;

export const NITEROI = {
  id: 'niteroi',
  name: 'Niterói ao pôr do sol',
  mode: 'bike',
  lapKm: 19.8,
  goalKm: 20,
  short: 'idas e voltas',
  meta: 'sua rota do Strava, Icaraí ao Tibau',
  shape: AXIS,
  closedShape: false,
  build: (scene) => buildCorridor(scene, spec()),
};

// trechos (metros no eixo)
const ICARAI = [0, 1230], FROES = [1230, 2620], SAOF = [2620, 3300], CHARITAS = [3300, 3930];
const TUNNEL = [3960, 5150], CAFUBA = [5150, 7350], PIRA = [7350, ONE];
const COAST = [0, 3930];
const inR = (s, [a, b]) => s >= a && s < b;
const beach = (s) => inR(s, ICARAI) || inR(s, SAOF) || inR(s, CHARITAS);

// Sol de fim de tarde a oeste-sudoeste, bem baixo, por trás do Pão de Açúcar e do Cristo
const SUN = [-0.86, 0.12, 0.48];
const SEA = { color: '#45579a', emissive: '#b8644a', emissiveI: 0.3, y: -0.22, step: 20, grain: false };

function spec() {
  const tall = ['#efe2cf', '#e6d6c4', '#f1e9dc', '#dcd3c8', '#ead7bf', '#d9d0c6', '#f3dfc9'];
  const low = ['#f2dcc2', '#e9c9a7', '#f4e6d0', '#d9c2b0', '#efd4c4', '#cfd6c9', '#f1d6a8'];
  return {
    seed: 131,
    oneWay: ONE,
    points: AXIS,
    lane: 1.2,
    // céu laranja embaixo, lilás em cima; luz quente e baixa; sombras compridas e lilases
    palette: { sky: '#6c74b8', horizon: '#ffa266', fog: '#f0a582', ground: '#7d8c58', sun: '#ffb06a', hemiSky: '#e0b2d4', hemiGround: '#7a5f62' },
    sunPos: SUN.map((v) => v * 400),
    sunGlow: 1,
    sunI: 2.3,
    hemi: 1.25,
    fogNear: 380, fogFar: 3200, ahead: 900,
    groundY: -0.3,
    bands: [
      // ciclovia vermelha no meio
      { from: -2.2, to: 2.2, color: '#b8483a', y: 0.025 },
      // lado esquerdo: canteiro, avenida e calçada dos prédios (fora do túnel)
      { s: [0, TUNNEL[0]], from: 2.2, to: 5, color: '#cfc7b4', y: 0.02 },
      { s: [0, TUNNEL[0]], from: 5, to: 20, color: '#55545a', y: 0.01 },
      { s: [0, TUNNEL[0]], from: 20, to: 27, color: '#d6cbb6', y: 0.03 },
      { s: [TUNNEL[1], ONE], from: 2.2, to: 5, color: '#cfc7b4', y: 0.02 },
      { s: [TUNNEL[1], ONE], from: 5, to: 18, color: '#55545a', y: 0.01 },
      { s: [TUNNEL[1], ONE], from: 18, to: 24, color: '#d6cbb6', y: 0.03 },
      // praias: calçadão de pedra portuguesa clara, areia, espuma; a baía é a água de fundo
      { s: ICARAI, from: -2.2, to: -9, color: '#e8ddc8', y: 0.02 },
      { s: ICARAI, from: -9, to: -40, color: '#ecd3a8', y: -0.05, step: 16 },
      { s: ICARAI, from: -39, to: -43, color: '#f6e8de', y: -0.16, step: 16 },
      { s: SAOF, from: -2.2, to: -8, color: '#e8ddc8', y: 0.02 },
      { s: SAOF, from: -8, to: -40, color: '#ecd3a8', y: -0.05, step: 16 },
      { s: SAOF, from: -39, to: -43, color: '#f6e8de', y: -0.16, step: 16 },
      { s: CHARITAS, from: -2.2, to: -8, color: '#e8ddc8', y: 0.02 },
      { s: CHARITAS, from: -8, to: -34, color: '#ecd3a8', y: -0.05, step: 16 },
      { s: CHARITAS, from: -33, to: -37, color: '#f6e8de', y: -0.16, step: 16 },
      // a baía junto à costa (o resto da baía é um polígono, ver water())
      { s: ICARAI, from: -42, to: -900, ...SEA },
      { s: FROES, from: -27, to: -900, ...SEA },
      { s: SAOF, from: -42, to: -900, ...SEA },
      { s: CHARITAS, from: -36, to: -700, ...SEA },
      // Estrada Fróes: costão de pedra e mato entre a pista e a baía
      { s: FROES, from: -2.2, to: -6, color: '#cfc7b4', y: 0.02 },
      { s: FROES, from: -6, to: -16, color: '#6f7d4c', y: 0.0, yTo: -1.5, step: 12 },
      { s: FROES, from: -16, to: -28, color: '#8a7a76', y: -1.5, yTo: -0.3, step: 12 },
      // depois do túnel: dos dois lados é bairro; no fim, brejo e a lagoa à direita
      { s: [TUNNEL[1], ONE], from: -2.2, to: -5, color: '#cfc7b4', y: 0.02 },
      { s: [TUNNEL[1], PIRA[0]], from: -5, to: -16, color: '#55545a', y: 0.01 },
      { s: [TUNNEL[1], PIRA[0]], from: -16, to: -22, color: '#d6cbb6', y: 0.03 },
      { s: PIRA, from: -5, to: -60, color: '#7d8f52', y: 0.0, step: 16 },
      { s: PIRA, from: -60, to: -110, color: '#6a7d4a', y: 0.0, step: 16 },
    ],
    props: [
      // Icaraí: paredão de prédios altos na frente da praia, coqueiros no calçadão, barracas e gente na areia
      buildings({ every: 24, offset: [34, 40], h: [30, 60], w: [18, 26], d: [16, 22], sides: [1], colors: tall, styles: ['balcony', 'grid'], clearance: 24, skip: (s) => !inR(s, ICARAI) }),
      buildings({ every: 30, offset: [70, 110], h: [24, 50], sides: [1], salt: 9, colors: tall, styles: ['balcony', 'band'], clearance: 30, skip: (s) => !inR(s, ICARAI) && !inR(s, CHARITAS) }),
      palms({ every: 16, offset: [6, 8], sides: [-1], prob: 0.85, skip: (s) => !beach(s) }),
      umbrellas({ every: 12, offset: [14, 34], prob: 0.35, skip: (s) => !inR(s, ICARAI) }),
      people({ every: 26, offset: [12, 34], prob: 0.5, sides: [-1], skip: (s) => !beach(s) }),
      // São Francisco e Charitas: casas e prédios baixos, morros com mata atrás
      buildings({ every: 20, offset: [30, 36], h: [8, 20], w: [12, 18], d: [12, 16], sides: [1], salt: 15, colors: low, styles: ['balcony', 'grid'], clearance: 22, skip: (s) => !inR(s, SAOF) && !inR(s, CHARITAS) }),
      // Estrada Fróes: mata dos dois lados do morro, sem prédio
      trees({ every: 9, offset: [8, 60], sides: [1], prob: 0.8, salt: 21, skip: (s) => !inR(s, FROES), colors: ['#3f6a3a', '#4f7a40', '#5f8a48', '#6f8f4a', '#2f5a34'] }),
      trees({ every: 14, offset: [5, 14], sides: [-1], prob: 0.5, salt: 22, skip: (s) => !inR(s, FROES), colors: ['#4f7a40', '#5f8a48', '#6f8f4a'] }),
      // depois do túnel: Cafubá e Piratininga, casas baixas, árvores de rua e coqueiros
      buildings({ every: 18, offset: [28, 34], h: [6, 14], w: [10, 16], d: [10, 14], sides: [1, -1], salt: 33, colors: low, styles: ['grid', 'balcony'], clearance: 20, skip: (s) => !inR(s, CAFUBA) }),
      buildings({ every: 18, offset: [28, 34], h: [6, 12], w: [10, 16], d: [10, 14], sides: [1], salt: 35, colors: low, styles: ['grid', 'balcony'], clearance: 20, skip: (s) => !inR(s, PIRA) }),
      trees({ every: 16, offset: [6, 9], sides: [1, -1], prob: 0.7, salt: 27, skip: (s) => s < TUNNEL[1], colors: ['#4f7a40', '#5f8a48', '#6f8f4a', '#e88fb4'] }),
      palms({ every: 22, offset: [20, 90], sides: [-1], prob: 0.7, salt: 29, height: [8, 12], skip: (s) => !inR(s, PIRA) }),
      verge({ every: 3, offset: [3, 5], sides: [-1], prob: 0.6, salt: 31, cap: 500, skip: (s) => !inR(s, PIRA) && !inR(s, FROES) }),
      shrubs({ every: 6, offset: [3.2, 4.4], sides: [1], prob: 0.5, salt: 37, colors: ['#e05a8a', '#f2c84b', '#d9768a'] }),
      lamps({ every: 40, offset: [2.9, 2.9], sides: [1, -1], height: 5, skip: (s) => inR(s, TUNNEL) }),
    ],
    landmarks: [
      { name: 'Praia de Icaraí', s: 80, build: () => {} },
      { name: 'Pedra de Itapuca', s: 170, build: (ctx, s) => placeAt(ctx, itapuca(), s, -52, -0.2) },
      { name: 'MAC Niterói', s: 250, build: (ctx) => {
        // Museu de Arte Contemporânea (Niemeyer, 1996): o disco sobre o espelho d'água, no Mirante da Boa Viagem
        const g = mac();
        g.position.set(-973, 0, 414);
        g.rotation.y = 0.6;
        ctx.group.add(g);
      } },
      { name: 'Estrada Fróes', s: 1400, build: () => {} },
      { name: 'Praia de São Francisco', s: 2720, build: (ctx, s) => {
        for (let i = 0; i < 10; i++) {
          const b = boat(i);
          placeAt(ctx, b, s - 60 + i * 55, -70 - (i % 3) * 22, -0.2);
          b.rotation.y += 0.4 + (i % 4) * 0.3;
        }
      } },
      { name: 'Igreja de São Francisco Xavier', s: 3060, build: (ctx, s) => placeAt(ctx, igrejaSF(), s, -30) },
      { name: 'Praia de Charitas', s: 3380, build: () => {} },
      { name: 'Estação Hidroviária de Charitas', s: 3790, build: (ctx, s) => placeAt(ctx, charitas(), s, -80) },
      { name: 'Túnel Charitas–Cafubá', s: TUNNEL[0], build: (ctx) => tunnel(ctx) },
      { name: 'Cafubá', s: 5350, build: () => {} },
      { name: 'Lagoa de Piratininga', s: 7500, build: () => {} },
      { name: 'Tibau', s: 9800, both: false, build: (ctx, s) => {
        // placa do bairro no retorno
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.4), new THREE.MeshBasicMaterial({ map: signTexture('TIBAU', '#1f4f6a'), side: THREE.DoubleSide }));
        sign.position.y = 3.2;
        const g = new THREE.Group();
        g.add(box(0.2, 3, 0.2, lambert('#8d938d'), -2.6), box(0.2, 3, 0.2, lambert('#8d938d'), 2.6), sign);
        placeAt(ctx, g, s, -6);
      } },
    ],
    decor(ctx) {
      water(ctx);
      hills(ctx);
      ctx.far = farScenery(ctx);
      ctx.paragliders = paragliders(ctx);
    },
    update(t, ctx, s) {
      updateFar(ctx, s);
      updateParagliders(ctx, t);
    },
  };
}

// ---------- Água: a baía (oeste) e o mar e a lagoa ao sul ----------
function water(ctx) {
  const { axis } = ctx;
  // reflexo do céu do fim de tarde: lilás com brilho laranja
  const mat = lambert('#45579a', { emissive: '#b8644a', emissiveIntensity: 0.3 });
  // perto da costa: faixas de água a partir da areia (seguem a rota, sem buraco nas curvas)
  // a baía mais longe, para o oeste e o sul, até o Rio; ao norte, até a ponte
  const bay = [[-1300, -9000], [-1300, 300], [-500, 760], [300, 1420], [1300, 1520], [1750, 2250], [-1500, 6200], [-16000, 6200], [-16000, -9000]];
  ctx.group.add(flatPoly(bay, mat, -0.24));
  // mar aberto ao sul de Piratininga
  ctx.group.add(flatPoly([[-1500, 6200], [900, 5900], [9000, 5900], [9000, 12000], [-1500, 12000]], mat, -0.25));
  // Lagoa de Piratininga (elipse), com margem de brejo
  const lag = [];
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    lag.push([3600 + Math.cos(a) * 1450, 5080 + Math.sin(a) * 520 * (1 + 0.15 * Math.sin(a * 3))]);
  }
  ctx.group.add(flatPoly(lag, lambert('#4d5f9e', { emissive: '#b8644a', emissiveIntensity: 0.3 }), 0.06));
}
function flatPoly(pts, mat, y) {
  const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ShapeGeometry(sh, 8);
  g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, mat);
  m.position.y = y;
  return m;
}

// ---------- Morros de Niterói: Cavalão, Viração (o túnel passa por baixo) e os de Piratininga ----------
function hills(ctx) {
  const greens = ['#5b7046', '#4f6a42', '#62764a', '#56704a'];
  const list = [
    [1100, 680, 250, 110, 1.3], // Morro do Cavalão, entre Icaraí e São Francisco
    [1650, 600, 260, 90, 1],
    [2900, 1500, 380, 150, 1.1],
    [3000, 2380, 520, 250, 1.2], // Viração / Parque da Cidade, sobre o túnel (lado leste)
    [1500, 2450, 360, 170, 1.1], // lado oeste do túnel
    [2600, 2950, 300, 120, 1],
    [1200, 3900, 420, 160, 1], // morros ao sul do Cafubá
    [3300, 2950, 420, 180, 1.2],
    [5200, 3300, 500, 210, 1.1],
    [6600, 4300, 520, 240, 1], // Morro do Tibau / Serra da Tiririca ao fundo
    [6400, 5600, 300, 140, 1],
  ];
  list.forEach(([x, z, r, h, sq], i) => {
    const m = mound(r, h, greens[i % greens.length], 2, sq);
    m.position.set(x, -2, z);
    ctx.group.add(m);
  });
  // tampa do túnel: uma crista de mata por cima do tubo, que desce para os lados
  const { axis } = ctx;
  const n = 60, LATS = [-150, -110, -70, -35, -12, 0, 12, 35, 70, 110, 150], p = new THREE.Vector3();
  const pos = [], idx = [], m = LATS.length;
  for (let i = 0; i <= n; i++) {
    const s = TUNNEL[0] + 6 + (i / n) * (TUNNEL[1] - TUNNEL[0] - 12);
    const top = 12 + 70 * Math.sin((i / n) * Math.PI);
    for (const lat of LATS) {
      axis.at(s, lat, p);
      pos.push(p.x, top * (1 - (lat / 150) ** 2), p.z);
    }
    if (i < n) for (let k = 0; k < m - 1; k++) {
      const a = i * m + k, b = a + m;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  ctx.group.add(new THREE.Mesh(g, lambert('#4f6a42', { side: THREE.DoubleSide })));
}

// ---------- Túnel Charitas–Cafubá (2017): tubo com teto em arco, luminárias e portais de concreto ----------
function tunnel(ctx) {
  const { axis } = ctx;
  const W = 7.5, H = 5.2, ARCH = 3.4;
  const prof = [];
  prof.push([-W, -0.2], [-W, H]);
  for (let k = 1; k < 8; k++) {
    const a = Math.PI - (k / 8) * Math.PI;
    prof.push([Math.cos(a) * W, H + Math.sin(a) * ARCH]);
  }
  prof.push([W, H], [W, -0.2]);
  const n = Math.ceil((TUNNEL[1] - TUNNEL[0]) / 8);
  const pos = [], col = [], idx = [];
  const p = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const s = TUNNEL[0] + (i / n) * (TUNNEL[1] - TUNNEL[0]);
    for (const [lat, y] of prof) {
      axis.at(s, lat, p);
      pos.push(p.x, y, p.z);
      // faixa clara de azulejo embaixo, concreto escuro em cima
      const c = y < 2.2 ? [0.78, 0.74, 0.68] : [0.36, 0.33, 0.36];
      col.push(...c);
    }
  }
  const m = prof.length;
  for (let i = 0; i < n; i++) for (let k = 0; k < m - 1; k++) {
    const a = i * m + k, b = a + m;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const tube = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: '#3a2614', emissiveIntensity: 0.5 }));
  ctx.group.add(tube);
  // luminárias amarelas no teto, dos dois lados
  const count = Math.floor((TUNNEL[1] - TUNNEL[0]) / 14) * 2;
  const lamp = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.18, 2.2), new THREE.MeshBasicMaterial({ color: '#ffd59a' }), count);
  const I4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
  let k = 0;
  for (let s = TUNNEL[0] + 7; s < TUNNEL[1] - 7 && k < count; s += 14) {
    for (const lat of [-3.2, 3.2]) {
      axis.at(s, lat, p);
      p.y = H + ARCH * 0.85;
      Q.setFromAxisAngle(up, axis.heading(s));
      lamp.setMatrixAt(k++, I4.compose(p, Q, S));
    }
  }
  lamp.count = k;
  ctx.group.add(lamp);
  // portais: moldura de concreto com o nome
  for (const [s, flip] of [[TUNNEL[0], 0], [TUNNEL[1], Math.PI]]) {
    const pg = new THREE.Group();
    const conc = lambert('#d8d0c2');
    pg.add(box(2, H + ARCH + 3, 2.4, conc, -W - 1, 0), box(2, H + ARCH + 3, 2.4, conc, W + 1, 0), box(2 * W + 4, 2.4, 2.4, conc, 0, H + ARCH + 0.6));
    pg.add(box(40, 26, 2, lambert('#566a44'), -W - 21, 0), box(40, 26, 2, lambert('#566a44'), W + 21, 0), box(2 * W + 4, 18, 2, lambert('#566a44'), 0, H + ARCH + 3));
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.2), new THREE.MeshBasicMaterial({ map: signTexture('TÚNEL CHARITAS–CAFUBÁ', '#2a3440') }));
    sign.position.set(0, H + ARCH + 1.8, 1.25);
    pg.add(sign);
    placeAt(ctx, pg, s, 0);
    pg.rotation.y += flip;
  }
}

// ---------- Marcos ----------
function signTexture(text, bg) {
  const cv = document.createElement('canvas');
  cv.width = 768;
  cv.height = 112;
  const c = cv.getContext('2d');
  c.fillStyle = bg;
  c.fillRect(0, 0, 768, 112);
  c.strokeStyle = 'rgba(255,255,255,0.6)';
  c.lineWidth = 5;
  c.strokeRect(8, 8, 752, 96);
  c.fillStyle = '#ffffff';
  c.font = 'bold 60px Geist, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, 384, 60, 720);
  const t = textTex(new THREE.CanvasTexture(cv));
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// MAC: copa em disco que se abre para cima, sobre um cilindro, no meio de um espelho d'água, e a rampa vermelha
function mac() {
  const g = new THREE.Group();
  const white = lambert('#f4f1ea', { fog: false }), glass = lambert('#3a3a4a', { emissive: '#ffb070', emissiveIntensity: 0.35, fog: false });
  const rock = mound(70, 22, '#6a6250', 2, 0.8);
  g.add(rock);
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(26, 26, 0.6, 32), lambert('#8a86c0', { emissive: '#e08a5a', emissiveIntensity: 0.4, fog: false }));
  pool.position.y = 22;
  g.add(pool);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 9, 20), white);
  stem.position.y = 26;
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(25, 9, 9, 32), white);
  cup.position.y = 35;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(25.2, 22, 3, 32, 1, true), glass);
  band.position.y = 37.5;
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(24, 25, 1.4, 32), white);
  roof.position.y = 40;
  g.add(stem, cup, band, roof);
  // rampa vermelha em curva até a entrada
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(60, 22, 10), new THREE.Vector3(45, 26, 30), new THREE.Vector3(20, 30, 32), new THREE.Vector3(8, 34, 18)]);
  const ramp = new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 1.6, 4, false), lambert('#c8322a', { fog: false }));
  ramp.scale.y = 1;
  g.add(ramp);
  return g;
}

function itapuca() {
  // Pedra de Itapuca: rocha arredondada com um arco, na areia de Icaraí
  const g = new THREE.Group();
  const a = mound(9, 10, '#7a6a5e', 1, 0.8);
  const b = mound(6, 8, '#6e6054', 1, 1);
  b.position.set(9, 0, 3);
  const c = mound(5, 5, '#857565', 1, 1);
  c.position.set(-7, 0, -4);
  g.add(a, b, c);
  return g;
}

function igrejaSF() {
  // Igreja de São Francisco Xavier (séc. XVII): capela branca de frontão triangular, torre única com cúpula,
  // portas e janelas com moldura azul, na beira da praia de São Francisco
  const g = new THREE.Group();
  const white = lambert('#f6f2ea'), blue = lambert('#3d6a9a'), roofM = lambert('#b8583c');
  g.add(box(10, 8, 18, white));
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 7.4, 3.6, 4, 1).rotateY(Math.PI / 4), roofM);
  roof.scale.set(1, 1, 1.8);
  roof.position.y = 9.8;
  g.add(roof);
  const front = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-5, 0), new THREE.Vector2(5, 0), new THREE.Vector2(0, 4)])), white);
  front.position.set(0, 8, 9.01);
  g.add(front);
  g.add(box(4.4, 14, 4.4, white, 6.8, 0, 6.8));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.4, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), white);
  dome.position.set(6.8, 14, 6.8);
  g.add(dome);
  const cross = box(0.2, 1.6, 0.2, blue, 6.8, 16.3, 6.8);
  g.add(cross, box(0.9, 0.2, 0.2, blue, 6.8, 17.2, 6.8));
  g.add(box(2.4, 3.6, 0.2, blue, 0, 0, 9.1));
  for (const x of [-3, 3]) g.add(box(1.2, 1.8, 0.2, blue, x, 4.4, 9.1));
  g.rotation.y = Math.PI / 2;
  const wrap = new THREE.Group();
  wrap.add(g);
  return wrap;
}

function charitas() {
  // Estação Hidroviária de Charitas (Niemeyer, 2004): restaurante em disco sobre uma haste,
  // prédio baixo branco, píer comprido e o catamarã atracado
  const g = new THREE.Group();
  const white = lambert('#f4f1ea');
  g.add(box(30, 6, 16, white), box(31, 0.6, 17, white, 0, 6));
  g.add(box(28, 2.6, 0.2, lambert('#40475a', { emissive: '#ffb070', emissiveIntensity: 0.4 }), 0, 2.2, 8.1));
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 9, 14), white);
  stem.position.set(-20, 4.5, -10);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(9, 4, 4, 28), white);
  disc.position.set(-20, 10, -10);
  const win = new THREE.Mesh(new THREE.CylinderGeometry(9.05, 8, 1.4, 28, 1, true), lambert('#40475a', { emissive: '#ffb070', emissiveIntensity: 0.5 }));
  win.position.set(-20, 11, -10);
  g.add(stem, disc, win);
  g.add(box(4, 0.6, 70, lambert('#cfc6b4'), 8, -0.2, -40));
  const cat = new THREE.Group();
  cat.add(box(5, 1.6, 26, lambert('#f4f1ea')), box(4, 2.2, 14, lambert('#2f6a8a'), 0, 1.6, -2));
  cat.position.set(14, -0.2, -58);
  g.add(cat);
  return g;
}

function boat(i) {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.6, 6, 8).rotateX(Math.PI / 2), lambert(['#f4f1ea', '#2b5fa0', '#d9a03a', '#c4513c'][i % 4]));
  hull.scale.y = 0.5;
  hull.position.y = 0.4;
  g.add(hull);
  if (i % 2 === 0) {
    g.add(box(0.14, 8, 0.14, lambert('#d9d6cf'), 0, 0.6, 0.3));
    const sail = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, 7), new THREE.Vector2(2.6, 0.5)])), lambert('#fbf3ea', { side: THREE.DoubleSide }));
    sail.rotation.y = Math.PI / 2;
    sail.position.set(0, 1, 0.3);
    g.add(sail);
  } else g.add(box(1.4, 1, 2, lambert('#f4f1ea'), 0, 0.6, -0.5));
  return g;
}

// ---------- O Rio do outro lado da baía (silhuetas contra o pôr do sol) ----------
// Ficam presas à câmera, mas cada uma no rumo real a partir de onde a ciclista está:
// a distância é encolhida para caber dentro do céu, e o tamanho junto, então o ângulo fica certo.
const FAR = [
  // [nome, x, z, raio, altura, achatamento] em metros reais a partir de Icaraí
  ['pao', -4138, 4950, 170, 396, 0.7],
  ['urca', -4896, 5073, 300, 220, 0.8],
  ['corcovado', -9659, 5317, 700, 710, 0.6],
  ['doisirmaos', -12681, 9443, 380, 530, 0.8],
  ['tijuca', -12500, 3000, 1500, 1020, 0.5],
  ['babilonia', -6500, 6300, 420, 240, 0.8],
];
function farScenery(ctx) {
  const holder = new THREE.Group();
  holder.userData.followCamera = true;
  const inner = new THREE.Group();
  holder.add(inner);
  const dusk = '#6a4f78';
  const items = [];
  FAR.forEach(([name, x, z, r, h, sq], i) => {
    const m = mound(1, 1, i % 2 ? dusk : '#5f4870', 2, sq);
    m.material.fog = false;
    m.material.emissive = new THREE.Color('#3a2440');
    m.material.emissiveIntensity = 0.5;
    const o = new THREE.Group();
    o.add(m);
    m.scale.set(r, h, r);
    inner.add(o);
    items.push({ o, x, z });
    if (name === 'corcovado') {
      const c = cristo(1.4);
      c.traverse((k) => k.material && (k.material = lambert('#f6d2b0', { emissive: '#e08a5a', emissiveIntensity: 0.4, fog: false })));
      c.position.y = h;
      // o Cristo é pequeno de verdade: aumentado para aparecer como ponto claro no alto do morro
      c.scale.setScalar(4);
      o.add(c);
    }
  });
  // centro do Rio e orla: fileira de prédios baixos na linha do horizonte
  const sky = new THREE.Group();
  const bm = lambert('#5a4468', { fog: false, emissive: '#2e1c38', emissiveIntensity: 0.5 });
  let a = 7;
  const r = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 60; i++) {
    const w = 60 + r() * 120, hh = 30 + r() * (i > 18 && i < 34 ? 150 : 60);
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, hh, 60), bm);
    b.position.set(-2400 + i * 80 + r() * 30, hh / 2, r() * 200);
    sky.add(b);
  }
  const city = new THREE.Group();
  city.add(sky);
  city.rotation.y = 1.25;
  inner.add(city);
  items.push({ o: city, x: -7000, z: 1200 });
  // Ponte Rio–Niterói ao norte: tabuleiro comprido sobre pilares, com o vão central mais alto
  const bridge = new THREE.Group();
  const bmat = lambert('#7a6488', { fog: false, emissive: '#3a2440', emissiveIntensity: 0.4 });
  bridge.add(new THREE.Mesh(new THREE.BoxGeometry(8000, 18, 30), bmat).translateY(60));
  for (let i = 0; i < 40; i++) {
    const x = -4000 + i * 205;
    const hgt = Math.abs(x - 600) < 400 ? 72 : 60;
    bridge.add(new THREE.Mesh(new THREE.BoxGeometry(14, hgt, 14), bmat).translateX(x).translateY(hgt / 2));
  }
  const bw = new THREE.Group();
  bw.add(bridge);
  bw.rotation.y = -0.05;
  inner.add(bw);
  items.push({ o: bw, x: -4700, z: -2900 });
  ctx.group.add(holder);
  return { holder, items, rider: new THREE.Vector3() };
}
function updateFar(ctx, s) {
  const f = ctx.far;
  if (!f) return;
  ctx.axis.at(s, 0, f.rider);
  for (const it of f.items) {
    const dx = it.x - f.rider.x, dz = it.z - f.rider.z;
    const D = Math.hypot(dx, dz);
    const k = 2300 / Math.max(D, 2400);
    it.o.position.set(dx * k, -2.5 * k, dz * k);
    it.o.scale.setScalar(k * 1.5); // um pouco maiores que o real, para lerem no pixel
  }
}

// ---------- Parapentes sobre o Parque da Cidade ----------
function paragliders(ctx) {
  const list = [];
  const cols = ['#ff6b4a', '#f2c84b', '#4a8ad8', '#e88fb4', '#2f9a8a'];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group();
    const wing = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 2.2, 12, 1, true, -0.9, 1.8).rotateZ(Math.PI / 2), lambert(cols[i], { side: THREE.DoubleSide }));
    wing.position.y = 4;
    const pilot = box(0.6, 1, 0.6, lambert('#2a2a32'), 0, -4);
    g.add(wing, pilot);
    ctx.group.add(g);
    list.push({ g, cx: 2700 + (i % 3) * 120, cz: 2050 + i * 60, r: 60 + i * 25, h: 220 + i * 30, ph: i * 1.3 });
  }
  return list;
}
function updateParagliders(ctx, t) {
  for (const p of ctx.paragliders || []) {
    const a = t * 0.05 + p.ph;
    p.g.position.set(p.cx + Math.cos(a) * p.r, p.h + Math.sin(t * 0.2 + p.ph) * 6, p.cz + Math.sin(a) * p.r);
    p.g.rotation.y = -a;
  }
}
