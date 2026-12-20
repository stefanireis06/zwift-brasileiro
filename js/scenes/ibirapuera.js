import * as THREE from '../../vendor/three.min.js';
import { LoopRoute } from '../route.js';
import { mulberry32, pointInPolygon, makeSky } from './common.js';

// Parque do Ibirapuera, estilizado: volta de 5 km ao redor do lago,
// com a Oca, a Marquise, o Auditório, o Obelisco e o skyline de SP ao fundo.
export const IBIRAPUERA = {
  id: 'ibirapuera',
  name: 'Parque Ibirapuera',
  mode: 'run',
  lapKm: 5,
  blurb: 'Volta de 5 km ao redor do lago, passando pela Oca e pela Marquise.',
  build: buildIbirapuera,
};

const CONTROL = [
  [0, 0], [180, -40], [380, -20], [560, 60], [690, 200], [720, 380],
  [650, 560], [520, 690], [330, 760], [150, 720], [20, 600], [-90, 480],
  [-200, 400], [-300, 270], [-280, 120], [-150, 40],
];

export function buildIbirapuera(scene) {
  const rand = mulberry32(20261220);
  const route = new LoopRoute(CONTROL, 5000);
  const group = new THREE.Group();
  scene.add(group);

  // Céu, luz e neblina
  scene.background = new THREE.Color('#bfe0f7');
  scene.fog = new THREE.Fog('#d6ecfa', 140, 820);
  group.add(makeSky('#5fa8e6', '#d6ecfa'));
  const hemi = new THREE.HemisphereLight('#ffffff', '#6d8f4e', 1.6);
  group.add(hemi);
  const sun = new THREE.DirectionalLight('#fff3dd', 1.6);
  sun.position.set(300, 500, 200);
  group.add(sun);

  const pts = route.points2D(600);
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const cz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const maxR = Math.max(...pts.map(([x, z]) => Math.hypot(x - cx, z - cz)));

  // Chão: grama do parque e um chão de cidade mais claro fora dele
  const city = new THREE.Mesh(
    new THREE.CircleGeometry(4000, 48),
    new THREE.MeshLambertMaterial({ color: '#b9b4a8' })
  );
  city.rotation.x = -Math.PI / 2;
  city.position.set(cx, -0.05, cz);
  group.add(city);

  const parkOutline = pts.map(([x, z]) => {
    const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
    return [cx + (dx / d) * (d + 110), cz + (dz / d) * (d + 110)];
  });
  group.add(flatShape(parkOutline, '#86b85f', 0));

  // Lago: forma do percurso encolhida para o centro, com bordas onduladas
  const lake = pts.filter((_, i) => i % 6 === 0).map(([x, z], i) => {
    const k = 0.42 + 0.06 * Math.sin(i * 0.9) + 0.03 * Math.sin(i * 2.3);
    return [cx + (x - cx) * k, cz + (z - cz) * k];
  });
  const lakeShore = lake.map(([x, z]) => [cx + (x - cx) * 1.06, cz + (z - cz) * 1.06]);
  group.add(flatShape(lakeShore, '#d9cfa8', 0.03));
  const water = flatShape(lake, '#4f9fc9', 0.06);
  water.material = new THREE.MeshLambertMaterial({ color: '#4f9fc9', emissive: '#0b3550', emissiveIntensity: 0.25 });
  group.add(water);

  // Pista de corrida
  group.add(ribbon(route, 6, '#cbbfae', 0.08));
  group.add(ribbon(route, 0.25, '#f4efe6', 0.1, 2.6));
  group.add(ribbon(route, 0.25, '#f4efe6', 0.1, -2.6));

  // Marcos
  const landmarks = [];
  const at = (d, off) => route.sideOffset(d, off);

  const oca = new THREE.Mesh(
    new THREE.SphereGeometry(34, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: '#fbfbf8' })
  );
  oca.scale.y = 0.42;
  oca.position.copy(at(620, 70));
  group.add(oca);
  landmarks.push({ p: oca.position, r: 42 });

  landmarks.push(...addMarquise(group, route, 900, 1450, 32));

  const auditorio = makeAuditorio();
  auditorio.position.copy(at(1650, 55));
  auditorio.lookAt(route.sideOffset(1650, 0));
  group.add(auditorio);
  landmarks.push({ p: auditorio.position, r: 36 });

  const obelisco = makeObelisco();
  obelisco.position.copy(at(3300, -60));
  group.add(obelisco);
  landmarks.push({ p: obelisco.position, r: 18 });

  // Fonte no lago
  const fountain = makeFountain();
  const fp = lake[Math.floor(lake.length * 0.3)];
  fountain.position.set(cx + (fp[0] - cx) * 0.5, 0, cz + (fp[1] - cz) * 0.5);
  group.add(fountain);

  // Skyline de São Paulo em volta
  addSkyline(group, rand, cx, cz, maxR + 260, maxR + 900);

  // Postes ao longo da pista
  addLamps(group, route);

  // Árvores: na beira da pista e espalhadas pelo parque
  const treeSpots = [];
  const blocked = (x, z) => {
    if (pointInPolygon(x, z, lakeShore)) return true;
    for (const l of landmarks) if (Math.hypot(x - l.p.x, z - l.p.z) < l.r) return true;
    return false;
  };
  for (let d = 0; d < route.length; d += 9) {
    for (const side of [-1, 1]) {
      if (rand() < 0.25) continue;
      const off = side * (7 + rand() * 22);
      const p = route.sideOffset(d + rand() * 6, off);
      if (!blocked(p.x, p.z)) treeSpots.push(p);
    }
  }
  for (let i = 0; i < 1400; i++) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * (maxR + 100);
    const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
    if (!pointInPolygon(x, z, parkOutline) || blocked(x, z)) continue;
    if (nearRoute(pts, x, z, 9)) continue;
    treeSpots.push(new THREE.Vector3(x, 0, z));
  }
  addTrees(group, rand, treeSpots);

  return {
    route,
    minimap: pts.filter((_, i) => i % 4 === 0),
    landmarks: [
      { name: 'Oca', d: 620 },
      { name: 'Marquise', d: 900 },
      { name: 'Auditório', d: 1650 },
      { name: 'Obelisco', d: 3300 },
    ],
    update(t) {
      fountain.userData.update(t);
    },
  };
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

function addMarquise(group, route, d0, d1, offset) {
  const slabMat = new THREE.MeshLambertMaterial({ color: '#f3f1ea' });
  const step = 14;
  const count = Math.ceil((d1 - d0) / step);
  const slabs = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.7, 14), slabMat, count);
  const pillars = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.35, 0.35, 4.6, 8), slabMat, count);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  const blocks = [];
  for (let i = 0; i < count; i++) {
    const d = d0 + i * step;
    const wobble = 10 * Math.sin(i * 0.35);
    const a = route.sideOffset(d, offset + wobble);
    const b = route.sideOffset(d + step, offset + 10 * Math.sin((i + 1) * 0.35));
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const len = a.distanceTo(b) + 0.5;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(b.x - a.x, b.z - a.z) + Math.PI / 2);
    s.set(len, 1, 1);
    m.compose(mid.clone().setY(4.9), q, s);
    slabs.setMatrixAt(i, m);
    m.compose(mid.clone().setY(2.3), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1));
    pillars.setMatrixAt(i, m);
    if (i % 2 === 0) blocks.push({ p: mid, r: 14 });
  }
  group.add(slabs, pillars);
  return blocks;
}

function makeAuditorio() {
  const g = new THREE.Group();
  const shape = new THREE.Shape([new THREE.Vector2(-20, 0), new THREE.Vector2(20, 0), new THREE.Vector2(-20, 22)]);
  const body = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: 26, bevelEnabled: false }),
    new THREE.MeshLambertMaterial({ color: '#fbfaf6' })
  );
  body.position.z = -13;
  g.add(body);
  const tongue = new THREE.Mesh(new THREE.BoxGeometry(14, 0.8, 18), new THREE.MeshLambertMaterial({ color: '#d8312c' }));
  tongue.position.set(14, 5, 14);
  tongue.rotation.x = -0.25;
  g.add(tongue);
  return g;
}

function makeObelisco() {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: '#d9c9a3' });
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
  const mat = new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 });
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

function addSkyline(group, rand, cx, cz, r0, r1) {
  const count = 340;
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), count);
  const palette = ['#e8e4dc', '#d7d2c8', '#c9cdd2', '#efe6d6', '#b7bec6', '#ddd0bd'].map((c) => new THREE.Color(c));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2;
    const r = r0 + rand() * (r1 - r0);
    const w = 18 + rand() * 26, h = 25 + Math.pow(rand(), 1.6) * 130, d = 18 + rand() * 26;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand() * Math.PI);
    m.compose(new THREE.Vector3(cx + Math.cos(a) * r, h / 2, cz + Math.sin(a) * r), q, new THREE.Vector3(w, h, d));
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, palette[Math.floor(rand() * palette.length)]);
  }
  group.add(mesh);
}

function addLamps(group, route) {
  const step = 45;
  const count = Math.floor(route.length / step);
  const mat = new THREE.MeshLambertMaterial({ color: '#3d4a45' });
  const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.1, 4.2, 5), mat, count);
  const heads = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.28, 8, 6),
    new THREE.MeshLambertMaterial({ color: '#fff8e0', emissive: '#fff1c0', emissiveIntensity: 0.4 }),
    count
  );
  const m = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    const p = route.sideOffset(i * step, -4);
    m.makeTranslation(p.x, 2.1, p.z);
    poles.setMatrixAt(i, m);
    m.makeTranslation(p.x, 4.3, p.z);
    heads.setMatrixAt(i, m);
  }
  group.add(poles, heads);
}

function addTrees(group, rand, spots) {
  const n = spots.length;
  const trunkGeo = new THREE.CylinderGeometry(0.25, 0.4, 1, 5);
  trunkGeo.translate(0, 0.5, 0);
  const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshLambertMaterial({ color: '#6b4f3a' }), n);
  const crownGeo = new THREE.IcosahedronGeometry(1, 1);
  const crowns = new THREE.InstancedMesh(crownGeo, new THREE.MeshLambertMaterial({ flatShading: true }), n);
  const greens = ['#3f7d3a', '#4f8f3f', '#5c9b46', '#2f6b35', '#6aa84f'].map((c) => new THREE.Color(c));
  const ipeRosa = new THREE.Color('#e46aa8');
  const ipeAmarelo = new THREE.Color('#f2c440');
  const m = new THREE.Matrix4(), q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  spots.forEach((p, i) => {
    const kind = rand();
    q.setFromAxisAngle(up, rand() * Math.PI * 2);
    if (kind < 0.12) {
      // palmeira (jerivá): tronco alto e copa achatada
      const h = 9 + rand() * 5;
      m.compose(new THREE.Vector3(p.x, 0, p.z), q, new THREE.Vector3(0.6, h, 0.6));
      trunks.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(p.x, h, p.z), q, new THREE.Vector3(3.2, 1.1, 3.2));
      crowns.setMatrixAt(i, m);
      crowns.setColorAt(i, greens[3]);
    } else {
      const h = 2.5 + rand() * 2.5;
      const r = 2.2 + rand() * 2.4;
      m.compose(new THREE.Vector3(p.x, 0, p.z), q, new THREE.Vector3(1, h, 1));
      trunks.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(p.x, h + r * 0.6, p.z), q, new THREE.Vector3(r, r * (0.75 + rand() * 0.3), r));
      crowns.setMatrixAt(i, m);
      const c = kind < 0.17 ? ipeRosa : kind < 0.21 ? ipeAmarelo : greens[Math.floor(rand() * greens.length)];
      crowns.setColorAt(i, c);
    }
  });
  group.add(trunks, crowns);
}
