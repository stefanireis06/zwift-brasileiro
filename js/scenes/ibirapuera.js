import * as THREE from '../../vendor/three.min.js';
import { facadeMat } from './facade.js';
import { mat, bx, glassMat as ribbonGlass } from './arch.js';
import { LoopRoute } from '../route.js';
import { swayMaterial } from '../look.js';
import { mulberry32, pointInPolygon, makeSky, noise2, lumpyGeometry } from './common.js';

// Parque do Ibirapuera, estilizado: volta de 5 km ao redor do lago.
// Referência visual: Street View da beira do lago (gramado descendo até a água,
// chorões, copas grandes com sombra pintada no chão) e a Marquise (laje larga
// e baixa sobre uma floresta de pilares finos).
export const IBIRAPUERA = {
  id: 'ibirapuera',
  name: 'Parque Ibirapuera',
  mode: 'run',
  lapKm: 5,
  build: buildIbirapuera,
};

export const IBIRAPUERA_CONTROL = [
  [0, 0], [180, -40], [380, -20], [560, 60], [690, 200], [720, 380],
  [650, 560], [520, 690], [330, 760], [150, 720], [20, 600], [-90, 480],
  [-200, 400], [-300, 270], [-280, 120], [-150, 40],
];

const PALETTE = {
  skyTop: '#7fb6e3',
  skyHorizon: '#efe4cc',
  fog: '#e6dfca',
  grassA: '#7aa354',
  grassB: '#5f8d43',
  grassDry: '#9cab5e',
  city: '#bdb6a6',
  water: '#466a5c',
  path: '#9d988f',
  pathEdge: '#b5afa3',
  white: '#f1eee6',
  trunk: '#5b4636',
  canopy: ['#4f8040', '#5d8f47', '#6b9c50', '#467436', '#7aa75a', '#58833f'],
  willow: '#8fae5a',
  ipeRosa: '#d8679f',
  ipeAmarelo: '#e9bd3c',
};

export function buildIbirapuera(scene) {
  const rand = mulberry32(20261220);
  const route = new LoopRoute(IBIRAPUERA_CONTROL, 5000);
  const group = new THREE.Group();
  scene.add(group);

  // Fim de tarde em São Paulo: sol baixo e quente, névoa cor de creme no horizonte
  scene.background = new THREE.Color(PALETTE.skyHorizon);
  scene.fog = new THREE.Fog(PALETTE.fog, 90, 720);
  group.add(makeSky(PALETTE.skyTop, PALETTE.skyHorizon));
  group.add(new THREE.HemisphereLight('#fff6e6', '#55703a', 1.45));
  const sun = new THREE.DirectionalLight('#ffe2b8', 2.1);
  sun.position.set(-400, 260, 180);
  group.add(sun);

  const pts = route.points2D(600);
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const cz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const maxR = Math.max(...pts.map(([x, z]) => Math.hypot(x - cx, z - cz)));

  const parkOutline = pts.filter((_, i) => i % 3 === 0).map(([x, z]) => {
    const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
    return [cx + (dx / d) * (d + 120), cz + (dz / d) * (d + 120)];
  });
  const lake = pts.filter((_, i) => i % 6 === 0).map(([x, z], i) => {
    const k = 0.42 + 0.06 * Math.sin(i * 0.9) + 0.03 * Math.sin(i * 2.3);
    return [cx + (x - cx) * k, cz + (z - cz) * k];
  });

  // Chão único com cor por vértice: grama manchada no parque, cidade fora dele
  group.add(makeGround(cx, cz, maxR, parkOutline, lake));

  // Água
  const water = flatShape(lake, PALETTE.water, 0.05);
  water.material = new THREE.MeshLambertMaterial({ color: PALETTE.water, emissive: '#1d3a40', emissiveIntensity: 0.35 });
  group.add(water);

  // Pista: asfalto quente com bordas um pouco mais claras, sem faixa de rua
  group.add(ribbon(route, 6, PALETTE.path, 0.08));
  group.add(ribbon(route, 0.6, PALETTE.pathEdge, 0.09, 3.2));
  group.add(ribbon(route, 0.6, PALETTE.pathEdge, 0.09, -3.2));
  addKmMarkers(group, route);

  // Marcos
  const landmarks = [];
  const at = (d, off) => route.sideOffset(d, off);

  const oca = new THREE.Mesh(
    new THREE.SphereGeometry(34, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: PALETTE.white })
  );
  oca.scale.y = 0.42;
  oca.position.copy(at(620, 75));
  group.add(oca);
  addOcaWindows(group, oca.position);
  landmarks.push({ p: oca.position, r: 44 });

  landmarks.push(...addMarquise(group, route, 860, 1500, 34));

  const auditorio = makeAuditorio();
  auditorio.position.copy(at(1680, 62));
  auditorio.lookAt(route.sideOffset(1680, 0));
  group.add(auditorio);
  landmarks.push({ p: auditorio.position, r: 38 });

  const obelisco = makeObelisco();
  obelisco.position.copy(at(3300, -70));
  group.add(obelisco);
  landmarks.push({ p: obelisco.position, r: 20 });

  // Prédios dentro do parque, alinhados à pista
  const place = (obj, d, off) => {
    obj.position.copy(at(d, off));
    const t = new THREE.Vector3();
    route.sample(d, new THREE.Vector3(), t);
    obj.rotation.y = Math.atan2(t.x, t.z);
    group.add(obj);
    return obj;
  };
  const blockAlong = (d0, d1, off, r) => {
    for (let d = d0; d <= d1; d += r) landmarks.push({ p: at(d, off), r });
  };
  place(makeMAM(), 960, 30);
  place(makeSkate(rand), 1160, 30);
  place(makeAfro(), 1400, 74);
  blockAlong(1360, 1440, 74, 30);
  place(makeBienal(), 2150, 95);
  blockAlong(2020, 2280, 95, 40);
  const planetario = place(makePlanetario(), 2800, -62);
  landmarks.push({ p: planetario.position, r: 30 });

  const fountain = makeFountain();
  const fp = lake[Math.floor(lake.length * 0.3)];
  fountain.position.set(cx + (fp[0] - cx) * 0.5, 0, cz + (fp[1] - cz) * 0.5);
  group.add(fountain);

  addSkyline(group, rand, cx, cz, maxR + 300, maxR + 900);
  addLamps(group, route);

  // Árvores
  const blocked = (x, z, margin = 0) => {
    if (pointInPolygon(x, z, lake)) return true;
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
    if (rand() < 0.45) continue;
    const [x, z] = lake[i];
    const out = 1.07 + rand() * 0.05;
    const p = new THREE.Vector3(cx + (x - cx) * out, 0, cz + (z - cz) * out);
    if (!nearRoute(pts, p.x, p.z, 7)) trees.push({ p, kind: 'willow' });
  }
  addTrees(group, rand, trees);

  return {
    route,
    minimap: pts.filter((_, i) => i % 4 === 0),
    landmarks: [
      { name: 'Oca', d: 620 },
      { name: 'MAM', d: 960 },
      { name: 'Pista de skate da Marquise', d: 1160 },
      { name: 'Museu Afro Brasil', d: 1400 },
      { name: 'Auditório Ibirapuera', d: 1680 },
      { name: 'Pavilhão da Bienal', d: 2150 },
      { name: 'Planetário', d: 2800 },
      { name: 'Obelisco', d: 3300 },
    ],
    update(t) {
      fountain.userData.update(t);
    },
  };
}

function pickKind(rand) {
  const k = rand();
  if (k < 0.1) return 'palm';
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
  const outer = new THREE.Mesh(new THREE.CircleGeometry(5000, 32), new THREE.MeshLambertMaterial({ color: PALETTE.city }));
  outer.rotation.x = -Math.PI / 2;
  outer.position.set(cx, -0.2, cz);
  const g = new THREE.Group();
  g.add(outer, new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })));
  return g;
}

function flatShape(points, color, y) {
  const shape = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z)));
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape, 2), new THREE.MeshLambertMaterial({ color }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  return mesh;
}

function ribbon(route, width, color, y, offset = 0) {
  const n = 1500;
  const pos = new Float32Array((n + 1) * 2 * 3);
  const idx = [];
  const p = new THREE.Vector3(), t = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    route.sample((i / n) * route.length, p, t);
    const lx = t.z, lz = -t.x;
    const l = Math.hypot(lx, lz);
    const a = offset - width / 2, b = offset + width / 2;
    pos.set([p.x + (lx / l) * a, y, p.z + (lz / l) * a, p.x + (lx / l) * b, y, p.z + (lz / l) * b], i * 6);
    if (i < n) {
      const k = i * 2;
      idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }));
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
function addMarquise(group, route, d0, d1, offset) {
  const mat = new THREE.MeshLambertMaterial({ color: PALETTE.white });
  const under = new THREE.MeshLambertMaterial({ color: '#cfccc2' });
  const step = 12, width = 26, rows = 4;
  const count = Math.ceil((d1 - d0) / step);
  const slabs = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.55, width), mat, count);
  const floor = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.06, width + 2), under, count);
  const pillars = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.22, 3.6, 8), mat, count * rows);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  const blocks = [];
  const wob = (i) => 14 * Math.sin(i * 0.28);
  for (let i = 0; i < count; i++) {
    const d = d0 + i * step;
    const a = route.sideOffset(d, offset + wob(i));
    const b = route.sideOffset(d + step, offset + wob(i + 1));
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const len = a.distanceTo(b) + 0.4;
    const ang = Math.atan2(b.x - a.x, b.z - a.z) + Math.PI / 2;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ang);
    s.set(len, 1, 1);
    m.compose(mid.clone().setY(3.85), q, s);
    slabs.setMatrixAt(i, m);
    m.compose(mid.clone().setY(0.11), q, s);
    floor.setMatrixAt(i, m);
    const across = new THREE.Vector3(Math.sin(ang + Math.PI / 2), 0, Math.cos(ang + Math.PI / 2));
    for (let r = 0; r < rows; r++) {
      const o = (r / (rows - 1) - 0.5) * (width - 4);
      m.makeTranslation(mid.x + across.x * o, 1.8, mid.z + across.z * o);
      pillars.setMatrixAt(i * rows + r, m);
    }
    blocks.push({ p: mid, r: width / 2 + 2 });
  }
  group.add(slabs, floor, pillars);
  return blocks;
}

function addOcaWindows(group, center) {
  // Janelas redondas escuras na base da cúpula
  const n = 14;
  const mesh = new THREE.InstancedMesh(new THREE.CircleGeometry(1.6, 16), new THREE.MeshBasicMaterial({ color: '#4a5450' }), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = 34 * Math.cos(0.18) + 0.05;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2 - a);
    m.compose(new THREE.Vector3(center.x + Math.cos(a) * r, 2.6, center.z + Math.sin(a) * r), q, new THREE.Vector3(1, 1, 1));
    mesh.setMatrixAt(i, m);
  }
  group.add(mesh);
}

function makeAuditorio() {
  const g = new THREE.Group();
  const shape = new THREE.Shape([new THREE.Vector2(-20, 0), new THREE.Vector2(20, 0), new THREE.Vector2(-20, 22)]);
  const body = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: 26, bevelEnabled: false }),
    new THREE.MeshLambertMaterial({ color: PALETTE.white })
  );
  body.position.z = -13;
  g.add(body);
  // A "língua" vermelha da entrada
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(6, 7, 13), new THREE.Vector3(12, 5.5, 18), new THREE.Vector3(20, 6.5, 24), new THREE.Vector3(26, 5, 27),
  ]);
  const tongue = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 1, 4, false), new THREE.MeshLambertMaterial({ color: '#c8352c' }));
  tongue.scale.set(1, 0.35, 1);
  tongue.position.y = 2;
  const tongueTop = new THREE.Mesh(new THREE.BoxGeometry(12, 0.5, 9), new THREE.MeshLambertMaterial({ color: '#c8352c' }));
  tongueTop.position.set(15, 4.6, 19);
  tongueTop.rotation.set(-0.12, 0.6, 0.05);
  g.add(tongue, tongueTop);
  return g;
}

function makeObelisco() {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: '#d6c7a2' });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 4.5, 66, 4), mat);
  shaft.rotation.y = Math.PI / 4;
  shaft.position.y = 33;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(3.1, 6, 4), mat);
  tip.rotation.y = Math.PI / 4;
  tip.position.y = 69;
  const base = new THREE.Mesh(new THREE.BoxGeometry(16, 3, 16), mat);
  base.position.y = 1.5;
  g.add(shaft, tip, base);
  return g;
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

function addLamps(group, route) {
  const step = 45;
  const count = Math.floor(route.length / step);
  const mat = new THREE.MeshLambertMaterial({ color: '#2f3631' });
  const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.09, 4.4, 5), mat, count);
  const heads = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.26, 8, 6),
    new THREE.MeshLambertMaterial({ color: '#fff5dc', emissive: '#ffe9b8', emissiveIntensity: 0.3 }),
    count
  );
  const m = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    const p = route.sideOffset(i * step + 20, -4.4);
    m.makeTranslation(p.x, 2.2, p.z);
    poles.setMatrixAt(i, m);
    m.makeTranslation(p.x, 4.5, p.z);
    heads.setMatrixAt(i, m);
  }
  group.add(poles, heads);
}

function addTrees(group, rand, trees) {
  const n = trees.length;
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.38, 1, 6);
  trunkGeo.translate(0, 0.5, 0);
  const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshLambertMaterial({ color: PALETTE.trunk }), n);
  // Copas: até 3 blocos irregulares por árvore, sombreamento facetado
  const blobs = new THREE.InstancedMesh(lumpyGeometry(1, 0.16, 7), swayMaterial(new THREE.MeshLambertMaterial(), 0.025), n * 3);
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
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  let bi = 0, wi = 0;
  const putBlob = (x, y, z, sx, sy, sz, color) => {
    q.setFromAxisAngle(up, rand() * Math.PI * 2);
    m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz));
    blobs.setMatrixAt(bi, m);
    blobs.setColorAt(bi, color);
    bi++;
  };
  trees.forEach(({ p, kind }, i) => {
    q.setFromAxisAngle(up, rand() * Math.PI * 2);
    let shadeR = 3;
    if (kind === 'palm') {
      const h = 10 + rand() * 5;
      m.compose(new THREE.Vector3(p.x, 0, p.z), q, new THREE.Vector3(0.55, h, 0.55));
      trunks.setMatrixAt(i, m);
      putBlob(p.x, h, p.z, 3.4, 0.9, 3.4, canopy[3]);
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
  for (let k = bi; k < n * 3; k++) blobs.setMatrixAt(k, hidden);
  blobs.count = bi;
  willows.count = wi;
  group.add(shade, trunks, blobs, willows);
}

// ---------- Prédios do parque (estilizados) ----------
const glassMat = () => new THREE.MeshLambertMaterial({ color: '#5f7a7c', emissive: '#1d2f33', emissiveIntensity: 0.3 });
const whiteMat = () => new THREE.MeshLambertMaterial({ color: PALETTE.white });

// MAM: caixa de vidro baixa debaixo da Marquise. Local: x = lado, z = ao longo da pista.
function makeMAM() {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.BoxGeometry(18, 3.3, 34), glassMat());
  glass.position.y = 1.75;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(18.4, 0.3, 34.4), whiteMat());
  frame.position.y = 3.45;
  // placa vermelha na fachada
  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1, 6), new THREE.MeshLambertMaterial({ color: '#c8352c' }));
  sign.position.set(-9.15, 2.4, 0);
  g.add(glass, frame, sign);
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
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(24, 9, 70), whiteMat());
  body.position.y = 8;
  const band = new THREE.Mesh(new THREE.BoxGeometry(24.2, 2.2, 70.2), glassMat());
  band.position.y = 8.5;
  const pil = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.4, 0.4, 3.5, 8), whiteMat(), 16);
  const m = new THREE.Matrix4();
  for (let i = 0; i < 16; i++) {
    m.makeTranslation(i % 2 ? 9 : -9, 1.75, -32 + Math.floor(i / 2) * 9);
    pil.setMatrixAt(i, m);
  }
  const lobby = new THREE.Mesh(new THREE.BoxGeometry(16, 3.4, 50), glassMat());
  lobby.position.y = 1.7;
  g.add(body, band, pil, lobby);
  return g;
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
  const band = ribbonGlass('#5f7f8c', { cellW: 1.25, cellH: FH - 1, w: L, h: FH - 1, mullion: '#e9eef0' });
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
    bx(g, 22, 0.5, 14, white, sx * (W / 2 + 11), GF - 0.6, -8);
    for (const dz of [-5, 5]) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, GF - 0.6, 8), white);
      c.position.set(sx * (W / 2 + 19), (GF - 0.6) / 2, -8 + dz);
      g.add(c);
    }
  }
  return g;
}

// Planetário: base baixa e cúpula prateada
function makePlanetario() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(20, 21, 5, 28), whiteMat());
  base.position.y = 2.5;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(17, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: '#c9ccc9', emissive: '#2a2c2a', emissiveIntensity: 0.2 })
  );
  dome.position.y = 5;
  dome.scale.y = 0.85;
  g.add(base, dome);
  return g;
}
