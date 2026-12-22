import * as THREE from '../vendor/three.min.js';
import { textTex } from './pixel.js';

// Camada de jogo: flores de ipê pelo caminho, portais a cada km, sequência (combo),
// XP, níveis e dias seguidos. A esteira não tem volante, então o "controle" é o ritmo:
// as flores só contam enquanto você está no ritmo programado (ou acima dele).

const STORE = 'treino-br:game';
const IPE = new THREE.Color('#f2c84b');
const PINK = new THREE.Color('#ff8fb6');
const WILT = new THREE.Color('#8b8676');

export function loadGame() {
  let g = null;
  try {
    g = JSON.parse(localStorage.getItem(STORE));
  } catch {}
  return { xp: 0, flowers: 0, days: [], ...(g || {}) };
}
function saveGame(g) {
  try {
    localStorage.setItem(STORE, JSON.stringify(g));
  } catch {}
}

// Nível n exige 400·n XP para passar ao seguinte (cresce devagar)
export function levelOf(xp) {
  let lvl = 1, need = 400, rest = xp;
  while (rest >= need) {
    rest -= need;
    lvl++;
    need = 400 * lvl;
  }
  return { level: lvl, into: rest, need, pct: rest / need };
}

const dayKey = (t) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
// Dias seguidos com treino até hoje (ou até ontem, se hoje ainda não treinou)
export function dayStreak(g, now = Date.now()) {
  const set = new Set(g.days);
  let d = new Date(now);
  if (!set.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (set.has(dayKey(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

// Fecha o treino: soma XP, guarda o dia e devolve o resumo para a tela final
export function settle({ km, flowers, total, goalDone, planDone, prs }) {
  const g = loadGame();
  const before = levelOf(g.xp);
  const stars = [
    { on: goalDone, label: 'Meta completa' },
    { on: total > 0 && flowers / total >= 0.85, label: 'No ritmo o treino todo' },
    { on: planDone || prs > 0, label: planDone ? 'Treino do plano' : 'Recorde' },
  ];
  const nStars = stars.filter((s) => s.on).length;
  const xp = Math.round(km * 100) + flowers * 2 + nStars * 60 + (prs ? 120 : 0);
  g.xp += xp;
  g.flowers += flowers;
  const k = dayKey(Date.now());
  if (!g.days.includes(k)) g.days = [...g.days.slice(-120), k];
  saveGame(g);
  const after = levelOf(g.xp);
  return { xp, stars, before, after, up: after.level > before.level, streak: dayStreak(g) };
}

// ---------- Objetos no mundo ----------
function flowerGeometry() {
  // cinco pétalas arredondadas + miolo, em pé, virada para a câmera que vem atrás
  const parts = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const p = new THREE.SphereGeometry(0.17, 10, 6);
    p.scale(1, 1.35, 0.45);
    p.translate(0, 0.2, 0);
    p.rotateZ(a);
    parts.push(p);
  }
  const core = new THREE.SphereGeometry(0.11, 10, 8);
  core.scale(1, 1, 0.8);
  core.translate(0, 0, 0.05);
  parts.push(core);
  return mergeGeos(parts);
}
function mergeGeos(list) {
  let n = 0;
  for (const g of list) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  const idx = [];
  let o = 0;
  for (const g of list) {
    const gi = g.toNonIndexed ? g : g;
    pos.set(gi.attributes.position.array, o * 3);
    nor.set(gi.attributes.normal.array, o * 3);
    if (gi.index) for (const v of gi.index.array) idx.push(v + o);
    o += gi.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setIndex(idx);
  return out;
}

function bannerTexture(text, sub) {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 128;
  const x = cv.getContext('2d');
  x.fillStyle = '#f2c84b';
  x.fillRect(0, 0, 512, 128);
  // listras de faixa de chegada nas pontas
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
    x.fillStyle = (i + j) % 2 ? '#2a2005' : '#fff6dc';
    x.fillRect(i * 16, j * 64, 16, 64);
    x.fillRect(512 - 64 + i * 16, j * 64, 16, 64);
  }
  x.fillStyle = '#2a2005';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.font = '700 64px Geist, system-ui, sans-serif';
  x.fillText(text, 256, sub ? 54 : 66);
  if (sub) {
    x.font = '600 26px Geist, system-ui, sans-serif';
    x.fillText(sub, 256, 104);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return textTex(t);
}

function makeGate() {
  const g = new THREE.Group();
  const post = new THREE.MeshLambertMaterial({ color: '#1f6f5c' });
  const cap = new THREE.MeshLambertMaterial({ color: '#f2c84b', emissive: '#5a4200', emissiveIntensity: 0.4 });
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 4.4, 10), post);
    p.position.set(s * 3.4, 2.2, 0);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), cap);
    ball.position.set(s * 3.4, 4.55, 0);
    g.add(p, ball);
  }
  const mat = new THREE.MeshBasicMaterial({ map: bannerTexture('KM 1'), side: THREE.DoubleSide });
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.6), mat);
  banner.position.y = 3.6;
  banner.rotation.y = Math.PI;
  g.add(banner);
  g.userData.banner = banner;
  g.visible = false;
  return g;
}

export class Game {
  constructor(scene) {
    this.scene = scene;
    this.mesh = new THREE.InstancedMesh(
      flowerGeometry(),
      new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#6a4a00', emissiveIntensity: 0.55 }),
      40
    );
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    scene.add(this.mesh);
    this.gates = [makeGate(), makeGate()];
    this.gates.forEach((g) => scene.add(g));
    // faíscas ao colher
    const n = 160;
    this.sparkPos = new Float32Array(n * 3);
    this.sparkVel = new Float32Array(n * 3);
    this.sparkLife = new Float32Array(n);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.sparkPos, 3));
    const cv = document.createElement('canvas');
    cv.width = cv.height = 32;
    const cx = cv.getContext('2d');
    const gr = cx.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,250,220,1)');
    gr.addColorStop(0.4, 'rgba(255,214,90,0.9)');
    gr.addColorStop(1, 'rgba(255,214,90,0)');
    cx.fillStyle = gr;
    cx.fillRect(0, 0, 32, 32);
    this.sparks = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.22, map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.sparks.frustumCulled = false;
    scene.add(this.sparks);
    this.sparkNext = 0;
    this._m = new THREE.Matrix4();
    this._q = new THREE.Quaternion();
    this._p = new THREE.Vector3();
    this._t = new THREE.Vector3();
    this._s = new THREE.Vector3();
    this._e = new THREE.Euler();
    this.active = false;
  }

  // flores de um trecho andado com o app fora da tela
  between(a, b) {
    return this.list.reduce((s, f) => s + (f.d > a && f.d <= b ? f.v : 0), 0);
  }
  // retoma no meio da rota sem colher o que ficou para trás
  resume(dist, flowers) {
    this.next = this.list.findIndex((f) => f.d > dist);
    if (this.next < 0) this.next = this.list.length;
    this.flowers = flowers;
    this.km = Math.floor(dist / 1000);
  }
  reset(route, goalM) {
    this.route = route;
    this.goal = goalM;
    this.list = [];
    // trilhas de 5 flores a cada 80 m; a cada 500 m uma flor rosa que vale 10
    for (let d = 60; d < goalM - 10; d += 80) {
      for (let i = 0; i < 5; i++) this.list.push({ d: d + i * 5, v: 1, got: false });
    }
    for (let d = 500; d < goalM - 20; d += 500) this.list.push({ d: d - 20, v: 10, big: true, got: false });
    this.list.sort((a, b) => a.d - b.d);
    this.next = 0;
    this.flowers = 0;
    this.total = this.list.reduce((a, f) => a + f.v, 0);
    this.streak = 0;
    this.mult = 1;
    this.km = 0;
    this.active = true;
    this.gateKm = [-1, -1];
  }

  hide() {
    this.active = false;
    this.mesh.count = 0;
    this.gates.forEach((g) => (g.visible = false));
  }

  breakStreak() {
    if (this.streak) {
      this.streak = 0;
      this.mult = 1;
      return true;
    }
    return false;
  }

  // dist: metros andados; onPace: está no ritmo programado
  update(t, dt, dist, onPace) {
    const ev = [];
    if (!this.active) return ev;
    const { route, _p: p, _t: tan } = this;
    // colhe o que ficou para trás
    while (this.next < this.list.length && this.list[this.next].d <= dist + 0.3) {
      const f = this.list[this.next++];
      if (onPace) {
        f.got = true;
        this.streak += f.v === 1 ? 1 : 5;
        const m = Math.min(5, 1 + Math.floor(this.streak / 15));
        if (m > this.mult) ev.push({ type: 'combo', mult: m });
        this.mult = m;
        this.flowers += f.v;
        ev.push({ type: 'flower', big: !!f.big, value: f.v });
        route.sample(f.d, p, tan);
        this.burst(p.x, p.y + 1.1, p.z, f.big ? 40 : 12);
      } else if (this.breakStreak()) ev.push({ type: 'break' });
    }
    // flores visíveis à frente
    let n = 0;
    for (let i = this.next; i < this.list.length && n < 40; i++) {
      const f = this.list[i];
      if (f.d > dist + 160) break;
      route.sample(f.d, p, tan);
      const bob = Math.sin(t * 2.4 + f.d) * 0.1;
      const sc = (f.big ? 1.9 : 1) * (0.85 + 0.15 * Math.sin(t * 5 + f.d));
      this._e.set(0, Math.atan2(tan.x, tan.z) + Math.PI + Math.sin(t * 1.5 + f.d) * 0.5, t * 0.8 + f.d);
      this._q.setFromEuler(this._e);
      this._s.setScalar(sc);
      p.y += (f.big ? 1.5 : 1.15) + bob;
      this._m.compose(p, this._q, this._s);
      this.mesh.setMatrixAt(n, this._m);
      this.mesh.setColorAt(n, onPace ? (f.big ? PINK : IPE) : WILT);
      n++;
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;

    // portais: próximo km e a chegada
    const k = Math.floor(dist / 1000);
    if (k > this.km) {
      this.km = k;
      ev.push({ type: 'km', km: k });
      route.sample(k * 1000, p, tan);
      this.burst(p.x, p.y + 3.6, p.z, 60);
    }
    const nextKm = (k + 1) * 1000;
    this.placeGate(0, nextKm < this.goal - 50 ? nextKm : -1, `KM ${k + 1}`);
    // a chegada agora é o pórtico da prova (race.js)
    this.gates[1].visible = false;
    this.gates.forEach((g) => {
      if (g.visible) g.userData.banner.position.y = 3.6 + Math.sin(t * 2) * 0.04;
    });
    this.updateSparks(dt);
    return ev;
  }

  placeGate(i, d, text, sub) {
    const g = this.gates[i];
    if (d < 0) {
      g.visible = false;
      return;
    }
    if (this.gateKm[i] !== d) {
      this.gateKm[i] = d;
      const old = g.userData.banner.material.map;
      g.userData.banner.material.map = bannerTexture(text, sub);
      g.userData.banner.material.needsUpdate = true;
      old?.dispose();
      const { _p: p, _t: tan } = this;
      this.route.sample(d, p, tan);
      g.position.copy(p);
      g.rotation.y = Math.atan2(tan.x, tan.z);
    }
    g.visible = true;
  }

  burst(x, y, z, count) {
    for (let i = 0; i < count; i++) {
      const j = this.sparkNext;
      this.sparkNext = (this.sparkNext + 1) % this.sparkLife.length;
      this.sparkPos.set([x, y, z], j * 3);
      const a = Math.random() * Math.PI * 2, u = Math.random() * 2 - 1, sp = 1 + Math.random() * 1.6;
      const r = Math.sqrt(1 - u * u);
      this.sparkVel.set([Math.cos(a) * r * sp, Math.abs(u) * sp + 1.2, Math.sin(a) * r * sp], j * 3);
      this.sparkLife[j] = 0.7 + Math.random() * 0.4;
    }
  }

  updateSparks(dt) {
    const P = this.sparkPos, V = this.sparkVel, L = this.sparkLife;
    let alive = 0;
    for (let j = 0; j < L.length; j++) {
      if (L[j] <= 0) {
        P[j * 3 + 1] = -999;
        continue;
      }
      alive++;
      L[j] -= dt;
      V[j * 3 + 1] -= 6 * dt;
      P[j * 3] += V[j * 3] * dt;
      P[j * 3 + 1] += V[j * 3 + 1] * dt;
      P[j * 3 + 2] += V[j * 3 + 2] * dt;
    }
    this.sparks.visible = alive > 0;
    this.sparks.geometry.attributes.position.needsUpdate = true;
  }
}
