import * as THREE from '../../vendor/three.min.js';
import { LoopRoute } from '../route.js';
import { mulberry32, makeSky } from './common.js';
import { QUALITY } from '../look.js';
import { groundTex } from './ground.js';
import { palmGeos } from './plants.js';
import { NIGHT } from './vox.js';

// Motor para rotas longas (orla, avenida, estrada, dunas).
// Tudo é posicionado em coordenadas "da rota": s = metros ao longo do eixo,
// lat = metros para o lado (positivo = esquerda de quem vai).
//
// Rotas de ida e volta: o eixo tem `oneWay` metros; a volta completa tem 2x isso.
// Faixas estáticas (mar, areia, calçadão, asfalto) cobrem a rota inteira.
// Objetos repetidos (coqueiros, prédios, árvores) são recalculados só perto de
// quem corre, então uma estrada de 25 km custa o mesmo que uma de 2 km.

export class Axis {
  constructor(points, length, closed = false, mirror = false) {
    this.flip = mirror ? -1 : 1;
    const raw = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), closed, 'centripetal');
    const k = length ? length / raw.getLength() : 1; // sem comprimento: pontos já em metros, no lugar certo do mapa
    length = length || raw.getLength();
    this.curve = new THREE.CatmullRomCurve3(raw.points.map((p) => p.clone().multiplyScalar(k)), closed, 'centripetal');
    this.curve.arcLengthDivisions = Math.max(2000, Math.ceil(length / 5));
    this.length = this.curve.getLength();
    this.closed = closed;
    this._p = new THREE.Vector3();
    this._t = new THREE.Vector3();
  }
  // Ponto no eixo, deslocado `lat` para a esquerda e `up` para cima.
  at(s, lat = 0, out = new THREE.Vector3()) {
    let u = s / this.length;
    u = this.closed ? ((u % 1) + 1) % 1 : Math.min(1, Math.max(0, u));
    this.curve.getPointAt(u, this._p);
    this.curve.getTangentAt(u, this._t);
    lat *= this.flip;
    return out.set(this._p.x + this._t.z * lat, 0, this._p.z - this._t.x * lat);
  }
  heading(s) {
    let u = s / this.length;
    u = this.closed ? ((u % 1) + 1) % 1 : Math.min(1, Math.max(0, u));
    this.curve.getTangentAt(u, this._t);
    return Math.atan2(this._t.x, this._t.z);
  }
}

export function buildCorridor(scene, spec) {
  const group = new THREE.Group();
  scene.add(group);
  const axis = new Axis(spec.points, spec.oneWay, !!spec.closed, !!spec.mirror);
  const L = axis.length;

  // Rota de corrida: ida pela faixa da esquerda, volta pela outra.
  let route;
  if (spec.closed) {
    route = new LoopRoute(axis.curve.getSpacedPoints(400).slice(0, -1).map((p) => [p.x, p.z]), L, true);
  } else {
    const lane = spec.lane ?? 2.5;
    const n = Math.max(60, Math.ceil(L / 25));
    const out = [], back = [];
    for (let i = 0; i <= n; i++) {
      const s = 6 + (i / n) * (L - 12);
      const p = axis.at(s, -lane);
      out.push([p.x, p.z]);
      const q = axis.at(L - s, lane);
      back.push([q.x, q.z]);
    }
    route = new LoopRoute([...out, ...back], 2 * L, true);
  }
  const lap = route.length;

  // Céu e luz
  NIGHT.value = spec.night ?? 0.12; // quanto as janelas e luminárias acesas brilham neste horário
  const pal = spec.palette;
  scene.background = new THREE.Color(pal.horizon);
  scene.fog = new THREE.Fog(pal.fog || pal.horizon, spec.fogNear ?? 90, spec.fogFar ?? 760);
  const sunDir = spec.sunPos ? new THREE.Vector3(...spec.sunPos).normalize() : null;
  group.add(makeSky(pal.sky, pal.horizon, sunDir, spec.sunGlow || 0));
  group.add(new THREE.HemisphereLight(pal.hemiSky || '#fff6e6', pal.hemiGround || '#6b7a4a', spec.hemi ?? 1.45));
  const sun = new THREE.DirectionalLight(pal.sun || '#ffe2b8', spec.sunI ?? 2.0);
  sun.position.set(...(spec.sunPos || [-400, 300, 200]));
  if (sunDir) sun.userData.dir = sunDir.clone();
  group.add(sun);

  // Chão de base (o que fica além das faixas)
  // spec.groundHole(axis) devolve um polígono [x, z] no mundo onde o chão some (vale rebaixado)
  const c0 = axis.at(L / 2);
  let baseGeo = new THREE.CircleGeometry(8000, 32);
  if (spec.groundHole) {
    const sh = new THREE.Shape();
    sh.absarc(0, 0, 8000, 0, Math.PI * 2, false);
    const pts = spec.groundHole(axis).map(([x, z]) => new THREE.Vector2(x - c0.x, -(z - c0.z)));
    if (THREE.ShapeUtils.isClockWise(pts)) pts.reverse();
    sh.holes.push(new THREE.Path(pts.reverse()));
    baseGeo = new THREE.ShapeGeometry(sh, 32);
  }
  const base = new THREE.Mesh(baseGeo, new THREE.MeshLambertMaterial({ color: pal.ground }));
  base.rotation.x = -Math.PI / 2;
  base.position.copy(c0).setY(spec.groundY ?? -0.3);
  group.add(base);

  // Faixas ao longo do eixo
  for (const b of spec.bands || []) group.add(band(axis, b));

  // Marcos (fixos)
  const landmarks = [];
  const ctx = { axis, group, THREE, rand: mulberry32(spec.seed || 7) };
  for (const lm of spec.landmarks || []) {
    const n0 = group.children.length;
    if (lm.build) lm.build(ctx, lm.s);
    // caixa do que o marco construiu (usada para enquadrar fotos dos marcos)
    const bb = new THREE.Box3();
    for (const o of group.children.slice(n0)) bb.expandByObject(o);
    const box = lm.at ? new THREE.Box3().setFromCenterAndSize(axis.at(lm.s, lm.at[0]).setY(lm.at[1] / 2), new THREE.Vector3(1, lm.at[1], 1)) : bb.isEmpty() ? null : bb;
    const info = { name: lm.name, fact: lm.fact, look: lm.look, box };
    landmarks.push({ ...info, d: lm.s });
    if (!spec.closed && lm.both !== false) landmarks.push({ ...info, d: lap - lm.s, back: true });
  }
  landmarks.sort((a, b) => a.d - b.d);
  if (spec.decor) spec.decor(ctx);
  // marco que é uma vista distante: a câmera olha para ela (ctx.vistas[nome] = ponto no mundo)
  for (const l of landmarks) if (ctx.vistas?.[l.name]) l.box = new THREE.Box3().setFromCenterAndSize(ctx.vistas[l.name], new THREE.Vector3(1, ctx.vistas[l.name].y, 1));

  // Objetos repetidos, recalculados por janela
  const near = nearOtherLeg(axis);
  // onde a câmera abre para um marco: árvore, coqueiro e poste não ficam na frente
  const open = landmarks.filter((l) => l.box && l.look !== false && !l.back).map((l) => l.d);
  const streams = (spec.props || []).map((prop) => makeStream(group, axis, prop, spec.seed || 7, near, open));
  let lastS = -1e9, lastQ = 0, lastDir = 0;
  function refresh(s, dir = 1) { // dir -1: na volta, o que está à frente fica para trás no eixo
    if (Math.abs(s - lastS) < 15 && lastQ === QUALITY.version && dir === lastDir) return;
    lastS = s;
    lastQ = QUALITY.version;
    lastDir = dir;
    const back = spec.behind ?? 160, ahead = spec.ahead ?? 720;
    for (const st of streams) st.fill(s - (dir > 0 ? back : ahead), s + (dir > 0 ? ahead : back), s, dir);
  }

  // Posição de quem corre no eixo, a partir da distância na volta
  const axisS = (d) => {
    const x = ((d % lap) + lap) % lap;
    if (spec.closed) return x;
    return x < L ? x : 2 * L - x;
  };

  refresh(0);
  return {
    route,
    axis,
    race: { axisS, closed: !!spec.closed, lane: spec.closed ? 0 : spec.lane ?? 2.5, oneWay: L },
    minimap: route.points2D(240),
    landmarks,
    update(t, d) {
      refresh(axisS(d || 0), !spec.closed && (((d || 0) % lap) + lap) % lap > L ? -1 : 1);
      if (spec.update) spec.update(t, ctx, axisS(d || 0));
    },
  };
}

// Faixa paralela ao eixo: de `from` a `to` metros para o lado.
export function band(axis, b) {
  const step = b.step || 8;
  // faixa pode cobrir só um trecho da rota: b.s = [início, fim] em metros
  const s0 = b.s ? Math.max(0, b.s[0]) : 0, s1 = b.s ? Math.min(axis.length, b.s[1]) : axis.length;
  const n = Math.max(1, Math.ceil((s1 - s0) / step));
  const pos = new Float32Array((n + 1) * 2 * 3);
  const uv = new Float32Array((n + 1) * 2 * 2);
  const idx = [];
  const a = new THREE.Vector3(), c = new THREE.Vector3(), alt = (y, s) => (typeof y === 'function' ? y(s) : y);
  for (let i = 0; i <= n; i++) {
    const s = s0 + (i / n) * (s1 - s0);
    axis.at(s, b.from, a);
    axis.at(s, b.to, c);
    pos.set([a.x, alt(b.y, s) ?? 0, a.z, c.x, alt(b.yTo ?? b.y, s) ?? 0, c.z], i * 6); // yTo: borda externa em outra altura (encosta)
    const v = s / (b.repeat || 10);
    const u1 = b.repeatX ? (b.to - b.from) / b.repeatX : 1;
    if (b.swapUV) uv.set([v, 0, v, u1], i * 4);
    else uv.set([0, v, u1, v], i * 4);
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
  // chão e asfalto ganham uma granulação suave (sem textura própria, perto do nível da via)
  // visual 16-bit: chão liso (a granulação virava ilhas de cor no pixel); só com grain: true
  const grainy = !b.material && !b.map && !b.emissive && !b.transparent && Math.abs(+b.y || 0) < 0.2 && b.grain === true;
  if (grainy) {
    const w = Math.abs(b.to - b.from) / 6;
    for (let i = 0; i <= n; i++) {
      const s = s0 + (i / n) * (s1 - s0);
      uv.set([0, s / 6, w, s / 6], i * 4);
    }
    g.attributes.uv.needsUpdate = true;
  }
  if (b.tex) {
    // piso desenhado (pedra, mosaico, grama): repete a cada `m` metros nos dois sentidos
    const m = b.texM || 4, w = Math.abs(b.to - b.from) / m;
    for (let i = 0; i <= n; i++) {
      const s = (s0 + (i / n) * (s1 - s0)) / m;
      uv.set([0, s, w, s], i * 4);
    }
    g.attributes.uv.needsUpdate = true;
  }
  const mat = b.material || new THREE.MeshLambertMaterial({ color: b.color, side: THREE.DoubleSide, map: b.tex ? groundTex(b.tex) : b.map || (grainy ? grainTexture() : null) });
  mat.side = THREE.DoubleSide;
  if (b.emissive) {
    mat.emissive = new THREE.Color(b.emissive);
    mat.emissiveIntensity = b.emissiveI ?? 0.3;
  }
  const mesh = new THREE.Mesh(g, mat);
  mesh.renderOrder = b.order || 0;
  return mesh;
}

// Um tipo de objeto repetido. prop = { every, sides, offset:[a,b], prob, parts:[{geo, mat, cap}], place(r, add, ctx) }
// place chama add(parte, dLat, y, dS, sx, sy, sz, rotY, cor) para cada peça.
// Evita pôr prédio em cima da rota: em curvas fechadas e onde a rota passa perto de si mesma.
// O raio (clearance) é menor que o recuo do prédio, então trechos retos não são afetados. Amostras do eixo a cada 10 m num grid de 40 m.
export function nearOtherLeg(...axes) {
  const cell = 40, grid = new Map(), p = new THREE.Vector3();
  for (const axis of axes) for (let s = 0; s < axis.length; s += 10) {
    axis.at(s, 0, p);
    const k = `${Math.floor(p.x / cell)},${Math.floor(p.z / cell)}`;
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push([p.x, p.z, s]);
  }
  return (x, z, sSelf, r) => {
    const cx = Math.floor(x / cell), cz = Math.floor(z / cell), n = Math.ceil(r / cell);
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      for (const [px, pz] of grid.get(`${cx + i},${cz + j}`) || []) {
        if ((px - x) ** 2 + (pz - z) ** 2 < r * r) return true;
      }
    }
    return false;
  };
}

export function makeStream(group, axis, prop, seed, near, open = []) {
  // cada peça pode ter uma versão simples (far) para o que está longe
  const mk = (p, near) => {
    const m = new THREE.InstancedMesh(p.geo, p.mat, p.cap);
    m.frustumCulled = false;
    m.count = 0;
    if (near) m.userData.cast = true;
    if (p.noCast) m.userData.noCast = true;
    if (prop.lamp != null) m.userData.lamp = prop.lamp; // o clima acende uma poça de luz embaixo
    group.add(m);
    return m;
  };
  const N = prop.parts.length;
  const meshes = [...prop.parts.map((p) => mk(p, !!p.far)), ...prop.parts.map((p) => (p.far && p.far.geo ? mk({ cap: p.cap, noCast: true, ...p.far }, false) : null))];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3(), sc = new THREE.Vector3();
  const sides = prop.sides || [-1, 1];
  const every = prop.every;
  return {
    fill(s0, s1, sMe = s0, dir = 1) { // dir -1: quem anda vai no sentido contrário do eixo
      const counts = meshes.map(() => 0);
      const i0 = Math.max(0, Math.floor(s0 / every));
      const i1 = Math.min(Math.floor(axis.length / every), Math.ceil(s1 / every));
      for (let j = i0; j <= i1; j++) {
        const i = dir > 0 ? j : i0 + i1 - j;
        for (const side of sides) {
          const r = mulberry32(seed * 977 + i * 131 + (side > 0 ? 17 : 3) + (prop.salt || 0));
          if (r() > (prop.prob ?? 1)) continue;
          const s = i * every + (prop.jitter ?? 0.5) * every * r();
          const dsMe = (s - sMe) * dir, reach = (prop.reach || 110) * QUALITY.reach;
          const isNear = dsMe > -(prop.reachBack || 45) && dsMe < reach;
          if (prop.skip && prop.skip(s, side)) continue;
          const lat0 = side * (prop.offset[0] + r() * (prop.offset[1] - prop.offset[0]));
          if (prop.alley && Math.abs(lat0) < prop.alley && open.some((o) => Math.abs(s - o) < 42)) continue;
          if (prop.row) {
            // fachada colada na calçada: nenhum canto pode invadir outro trecho da rota
            let hit = false;
            for (const ds of [-every / 2, 0, every / 2]) for (const dl of [0, prop.depth || 12]) {
              axis.at(s + ds, lat0 + side * dl, pos);
              if (near(pos.x, pos.z, s, Math.abs(lat0) - 1.6)) hit = true;
            }
            if (hit) continue;
          }
          if (prop.clearance) {
            // centro do prédio e três pontos da face voltada para a rota
            axis.at(s, lat0, pos);
            if (near(pos.x, pos.z, s, prop.clearance)) continue;
            const face = lat0 - side * 10;
            let hit = false;
            for (const ds of [-12, 0, 12]) {
              axis.at(s + ds, face, pos);
              if (near(pos.x, pos.z, s, 15)) { hit = true; break; }
            }
            if (hit) continue;
          }
          if (!prop.row && !prop.clearance) {
            // planta, poste ou pessoa não cai no asfalto quando a rota faz curva fechada ou passa ao lado de si mesma
            axis.at(s, lat0, pos);
            const l = Math.abs(lat0);
            if (near(pos.x, pos.z, s, l > 12 ? 9 : Math.min(l * 0.85, 6))) continue;
          }
          const heading = axis.heading(s);
          const add = (part, dLat, y, dS, sx, sy, sz, rot = 0, color = null) => {
            if (!isNear && prop.parts[part].far) {
              if (!prop.parts[part].far.geo) return;
              part += N;
            }
            const mesh = meshes[part];
            const k = counts[part];
            if (k >= mesh.instanceMatrix.count) return;
            axis.at(s + dS, lat0 + dLat * side, pos);
            pos.y = y;
            q.setFromAxisAngle(up, heading + rot);
            sc.set(sx, sy, sz);
            m4.compose(pos, q, sc);
            mesh.setMatrixAt(k, m4);
            if (color) mesh.setColorAt(k, color);
            counts[part]++;
          };
          prop.place(r, add, { s, side, lat: lat0, turn: side * axis.flip > 0 }); // turn: está à esquerda de quem vai, vira meia-volta para olhar a rota
        }
      }
      meshes.forEach((m, j) => {
        if (!m) return;
        m.count = counts[j];
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      });
    },
  };
}

// ---------- Peças comuns ----------
export const geo = {
  box: () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
  cyl: (seg = 6) => new THREE.CylinderGeometry(0.5, 0.5, 1, seg).translate(0, 0.5, 0),
  cone: (seg = 7) => new THREE.ConeGeometry(0.5, 1, seg).translate(0, 0.5, 0),
  ball: (d = 1) => new THREE.IcosahedronGeometry(0.5, d),
  disc: (seg = 16) => new THREE.CircleGeometry(0.5, seg).rotateX(-Math.PI / 2),
};
export const lambert = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });

// Coqueiro: tronco com anéis e folhas compridas que caem, com folíolos dos dois lados.
export function palmParts(cap) {
  const { trunk, crown, crownFar } = palmGeos();
  const m = () => new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true });
  return [
    { geo: trunk, mat: m(), cap },
    { geo: crown, mat: m(), cap, far: { geo: crownFar, mat: m() } },
  ];
}

export function mergeGeos(list) {
  const out = new THREE.BufferGeometry();
  const all = list.map((g) => g.toNonIndexed());
  const total = all.reduce((n, g) => n + g.attributes.position.count, 0);
  const pos = new Float32Array(total * 3);
  let o = 0;
  for (const g of all) {
    pos.set(g.attributes.position.array, o);
    o += g.attributes.position.array.length;
  }
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.computeVertexNormals();
  return out;
}

// Textura de calçadão em ondas (preto e branco), desenhada em canvas.
export function waveTexture(dark = '#2b2a27', light = '#efebe1', size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = light;
  g.fillRect(0, 0, size, size);
  g.fillStyle = dark;
  const bands = 4, h = size / bands;
  for (let b = 0; b < bands; b += 2) {
    g.beginPath();
    for (let x = 0; x <= size; x += 4) {
      const y = b * h + h / 2 + Math.sin((x / size) * Math.PI * 2) * h * 0.55;
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    for (let x = size; x >= 0; x -= 4) {
      const y = (b + 1) * h + h / 2 + Math.sin((x / size) * Math.PI * 2) * h * 0.55;
      g.lineTo(x, y);
    }
    g.closePath();
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Granulação de chão: manchas grandes e grão fino, perto do branco para só modular a cor
let GRAIN = null;
function grainTexture() {
  if (GRAIN) return GRAIN;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const x = cv.getContext('2d');
  x.fillStyle = '#f4f4f4';
  x.fillRect(0, 0, 256, 256);
  const r = mulberry32(99);
  for (let i = 0; i < 70; i++) {
    const px = r() * 256, py = r() * 256, rad = 14 + r() * 40;
    const g = x.createRadialGradient(px, py, 0, px, py, rad);
    const v = r() < 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(205,205,205,0.14)';
    g.addColorStop(0, v);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) {
      x.save();
      x.translate(ox, oy);
      x.fillRect(px - rad, py - rad, rad * 2, rad * 2);
      x.restore();
    }
  }
  const img = x.getImageData(0, 0, 256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const d = (r() - 0.5) * 12;
    img.data[i] += d;
    img.data[i + 1] += d;
    img.data[i + 2] += d;
  }
  x.putImageData(img, 0, 0);
  GRAIN = new THREE.CanvasTexture(cv);
  GRAIN.wrapS = GRAIN.wrapT = THREE.RepeatWrapping;
  GRAIN.colorSpace = THREE.SRGBColorSpace;
  GRAIN.anisotropy = 4;
  return GRAIN;
}
