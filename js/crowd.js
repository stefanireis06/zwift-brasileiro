import * as THREE from '../vendor/three.min.js';

// Gente se mexendo perto de quem corre: pessoas caminhando, correndo e passeando com o cachorro nas
// calçadas, nos dois sentidos. Na ciclovia do Rio Pinheiros só passam ciclistas.
// Um grupo pequeno de figuras animadas é reaproveitado: quem fica para trás volta lá na frente.

const CONFIG = {
  ibirapuera: { offs: [-2.4, 2.4], n: 12 },
  centro: { offs: [-7.5, -5, 5, 7.5], n: 16 },
  ipanema: { offs: [-4.5, -3, 3, 4.5], n: 14 },
  paineiras: { offs: [-2.4, 2.4], n: 8 },
  salvador: { offs: [-3.8, 3.8], n: 12 },
  lagoa: { offs: [-2.6, 2.6], n: 12 },
  aterro: { offs: [3.6, 4.8], n: 12 },
  pinheiros: { offs: [-1.1, 1.1], n: 8, kind: 'bike' },
};

const SKIN = ['#e2b598', '#c99878', '#a8714f', '#7a4f36', '#f0c8a8', '#8c5a3c'];
const SHIRT = ['#c8352c', '#2f5d8a', '#e9bd3c', '#f2f0ea', '#3a3f39', '#d27a3e', '#5f8d43', '#e07aa0', '#6fa8dc'];
const PANTS = ['#2b2d30', '#3a4a6a', '#1d1d1d', '#6a5a4a', '#2f3a40'];
const HAIR = ['#2a1c15', '#1a1412', '#6a4a2a', '#c9a060', '#3a2a20'];

const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
const pick = (a, r) => a[Math.floor(r * a.length) % a.length];

function limb(len, r0, r1, m) {
  // peça lisa pendurada pela ponta de cima
  const g = new THREE.CapsuleGeometry((r0 + r1) / 2, len, 3, 8).translate(0, -len / 2, 0);
  return new THREE.Mesh(g, m);
}

function makeWalker(rnd) {
  const g = new THREE.Group();
  const skin = lam(pick(SKIN, rnd())), shirt = lam(pick(SHIRT, rnd())), pants = lam(pick(PANTS, rnd())), hairM = lam(pick(HAIR, rnd()));
  const tall = 0.92 + rnd() * 0.16;
  const hips = new THREE.Group();
  hips.position.y = 0.9 * tall;
  g.add(hips);
  const legs = [-1, 1].map((sx) => {
    const l = limb(0.78 * tall, 0.07, 0.055, pants);
    l.position.set(sx * 0.08, 0, 0);
    const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.12, 2, 6).rotateX(Math.PI / 2), lam('#eeeeee'));
    shoe.position.set(0, -0.84 * tall, 0.04);
    l.add(shoe);
    hips.add(l);
    return l;
  });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.36, 3, 10), shirt);
  torso.scale.z = 0.7;
  torso.position.y = 0.33;
  hips.add(torso);
  const arms = [-1, 1].map((sx) => {
    const a = new THREE.Group();
    a.position.set(sx * 0.19, 0.55, 0);
    const up = limb(0.26, 0.05, 0.045, shirt);
    const fore = limb(0.3, 0.04, 0.035, skin);
    fore.position.y = -0.3;
    a.add(up, fore);
    hips.add(a);
    return a;
  });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), skin);
  head.scale.set(0.92, 1.08, 1);
  head.position.y = 0.8;
  hips.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.118, 14, 10, 0, Math.PI * 2, 0, Math.PI * (rnd() < 0.5 ? 0.55 : 0.7)), hairM);
  hair.position.set(0, 0.82, -0.012);
  hair.rotation.x = -0.25;
  hips.add(hair);
  if (rnd() < 0.45) {
    const long = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), hairM);
    long.scale.set(1.05, 1.7, 0.6);
    long.position.set(0, 0.68, -0.07);
    hips.add(long);
  }
  return { g, hips, legs, arms, torso };
}

function makeDog(rnd) {
  const g = new THREE.Group();
  const m = lam(pick(['#c9a060', '#2a2a2a', '#f2ead8', '#8a5a3a'], rnd()));
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.3, 3, 8).rotateX(Math.PI / 2), m);
  body.position.y = 0.32;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), m);
  head.position.set(0, 0.45, 0.25);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), m);
  snout.position.set(0, 0.42, 0.34);
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.15, 2, 5), m);
  tail.position.set(0, 0.45, -0.24);
  tail.rotation.x = -0.7;
  g.add(body, head, snout, tail);
  const legs = [];
  for (const [x, z] of [[-0.07, 0.15], [0.07, 0.15], [-0.07, -0.15], [0.07, -0.15]]) {
    const l = limb(0.24, 0.03, 0.025, m);
    l.position.set(x, 0.28, z);
    g.add(l);
    legs.push(l);
  }
  return { g, legs, tail };
}

function makeCyclist(rnd) {
  const g = new THREE.Group();
  const dark = lam('#202322'), frameM = lam(pick(['#c8352c', '#2f5d8a', '#e9bd3c', '#1f6f5c', '#f2f0ea'], rnd()));
  for (const z of [-0.5, 0.5]) {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.022, 6, 20), dark);
    w.rotation.y = Math.PI / 2;
    w.position.set(0, 0.34, z);
    g.add(w);
  }
  const tube = (a, b, r = 0.022) => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, va.distanceTo(vb), 6), frameM);
    t.position.copy(va).add(vb).multiplyScalar(0.5);
    t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
    g.add(t);
  };
  tube([0, 0.32, -0.06], [0, 0.86, -0.24]);
  tube([0, 0.86, -0.24], [0, 0.86, 0.36]);
  tube([0, 0.32, -0.06], [0, 0.72, 0.4]);
  tube([0, 0.34, -0.5], [0, 0.32, -0.06], 0.014);
  tube([0, 0.34, 0.5], [0, 0.86, 0.36], 0.016);
  tube([-0.2, 0.98, 0.36], [0.2, 0.98, 0.36], 0.014);
  const w = makeWalker(rnd);
  w.hips.position.set(0, 1.0, -0.24);
  w.torso.parent.rotation.x = 0;
  w.torso.rotation.x = 0.0;
  w.hips.rotation.x = 0;
  const lean = new THREE.Group();
  // inclina só o tronco: braços e cabeça vão junto
  for (const o of [w.torso, ...w.arms, ...w.hips.children.filter((c) => c.isMesh && c !== w.torso && !w.legs.includes(c))]) lean.add(o);
  lean.rotation.x = 0.7;
  w.hips.add(lean);
  for (const a of w.arms) a.rotation.x = -0.75;
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), lam(pick(['#f2f0ea', '#2a2a2a', '#e9bd3c', '#c8352c'], rnd())));
  helmet.position.set(0, 0.84, 0);
  lean.add(helmet);
  g.add(w.g);
  w.g.position.y = 0;
  return { g, rider: w, lean };
}

export class Crowd {
  constructor(scene) {
    this.group = new THREE.Group();
    scene.add(this.group);
    this.items = [];
    this.pos = new THREE.Vector3();
    this.tan = new THREE.Vector3();
  }

  reset(world, sc) {
    for (const it of this.items) this.group.remove(it.obj.g, ...(it.dog ? [it.dog.g] : []));
    this.items = [];
    this.route = world.route;
    const cfg = CONFIG[sc.id];
    if (!cfg) return;
    let seed = 17;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < cfg.n; i++) {
      const bike = cfg.kind === 'bike';
      const obj = bike ? makeCyclist(rnd) : makeWalker(rnd);
      obj.g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      this.group.add(obj.g);
      const r = rnd();
      // tipo: caminhada (maioria), corrida ou passeio com cachorro
      const type = bike ? 'bike' : r < 0.6 ? 'walk' : r < 0.85 ? 'jog' : 'dog';
      const dir = rnd() < 0.5 ? 1 : -1;
      const off = cfg.offs[i % cfg.offs.length] + (rnd() - 0.5) * 0.5;
      const speed = (type === 'bike' ? 18 + rnd() * 10 : type === 'jog' ? 8 + rnd() * 3 : 4 + rnd() * 1.4) / 3.6;
      let dog = null;
      if (type === 'dog') {
        dog = makeDog(rnd);
        this.group.add(dog.g);
      }
      this.items.push({ obj, type, dir, off, speed, d: null, phase: rnd() * 6, dog, slot: i / cfg.n });
    }
    this.n = cfg.n;
  }

  update(dt, playerD, eye) {
    if (!this.items.length) return;
    const L = this.route.length;
    for (const it of this.items) {
      // espalha à frente de quem corre e recicla quem sai da janela
      const rel = it.d === null ? null : wrap(it.d - playerD, L);
      if (rel === null || rel < -40 || rel > 260) it.d = playerD + 30 + it.slot * 220 + Math.random() * 10;
      it.d += it.dir * it.speed * dt;
      const d = ((it.d % L) + L) % L;
      this.route.sample(d, this.pos, this.tan);
      this.route.sideOffset(d, it.off, this.pos);
      const o = it.obj;
      o.g.position.copy(this.pos);
      // quem passa colado na câmera some por um instante, para não tapar a tela
      o.g.visible = Math.hypot(eye.x - this.pos.x, eye.z - this.pos.z) > 3.4;
      o.g.rotation.y = Math.atan2(this.tan.x, this.tan.z) + (it.dir < 0 ? Math.PI : 0);
      const stepLen = it.type === 'jog' ? 1.1 : it.type === 'bike' ? 2.2 : 0.75;
      it.phase += (it.speed * dt) / stepLen * Math.PI;
      const s = Math.sin(it.phase);
      if (it.type === 'bike') {
        o.rider.legs[0].rotation.x = -0.9 + Math.sin(it.phase) * 0.45;
        o.rider.legs[1].rotation.x = -0.9 - Math.sin(it.phase) * 0.45;
      } else {
        const amp = it.type === 'jog' ? 0.6 : 0.35;
        o.legs[0].rotation.x = s * amp;
        o.legs[1].rotation.x = -s * amp;
        o.arms[0].rotation.x = -s * amp * 0.9;
        o.arms[1].rotation.x = s * amp * 0.9;
        const elbow = it.type === 'jog' ? -1.2 : -0.15;
        o.arms[0].children[1].rotation.x = elbow;
        o.arms[1].children[1].rotation.x = elbow;
        o.hips.position.y = (it.type === 'jog' ? 0.86 : 0.9) + Math.abs(Math.cos(it.phase)) * (it.type === 'jog' ? 0.05 : 0.02);
        o.hips.rotation.y = s * 0.06;
        if (it.type === 'jog') o.torso.rotation.x = 0.12;
      }
      if (it.dog) {
        const dd = d + it.dir * 1.4;
        this.route.sample(((dd % L) + L) % L, this.pos, this.tan);
        this.route.sideOffset(((dd % L) + L) % L, it.off + 0.6, this.pos);
        it.dog.g.position.copy(this.pos);
        it.dog.g.rotation.y = o.g.rotation.y;
        const ds = Math.sin(it.phase * 1.8);
        it.dog.legs.forEach((l, k) => (l.rotation.x = (k % 3 === 0 ? ds : -ds) * 0.5));
        it.dog.tail.rotation.z = Math.sin(it.phase * 3) * 0.5;
        it.dog.g.visible = o.g.visible;
      }
    }
  }
}

const wrap = (x, L) => ((x % L) + L + L / 2) % L - L / 2;
