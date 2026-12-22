import * as THREE from '../../vendor/three.min.js';
import { swayMaterial } from '../look.js';
import { geo, lambert, palmParts } from './corridor.js';
import { lumpyGeometry, noise2 } from './common.js';
import { facadeMat } from './facade.js';
import { tuftGeo } from './plants.js';
import { voxMat, signMat, lamp as voxLamp, lampModern } from './vox.js';
import { CLIMA } from '../clima.js';

// Objetos repetidos, prontos para os cenários de rota longa.
const C = (hex) => new THREE.Color(hex);
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
const FLOWERS = ['#f2c84b', '#ff8fb6', '#f6f1e4', '#e2583e', '#b98be0'].map((c) => new THREE.Color(c));

export function buildings({ every = 26, offset = [24, 40], h = [18, 60], w = [14, 26], d = [14, 24], colors, prob = 0.95, skip, sides, salt = 1, style = 'grid', styles, clearance = 0 }) {
  const box = geo.box();
  const pal = (colors || ['#e8e2d6', '#d8d1c3', '#c9cdd0', '#efe5d2', '#b8bfc4', '#ddd0bb', '#cfd5cf']).map(C);
  const list = styles || [style];
  // um InstancedMesh por estilo de fachada, mais caixa-d'água e casa de máquinas no telhado
  const parts = list.map((st) => ({ geo: box, mat: facadeMat('#ffffff', { style: st, ground: 4.2 }), cap: 160 }));
  parts.push({ geo: box, mat: lambert('#9a978f'), cap: 220 });
  const roofPart = parts.length - 1;
  return {
    every, offset, prob, skip, sides, salt, jitter: 0.2, clearance,
    parts,
    place(r, add) {
      const hh = h[0] + Math.pow(r(), 1.5) * (h[1] - h[0]);
      const ww = w[0] + r() * (w[1] - w[0]), dd = d[0] + r() * (d[1] - d[0]);
      const k = Math.floor(r() * list.length);
      const dl = (r() - 0.5) * 4;
      add(k, dl, 0, 0, ww, hh, dd, 0, pick(r, pal));
      if (r() < 0.75) add(roofPart, dl + (r() - 0.5) * ww * 0.4, hh, (r() - 0.5) * dd * 0.3, ww * 0.3, 2.6 + r() * 2, dd * 0.3);
    },
  };
}

// Ipê florido (novidade liberada): parte das copas fica amarela ou rosa, sempre as mesmas árvores
const IPE_Y = C('#ffd23e'), IPE_P = C('#f07cb4');
function bloom(c, k, part = 0.6) {
  if (!CLIMA.ipe) return c;
  const h = (k * 7919) % 1;
  return h < part * 0.7 ? c.copy(IPE_Y) : h < part ? c.copy(IPE_P) : c;
}

// Copa em tufinhos perto da câmera; de longe, a copa simples
const tuft = (seed, cap, sway, n, k0) => ({
  geo: tuftGeo(seed, n, k0), mat: swayMaterial(lambert('#ffffff', { vertexColors: true }), sway), cap,
  far: { geo: lumpyGeometry(0.5, 0.2, seed), mat: swayMaterial(lambert('#f0f0f0'), sway) },
});

// Fileira de prédios encostados na calçada, com fachada detalhada perto e simples longe.
// protos: lista de construções do vox.js. front: metros do eixo até a fachada.
const PROTO = new Map();
export function street(protos, { front = 12.5, every, skip, sides, salt = 50, prob = 1, reach = 115, key, loose = false }) {
  if (!PROTO.has(key)) PROTO.set(key, protos().map((v) => ({ near: v.geo(false), far: v.far.geo(false), sign: v.signGeo(), w: v.w, d: v.d })));
  const list = PROTO.get(key), n = list.length;
  const step = every || Math.max(...list.map((p) => p.w)) + 0.4;
  const parts = list.map((p) => ({ geo: p.near, mat: voxMat(), cap: 24, far: { geo: p.far, mat: voxMat(), cap: 90 } }));
  const signAt = list.map((p) => (p.sign ? parts.push({ geo: p.sign, mat: signMat(), cap: 24, far: { geo: null } }) - 1 : -1));
  let last = -1;
  return {
    every: step, offset: [front, front], sides, salt, skip, prob, jitter: 0, row: !loose, depth: Math.max(...list.map((p) => p.d)), reach, reachBack: 40, parts,
    place(r, add, { turn }) {
      let k = Math.floor(r() * n);
      if (k === last) k = (k + 1) % n; // vizinhos nunca iguais
      last = k;
      const rot = turn ? Math.PI : 0, sz = step / (list[k].w + 0.2);
      add(k, 0, 0, 0, 1, 1, sz > 1.25 ? 1 : sz, rot);
      if (signAt[k] >= 0) add(signAt[k], 0, 0, 0, 1, 1, sz > 1.25 ? 1 : sz, rot);
    },
  };
}

// Peças soltas do vox.js repetidas ao longo da via (banco, mesinhas, floreira).
// face: true vira a frente da peça para o caminho.
export function pieces(protos, { every, offset, sides, salt = 61, prob = 1, skip, reach = 90, face = true, key }) {
  if (!PROTO.has(key)) PROTO.set(key, protos().map((v) => ({ geo: v.geo(), sign: v.signGeo() })));
  const list = PROTO.get(key);
  return {
    every, offset, sides, salt, prob, skip, jitter: 0.3, reach,
    parts: list.map((p) => ({ geo: p.geo, mat: voxMat(), cap: 24, far: { geo: null } })),
    place(r, add, { turn }) { add(Math.floor(r() * list.length), 0, 0, 0, 1, 1, 1, face && turn ? Math.PI : 0); },
  };
}

export function trees({ every = 10, offset = [6, 30], prob = 0.75, colors, size = [2.4, 4.6], trunk = [2.5, 5], skip, sides, salt = 2, cap = 600 }) {
  const pal = (colors || ['#4f8040', '#5d8f47', '#6b9c50', '#467436', '#7aa75a', '#58833f']).map(C);
  return {
    every, offset, prob, skip, sides, salt, alley: 15, reach: 90,
    parts: [
      { geo: geo.cyl(5), mat: lambert('#6b5140'), cap },
      tuft(3, cap * 3, 0.035),
      tuft(11, cap, 0.02, 34),
      { geo: geo.ball(0), mat: lambert('#ffffff', { emissive: '#3a2a10', emissiveIntensity: 0.25 }), cap: cap * 2 },
    ],
    // Três silhuetas (copa redonda em camadas, copa alta e estreita, copa larga de guarda-chuva),
    // tons variando por árvore e arbustos com flores no pé de parte delas.
    place(r, add) {
      const t = trunk[0] + r() * (trunk[1] - trunk[0]);
      const s = (size[0] + r() * (size[1] - size[0])) * (0.8 + r() * 0.4);
      const c = pick(r, pal).clone().offsetHSL((r() - 0.5) * 0.03, (r() - 0.5) * 0.08, (r() - 0.5) * 0.06);
      const kind = r();
      bloom(c, t + s);
      if (kind < 0.2) {
        // alta e estreita
        add(0, 0, 0, 0, 0.36, t + s * 0.6, 0.36);
        add(1, 0, t + s * 0.6, 0, s * 1.2, s * 2.6, s * 1.2, r() * 6, c);
        add(1, 0, t + s * 1.7, 0, s * 0.8, s * 1.4, s * 0.8, r() * 6, c.clone().offsetHSL(0, 0, 0.04));
      } else if (kind < 0.42) {
        // guarda-chuva (copa larga e baixa, tronco mais alto)
        add(0, 0, 0, 0, 0.4, t * 1.25 + s * 0.2, 0.4);
        add(1, 0, t * 1.25 + s * 0.3, 0, s * 2.7, s * 0.95, s * 2.4, r() * 6, c);
        add(1, s * 0.6, t * 1.25 + s * 0.55, 0, s * 1.6, s * 0.7, s * 1.5, r() * 6, c.clone().offsetHSL(0, 0, 0.05));
      } else {
        add(0, 0, 0, 0, 0.45, t + s * 0.3, 0.45);
        add(1, 0, t + s * 0.35, 0, s * 2, s * 1.6, s * 2, r() * 6, c);
        if (r() < 0.75) add(1, s * 0.5, t + s * 0.1, s * 0.4, s * 1.3, s, s * 1.3, r() * 6, c.clone().offsetHSL(0, 0, (r() - 0.5) * 0.08));
        if (r() < 0.5) add(1, -s * 0.4, t + s * 0.85, -s * 0.3, s * 1.1, s * 0.9, s * 1.1, r() * 6, c.clone().offsetHSL(0, 0, 0.05));
      }
      // sub-bosque: arbusto e, às vezes, flores
      if (r() < 0.55) {
        const b = 0.8 + r() * 1.1, dl = (r() - 0.5) * 3, ds = (r() - 0.5) * 3;
        add(2, dl, b * 0.25, ds, b * 1.5, b, b * 1.3, r() * 6, c.clone().offsetHSL(0.02, 0.05, (r() - 0.6) * 0.1));
        if (r() < 0.55) {
          const fc = pick(r, FLOWERS);
          for (let i = 0; i < 3; i++) add(3, dl + (r() - 0.5) * b, b * (0.55 + r() * 0.3), ds + (r() - 0.5) * b, 0.28, 0.28, 0.28, 0, fc);
        }
      }
    },
  };
}

export function palms({ every = 18, offset = [8, 10], prob = 0.9, height = [7, 11], skip, sides, salt = 3, cap = 200, straight = false }) {
  return {
    every, offset, prob, skip, sides, salt, alley: 15,
    parts: palmParts(cap),
    place(r, add) {
      const h = height[0] + r() * (height[1] - height[0]);
      add(0, 0, 0, 0, 0.32, h, 0.32);
      const k = straight ? 2.2 : 3.2;
      add(1, 0, h, 0, k, k, k, r() * 6);
    },
  };
}

const LAMP = {};
export function lamps({ every = 40, offset = [4, 4], sides = [1], salt = 4, height = 5, skip, model = 'modern' }) {
  LAMP[model] = LAMP[model] || (model === 'classic' ? voxLamp() : lampModern()).geo();
  const k = height / 5;
  return {
    every, offset, sides, salt, jitter: 0, skip, alley: 15, reach: 260, lamp: model === 'classic' ? 0 : 1.2 * k,
    parts: [{ geo: LAMP[model], mat: voxMat(), cap: 80 }],
    place(r, add, { side }) {
      // o braço da luminária moderna aponta para o caminho
      add(0, 0, 0, 0, k, k, k, model === 'classic' ? 0 : side > 0 ? -Math.PI / 2 : Math.PI / 2);
    },
  };
}

// Pessoas paradas ou caminhando (figurantes simples)
export function people({ every = 30, offset = [3, 8], prob = 0.5, sides, salt = 5, skip }) {
  const shirts = ['#c8352c', '#2f5d8a', '#e9bd3c', '#efe8d6', '#3a3f39', '#d27a3e', '#5f8d43'].map(C);
  return {
    every, offset, prob, sides, salt, skip,
    parts: [
      { geo: geo.cyl(6), mat: lambert('#2b2d30'), cap: 120 },
      { geo: geo.cyl(8), mat: lambert('#ffffff'), cap: 120 },
      { geo: geo.ball(1), mat: lambert('#c99878'), cap: 120 },
    ],
    place(r, add) {
      add(0, 0, 0, 0, 0.3, 0.85, 0.2);
      add(1, 0, 0.85, 0, 0.42, 0.62, 0.26, 0, pick(r, shirts));
      add(2, 0, 1.62, 0, 0.22, 0.24, 0.22);
    },
  };
}

export function umbrellas({ every = 9, offset = [18, 50], prob = 0.6, salt = 6, sides = [-1] }) {
  const cols = ['#e9bd3c', '#c8352c', '#2f8a7a', '#ef8a4a', '#2f5d8a', '#f2efe6'].map(C);
  return {
    every, offset, prob, salt, sides,
    parts: [
      { geo: geo.cyl(4), mat: lambert('#eeeeee'), cap: 160 },
      { geo: new THREE.ConeGeometry(0.5, 0.3, 8).translate(0, 0.15, 0), mat: lambert('#ffffff', { flatShading: true }), cap: 160 },
      { geo: geo.box(), mat: lambert('#ffffff'), cap: 160 },
    ],
    place(r, add) {
      add(0, 0, 0, 0, 0.05, 2.1, 0.05);
      add(1, 0, 2.1, 0, 2.4, 1.6, 2.4, 0, pick(r, cols));
      if (r() < 0.7) add(2, 1, 0, 0.8, 0.8, 0.05, 1.8, r(), pick(r, cols)); // canga na areia
    },
  };
}

// Arbusto florido (hortênsias da Graciosa, canteiros)
export function shrubs({ every = 5, offset = [4.5, 6], prob = 0.7, colors = ['#6f8fd6', '#9b8ad8', '#d8a0c8', '#7fa7e0'], salt = 7, sides, size = [0.8, 1.4] }) {
  const pal = colors.map(C);
  return {
    every, offset, prob, salt, sides, alley: 5,
    parts: [
      { geo: tuftGeo(9, 26), mat: lambert('#5f8f44', { vertexColors: true }), cap: 400, far: { geo: lumpyGeometry(0.5, 0.2, 9), mat: lambert('#4f7a3a') } },
      { geo: tuftGeo(5, 16), mat: lambert('#ffffff', { vertexColors: true }), cap: 800, far: { geo: geo.ball(1), mat: lambert('#ffffff', { flatShading: true }) } },
    ],
    place(r, add) {
      const s = size[0] + r() * (size[1] - size[0]);
      add(0, 0, s * 0.4, 0, s * 1.6, s, s * 1.6, r() * 6);
      const c = pick(r, pal);
      for (let k = 0; k < 2; k++) add(1, (r() - 0.5) * s, s * 0.75, (r() - 0.5) * s, s * 0.6, s * 0.5, s * 0.6, 0, c);
    },
  };
}

// Mata densa: copas altas e escuras, embaúbas prateadas e samambaiaçus
export function forest({ every = 6, offset = [5, 40], prob = 0.95, salt = 8, sides, cap = 900, skip }) {
  const greens = ['#477f38', '#568f40', '#66a04a', '#3f7434', '#78ac52'].map(C);
  const embauba = C('#a9b8a2');
  return {
    every, offset, prob, salt, sides, skip, reach: 48,
    parts: [
      { geo: geo.cyl(5), mat: lambert('#6a5240'), cap },
      { ...tuft(11, cap * 2, 0.03, 96, 0.68) },
      { geo: new THREE.ConeGeometry(0.5, 0.4, 7, 1, true).rotateX(Math.PI).translate(0, 0.2, 0), mat: lambert('#3f6a30', { flatShading: true, side: THREE.DoubleSide }), cap },
    ],
    place(r, add, { lat }) {
      const k = r();
      const near = Math.abs(lat) < 12;
      if (k < 0.15 && near) {
        // samambaiaçu
        const h = 2 + r() * 2;
        add(0, 0, 0, 0, 0.25, h, 0.25);
        add(2, 0, h - 0.4, 0, 3, 2, 3, r() * 6);
        return;
      }
      const tall = 6 + r() * 14;
      const s = 3 + r() * 4;
      add(0, 0, 0, 0, 0.6, tall + s * 0.3, 0.6);
      const c = bloom((k < 0.25 ? embauba : pick(r, greens)).clone(), tall + s, near || Math.abs(lat) < 18 ? 0.4 : 0.12);
      add(1, 0, tall + s * 0.3, 0, s * 2, s * 1.4, s * 2, r() * 6, c);
      add(1, s * 0.6, tall - s * 0.1, s * 0.3, s * 1.4, s, s * 1.4, r() * 6, c.clone().offsetHSL(0, 0, -0.04));
    },
  };
}

// Coloca um objeto no eixo da rota, virado para a mesma direção.
export function placeAt(ctx, obj, s, lat, y = 0) {
  ctx.axis.at(s, lat, obj.position);
  obj.position.y = y;
  obj.rotation.y = ctx.axis.heading(s);
  ctx.group.add(obj);
  return obj;
}

export const M = {
  white: () => lambert('#f1eee6'),
  glass: () => lambert('#5f7a7c', { emissive: '#1d2f33', emissiveIntensity: 0.3 }),
  stone: () => lambert('#cfc6b4'),
  dark: () => lambert('#2f3631'),
};

export function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y + h / 2, z);
  return m;
}

// Montanha distante: sem a neblina do primeiro plano, já com a cor do ar misturada
export function longe(m, ar, k = 0.5) {
  m.traverse((o) => { if (o.material) { o.material.fog = false; if (o.material.color && (!o.material.vertexColors || o.userData.morro)) { o.material.color.lerp(C(ar), k); o.material.emissive = o.material.color.clone(); o.material.emissiveIntensity = 0.28; } else if (o.material.emissive) { o.material.emissive = C(ar); o.material.emissiveIntensity = 0.42; } } });
  return m;
}

// Morro arredondado (Pão de Açúcar, Dois Irmãos, serra)
export function mound(r, h, color, detail = 2, squash = 1) {
  // morro grande: dobras de relevo e copas miúdas de tons próximos; pedra pequena continua simples
  const big = r === 1 ? false : Math.min(r, h * 2) > 90;
  const g = new THREE.IcosahedronGeometry(1, big ? 13 : detail);
  const p = g.attributes.position, sd = r * 0.013 + h * 0.007;
  const col = big ? new Float32Array(p.count * 3) : null;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y < 0) y = 0;
    if (big) {
      const a = Math.atan2(z, x), fold = Math.sin(a * 5 + sd * 9 + y * 2) * 0.06 + Math.sin(a * 11 + sd * 4 - y * 3) * 0.035, bump = (noise2(x * 13 + sd * 7, z * 13 + y * 9) - 0.5) * 0.05;
      const k = 1 + fold * (1 - y * 0.6) + bump;
      x *= k; z *= k; y *= 1 + bump * 0.8 + fold * 0.4;
    }
    p.setXYZ(i, x * r, y * h, z * r * squash);
  }
  if (big) for (let f = 0; f < p.count; f += 3) {
    const n = noise2(p.getX(f) * 0.031 + sd, p.getZ(f) * 0.031 + p.getY(f) * 0.05), c = 0.9 + n * 0.2;
    for (let q = 0; q < 3; q++) col.set([c, c, c * 0.97], (f + q) * 3);
  }
  if (big) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, lambert(color, { flatShading: true, vertexColors: big }));
  if (big) m.userData.morro = true;
  return m;
}

export { cristoVox as cristo } from './marcos2.js';

// Junta geometrias indexadas numa só (folhas, tufos)
function mergeIndexed(list) {
  let n = 0;
  for (const g of list) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), idx = [];
  let o = 0;
  for (const g of list) {
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal.array, o * 3);
    for (const v of g.index.array) idx.push(v + o);
    o += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setIndex(idx);
  return out;
}
let TUFT = null, FERN = null;
function grassGeo() {
  if (TUFT) return TUFT;
  const parts = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2, h = 0.7 + ((i * 37) % 10) / 20;
    const c = new THREE.ConeGeometry(0.07, h, 4).translate(0, h / 2, 0);
    c.rotateZ(0.35 * Math.cos(a)).rotateX(0.35 * Math.sin(a));
    c.translate(Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12);
    parts.push(c);
  }
  return (TUFT = mergeIndexed(parts));
}
function fernGeo() {
  // leque de folhas compridas, inclinadas para fora (samambaia, folhagem larga)
  if (FERN) return FERN;
  const parts = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const leaf = new THREE.SphereGeometry(0.5, 6, 4);
    leaf.scale(0.22, 0.05, 0.75).translate(0, 0, 0.62).rotateX(-0.55).rotateY(a).translate(0, 0.25, 0);
    parts.push(leaf);
  }
  return (FERN = mergeIndexed(parts));
}

// Beira de caminho cheia: capim, samambaias, folhagens largas e flores tropicais em espiga
export function verge({ every = 2.2, offset = [3.4, 9], prob = 0.85, salt = 21, sides, skip, greens = ['#4f8a34', '#5f9a3a', '#3f7a32', '#6fa844', '#2f6a2c'], flowers = ['#e2583e', '#f2a23a', '#f2c84b', '#ff8fb6'], cap = 700 }) {
  const pal = greens.map(C), fl = flowers.map(C);
  return {
    every, offset, prob, salt, sides, skip, alley: 5,
    parts: [
      { geo: grassGeo(), mat: swayMaterial(lambert('#ffffff', { flatShading: true }), 0.05), cap },
      { geo: fernGeo(), mat: swayMaterial(lambert('#ffffff', { flatShading: true, side: THREE.DoubleSide }), 0.04), cap },
      { geo: new THREE.ConeGeometry(0.5, 1, 6).translate(0, 0.5, 0), mat: lambert('#ffffff', { emissive: '#3a1a08', emissiveIntensity: 0.25 }), cap },
      { ...tuft(17, cap, 0.02, 26) },
    ],
    reach: 70,
    place(r, add) {
      const g = pick(r, pal).clone().offsetHSL((r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.08);
      const k = r();
      if (k < 0.4) {
        for (let i = 0; i < 3; i++) add(0, (r() - 0.5) * 1.4, 0, (r() - 0.5) * 1.6, 1 + r() * 0.8, 0.8 + r() * 0.9, 1 + r() * 0.8, r() * 6, g);
      } else if (k < 0.72) {
        const sc = 1.2 + r() * 1.6;
        add(1, 0, 0, 0, sc, sc * (0.9 + r() * 0.5), sc, r() * 6, g);
        if (r() < 0.45) {
          // espigas de helicônia / bromélia
          const f = pick(r, fl);
          for (let i = 0; i < 2 + Math.floor(r() * 2); i++) add(2, (r() - 0.5) * 0.8, sc * 0.4 + r() * 0.5, (r() - 0.5) * 0.8, 0.16, 0.6, 0.16, 0, f);
        }
      } else {
        const b = 1 + r() * 1.6;
        add(3, 0, b * 0.3, 0, b * 1.6, b * 1.1, b * 1.4, r() * 6, g.clone().offsetHSL(0, 0, -0.04));
        if (r() < 0.3) add(0, b * 0.8, 0, 0, 1.2, 1, 1.2, r() * 6, g);
      }
    },
  };
}
