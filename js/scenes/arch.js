import * as THREE from '../../vendor/three.min.js';

// Peças de arquitetura para marcos feitos à mão: janelas com peitoril e verga, janelas em arco,
// balaústres, colunas, cornijas, frontões, telhados de telha e vidro com caixilhos.
// Tudo em Lambert (pega a luz e a sombra estilizadas do look.js) e com instâncias onde repete.

export const mat = (color, extra = {}) => {
  const m = new THREE.MeshLambertMaterial({ color, ...extra });
  if (!extra.map) m.defines = { BLOCKS: 1 }; // alvenaria com tons próximos (look.js)
  return m;
};

// caixa com a base em y
export function bx(g, w, h, d, m, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y + h / 2, z);
  g.add(mesh);
  return mesh;
}

function canvasTex(w, h, draw, repeat = true) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

// Telha colonial (canal e capa) para telhados
let TILE = null;
export function tileMat(color = '#b5563c') {
  if (!TILE) {
    TILE = canvasTex(64, 64, (x, w, h) => {
      x.fillStyle = '#ffffff';
      x.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) {
        const g = x.createLinearGradient(i * 16, 0, i * 16 + 16, 0);
        g.addColorStop(0, '#9a9a9a');
        g.addColorStop(0.5, '#ffffff');
        g.addColorStop(1, '#a8a8a8');
        x.fillStyle = g;
        x.fillRect(i * 16, 0, 16, h);
      }
      x.fillStyle = 'rgba(0,0,0,0.18)';
      for (let j = 0; j < 4; j++) x.fillRect(0, j * 16 + 14, w, 2);
    });
  }
  const t = TILE.clone();
  t.needsUpdate = true;
  t.repeat.set(6, 6);
  return mat(color, { map: t });
}

// Vidro de fachada: caixilhos verticais e linhas de andar, com leve reflexo do céu em cima
const GLASS = new Map();
export function glassMat(tint = '#6f93a8', { cellW = 1.5, cellH = 4, mullion = '#d9e2e6', w = 10, h = 10 } = {}) {
  const key = mullion;
  if (!GLASS.has(key)) {
    GLASS.set(key, canvasTex(64, 128, (x, cw, ch) => {
      const g = x.createLinearGradient(0, 0, 0, ch);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.55, '#c9d3d8');
      g.addColorStop(1, '#9aa7ae');
      x.fillStyle = g;
      x.fillRect(0, 0, cw, ch);
      x.fillStyle = mullion;
      x.fillRect(0, 0, 5, ch);
      x.fillRect(0, ch - 12, cw, 12);
    }));
  }
  const t = GLASS.get(key).clone();
  t.needsUpdate = true;
  t.repeat.set(w / cellW, h / cellH);
  return mat(tint, { map: t, emissive: '#14262e', emissiveIntensity: 0.25 });
}

// Linha de janelas numa fachada plana. A fachada fica no plano x = fx (normal para -x se dir = -1).
// zs: posições ao longo da fachada; ys: base de cada andar. kind: 'rect' | 'arch'.
export function windowRow(g, { fx, dir = -1, zs, ys, w = 1.4, h = 2.2, glass = '#2f3d44', frame = '#f4efe3', kind = 'rect', sill = true, balcony = false, balconyColor = null, axis = 'z' }) {
  const n = zs.length * ys.length;
  const gm = mat(glass, { emissive: '#0d1a20', emissiveIntensity: 0.2 });
  const fm = mat(frame);
  const panes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, h, w), gm, n);
  const lint = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.22, w + 0.5), fm, n * (sill ? 2 : 1));
  const m4 = new THREE.Matrix4();
  const rot = axis === 'x' ? new THREE.Matrix4().makeRotationY(Math.PI / 2) : new THREE.Matrix4();
  // profundidade: caixilho, ombreiras e reflexo claro no vidro
  const deep = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), fm, n * 5);
  const shine = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, h * 0.34, w * 0.24), mat('#a9c4c8'), n);
  const unit = (i2, x, y, z, sx, sy, sz) => {
    m4.makeTranslation(...(axis === 'x' ? [z, y, x] : [x, y, z])).multiply(rot).multiply(new THREE.Matrix4().makeScale(sx, sy, sz));
    deep.setMatrixAt(i2, m4);
  };
  const tops = kind === 'arch' ? new THREE.InstancedMesh(new THREE.CylinderGeometry(w / 2, w / 2, 0.12, 12, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateY(Math.PI / 2), gm, n) : null;
  const bal = balcony ? new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 0.18, w + 0.9), mat(balconyColor || frame), n) : null;
  const rail = balcony ? new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.95, w + 0.9), mat(balconyColor || frame), n) : null;
  const put = (mesh, i, x, y, z) => {
    m4.makeTranslation(...(axis === 'x' ? [z, y, x] : [x, y, z])).multiply(rot);
    mesh.setMatrixAt(i, m4);
  };
  let i = 0, j = 0, dk = 0;
  for (const y of ys) for (const z of zs) {
    put(panes, i, fx + dir * 0.02, y + h / 2, z);
    put(shine, i, fx + dir * 0.09, y + h * 0.7, z - w * 0.22);
    unit(dk++, fx + dir * 0.1, y + h / 2, z, 0.14, h, 0.1);
    unit(dk++, fx + dir * 0.1, y + h * 0.6, z, 0.14, 0.1, w);
    for (const e of [-1, 1]) unit(dk++, fx + dir * 0.17, y + h / 2, z + e * (w / 2 + 0.1), 0.36, h, 0.22);
    unit(dk++, fx + dir * 0.2, y + h + (kind === 'arch' ? w / 2 : 0) + 0.3, z, 0.44, 0.34, 0.4);
    if (tops) put(tops, i, fx + dir * 0.02, y + h, z);
    const topY = y + h + (kind === 'arch' ? w / 2 : 0) + 0.12;
    put(lint, j++, fx + dir * 0.12, topY, z);
    if (sill) put(lint, j++, fx + dir * 0.12, y - 0.1, z);
    if (bal) {
      put(bal, i, fx + dir * 0.55, y - 0.18, z);
      put(rail, i, fx + dir * 1.05, y + 0.3, z);
    }
    i++;
  }
  g.add(panes, lint, deep, shine);
  if (tops) g.add(tops);
  if (bal) g.add(bal, rail);
}

// Balaustrada reta de comprimento len ao longo de z, centrada em (x, y, z0)
export function balustrade(g, { x, y, z0 = 0, len, color = '#f4efe3', h = 1, step = 0.45, axis = 'z' }) {
  const m = mat(color);
  const n = Math.max(2, Math.floor(len / step));
  const b = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.11, h - 0.2, 6), m, n);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    const z = z0 - len / 2 + (i + 0.5) * (len / n);
    m4.makeTranslation(...(axis === 'z' ? [x, y + (h - 0.2) / 2, z] : [z, y + (h - 0.2) / 2, x]));
    b.setMatrixAt(i, m4);
  }
  g.add(b);
  const top = axis === 'z' ? bx(g, 0.3, 0.16, len, m, x, y + h - 0.2, z0) : bx(g, len, 0.16, 0.3, m, z0, y + h - 0.2, x);
  return top;
}

// Coluna clássica: base, fuste e capitel
export function column(g, x, y, z, h, r = 0.4, color = '#f4efe3') {
  const m = mat(color);
  bx(g, r * 2.6, 0.35, r * 2.6, m, x, y, z);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.9, r, h - 0.8, 12), m);
  shaft.position.set(x, y + 0.35 + (h - 0.8) / 2, z);
  g.add(shaft);
  bx(g, r * 2.6, 0.45, r * 2.6, m, x, y + h - 0.45, z);
}

// Frontão triangular na fachada (plano x = fx), largura w ao longo de z, altura h
export function pediment(g, { fx, y, z = 0, w, h, depth = 1, color = '#f4efe3', dir = -1 }) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(0, h);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  const mesh = new THREE.Mesh(geo, mat(color));
  mesh.rotation.y = dir < 0 ? -Math.PI / 2 : Math.PI / 2;
  mesh.position.set(fx + (dir < 0 ? 0 : 0), y, z);
  g.add(mesh);
  return mesh;
}

// Telhado de quatro águas (w ao longo de x, d ao longo de z)
export function hipRoof(g, w, d, h, m, x = 0, y = 0, z = 0) {
  const geo = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4);
  const mesh = new THREE.Mesh(geo, m);
  mesh.scale.set(w, h, d);
  mesh.position.set(x, y + h / 2, z);
  g.add(mesh);
  return mesh;
}

// Telhado de duas águas: cumeeira ao longo de z
export function gableRoof(g, w, d, h, m, x = 0, y = 0, z = 0, overhang = 0.6) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 - overhang, 0);
  s.lineTo(w / 2 + overhang, 0);
  s.lineTo(0, h);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: d + overhang * 2, bevelEnabled: false }).translate(0, 0, -(d + overhang * 2) / 2);
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(x, y, z);
  g.add(mesh);
  return mesh;
}

// Caixa com o topo inclinado (torres com coroa chanfrada): o lado +x desce `cut` metros
export function slantBox(w, h, d, cut) {
  const geo = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > h - 0.01 && p.getX(i) > 0) p.setY(i, h - cut);
  geo.computeVertexNormals();
  return geo;
}
