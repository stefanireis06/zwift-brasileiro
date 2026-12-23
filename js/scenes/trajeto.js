import * as THREE from '../../vendor/three.min.js';
import { LoopRoute } from '../route.js';
import { mulberry32, makeSky } from './common.js';
import { QUALITY } from '../look.js';
import { Axis, band, makeStream, nearOtherLeg } from './corridor.js';
import { NIGHT } from './vox.js';

// Motor para um trajeto real feito de mais de um trecho (ex.: rua até a ciclovia, um ramal de ida e
// volta e depois o caminho inteiro para o outro lado).
// spec.eixos = { nome: { points, lift(s), bands, props, landmarks } }, em metros, já no lugar do mapa.
// spec.pernas = [[eixo, de, ate], ...] só a ida; spec.volta = o mesmo para a volta.
// Em cada eixo, lat positivo = esquerda de quem anda no sentido do eixo.

const TRECHO = 900; // as faixas são cortadas em pedaços para desenhar só o que está perto

// Rota com a distância nominal presa a cada ponto: o km da placa e o lugar no mapa nunca se separam
class RotaPresa extends LoopRoute {
  constructor(pts, ds, lap) {
    super(pts.map((p) => [p[0], p[2]]), lap, true);
    this.curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), true, 'centripetal');
    this.ds = ds;
  }
  sample(distance, outPos = this._tmpP, outTangent = this._tmpT) {
    const L = this.length, ds = this.ds, n = ds.length;
    let d = ((distance % L) + L) % L;
    if (d < ds[0]) d += L;
    let a = 0, b = n - 1;
    while (a < b) { const m = (a + b + 1) >> 1; if (ds[m] <= d) a = m; else b = m - 1; }
    const d1 = a + 1 < n ? ds[a + 1] : ds[0] + L;
    const t = ((a + (d - ds[a]) / (d1 - ds[a])) / n) % 1;
    this.curve.getPoint(t, outPos);
    this.curve.getTangent(t, outTangent);
    return { pos: outPos, tangent: outTangent };
  }
  points2D(count) {
    const o = [];
    for (let i = 0; i <= count; i++) { const { pos } = this.sample((i / count) * this.length); o.push([pos.x, pos.z]); }
    return o;
  }
}

export function buildTrajeto(scene, spec) {
  const group = new THREE.Group();
  scene.add(group);
  const lane = spec.lane ?? 1.2;
  const eixos = {};
  for (const k in spec.eixos) eixos[k] = { ...spec.eixos[k], k, axis: new Axis(spec.eixos[k].points, null) };

  // pernas com a distância acumulada
  const legs = [];
  let acc = 0, T = 0;
  for (const [list, back] of [[spec.pernas, false], [spec.volta, true]]) {
    for (const [k, from, to] of list) {
      const e = eixos[k], a = from ?? e.axis.length, b = to ?? e.axis.length, len = Math.abs(b - a);
      legs.push({ e, a, dir: b > a ? 1 : -1, len, d0: acc, back, S0: 0 });
      acc += len;
    }
    if (!back) T = acc;
  }
  const lap = acc;
  // a volta é escrita na mesma régua da ida (S), andando para trás
  for (const l of legs) if (l.back) {
    const o = legs.find((x) => !x.back && x.e === l.e && x.dir === -l.dir && Math.min(x.a, x.a + x.dir * x.len) <= Math.min(l.a, l.a + l.dir * l.len) + 1);
    l.S0 = o.d0 + Math.abs(l.a - o.a);
  }
  const wrap = (d) => ((d % lap) + lap) % lap;
  const legAt = (d) => legs.find((l) => d < l.d0 + l.len) || legs[legs.length - 1];
  const where = (d) => { d = wrap(d); const l = legAt(d); return { l, s: l.a + l.dir * (d - l.d0) }; };

  // rota de quem pedala: sempre na mão direita
  const pts = [], ds = [], p = new THREE.Vector3();
  legs.forEach((l, i) => {
    const prev = legs[(i + legs.length - 1) % legs.length], next = legs[(i + 1) % legs.length];
    const p0 = prev.e === l.e ? 6 : 11, p1 = next.e === l.e ? 6 : 11, n = Math.max(2, Math.ceil(l.len / 22));
    for (let j = 0; j <= n; j++) {
      const x = p0 + (j / n) * (l.len - p0 - p1), s = l.a + l.dir * x;
      l.e.axis.at(s, -lane * l.dir, p);
      pts.push([p.x, l.e.lift ? l.e.lift(s) : 0, p.z]);
      ds.push(l.d0 + x);
    }
  });
  const route = new RotaPresa(pts, ds, lap);

  // Céu, luz e chão
  NIGHT.value = spec.night ?? 0.12;
  const pal = spec.palette;
  scene.background = new THREE.Color(pal.horizon);
  scene.fog = new THREE.Fog(pal.fog || pal.horizon, spec.fogNear ?? 90, spec.fogFar ?? 760);
  const sunDir = new THREE.Vector3(...spec.sunPos).normalize();
  group.add(makeSky(pal.sky, pal.horizon, sunDir, spec.sunGlow || 0));
  group.add(new THREE.HemisphereLight(pal.hemiSky, pal.hemiGround, spec.hemi ?? 1.45));
  const sun = new THREE.DirectionalLight(pal.sun, spec.sunI ?? 2);
  sun.position.set(...spec.sunPos);
  sun.userData.dir = sunDir.clone();
  group.add(sun);
  const base = new THREE.Mesh(new THREE.CircleGeometry(3000, 32).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: pal.ground }));
  base.position.y = -0.3;
  group.add(base);

  const near = nearOtherLeg(...Object.values(eixos).map((e) => e.axis));
  const landmarks = [], parts = []; // parts: pedaços fixos que só aparecem de perto
  const rand = mulberry32(spec.seed || 7);
  for (const e of Object.values(eixos)) {
    for (const b of e.bands || []) {
      const [s0, s1] = b.s || [0, e.axis.length];
      let material = b.material;
      const cut = Math.max(1, Math.round((s1 - s0) / TRECHO));
      for (let i = 0; i < cut; i++) {
        const s = [s0 + ((s1 - s0) * i) / cut, s0 + ((s1 - s0) * (i + 1)) / cut];
        const m = band(e.axis, { ...b, s, material });
        material = m.material;
        group.add(m);
        parts.push({ o: m, e, s, far: 1250 });
      }
    }
    e.axis.grupo = group;
    e.ctx = { axis: e.axis, group, THREE, rand };
    e.open = [];
    for (const lm of e.landmarks || []) {
      const n0 = group.children.length;
      if (lm.build) lm.build(e.ctx, lm.s);
      const news = group.children.slice(n0), bb = new THREE.Box3();
      for (const o of news) { bb.expandByObject(o); parts.push({ o, e, s: [lm.s - 200, lm.s + 200], far: lm.far || 1250 }); }
      const at = lm.at && new THREE.Box3().setFromCenterAndSize(e.axis.at(lm.s, lm.at[0]).setY(lm.at[1] / 2), new THREE.Vector3(1, lm.at[1], 1));
      const box = at || (bb.isEmpty() ? null : bb);
      if (box && lm.look !== false) e.open.push(lm.s);
      if (lm.placa === false) continue;
      const seen = legs.filter((l) => l.e === e && (lm.s - l.a) * l.dir >= 0 && (lm.s - l.a) * l.dir <= l.len);
      seen.forEach((l, i) => landmarks.push({ name: lm.name, fact: lm.fact, look: lm.look, box, d: l.d0 + (lm.s - l.a) * l.dir, ...(i || l.back ? { back: true } : {}) }));
    }
    e.streams = (e.props || []).map((prop) => makeStream(group, e.axis, prop, spec.seed || 7, near, e.open));
  }
  landmarks.sort((a, b) => a.d - b.d);

  // Só o que está perto: posição de quem pedala projetada em cada eixo
  const ends = Object.values(eixos).map((e) => ({ e, s: 0, on: false }));
  let last = '';
  const ahead = spec.ahead ?? 900, behind = spec.behind ?? 160;
  function refresh(d) {
    const w = where(d), key = `${w.l.d0}:${Math.round(w.s / 15)}:${QUALITY.version}`;
    if (key === last) return;
    last = key;
    const me = route.sample(d).pos;
    base.position.x = me.x;
    base.position.z = me.z;
    for (const q of ends) {
      const mine = q.e === w.l.e;
      let dir = w.l.dir;
      if (mine) q.s = w.s;
      else { q.s = q.e.encontro; q.e.axis.at(q.s, 0, p); }
      const dist = mine ? 0 : Math.hypot(p.x - me.x, p.z - me.z);
      q.on = dist < ahead;
      q.dist = dist;
      if (!q.on) { for (const st of q.e.streams) st.fill(-9e5, -8e5, 0); continue; } // vazio
      if (mine && !(q.e.encontro && Math.abs(q.s - q.e.encontro) < 130)) for (const st of q.e.streams) st.fill(q.s - (dir > 0 ? behind : ahead), q.s + (dir > 0 ? ahead : behind), q.s, dir);
      else { const r = ahead - dist * 0.6; for (const st of q.e.streams) st.fill(q.s - r, q.s + r, q.s, 1); } // na esquina aparecem os dois lados
    }
    for (const c of parts) {
      const q = ends.find((x) => x.e === c.e), gap = Math.max(c.s[0] - q.s, q.s - c.s[1], 0) + q.dist;
      c.o.visible = gap < c.far;
    }
  }
  refresh(0);

  // Régua única (S) para a prova: 0 na largada, T na ponta da ida
  const axisS = (d) => { const x = wrap(d), l = legAt(x); return l.back ? l.S0 - (x - l.d0) : x; };
  const onS = (S) => { const l = legs.find((x) => !x.back && S <= x.d0 + x.len) || legs.filter((x) => !x.back).pop(); return { l, s: l.a + l.dir * (Math.max(0, S) - l.d0) }; };
  const axis = {
    length: T,
    at(S, lat = 0, out = new THREE.Vector3()) { const { l, s } = onS(S); l.e.axis.at(s, lat * l.dir, out); out.y = l.e.lift ? l.e.lift(s) : 0; return out; },
    heading(S) { const { l, s } = onS(S); return l.e.axis.heading(s) + (l.dir > 0 ? 0 : Math.PI); },
  };
  const turns = legs.filter((l, i) => legs[i + 1] && legs[i + 1].e === l.e && legs[i + 1].dir === -l.dir).map((l) => l.d0 + l.len);
  return {
    route, axis, landmarks,
    race: { axisS, closed: false, lane, oneWay: T, turns },
    minimap: route.points2D(320),
    update(t, d) {
      refresh(d || 0);
      if (spec.update) { const w = where(d || 0); spec.update(t, w.l.e.k, w.s, eixos); }
    },
  };
}
