import * as THREE from '../../vendor/three.min.js';
import { facadeMat } from './facade.js';
import { mat, bx, glassMat as ribbonGlass } from './arch.js';
import { LoopRoute } from '../route.js';
import { IBIRA, IBIRA_LAGO, IBIRA_MARQUISE } from './tracados.js';
import { swayMaterial } from '../look.js';
import { mulberry32, pointInPolygon, makeSky, noise2, lumpyGeometry } from './common.js';
import { QUALITY } from '../look.js';
import { groundTex } from './ground.js';
import { tuftGeo, palmGeos } from './plants.js';
import { CLIMA } from '../clima.js';
import { Vox, NIGHT, voxMat, lampModern, bench, bush, cafe, stall } from './vox.js';
import { placa } from './marcos3.js';

// Parque do Ibirapuera, volta real de 3,5 km: a ciclovia em torno do lago, a Marquise e a Bienal.
// Traçado, lago, contorno da Marquise e posição dos prédios vêm do OpenStreetMap.
// Referência visual: Street View da beira do lago (gramado descendo até a água,
// chorões, copas grandes com sombra pintada no chão) e a Marquise (laje larga
// e baixa sobre uma floresta de pilares finos).
export const IBIRAPUERA = {
  id: 'ibirapuera',
  name: 'Parque Ibirapuera',
  mode: 'run',
  lapKm: 3.5,
  hora: 'manhã no parque',
  build: buildIbirapuera,
};

const PALETTE = {
  skyTop: '#58ace6',
  skyHorizon: '#f4ecd6',
  fog: '#e6ead2',
  grassA: '#86b160',
  grassB: '#6fa052',
  grassDry: '#9cab5e',
  city: '#bdb6a6',
  water: '#4f8f92',
  path: '#a8a19a',
  pathEdge: '#d8cfba',
  white: '#f1eee6',
  trunk: '#5b4636',
  canopy: ['#5c9444', '#6aa24c', '#7ab058', '#528a40', '#8abc62', '#649a48'],
  willow: '#8fae5a',
  ipeRosa: '#d8679f',
  ipeAmarelo: '#e9bd3c',
};

const SUN = [-0.55, 0.7, 0.42];
export function buildIbirapuera(scene) {
  const rand = mulberry32(20261220);
  const route = new LoopRoute(IBIRA, 3526);
  const group = new THREE.Group();
  scene.add(group);

  // Manhã clara em São Paulo: sol da esquerda, névoa leve no horizonte
  NIGHT.value = 0.1;
  const sunDir = new THREE.Vector3(...SUN).normalize();
  scene.background = new THREE.Color(PALETTE.skyHorizon);
  scene.fog = new THREE.Fog(PALETTE.fog, 90, 720);
  group.add(makeSky(PALETTE.skyTop, PALETTE.skyHorizon, sunDir, 0.1));
  group.add(new THREE.HemisphereLight('#fff6e6', '#55703a', 1.45));
  const sun = new THREE.DirectionalLight('#fff0cc', 2.1);
  sun.position.copy(sunDir).multiplyScalar(500);
  sun.userData.dir = sunDir.clone();
  group.add(sun);

  const pts = route.points2D(600);
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const cz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const maxR = Math.max(...pts.map(([x, z]) => Math.hypot(x - cx, z - cz)));

  const parkOutline = pts.filter((_, i) => i % 3 === 0).map(([x, z]) => {
    const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
    return [cx + (dx / d) * (d + 120), cz + (dz / d) * (d + 120)];
  });
  const lake = IBIRA_LAGO[0];

  // Chão único com cor por vértice: grama manchada no parque, cidade fora dele
  group.add(makeGround(cx, cz, maxR, parkOutline, lake));

  // Água
  const water = flatShape(lake, PALETTE.water, 0.05);
  water.material = new THREE.MeshLambertMaterial({ color: PALETTE.water, emissive: '#1d3a40', emissiveIntensity: 0.35 });
  group.add(water);

  // Pista: asfalto quente com bordas um pouco mais claras, sem faixa de rua
  group.add(ribbon(route, 6, PALETTE.path, 0.08, 0, 'asphalt', 9));
  // calçada de pedra dos dois lados e a ciclofaixa vermelha
  for (const e of [-1, 1]) group.add(ribbon(route, 1.3, PALETTE.pathEdge, 0.09, e * 3.55, 'slab', 4));
  group.add(ribbon(route, 1.5, '#b8574a', 0.085, 2.1, 'path', 4));
  addKmMarkers(group, route);

  // Marcos
  const landmarks = [], boxes = {};
  const mark = (name, ...objs) => { const b = new THREE.Box3(); for (const o of objs) b.expandByObject(o); boxes[name] = b; return objs[0]; };
  const at = (d, off) => route.sideOffset(d, off);

  const oca = makeOca();
  oca.position.set(263, 0, -235);
  oca.lookAt(330, 0, -150);
  oca.rotateY(-Math.PI / 2);
  group.add(oca);
  mark('Oca', oca);
  landmarks.push({ p: oca.position, r: 44 });

  landmarks.push(...addMarquise(group, IBIRA_MARQUISE));

  const auditorio = makeAuditorio();
  auditorio.position.set(148, 0, -383);
  auditorio.lookAt(410, 0, -190);
  group.add(auditorio);
  mark('Auditório Ibirapuera', auditorio);
  landmarks.push({ p: auditorio.position, r: 38 });

  const obelisco = makeObelisco();
  obelisco.position.set(328, 0, -471);
  group.add(obelisco);
  mark('Obelisco', obelisco);
  landmarks.push({ p: obelisco.position, r: 20 });

  // Prédios dentro do parque, alinhados à pista
  const place = (obj, x, z, rot) => { obj.position.set(x, 0, z); obj.rotation.y = rot; group.add(obj); return obj; };
  // prédio comprido: círculos ao longo dele para as árvores não entrarem
  const blockAlong = (x, z, rot, len, r) => {
    for (let k = -len / 2; k <= len / 2; k += r) landmarks.push({ p: new THREE.Vector3(x + Math.sin(rot) * k, 0, z + Math.cos(rot) * k), r });
  };
  mark('MAM', place(makeMAM(), 236, -122, 0.86));
  const skate = place(makeSkate(rand), 78, -240, 1.2);
  boxes['Pista de skate da Marquise'] = new THREE.Box3().setFromCenterAndSize(skate.position.clone().setY(2.5), new THREE.Vector3(20, 5, 20));
  mark('Museu Afro Brasil', place(makeAfro(), -122, -566, 2.16));
  blockAlong(-122, -566, 2.16, 80, 26);
  mark('Pavilhão das Culturas Brasileiras', place(makeAfro(), -185, -365, 0.75));
  blockAlong(-185, -365, 0.75, 80, 26);
  const jp = place(makeJapones(), -388, -324, -1.75);
  mark('Pavilhão Japonês', jp);
  landmarks.push({ p: jp.position, r: 26 });
  mark('Pavilhão da Bienal', place(makeBienal(), 347, -57, -0.91));
  blockAlong(347, -57, -0.91, 250, 34);
  const planetario = place(makePlanetario(), -298, -496, 0);
  mark('Planetário', planetario);
  landmarks.push({ p: planetario.position, r: 30 });

  const fountain = makeFountain();
  fountain.position.set(-400, 0, -215);
  group.add(fountain);

  addSkyline(group, rand, cx, cz, maxR + 300, maxR + 900);
  addLamps(group, route);
  addPieces(group, route, rand);

  // Árvores
  const alleys = [[330, -388, -324], [360, -400, -215], [985, -298, -496], [905, -122, -566], [1065, -185, -365], [1985, 148, -383], [2220, 400, -80], [1435, 78, -240], [1690, 236, -122], [1860, 263, -235], [2070, 328, -471]].flatMap(([d, x, z]) => [d - 26, d - 10, d + 4].map((e) => [at(e, 0), new THREE.Vector3(x, 0, z)]));
  const blocked = (x, z, margin = 0) => {
    if (pointInPolygon(x, z, lake)) return true;
    for (const [a, b] of alleys) { // caminho livre entre a pista e o marco
      const dx = b.x - a.x, dz = b.z - a.z, t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
      if (Math.hypot(x - a.x - dx * t, z - a.z - dz * t) < 15) return true;
    }
    for (const l of landmarks) if (Math.hypot(x - l.p.x, z - l.p.z) < l.r + margin) return true;
    return false;
  };
  const trees = [];
  for (let d = 0; d < route.length; d += 8) {
    for (const side of [-1, 1]) {
      if (rand() < 0.3) continue;
      const off = side * (8 + rand() * 24);
      const p = route.sideOffset(d + rand() * 6, off);
      if (!blocked(p.x, p.z, 4)) trees.push({ p, kind: pickKind(rand) });
    }
  }
  for (let i = 0; i < 1500; i++) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * (maxR + 110);
    const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
    if (!pointInPolygon(x, z, parkOutline) || blocked(x, z, 6)) continue;
    if (nearRoute(pts, x, z, 10)) continue;
    // clareiras: o gramado precisa de espaço aberto para parecer parque
    if (noise2(x * 0.008, z * 0.008) > 0.62) continue;
    trees.push({ p: new THREE.Vector3(x, 0, z), kind: pickKind(rand) });
  }
  // Chorões na margem do lago
  for (let i = 0; i < lake.length; i++) {
    const [x, z] = lake[i], [x2, z2] = lake[(i + 1) % lake.length], L = Math.hypot(x2 - x, z2 - z);
    for (let k = rand() * 30; k < L; k += 24 + rand() * 30) {
      const u = k / L, o = 5 + rand() * 4;
      for (const e of [-1, 1]) {
        const p = new THREE.Vector3(x + (x2 - x) * u + ((z2 - z) / L) * o * e, 0, z + (z2 - z) * u - ((x2 - x) / L) * o * e);
        if (!blocked(p.x, p.z, 0) && !nearRoute(pts, p.x, p.z, 8)) trees.push({ p, kind: 'willow' });
      }
    }
  }
  const canopy = addTrees(group, rand, trees);

  return {
    route,
    minimap: pts.filter((_, i) => i % 4 === 0),
    landmarks: [
      ['Pavilhão Japonês', 330, 'do outro lado do lago'], ['Museu Afro Brasil', 880], ['Planetário', 985], ['Pavilhão das Culturas Brasileiras', 1080],
      ['Pista de skate da Marquise', 1435], ['MAM', 1680, 'debaixo da Marquise'], ['Oca', 1850, 'pavilhão de Niemeyer, 1954'], ['Auditório Ibirapuera', 1990, 'a labareda vermelha é de Tomie Ohtake'], ['Obelisco', 2075, '72 metros de altura'], ['Pavilhão da Bienal', 2230, '250 metros de fachada'],
    ].map(([name, d, fact]) => ({ name, d, fact, box: boxes[name] })),
    update(t, d = 0) {
      fountain.userData.update(t);
      canopy(route.sideOffset(d, 0));
    },
  };
}

function pickKind(rand) {
  const k = rand();
  if (k < 0.1) return 'palm';
  if (CLIMA.ipe && k < 0.62) return k < 0.4 ? 'ipeAmarelo' : 'ipeRosa';
  if (k < 0.15) return 'ipeRosa';
  if (k < 0.18) return 'ipeAmarelo';
  if (k < 0.3) return 'tall';
  return 'round';
}

function makeGround(cx, cz, maxR, park, lake) {
  const size = (maxR + 400) * 2;
  const seg = 140;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  geo.translate(cx, 0, cz);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const a = new THREE.Color(PALETTE.grassA), b = new THREE.Color(PALETTE.grassB);
  const dry = new THREE.Color(PALETTE.grassDry), city = new THREE.Color(PALETTE.city);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const n = noise2(x * 0.012, z * 0.012);
    const n2 = noise2(x * 0.05 + 40, z * 0.05 - 17);
    c.copy(a).lerp(b, n).lerp(dry, Math.max(0, n2 - 0.6) * 1.4);
    if (!pointInPolygon(x, z, park)) c.copy(city).offsetHSL(0, 0, (n - 0.5) * 0.06);
    // Gramado desce até a água: mais escuro e úmido perto do lago
    if (pointInPolygon(x, z, lake)) c.copy(b).multiplyScalar(0.7);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const guv = geo.attributes.uv;
  for (let i = 0; i < guv.count; i++) guv.setXY(i, (guv.getX(i) * size) / 8, (guv.getY(i) * size) / 8);
  const outer = new THREE.Mesh(new THREE.CircleGeometry(5000, 32), new THREE.MeshLambertMaterial({ color: PALETTE.city }));
  outer.rotation.x = -Math.PI / 2;
  outer.position.set(cx, -0.2, cz);
  const g = new THREE.Group();
  g.add(outer, new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, map: groundTex('grass') })));
  return g;
}

function flatShape(points, color, y) {
  const shape = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z)));
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape, 2), new THREE.MeshLambertMaterial({ color }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  return mesh;
}

function ribbon(route, width, color, y, offset = 0, tex = null, m = 4) {
  const n = 1500;
  const pos = new Float32Array((n + 1) * 2 * 3), uv = new Float32Array((n + 1) * 4);
  const idx = [];
  const p = new THREE.Vector3(), t = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    route.sample((i / n) * route.length, p, t);
    const lx = t.z, lz = -t.x;
    const l = Math.hypot(lx, lz);
    const a = offset - width / 2, b = offset + width / 2;
    pos.set([p.x + (lx / l) * a, y, p.z + (lz / l) * a, p.x + (lx / l) * b, y, p.z + (lz / l) * b], i * 6);
    const w = (i / n) * route.length / m;
    uv.set([0, w, width / m, w], i * 4);
    if (i < n) {
      const k = i * 2;
      idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color, map: tex ? groundTex(tex) : null, side: THREE.DoubleSide }));
}

function nearRoute(pts, x, z, dist) {
  for (let i = 0; i < pts.length; i += 2) {
    if (Math.abs(pts[i][0] - x) < dist && Math.abs(pts[i][1] - z) < dist) return true;
  }
  return false;
}

// Marcos de quilômetro: poste baixo com placa amarela, a cada 500 m
function addKmMarkers(group, route) {
  const count = Math.floor(route.length / 500);
  const post = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 1.1, 0.12), new THREE.MeshLambertMaterial({ color: '#3a3f39' }), count);
  const plate = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.32, 0.05), new THREE.MeshLambertMaterial({ color: '#e9bd3c' }), count);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), t = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const d = i * 500 + 1;
    route.sample(d, p, t);
    const side = route.sideOffset(d, 4.1);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(t.x, t.z));
    m.compose(side.clone().setY(0.55), q, new THREE.Vector3(1, 1, 1));
    post.setMatrixAt(i, m);
    m.compose(side.clone().setY(1.15), q, new THREE.Vector3(1, 1, 1));
    plate.setMatrixAt(i, m);
  }
  group.add(post, plate);
}

// Marquise: laje larga e baixa, com várias fileiras de pilares finos
function addMarquise(group, contorno) {
  const forma = new THREE.Shape(contorno.map(([x, z]) => new THREE.Vector2(x, -z)));
  const laje = new THREE.Mesh(new THREE.ExtrudeGeometry(forma, { depth: 0.55, bevelEnabled: false }).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: PALETTE.white }));
  laje.position.y = 3.6;
  const piso = new THREE.Mesh(new THREE.ShapeGeometry(forma).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#cfccc2' }));
  piso.position.y = 0.12;
  // malha de pilares finos dentro do contorno
  const p = [], dentro = (x, z, f) => [[0, 0], [f, 0], [-f, 0], [0, f], [0, -f]].every(([a, b]) => pointInPolygon(x + a, z + b, contorno)), blocks = [];
  for (let x = -160; x < 310; x += 7) for (let z = -560; z < -40; z += 7) {
    if (dentro(x, z, 1.6)) p.push([x, z]);
    if (x % 3 === 0 && pointInPolygon(x, z, contorno)) blocks.push({ p: new THREE.Vector3(x, 0, z), r: 16 });
  }
  const pilares = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.22, 3.6, 8), laje.material, p.length), m = new THREE.Matrix4();
  p.forEach(([x, z], i) => pilares.setMatrixAt(i, m.makeTranslation(x, 1.8, z)));
  group.add(laje, piso, pilares);
  return blocks;
}

// Pavilhão Japonês, na margem do lago: base de pedra, varanda de madeira e telhado escuro de beiral largo. Frente em +x
function makeJapones() {
  const v = new Vox(311), m = '#7a5236', t = ['#4a4a4c', '#56565a', '#404044'];
  v.add(0, 0, 0, 24, 0.9, 32, '#a9a294'); v.add(0, 0.9, 0, 21, 0.4, 29, '#9a7048');
  for (const [z, w, d, h] of [[-5, 15, 17, 3.4], [9, 12, 10, 3]]) {
    v.add(0, 1.3, z, w, h, d, '#f4eedd');
    for (const e of [-1, 1]) for (let i = 0; i <= d / 2; i++) v.add(e * (w / 2 + 0.05), 1.3, z - d / 2 + i * 2, 0.25, h, 0.3, m);
    for (const e of [-1, 1]) v.add(e * (w / 2 + 0.05), 1.3 + h * 0.62, z, 0.22, 0.22, d, m);
    for (let k = 0; k < 7; k++) v.add(0, 1.3 + h + k * 0.5, z, (w + 6) * (1 - k * 0.125), 0.52, d + 5 - k * 1.1, t[k % 3]);
    v.add(0, 1.3 + h + 3.5, z, 0.7, 0.6, d - 1, '#33333a');
  }
  const g = new THREE.Group();
  g.add(v.mesh(true));
  return g;
}

// Oca: cúpula branca lisa, escotilhas redondas na base, rampa de entrada e anel de piso. Frente em +x
function makeOca() {
  const g = new THREE.Group(), R = 34, K = 0.44, w = new THREE.MeshLambertMaterial({ color: '#f6f3ea' });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(R, 48, 18, 0, Math.PI * 2, 0, Math.PI / 2), w);
  dome.scale.y = K;
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(R + 5, R + 5, 0.24, 48), new THREE.MeshLambertMaterial({ color: '#d9d0bc' }));
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.5, R + 0.8, 0.7, 48), new THREE.MeshLambertMaterial({ color: '#e2dbc9' }));
  g.add(ring, foot, dome);
  const N = 30, y = 2.9, rr = R * Math.sqrt(1 - (y / (R * K)) ** 2), v = new Vox(302);
  const glass = new THREE.MeshLambertMaterial({ color: '#46626e', emissive: '#1d2f33', emissiveIntensity: 0.4 }), rim = new THREE.MeshLambertMaterial({ color: '#cfc6b2' });
  const eyes = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.15, 1.15, 0.5, 14).rotateZ(Math.PI / 2), glass, N), rims = new THREE.InstancedMesh(new THREE.TorusGeometry(1.25, 0.24, 6, 16).rotateY(Math.PI / 2), rim, N);
  const o = new THREE.Object3D();
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * Math.PI * 2;
    o.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr); o.rotation.set(0, -a, 0); o.updateMatrix();
    eyes.setMatrixAt(i, o.matrix); rims.setMatrixAt(i, o.matrix);
  }
  g.add(eyes, rims);
  // entrada: vão escuro, moldura, porta de vidro e a rampa
  v.add(R - 1.5, 0, 0, 5, 4.6, 9, '#f6f3ea'); v.add(R + 1.05, 0, 0, 0.2, 3.8, 7.6, '#33474f');
  for (let i = 0; i < 6; i++) v.add(R + 1.2, 0, -3.75 + i * 1.5, 0.16, 3.8, 0.16, '#e8e2d2');
  for (let i = 0; i < 8; i++) v.add(R + 3 + i * 1.6, 0, 0, 1.56, 0.14, 8, i % 2 ? '#d8cfba' : '#e4dcc8');
  for (let i = 0; i < 26; i++) { const a = 0.35 + (i / 26) * 5.6; bush(v, Math.cos(a) * (R + 6.6), 0, Math.sin(a) * (R + 6.6), 1, 10); }
  g.add(v.mesh(true));
  return g;
}

function makeAuditorio() {
  // cunha branca de concreto em perfil, com a labareda vermelha saindo da ponta alta. Frente em +z
  const g = new THREE.Group(), w = new THREE.MeshLambertMaterial({ color: '#f8f5ec', emissive: '#4a4844', emissiveIntensity: 0.35 }), D = 26;
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-24, 0), new THREE.Vector2(26, 0), new THREE.Vector2(26, 1.4), new THREE.Vector2(-24, 22)]), { depth: D, bevelEnabled: false }), w);
  body.position.z = -D / 2;
  g.add(body);
  // labareda: fita grossa e ondulada, da porta para fora
  const top = [], low = [];
  for (let i = 0; i <= 26; i++) { const t = i / 26, x = -23 - t * 17, y = 5.2 + Math.sin(t * 5.2) * 2.4 + t * 5.4; top.push(new THREE.Vector2(x, y + 1.1 * (1 - t * 0.7))); low.unshift(new THREE.Vector2(x, y)); }
  const red = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([...top, ...low]), { depth: 13, bevelEnabled: false }), new THREE.MeshLambertMaterial({ color: '#d8382c', emissive: '#7a1410', emissiveIntensity: 0.3 }));
  red.position.z = -6.5;
  g.add(red);
  // juntas do concreto, porta lateral, janelas baixas, piso e jardim
  const v = new Vox(307), j = '#ded8c8', H = (x) => 1.4 + ((26 - x) / 50) * 20.6;
  for (let x = -20; x < 24; x += 4) v.add(x, 0, D / 2 + 0.02, 0.14, H(x) - 0.4, 0.1, j);
  for (let y = 4; y < 20; y += 4) { const x1 = 26 - ((y - 1.4) / 20.6) * 50; v.add((x1 - 24) / 2, y, D / 2 + 0.02, x1 + 24 - 0.6, 0.14, 0.1, j); }
  v.add(-14, 0, D / 2 + 0.06, 3.4, 4.2, 0.2, '#33474f'); v.add(-14, 4.2, D / 2 + 0.5, 4.4, 0.3, 1.4, '#f6f3ea'); for (const e of [-1, 0, 1]) v.add(-14 + e * 1.6, 0, D / 2 + 0.14, 0.14, 4.2, 0.16, '#e8e2d2');
  for (let i = 0; i < 9; i++) v.add(-6 + i * 2.4, 1.2, D / 2 + 0.06, 1.5, 1.1, 0.2, '#46626e');
  v.add(-24.1, 0, 0, 0.4, 7, 12, '#33474f'); v.add(-34, 0, 0, 22, 0.2, 26, '#d8cfba'); v.add(0, 0, D / 2 + 4, 56, 0.16, 7, '#e2d9c4');
  for (let i = 0; i < 9; i++) bush(v, 2 + i * 2.7, 0, D / 2 + 1.4, 0.8, 12);
  g.add(v.mesh(true));
  for (const o of g.children) o.position.x += 8;
  g.scale.setScalar(0.8);
  const wrap = new THREE.Group();
  wrap.add(g);
  return wrap;
}

function makeObelisco() {
  // Obelisco de 1932: base em degraus com painéis, fuste de mármore em fiadas e ponta
  const v = new Vox(303), c = ['#ece0c4', '#e2d4b4', '#f3e9d2'], d = '#bfae8a';
  for (let k = 0; k < 5; k++) v.add(0, k * 0.6, 0, 26 - k * 2.6, 0.62, 26 - k * 2.6, k % 2 ? '#cfc2a4' : '#ddd0b2');
  v.add(0, 3, 0, 11, 4.4, 11, c[1]); v.add(0, 7.4, 0, 12, 0.7, 12, d);
  for (const [x, z, a] of [[5.55, 0, 0], [-5.55, 0, 0], [0, 5.55, 1.571], [0, -5.55, 1.571]]) { v.add(x, 3.6, z, 0.3, 3.2, 7.6, '#3f6f8a', 0, 0, a); for (let i = 0; i < 9; i++) v.add(x * 1.03 + (a ? -3.4 + i * 0.85 : 0), 3.8, z * 1.03 + (a ? 0 : -3.4 + i * 0.85), 0.24, 1 + ((i * 7) % 5) * 0.4, 0.6, ['#e8b84a', '#d8725a', '#f2ead8'][i % 3], 0, 0, a); v.add(x, 3, z, 0.4, 0.5, 8.4, d, 0, 0, a); }
  for (let k = 0; k < 40; k++) { const w = 7.4 - k * 0.1, y = 8.1 + k * 1.5; v.add(0, y, 0, w, 1.52, w, c[k % 3], 0.015); if (k % 2) for (const e of [-1, 1]) { v.add(e * w * 0.5, y, 0, 0.16, 1.52, w * 0.36, d); v.add(0, y, e * w * 0.5, w * 0.36, 1.52, 0.16, d); } }
  for (let k = 0; k < 8; k++) v.add(0, 68.1 + k * 0.6, 0, 3.4 * (1 - k / 8.4), 0.62, 3.4 * (1 - k / 8.4), c[k % 3]);
  for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.283; bush(v, Math.cos(a) * 17, 0, Math.sin(a) * 17, 1, 12); }
  return v.mesh(true);
}

function makeFountain() {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.75 });
  const jets = [];
  for (let i = 0; i < 7; i++) {
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.6, 1, 6), mat);
    const a = (i / 7) * Math.PI * 2;
    jet.position.set(i === 0 ? 0 : Math.cos(a) * 8, 0, i === 0 ? 0 : Math.sin(a) * 8);
    g.add(jet);
    jets.push(jet);
  }
  g.userData.update = (t) => {
    jets.forEach((jet, i) => {
      const h = (i === 0 ? 14 : 7) * (0.7 + 0.3 * Math.sin(t * 1.3 + i));
      jet.scale.y = h;
      jet.position.y = h / 2;
    });
  };
  return g;
}

// Skyline de São Paulo: prédios altos e finos, tons de concreto e creme, alguns com topo escuro
function addSkyline(group, rand, cx, cz, r0, r1) {
  const count = 420;
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), facadeMat('#ffffff', { style: 'grid' }), count);
  const palette = ['#e6e1d6', '#d4cec2', '#c5c9cc', '#ede3d0', '#b4bbc2', '#d9ccb8', '#a9aca6'].map((c) => new THREE.Color(c));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2;
    const r = r0 + rand() * (r1 - r0);
    const w = 14 + rand() * 18, h = 30 + Math.pow(rand(), 1.4) * 120, d = 14 + rand() * 18;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (Math.floor(rand() * 4) * Math.PI) / 8);
    m.compose(new THREE.Vector3(cx + Math.cos(a) * r, h / 2, cz + Math.sin(a) * r), q, new THREE.Vector3(w, h, d));
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, palette[Math.floor(rand() * palette.length)]);
  }
  group.add(mesh);
}

// onde a câmera abre para um marco
const OPEN = [620, 960, 1160, 1400, 1680, 2150, 2800, 3300];
function addLamps(group, route) {
  const step = 45;
  const count = Math.floor(route.length / step);
  const lamps = new THREE.InstancedMesh(lampModern().geo(), voxMat(), count);
  lamps.frustumCulled = false;
  lamps.userData.lamp = 1.2;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), tan = new THREE.Vector3(), o = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    route.sample(i * step + 20, o, tan);
    if (OPEN.some((d) => Math.abs(d - i * step - 20) < 26)) continue;
    m.compose(route.sideOffset(i * step + 20, -4.9), q.setFromAxisAngle(up, Math.atan2(tan.x, tan.z) + Math.PI / 2), one);
    lamps.setMatrixAt(i, m);
  }
  group.add(lamps);
}

// Bancos, canteiros floridos, mesinhas e carrinhos pela pista
function addPieces(group, route, rand) {
  const flor = new Vox(301), cs = ['#f2c84b', '#e2685a', '#f6f1e4', '#d884b0', '#8f7fd0'];
  for (let i = 0; i < 9; i++) bush(flor, (i % 3) * 0.8 - 0.8, 0, i * 0.95 - 3.8, 0.7, 12);
  for (let i = 0; i < 44; i++) flor.add((rand() - 0.5) * 3, 0.55 + rand() * 0.55, (rand() - 0.5) * 8.6, 0.26, 0.26, 0.26, cs[i % 5]);
  const kinds = [[bench(), 34, 5, 0.75], [flor, 26, 6.6, 0.7], [cafe(), 430, 7.4, 1], [stall(), 560, 7.6, 1]];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), tan = new THREE.Vector3(), o = new THREE.Vector3();
  for (const [v, step, off, prob] of kinds) {
    const list = [];
    for (let d = step * 0.6; d < route.length; d += step) for (const e of [-1, 1]) {
      if (rand() > prob * 0.6) continue;
      route.sample(d, o, tan);
      list.push(m.compose(route.sideOffset(d + e * step * 0.2, e * off), q.setFromAxisAngle(up, Math.atan2(tan.x, tan.z) + (e > 0 ? Math.PI : 0)), one).clone());
    }
    const im = new THREE.InstancedMesh(v.geo(), voxMat(), list.length);
    list.forEach((k, i) => im.setMatrixAt(i, k));
    im.frustumCulled = false;
    group.add(im);
  }
}

function addTrees(group, rand, trees) {
  const n = trees.length;
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.38, 1, 6);
  trunkGeo.translate(0, 0.5, 0);
  const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshLambertMaterial({ color: PALETTE.trunk }), n);
  // Copas: até 3 blocos irregulares por árvore, sombreamento facetado
  const BL = []; // { x, z, m, c, palm }
  const near = new THREE.InstancedMesh(tuftGeo(11, 80, 0.74), swayMaterial(new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true }), 0.025), 420);
  const far = new THREE.InstancedMesh(lumpyGeometry(0.5, 0.16, 7), swayMaterial(new THREE.MeshLambertMaterial(), 0.025), n * 3);
  const pg = palmGeos();
  const palmNear = new THREE.InstancedMesh(pg.crown, new THREE.MeshLambertMaterial({ vertexColors: true }), 60);
  const palmFar = new THREE.InstancedMesh(pg.crownFar, new THREE.MeshLambertMaterial({ vertexColors: true }), 600);
  near.frustumCulled = far.frustumCulled = palmNear.frustumCulled = palmFar.frustumCulled = false;
  // Chorão: cone pendente
  const willowGeo = new THREE.ConeGeometry(1, 1, 9, 1, true);
  willowGeo.rotateX(Math.PI);
  willowGeo.translate(0, 0.5, 0);
  const willows = new THREE.InstancedMesh(willowGeo, new THREE.MeshLambertMaterial({ color: PALETTE.willow, side: THREE.DoubleSide, flatShading: true }), n);
  // Sombra pintada no chão sob cada copa
  const shade = new THREE.InstancedMesh(
    new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#1e3313', transparent: true, opacity: 0.28, depthWrite: false }),
    n
  );
  const canopy = PALETTE.canopy.map((c) => new THREE.Color(c));
  const rosa = new THREE.Color(PALETTE.ipeRosa), amarelo = new THREE.Color(PALETTE.ipeAmarelo);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  let wi = 0;
  const putBlob = (x, y, z, sx, sy, sz, color) => {
    q.setFromAxisAngle(up, rand() * Math.PI * 2);
    m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx * 2.15, sy * 2.15, sz * 2.15));
    BL.push({ x, z, m: m.clone(), c: color });
  };
  trees.forEach(({ p, kind }, i) => {
    q.setFromAxisAngle(up, rand() * Math.PI * 2);
    let shadeR = 3;
    if (kind === 'palm') {
      const h = 10 + rand() * 5;
      m.compose(new THREE.Vector3(p.x, 0, p.z), q, new THREE.Vector3(0.55, h, 0.55));
      trunks.setMatrixAt(i, m);
      BL.push({ x: p.x, z: p.z, palm: true, m: new THREE.Matrix4().compose(new THREE.Vector3(p.x, h, p.z), q.clone(), new THREE.Vector3(3.6, 3.6, 3.6)) });
      shadeR = 2.6;
    } else if (kind === 'willow') {
      const h = 3 + rand() * 1.5, r = 3.2 + rand() * 1.6;
      m.compose(new THREE.Vector3(p.x, 0, p.z), q, new THREE.Vector3(0.9, h + 2, 0.9));
      trunks.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(p.x, 0.6, p.z), q, new THREE.Vector3(r, h + 2.6, r));
      willows.setMatrixAt(wi++, m);
      putBlob(p.x, h + 2.6, p.z, r * 0.8, r * 0.45, r * 0.8, new THREE.Color(PALETTE.willow).offsetHSL(0, 0, -0.06));
      shadeR = r;
    } else {
      const tall = kind === 'tall';
      const h = tall ? 7 + rand() * 5 : 2.6 + rand() * 2.4;
      const r = tall ? 2.4 + rand() * 1.4 : 2.6 + rand() * 2.6;
      m.compose(new THREE.Vector3(p.x, 0, p.z), q, new THREE.Vector3(tall ? 0.8 : 1, h + r * 0.4, tall ? 0.8 : 1));
      trunks.setMatrixAt(i, m);
      const base = kind === 'ipeRosa' ? rosa : kind === 'ipeAmarelo' ? amarelo : canopy[Math.floor(rand() * canopy.length)];
      const c1 = base.clone().offsetHSL(0, 0, (rand() - 0.5) * 0.05);
      putBlob(p.x, h + r * 0.7, p.z, r, r * 0.8, r, c1);
      // blocos laterais para quebrar a silhueta redonda
      const extra = tall ? 1 : 2;
      for (let k = 0; k < extra; k++) {
        const a = rand() * Math.PI * 2, o = r * 0.55;
        const rr = r * (0.55 + rand() * 0.2);
        putBlob(p.x + Math.cos(a) * o, h + r * (0.4 + rand() * 0.5), p.z + Math.sin(a) * o, rr, rr * 0.8, rr, base.clone().offsetHSL(0, 0, (rand() - 0.5) * 0.08));
      }
      shadeR = r * 1.25;
    }
    m.compose(new THREE.Vector3(p.x + 1.2, 0.04, p.z - 0.6), new THREE.Quaternion(), new THREE.Vector3(shadeR, 1, shadeR * 0.85));
    shade.setMatrixAt(i, m);
  });
  willows.count = wi;
  group.add(shade, trunks, near, far, palmNear, palmFar, willows);
  // copa em tufos só perto de quem corre; longe, a versão simples
  const last = new THREE.Vector3(1e9, 0, 0);
  let ver = -1;
  return (me) => {
    if (last.distanceTo(me) < 10 && ver === QUALITY.version) return;
    last.copy(me);
    ver = QUALITY.version;
    const R2 = (62 * QUALITY.reach) ** 2, F2 = 620 ** 2, k = [0, 0, 0, 0];
    for (const b of BL) {
      const d2 = (b.x - me.x) ** 2 + (b.z - me.z) ** 2;
      if (d2 > F2) continue;
      const i = (b.palm ? 2 : 0) + (d2 < R2 ? 0 : 1), mesh = [near, far, palmNear, palmFar][i];
      if (k[i] >= mesh.instanceMatrix.count) continue;
      mesh.setMatrixAt(k[i], b.m);
      if (!b.palm) mesh.setColorAt(k[i], b.c);
      k[i]++;
    }
    [near, far, palmNear, palmFar].forEach((mesh, i) => {
      mesh.count = k[i];
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    });
  };
}

// ---------- Prédios do parque (estilizados) ----------
const glassMat = () => new THREE.MeshLambertMaterial({ color: '#5f7a7c', emissive: '#1d2f33', emissiveIntensity: 0.3 });
const whiteMat = () => new THREE.MeshLambertMaterial({ color: PALETTE.white });

// MAM: caixa de vidro baixa debaixo da Marquise. Local: x = lado, z = ao longo da pista.
function makeMAM() {
  const g = new THREE.Group(), v = new Vox(304), W = 34;
  v.add(0, 0.1, 0, 18, 0.2, W, '#d8cfba'); v.add(0, 0.3, 0, 16.8, 3, W - 1, '#5d7f8a'); v.add(0, 3.25, 0, 18.2, 0.3, W + 0.2, '#f6f3ea');
  for (const e of [-1, 1]) for (let i = 0; i <= 17; i++) v.add(e * 8.5, 0.3, -W / 2 + 0.5 + i * 1.94, 0.18, 3, 0.18, '#eef0ec');
  for (const e of [-1, 1]) v.add(e * 8.5, 1.2, 0, 0.14, 0.12, W - 1, '#eef0ec');
  // painel com a pintura do museu (desenho nosso) e quadros atrás do vidro
  const cs = ['#c8352c', '#f2c84b', '#2f5d8a', '#f6f1e4', '#2a2f33', '#e88f5a'];
  for (let i = 0; i < 14; i++) for (let k = 0; k < 3; k++) v.add(-8.62, 0.35 + k, -15.2 + i * 1.02, 0.16, 1, 1.02, cs[(i * 5 + k * 3 + ((i * k) % 4)) % 6]);
  for (let i = 0; i < 6; i++) { v.add(-8.46, 1.1, 1.6 + i * 2.4, 0.1, 1.5, 1.5, cs[(i + 2) % 6]); v.lit(-8.44, 2.9, 1.6 + i * 2.4, 0.1, 0.2, 1.2, '#fff0c8'); }
  g.add(v.mesh(true));
  const s = placa('MAM', 5, 1.2, '#c8352c', '#ffffff');
  s.rotation.y = -Math.PI / 2;
  s.position.set(-8.8, 2.1, 8);
  g.add(s);
  return g;
}

// Pista de skate: obstáculos baixos e alguns skatistas no chão da Marquise
function makeSkate(rand) {
  const g = new THREE.Group();
  const concrete = new THREE.MeshLambertMaterial({ color: '#b9b5ab' });
  const rampShape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(3, 0), new THREE.Vector2(3, 1)]);
  for (let i = 0; i < 4; i++) {
    const ramp = new THREE.Mesh(new THREE.ExtrudeGeometry(rampShape, { depth: 3, bevelEnabled: false }), concrete);
    ramp.position.set(-8 + i * 5, 0.1, -12 + (i % 2) * 14);
    ramp.rotation.y = (i % 2) * Math.PI;
    g.add(ramp);
  }
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(1, 0.5, 9), concrete);
  ledge.position.set(4, 0.35, 4);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 7), new THREE.MeshLambertMaterial({ color: '#3a3f39' }));
  rail.position.set(-3, 0.7, 10);
  g.add(ledge, rail);
  const shirts = ['#c8352c', '#2f5d8a', '#e9bd3c', '#efe8d6', '#3a3f39'];
  for (let i = 0; i < 5; i++) {
    const p = makePerson(shirts[i]);
    p.position.set(-9 + rand() * 18, 0.1, -14 + rand() * 28);
    p.rotation.y = rand() * Math.PI * 2;
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.8), new THREE.MeshLambertMaterial({ color: '#2a2622' }));
    board.position.y = 0.06;
    p.add(board);
    g.add(p);
  }
  return g;
}

// Pessoa simples (sem detalhe): para figurantes do cenário
export function makePerson(shirt) {
  const g = new THREE.Group();
  const skin = new THREE.MeshLambertMaterial({ color: '#c99878' });
  const legs = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.6, 2, 6), new THREE.MeshLambertMaterial({ color: '#2b2d30' }));
  legs.position.y = 0.5;
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.4, 2, 8), new THREE.MeshLambertMaterial({ color: shirt }));
  body.position.y = 1.15;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), skin);
  head.position.y = 1.6;
  g.add(legs, body, head);
  return g;
}

// Museu Afro Brasil (Pavilhão Padre Manoel da Nóbrega): caixa branca longa sobre pilotis
function makeAfro() {
  const v = new Vox(305), c = '#f6f3ea', d = '#e2dccb', W = 72, X = 12;
  v.add(0, 0, 0, 26, 0.3, W + 4, '#d8cfba'); v.add(0, 0.3, 0, 17, 3.6, W - 16, '#4f6b76');
  for (const e of [-1, 1]) for (let i = 0; i < 29; i++) v.add(e * 8.6, 0.3, -W / 2 + 8.4 + i * 1.97, 0.18, 3.6, 0.2, '#e8ecea');
  for (const e of [-1, 1]) for (let i = 0; i < 12; i++) { const z = -W / 2 + 3 + i * 6; v.add(e * 10.4, 0.3, z, 0.8, 3.6, 0.8, c); v.add(e * 10.4, 3.2, z, 1.6, 0.7, 1.2, c); }
  v.add(0, 3.9, 0, 24, 1, W, c); v.add(0, 4.9, 0, 23, 6.6, W - 0.8, '#5d7f8a'); v.add(0, 11.5, 0, 24.6, 1.4, W + 0.6, c); v.add(0, 12.9, 0, 23, 0.5, W - 1, d);
  // brises verticais e a faixa dos parapeitos
  for (const e of [-1, 1]) { v.add(e * (X - 0.1), 4.9, 0, 0.5, 1.7, W, c); v.add(e * (X - 0.1), 8.2, 0, 0.5, 0.5, W, c); for (let i = 0; i < 48; i++) v.add(e * (X + 0.1), 6.6, -W / 2 + 0.8 + i * 1.5, 0.9, 4.9, 0.22, i % 2 ? c : d); }
  for (let i = 0; i < 9; i++) v.add(-13.4 - i * 0.7, 0, 0, 0.74, 3.9 - i * 0.42, 6, i % 2 ? c : d); // rampa
  for (let i = 0; i < 12; i++) bush(v, -15, 0, -W / 2 + 4 + i * 6, 1.1, 14);
  return v.mesh(true);
}

// Pavilhão da Bienal: prédio enorme e baixo, com faixas horizontais de janelas
function makeBienal() {
  // Pavilhão da Bienal (Niemeyer, 1957): caixa branca de 250 x 50 m, três andares de vidro corrido com
  // caixilhos finos entre lajes brancas, térreo recuado sobre pilotis redondos e a rampa curva aparecendo
  // por trás do vidro do térreo. Marquise de entrada no meio da fachada voltada para a pista.
  const g = new THREE.Group();
  const white = mat('#f4f2ec'), whiteShade = mat('#e4e1d8');
  const L = 250, W = 50, GF = 5, FH = 4.6;
  const I4 = new THREE.Matrix4();
  // térreo recuado: vidro escuro e pilotis
  bx(g, W - 8, GF, L - 8, ribbonGlass('#3d5560', { cellW: 2.5, cellH: GF, w: L - 8, h: GF }), 0, 0, 0);
  const pil = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.45, 0.45, GF, 12).translate(0, GF / 2, 0), white, 52);
  let k = 0;
  for (const x of [-W / 2 + 1.2, W / 2 - 1.2]) for (let i = 0; i < 26; i++) pil.setMatrixAt(k++, I4.makeTranslation(x, 0, -L / 2 + 5 + i * ((L - 10) / 25)));
  g.add(pil);
  // rampa curva do térreo, vista entre os pilotis
  const ramp = new THREE.Mesh(new THREE.TorusGeometry(9, 0.7, 6, 28, Math.PI * 1.3), white);
  ramp.rotation.x = Math.PI / 2;
  ramp.position.set(-W / 2 + 13, 2.6, 18);
  const rampWall = new THREE.Mesh(new THREE.CylinderGeometry(9.4, 9.4, 1.1, 28, 1, true, 0, Math.PI * 1.3), white);
  rampWall.material = white.clone();
  rampWall.material.side = THREE.DoubleSide;
  rampWall.position.set(-W / 2 + 13, 1.8, 18);
  g.add(ramp, rampWall);
  // três andares de vidro corrido entre lajes brancas
  const band = ribbonGlass('#8fb0bc', { cellW: 1.25, cellH: FH - 1, w: L, h: FH - 1, mullion: '#e9eef0' });
  for (let f = 0; f < 3; f++) {
    const y = GF + f * FH;
    bx(g, W, 1, L, f === 0 ? white : whiteShade, 0, y, 0);
    bx(g, W - 0.6, FH - 1, L - 0.6, band, 0, y + 1, 0);
  }
  // cobertura e platibanda
  bx(g, W + 0.4, 1.6, L + 0.4, white, 0, GF + 3 * FH, 0);
  bx(g, 18, 2.4, 30, whiteShade, 0, GF + 3 * FH + 1.6, -40);
  bx(g, 12, 2, 22, whiteShade, 0, GF + 3 * FH + 1.6, 60);
  // marquise de entrada (laje fina sobre colunas esbeltas) saindo para o lado da pista
  for (const sx of [-1, 1]) {
    bx(g, 10, 0.5, 14, white, sx * (W / 2 + 5), GF - 0.6, -8);
    for (const dz of [-5, 5]) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, GF - 0.6, 8), white);
      c.position.set(sx * (W / 2 + 8.5), (GF - 0.6) / 2, -8 + dz);
      g.add(c);
    }
  }
  return g;
}

// Planetário: base baixa e cúpula prateada
function makePlanetario() {
  // disco de concreto sobre pilares inclinados e a cúpula metálica em gomos
  const g = new THREE.Group(), v = new Vox(306), c = '#f1ede1', d = '#d8d1bf', N = 40;
  for (let i = 0; i < N; i++) { const a = (i / N) * 6.2832, p = (r, y, sx, sy, sz, col) => v.add(Math.cos(a) * r, y, Math.sin(a) * r, sx, sy, sz, col, 0, 0, -a);
    p(15.6, 0.3, 0.5, 3.4, 2.5, i % 3 ? '#4f6b76' : '#5d7f8a'); if (i % 2) p(20.5, 0, 0.9, 3.8, 0.7, c); p(20, 3.7, 6, 0.9, 3.7, c); p(22.6, 4.5, 1, 0.7, 3.8, d); p(18.6, 4.6, 1.2, 1.5, 3.2, c); if (i % 4 === 0) v.lit(Math.cos(a) * 20.4, 3.55, Math.sin(a) * 20.4, 0.5, 0.16, 0.5, '#fff0c8'); }
  v.add(0, 0, 0, 34, 0.3, 34, '#cfc6b2'); v.add(0, 0, 0, 34, 0.29, 34, '#cfc6b2', 0, 0, 0.785);
  g.add(v.mesh(true));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(17.4, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#c3cdd0', emissive: '#2a3032', emissiveIntensity: 0.25, flatShading: true }));
  dome.position.y = 5.6; dome.scale.y = 0.72; g.add(dome);
  const rib = new THREE.InstancedMesh(new THREE.TorusGeometry(17.5, 0.16, 4, 20, Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#8f9ca0' }), 14), o = new THREE.Object3D();
  for (let i = 0; i < 14; i++) { o.rotation.y = (i / 14) * Math.PI * 2; o.scale.set(1, 0.72, 1); o.position.y = 5.6; o.updateMatrix(); rib.setMatrixAt(i, o.matrix); }
  g.add(rib);
  return g;
}
