import * as THREE from '../vendor/three.min.js';
import { textTex } from './pixel.js';

// Clima de prova: pórtico de largada e de chegada, faixa pintada no asfalto, grades com
// faixas de patrocinadores (marcas fictícias), bandeiras, torcida, placa da etapa,
// retorno nas rotas de ida e volta e confete ao cruzar a chegada.
// Tudo é posto pela geometria real da rota: o centro do pórtico fica no eixo da via
// (as duas mãos, nas rotas de ida e volta) e de frente para quem vem.

const IPE = '#f2c84b', INK = '#1d2a22', GREEN = '#1f6f5c';
const BRANDS = [
  { name: 'IPÊ ENERGIA', bg: '#1f6f5c', fg: '#f2c84b' },
  { name: 'CAFÉ SERRA AZUL', bg: '#2a3f66', fg: '#fff6dc' },
  { name: 'COCO GELADO', bg: '#f6f1e4', fg: '#2f7a4a' },
  { name: 'RÁDIO LITORAL FM', bg: '#e2583e', fg: '#fff6dc' },
];
const CONFETTI = ['#f2c84b', '#2f9a5e', '#ffffff', '#ff8fb6', '#3a7bd5', '#ef8a4a'].map((c) => new THREE.Color(c));
const SHIRTS = ['#f2c84b', '#2f9a5e', '#c8352c', '#2f5d8a', '#efe8d6', '#ef8a4a', '#ffffff', '#3a3f39'].map((c) => new THREE.Color(c));
const SKIN = ['#8a5a3c', '#c99878', '#6b4430', '#e0b48e', '#a8714f'].map((c) => new THREE.Color(c));

function canvasTex(w, h, draw, text = true) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return text ? textTex(t) : t;
}
const FONT = (wt, px) => `${wt} ${px}px Geist, "Helvetica Neue", system-ui, sans-serif`;

function archBanner(text, sub) {
  return canvasTex(1024, 192, (x, w, h) => {
    x.fillStyle = INK;
    x.fillRect(0, 0, w, h);
    // quadriculado nas pontas
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
      x.fillStyle = (i + j) % 2 ? INK : '#fff6dc';
      x.fillRect(i * 32, j * 32, 32, 32);
      x.fillRect(w - 192 + i * 32, j * 32, 32, 32);
    }
    x.fillStyle = IPE;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = FONT(800, 104);
    x.fillText(text, w / 2, sub ? 82 : 100);
    if (sub) {
      x.fillStyle = '#fff6dc';
      x.font = FONT(600, 34);
      x.fillText(sub, w / 2, 160);
    }
  });
}
function brandTex(b) {
  return canvasTex(512, 96, (x, w, h) => {
    x.fillStyle = b.bg;
    x.fillRect(0, 0, w, h);
    x.fillStyle = b.fg;
    x.fillRect(0, h - 10, w, 4);
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = FONT(800, 46);
    x.fillText(b.name, w / 2, h / 2);
  });
}
function stripeTex() {
  return canvasTex(256, 16, (x, w, h) => {
    x.fillStyle = IPE;
    x.fillRect(0, 0, w, h);
    x.fillStyle = GREEN;
    for (const u of [0.18, 0.5, 0.82]) x.fillRect(u * w - 6, 0, 12, h);
  }, false);
}
function checkerTex(cols, rows) {
  const t = canvasTex(cols * 16, rows * 16, (x) => {
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      x.fillStyle = (i + j) % 2 ? '#1b1d1c' : '#f4f1e8';
      x.fillRect(i * 16, j * 16, 16, 16);
    }
  }, false);
  t.magFilter = THREE.NearestFilter;
  return t;
}
function boardTex(title, lines) {
  return canvasTex(512, 320, (x, w, h) => {
    x.fillStyle = '#f6f1e4';
    x.fillRect(0, 0, w, h);
    x.fillStyle = GREEN;
    x.fillRect(0, 0, w, 84);
    x.fillStyle = IPE;
    x.font = FONT(800, 44);
    x.textBaseline = 'middle';
    x.fillText('CIRCUITO IPÊ', 28, 44);
    x.fillStyle = INK;
    x.font = FONT(800, 40);
    x.fillText(title, 28, 136, w - 56);
    x.font = FONT(500, 30);
    lines.forEach((l, i) => x.fillText(l, 28, 196 + i * 44, w - 56));
  });
}
function signTex(text, arrow) {
  return canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = IPE;
    x.fillRect(0, 0, w, h);
    x.strokeStyle = INK;
    x.lineWidth = 12;
    x.strokeRect(10, 10, w - 20, h - 20);
    x.fillStyle = INK;
    x.textAlign = 'center';
    x.font = FONT(800, 46);
    x.fillText(text, w / 2, 90);
    if (arrow) {
      // seta de retorno (U)
      x.lineWidth = 22;
      x.lineCap = 'round';
      x.beginPath();
      x.moveTo(84, 220);
      x.lineTo(84, 160);
      x.arc(128, 160, 44, Math.PI, 0);
      x.lineTo(172, 200);
      x.stroke();
      x.beginPath();
      x.moveTo(146, 186);
      x.lineTo(172, 220);
      x.lineTo(198, 186);
      x.stroke();
    }
  });
}
function clockTex() {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 80;
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.userData = { cv, last: '', text: true };
  return t;
}
function drawClock(t, text) {
  if (t.userData.last === text) return;
  t.userData.last = text;
  const x = t.userData.cv.getContext('2d');
  x.fillStyle = '#101512';
  x.fillRect(0, 0, 256, 80);
  x.fillStyle = '#ff5a3c';
  x.beginPath();
  x.arc(24, 40, 7, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = IPE;
  x.font = '700 50px "Geist Mono", ui-monospace, monospace';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(text, 140, 42);
  t.needsUpdate = true;
}
const fmtClock = (s) => {
  s = Math.max(0, Math.floor(s));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
  const p = (n) => String(n).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(ss)}` : `${p(m)}:${p(ss)}`;
};

const lam = (o) => new THREE.MeshLambertMaterial(o);

// Bandeira "pena" (feather flag): vela curva presa num mastro
function featherGeo() {
  const g = new THREE.PlaneGeometry(0.8, 3, 1, 10);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i); // -1.5..1.5
    const u = (y + 1.5) / 3;
    const x = p.getX(i);
    // topo arredondado e leve curva
    const w = u > 0.8 ? Math.sqrt(Math.max(0, 1 - ((u - 0.8) / 0.2) ** 2)) : 1;
    p.setX(i, (x + 0.4) * w);
    p.setZ(i, Math.sin(u * Math.PI) * 0.12);
    p.setY(i, y + 2.1);
  }
  g.computeVertexNormals();
  return g;
}

export class Race {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.shared = { stripe: stripeTex(), brands: BRANDS.map(brandTex), checker: checkerTex(16, 3), feather: featherGeo() };
    // confete (fixo, reaproveitado entre provas)
    const N = 420;
    this.cf = { n: N, p: new Float32Array(N * 3), v: new Float32Array(N * 3), life: new Float32Array(N), spin: new Float32Array(N * 2), next: 0 };
    this.confetti = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.16, 0.1),
      new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide, fog: true }),
      N
    );
    for (let i = 0; i < N; i++) this.confetti.setColorAt(i, CONFETTI[i % CONFETTI.length]);
    this.confetti.frustumCulled = false;
    this.confetti.count = 0;
    scene.add(this.confetti);
    this._m = new THREE.Matrix4();
    this._q = new THREE.Quaternion();
    this._e = new THREE.Euler();
    this._v = new THREE.Vector3();
    this._s = new THREE.Vector3(1, 1, 1);
    this.crowd = [];
    this.clocks = [];
    this.celebrating = 0;
  }

  clear() {
    for (const o of [...this.group.children]) {
      this.group.remove(o);
      o.traverse((c) => {
        if (c.geometry && c.geometry !== this.shared.feather) c.geometry.dispose();
        if (c.material) {
          for (const m of [].concat(c.material)) {
            if (m.map && !Object.values(this.shared).includes(m.map) && !this.shared.brands.includes(m.map)) m.map.dispose();
            m.dispose();
          }
        }
      });
    }
    this.crowd = [];
    this.clocks = [];
  }

  // Ponto de referência da prova na distância d: centro da via, direção de quem vem e meia largura
  frame(d) {
    const w = this.world, route = w.route;
    const pos = new THREE.Vector3(), tan = new THREE.Vector3();
    route.sample(d, pos, tan);
    const r = w.race;
    let center = pos.clone();
    let heading = Math.atan2(tan.x, tan.z);
    if (r && !r.closed) {
      // ida e volta: centro e direção pelo eixo da via (a curva da volta junta as duas mãos perto da
      // largada e deixava o pórtico e as grades na diagonal)
      const s = r.axisS(d);
      center = w.axis.at(s, 0, new THREE.Vector3());
      const lap = w.route.length, x = ((d % lap) + lap) % lap;
      heading = w.axis.heading(Math.min(Math.max(s, 1), r.oneWay - 1)) + (x < r.oneWay ? 0 : Math.PI);
    }
    const half = this.sceneInfo.raceHalf ?? (r ? (r.closed ? 3.4 : r.lane + 2.6) : 3.6);
    return { center, heading, half };
  }

  // Monta a prova para este cenário e esta meta (metros)
  reset(world, sc, goalM) {
    this.clear();
    this.world = world;
    this.sceneInfo = sc;
    this.goal = goalM;
    this.done = false;
    const start = this.frame(10); // um pouco à frente: na contagem o pórtico aparece logo adiante
    const fin = this.frame(goalM);
    this.sharedLine = start.center.distanceTo(fin.center) < 30;
    const km = (goalM / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
    if (this.sharedLine) {
      this.startArch = this.structure(fin, { text: 'LARGADA', sub: sc.name.toUpperCase(), finish: true, start: true, crowd: 26 });
      // faixa branca da largada também
      this.decal(start, 0.45, null, '#f4f1e8');
    } else {
      this.startArch = this.structure(start, { text: 'LARGADA', sub: sc.name.toUpperCase(), start: true, crowd: 10 });
      this.finishArch = this.structure(fin, { text: 'CHEGADA', sub: `${km} KM`, finish: true, crowd: 30 });
    }
    this.board(start, sc, km);
    // placas de quilometragem na beira da rota, à direita de quem vem
    for (let k = 1; k * 1000 < goalM - 60; k++) this.kmSign(this.frame(k * 1000), k);
    const r = world.race;
    // retorno: só quando a meta passa da ponta da ida
    if (r && !r.closed) for (const L of r.turns || [r.oneWay]) if (goalM > L - 20) this.turnaround(L);
    this.group.traverse((o) => {
      if (o.isMesh && !o.userData.decal) o.castShadow = true;
      if (o.isMesh) o.receiveShadow = true;
    });
  }

  decal(f, depth, map, color) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(f.half * 2 - 0.3, depth).rotateX(-Math.PI / 2),
      lam({ color: color || '#ffffff', map, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
    );
    m.position.copy(f.center).setY(0.08);
    m.rotation.y = f.heading;
    m.userData.decal = true;
    this.group.add(m);
    return m;
  }

  structure(f, o) {
    const g = new THREE.Group();
    g.position.copy(f.center);
    g.rotation.y = f.heading;
    this.group.add(g);
    const W = f.half + 0.8, H = 5.8;
    // arco inflável: meia elipse com tubo grosso, listrado
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI;
      pts.push(new THREE.Vector3(Math.cos(a) * W, Math.sin(a) * H, 0));
    }
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.6, 12),
      lam({ color: '#ffffff', map: this.shared.stripe, emissive: '#3a2a00', emissiveIntensity: 0.25 })
    );
    g.add(tube);
    // sapatas
    for (const s of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.35, 14), lam({ color: '#2a2f2b' }));
      foot.position.set(s * W, 0.17, 0);
      g.add(foot);
    }
    // faixa do pórtico (mesma arte dos dois lados)
    const bw = W * 1.3, bh = bw / 5.33;
    const tex = archBanner(o.text, o.sub);
    const side = lam({ color: INK });
    const face = lam({ map: tex });
    const banner = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.08), [side, side, side, side, face, face]);
    banner.position.y = H - bh / 2 - 0.9;
    g.add(banner);
    g.userData.banner = banner;
    g.userData.half = f.half;
    g.userData.face = face;
    // relógio de tempo de prova em cima do arco
    if (o.start) {
      const ct = clockTex();
      drawClock(ct, '00:00');
      const cm = lam({ map: ct, emissive: '#ffffff', emissiveMap: ct, emissiveIntensity: 0.6 });
      const box = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.7, 0.3), [side, side, side, side, cm, cm]);
      box.position.y = H + 0.85;
      g.add(box);
      this.clocks.push(ct);
    }
    // pintura no chão
    if (o.finish) this.decal(f, 1.6, this.shared.checker);
    else this.decal(f, 0.45, null, '#f4f1e8');
    // grades com faixas de patrocinadores, dos dois lados, antes e depois do pórtico
    const bx = f.half + 0.1;
    const zs = [];
    for (let z = -40; z <= 16; z += 2.5) if (Math.abs(z) > 1.8) zs.push(z);
    const per = BRANDS.map(() => []);
    zs.forEach((z, i) => {
      for (const s of [-1, 1]) per[(i + (s > 0 ? 1 : 3)) % BRANDS.length].push([s * bx, z, s]);
    });
    const panelGeo = new THREE.BoxGeometry(0.05, 0.9, 2.3).translate(0, 0.65, 0);
    per.forEach((list, k) => {
      const mat = lam({ color: '#ffffff', map: this.shared.brands[k] });
      const m = new THREE.InstancedMesh(panelGeo, mat, list.length);
      // a caixa fica alinhada à via (comprimento em z); cada face lateral lê certo vista de fora
      list.forEach(([x, z], i) => m.setMatrixAt(i, this._m.makeTranslation(x, 0, z)));
      g.add(m);
    });
    // pés das grades
    const legs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.2, 0.08).translate(0, 0.1, 0), lam({ color: '#9aa09a' }), zs.length * 2);
    let li = 0;
    for (const z of zs) for (const s of [-1, 1]) legs.setMatrixAt(li++, this._m.makeTranslation(s * bx, 0, z));
    g.add(legs);
    // bandeiras-pena
    const fz = [-30, -18, -8, 6, 14];
    const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.03, 3.8, 5).translate(0, 1.9, 0), lam({ color: '#cfd3cf' }), fz.length * 2);
    const flags = new THREE.InstancedMesh(this.shared.feather, lam({ color: '#ffffff', side: THREE.DoubleSide }), fz.length * 2);
    let fi = 0;
    fz.forEach((z, i) => {
      for (const s of [-1, 1]) {
        const x = s * (f.half + 1.3);
        poles.setMatrixAt(fi, this._m.makeTranslation(x, 0, z));
        this._q.setFromEuler(this._e.set(0, s > 0 ? Math.PI / 2 : -Math.PI / 2, 0));
        this._m.compose(this._v.set(x, 0, z), this._q, this._s.set(1, 1, 1));
        flags.setMatrixAt(fi, this._m);
        flags.setColorAt(fi, new THREE.Color([IPE, '#2f9a5e', '#ffffff', '#e2583e'][(i + (s > 0 ? 0 : 2)) % 4]));
        fi++;
      }
    });
    g.add(poles, flags);
    g.userData.flags = flags;
    // torcida atrás das grades
    if (o.crowd) this.crowdAt(g, f, o.crowd, o.finish ? 1 : 0.6);
    return g;
  }

  crowdAt(g, f, n, energy) {
    const rnd = mulberry(Math.round(f.center.x * 7 + f.center.z * 13));
    const legs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.13, 0.85, 6).translate(0, 0.42, 0), lam({ color: '#2b2d30' }), n);
    const body = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.19, 0.23, 0.62, 8).translate(0, 0.31, 0), lam({ color: '#ffffff' }), n);
    const head = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.13, 1), lam({ color: '#ffffff' }), n);
    const arms = new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 0.09, 0.09), lam({ color: '#ffffff' }), n);
    for (const m of [legs, body, head, arms]) m.frustumCulled = false;
    const list = [];
    for (let i = 0; i < n; i++) {
      const s = i % 2 ? 1 : -1;
      const x = s * (f.half + 0.8 + rnd() * 1.8);
      const z = -32 + rnd() * 30;
      const shirt = SHIRTS[Math.floor(rnd() * SHIRTS.length)], skin = SKIN[Math.floor(rnd() * SKIN.length)];
      body.setColorAt(i, shirt);
      arms.setColorAt(i, skin);
      head.setColorAt(i, skin);
      list.push({ x, z, s, ph: rnd() * 6, k: 0.9 + rnd() * 0.2 });
    }
    g.add(legs, body, head, arms);
    this.crowd.push({ g, list, legs, body, head, arms, energy });
  }

  board(f, sc, km) {
    const g = new THREE.Group();
    const p = f.center.clone();
    const left = new THREE.Vector3(Math.cos(f.heading), 0, -Math.sin(f.heading));
    const fwd = new THREE.Vector3(Math.sin(f.heading), 0, Math.cos(f.heading));
    p.addScaledVector(left, -(f.half + 3.2)).addScaledVector(fwd, -16);
    g.position.copy(p);
    g.rotation.y = f.heading + Math.PI + 0.5;
    const tex = boardTex(sc.name, [`Etapa de ${km} km`, sc.mode === 'bike' ? 'Ciclismo' : 'Corrida de rua']);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2, 0.1), [0, 0, 0, 0, 0, 0].map((_, i) => (i === 4 ? lam({ map: tex }) : lam({ color: '#e8e2d2' }))));
    panel.position.y = 2.2;
    const legGeo = new THREE.BoxGeometry(0.12, 1.4, 0.12).translate(0, 0.7, 0);
    for (const s of [-1, 1]) {
      const l = new THREE.Mesh(legGeo, lam({ color: '#5b5f5a' }));
      l.position.x = s * 1.3;
      g.add(l);
    }
    g.add(panel);
    this.group.add(g);
  }

  kmSign(f, k) {
    const g = new THREE.Group();
    const left = new THREE.Vector3(Math.cos(f.heading), 0, -Math.sin(f.heading));
    g.position.copy(f.center).addScaledVector(left, -(f.half + 1.1));
    g.rotation.y = f.heading + Math.PI;
    const tex = canvasTex(192, 256, (x, w, h) => {
      x.fillStyle = '#1f4f8a';
      x.fillRect(0, 0, w, h);
      x.strokeStyle = '#f6f1e4';
      x.lineWidth = 8;
      x.strokeRect(10, 10, w - 20, h - 20);
      x.fillStyle = '#f6f1e4';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.font = FONT(800, k > 9 ? 96 : 120);
      x.fillText(String(k), w / 2, 108);
      x.font = FONT(700, 54);
      x.fillText('km', w / 2, 196);
    });
    const face = lam({ map: tex }), edge = lam({ color: '#173c6a' });
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.4, 0.08), [edge, edge, edge, edge, face, face]);
    panel.position.y = 2.1;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.1, 6).translate(0, 1.05, 0), lam({ color: '#8d938d' }));
    g.add(post, panel);
    this.group.add(g);
  }

  turnaround(L) {
    const axis = this.world.axis;
    const cone = new THREE.ConeGeometry(0.22, 0.7, 10).translate(0, 0.35, 0);
    const cones = new THREE.InstancedMesh(cone, lam({ color: '#ef7a2e' }), 14);
    const p = new THREE.Vector3();
    for (let i = 0; i < 14; i++) {
      axis.at(L - 70 + i * 5, 0, p);
      cones.setMatrixAt(i, this._m.makeTranslation(p.x, 0, p.z));
    }
    this.group.add(cones);
    // placa de retorno no fim da ida, de frente para quem chega
    const g = new THREE.Group();
    axis.at(L - 2, 0, p);
    g.position.copy(p);
    g.rotation.y = axis.heading(L - 2) + Math.PI;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6).translate(0, 1.3, 0), lam({ color: '#5b5f5a' }));
    const sign = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 0.06), [0, 0, 0, 0, 0, 0].map((_, i) => (i === 4 ? lam({ map: signTex('RETORNO', true) }) : lam({ color: INK }))));
    sign.position.y = 3.1;
    g.add(post, sign);
    this.group.add(g);
  }

  // Confete saindo do topo do pórtico
  burst(arch, count, power = 1) {
    if (!arch) return;
    const c = this.cf, origin = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      const j = c.next;
      c.next = (c.next + 1) % c.n;
      const side = Math.random() < 0.5 ? -1 : 1;
      // metade sai do topo do arco, metade dos canhões no pé do arco
      if (i % 2) arch.localToWorld(origin.set(side * (1 + Math.random() * 2.5), 5.2 + Math.random() * 0.8, 0.5));
      else arch.localToWorld(origin.set(side * (arch.userData.half - 0.2), 0.8, 1.2));
      c.p.set([origin.x, origin.y, origin.z], j * 3);
      const a = Math.random() * Math.PI * 2;
      const sp = (1.5 + Math.random() * 3) * power;
      const fw = new THREE.Vector3(Math.sin(arch.rotation.y), 0, Math.cos(arch.rotation.y));
      c.v.set([Math.cos(a) * sp * 0.6 + fw.x * 2.5 * power, (3 + Math.random() * 4) * power, Math.sin(a) * sp * 0.6 + fw.z * 2.5 * power], j * 3);
      c.life[j] = 3 + Math.random() * 2;
      c.spin[j * 2] = Math.random() * 6;
      c.spin[j * 2 + 1] = 2 + Math.random() * 6;
    }
  }

  start() {
    this.burst(this.startArch, 90, 0.8);
  }

  celebrate() {
    this.done = true;
    this.celebrating = 3;
    const arch = this.finishArch || this.startArch;
    if (this.sharedLine) this.setBanner(arch, 'CHEGADA', `${(this.goal / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} KM`);
    this.burst(arch, 220, 1.1);
  }

  setBanner(arch, text, sub) {
    if (!arch || arch.userData.text === text) return;
    arch.userData.text = text;
    const f = arch.userData.face;
    f.map.dispose();
    f.map = archBanner(text, sub);
    f.needsUpdate = true;
  }

  update(t, dt, dist, elapsed, active) {
    for (const c of this.clocks) drawClock(c, fmtClock(active ? elapsed : 0));
    // pórtico compartilhado vira CHEGADA na segunda metade
    if (this.sharedLine && active && dist > this.goal * 0.5)
      this.setBanner(this.startArch, 'CHEGADA', `${(this.goal / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} KM`);
    if (this.celebrating > 0) {
      this.celebrating -= dt;
      if (Math.random() < dt * 6) this.burst(this.finishArch || this.startArch, 18, 0.9);
    }
    // torcida: pula e balança os braços; mais forte perto de quem passa e na festa
    for (const cr of this.crowd) {
      const near = this.world.route.sample(dist).pos.distanceTo(cr.g.position) < 60;
      if (!near && this.celebrating <= 0) continue;
      const e = cr.energy * (this.celebrating > 0 ? 1.6 : 1);
      cr.list.forEach((pp, i) => {
        const hop = Math.max(0, Math.sin(t * 7 * pp.k + pp.ph)) * 0.12 * e;
        const look = pp.s > 0 ? -Math.PI / 2 : Math.PI / 2;
        this._q.setFromEuler(this._e.set(0, look, 0));
        this._s.set(1, 1, 1);
        cr.legs.setMatrixAt(i, this._m.compose(this._v.set(pp.x, hop, pp.z), this._q, this._s));
        cr.body.setMatrixAt(i, this._m.compose(this._v.set(pp.x, hop + 0.85, pp.z), this._q, this._s));
        cr.head.setMatrixAt(i, this._m.compose(this._v.set(pp.x, hop + 1.62, pp.z), this._q, this._s));
        const wave = 1.2 + Math.sin(t * 9 * pp.k + pp.ph) * 0.35 * e;
        this._q.setFromEuler(this._e.set(0, look, 0));
        const armQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, wave * 0.5));
        this._q.multiply(armQ);
        cr.arms.setMatrixAt(i, this._m.compose(this._v.set(pp.x, hop + 1.42, pp.z), this._q, this._s.set(1, 1, 1)));
      });
      for (const m of [cr.legs, cr.body, cr.head, cr.arms]) m.instanceMatrix.needsUpdate = true;
    }
    // confete
    const c = this.cf;
    let n = 0;
    for (let j = 0; j < c.n; j++) {
      if (c.life[j] <= 0) continue;
      c.life[j] -= dt;
      const k = j * 3;
      c.v[k] *= 1 - 1.2 * dt;
      c.v[k + 2] *= 1 - 1.2 * dt;
      c.v[k + 1] = Math.max(-1.1, c.v[k + 1] - 5 * dt);
      c.p[k] += (c.v[k] + Math.sin(t * 3 + j) * 0.4) * dt;
      c.p[k + 1] += c.v[k + 1] * dt;
      c.p[k + 2] += c.v[k + 2] * dt;
      if (c.p[k + 1] < 0.05) {
        c.p[k + 1] = 0.05;
        c.v[k] = c.v[k + 2] = 0;
      }
      this._q.setFromEuler(this._e.set(c.spin[j * 2] + t * c.spin[j * 2 + 1], t * 2 + j, 0));
      this._m.compose(this._v.set(c.p[k], c.p[k + 1], c.p[k + 2]), this._q, this._s.set(1, 1, 1));
      this.confetti.setMatrixAt(n, this._m);
      this.confetti.setColorAt(n, CONFETTI[j % CONFETTI.length]);
      n++;
    }
    this.confetti.count = n;
    this.confetti.instanceMatrix.needsUpdate = true;
    if (this.confetti.instanceColor) this.confetti.instanceColor.needsUpdate = true;
    // bandeiras balançam
    for (const g of [this.startArch, this.finishArch]) {
      if (g) g.userData.banner.position.y = 5.8 - g.userData.banner.geometry.parameters.height / 2 - 0.9 + Math.sin(t * 2) * 0.03;
    }
  }
}

function mulberry(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
