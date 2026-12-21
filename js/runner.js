import * as THREE from '../vendor/three.min.js';

// Personagem estilizada da Stefani: cabelo escuro ondulado na altura do peito,
// regata branca, bermuda preta e tênis. Olha para +z.
const COLORS = {
  skin: '#e2b598',
  hair: '#2a1c15',
  top: '#f7f5f0',
  shorts: '#151515',
  shoe: '#f2f2f2',
  sole: '#e2577a',
  ring: '#d9d9d9',
};

function mat(color) {
  return new THREE.MeshLambertMaterial({ color });
}

function capsule(r, len, material) {
  const g = new THREE.CapsuleGeometry(r, len, 4, 10);
  g.translate(0, -len / 2 - r, 0); // pendurada a partir da articulação
  return new THREE.Mesh(g, material);
}

// Perfil de revolução: pontos [raio, y], de baixo para cima
function lathe(pts, seg = 24) {
  return new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
}

// Membro com dois ossos e malha única: o primeiro osso fica em `origin` dentro de `parent`, o segundo a
// len1 abaixo. prof: [distância desde a origem, raio]. Pesos misturados perto da articulação, para a
// dobra ficar lisa.
function skinnedLimb(parent, origin, len1, len2, prof, material, top) {
  const root = new THREE.Bone();
  root.position.copy(origin);
  parent.add(root);
  const mid = new THREE.Bone();
  mid.position.y = -len1;
  root.add(mid);
  const L = prof[prof.length - 1][0];
  const r0 = prof[0][1], rL = prof[prof.length - 1][1];
  const pts = [];
  for (let i = 0; i <= 5; i++) { const a = (i / 5) * Math.PI / 2; pts.push(new THREE.Vector2(rL * Math.sin(a), -L - rL * Math.cos(a) * 0.9)); }
  const radius = (d) => {
    for (let i = 0; i < prof.length - 1; i++) {
      const [d0, a0] = prof[i], [d1, a1] = prof[i + 1];
      if (d <= d1) { const t = (d - d0) / (d1 - d0); return a0 + (a1 - a0) * (t * t * (3 - 2 * t)); }
    }
    return rL;
  };
  const body = [];
  for (let i = 1; i < 24; i++) { const d = L - (i / 24) * L; body.push(new THREE.Vector2(radius(d), -d)); }
  const capTop = [];
  for (let i = 0; i <= 5; i++) { const a = (i / 5) * Math.PI / 2; capTop.push(new THREE.Vector2(r0 * Math.cos(a), r0 * Math.sin(a) * 0.9)); }
  const geo = new THREE.LatheGeometry([...pts, ...body, ...capTop], 16);
  const pos = geo.attributes.position;
  const idx = [], wts = [];
  for (let i = 0; i < pos.count; i++) {
    const d = -pos.getY(i);
    const t = Math.min(1, Math.max(0, (d - (len1 - 0.05)) / 0.1));
    const w = t * t * (3 - 2 * t);
    idx.push(0, 1, 0, 0);
    wts.push(1 - w, w, 0, 0);
  }
  geo.translate(origin.x, origin.y, origin.z);
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(idx, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(wts, 4));
  const mesh = new THREE.SkinnedMesh(geo, material);
  mesh.frustumCulled = false;
  parent.add(mesh);
  top.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton([root, mid]), mesh.matrixWorld);
  return { root, mid, mesh };
}

export class Runner {
  constructor() {
    const skin = mat(COLORS.skin), hair = mat(COLORS.hair), top = mat(COLORS.top);
    const shorts = mat(COLORS.shorts), shoe = mat(COLORS.shoe), sole = mat(COLORS.sole);

    this.root = new THREE.Group();
    this.hips = new THREE.Group();
    this.hips.position.y = 0.93;
    this.root.add(this.hips);

    // Bermuda
    const pelvis = new THREE.Mesh(lathe([[0.15, -0.08], [0.165, 0.0], [0.15, 0.1], [0.14, 0.13]]), shorts);
    pelvis.scale.z = 0.75;
    this.hips.add(pelvis);

    // Tronco: uma peça lisa (regata) e o colo/ombros em pele, com alças
    this.torso = new THREE.Group();
    this.torso.position.y = 0.1;
    this.hips.add(this.torso);
    const tank = new THREE.Mesh(lathe([[0.14, -0.02], [0.13, 0.08], [0.15, 0.22], [0.162, 0.3], [0.158, 0.36], [0.12, 0.4]]), top);
    tank.scale.z = 0.7;
    const upper = new THREE.Mesh(lathe([[0.15, 0.34], [0.175, 0.39], [0.16, 0.43], [0.1, 0.47], [0.05, 0.5], [0.0, 0.505]]), skin);
    upper.scale.z = 0.68;
    this.torso.add(tank, upper);
    // Pescoço e cabeça
    this.head = new THREE.Group();
    this.head.position.y = 0.5;
    this.torso.add(this.head);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.05, 0.12, 12), skin);
    neck.position.y = 0.03;
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.105, 24, 18), skin);
    face.scale.set(0.88, 1.12, 0.96);
    face.position.y = 0.16;
    const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), skin);
    jaw.scale.set(1, 0.8, 1);
    jaw.position.set(0, 0.1, 0.03);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.0115, 10, 8), skin);
    nose.scale.set(0.9, 1.2, 1);
    nose.position.set(0, 0.148, 0.104);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.008, 0.002, 6, 12), mat(COLORS.ring));
    ring.position.set(0.009, 0.14, 0.106);
    ring.rotation.y = Math.PI / 2;
    const eyeM = mat('#2a1a12'), browM = mat(COLORS.hair), lipM = mat('#c27a6e');
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.0105, 12, 10), eyeM);
      eye.scale.set(1.15, 1, 0.5);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.0028, 6, 5), mat('#ffffff'));
      glint.position.set(sx * 0.032, 0.176, 0.099);
      this.head.add(glint);
      eye.position.set(sx * 0.036, 0.172, 0.094);
      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.0032, 0.024, 2, 6).rotateZ(Math.PI / 2), browM);
      brow.position.set(sx * 0.037, 0.196, 0.094);
      brow.rotation.z = sx * -0.12;
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), skin);
      ear.scale.set(0.5, 1, 0.8);
      ear.position.set(sx * 0.094, 0.155, 0);
      this.head.add(eye, brow, ear);
    }
    const lips = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8), lipM);
    lips.scale.set(1.05, 0.38, 0.45);
    lips.position.set(0, 0.112, 0.093);
    this.head.add(neck, face, nose, ring, lips);

    // Cabelo: topo liso com risca no meio e mechas onduladas (alongadas, sem bolinhas) até o peito
    this.hair = new THREE.Group();
    this.head.add(this.hair);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.119, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), hair);
    cap.position.set(0, 0.178, -0.012);
    cap.rotation.x = -0.3; // borda da frente sobe: testa livre, volume para trás
    const back = new THREE.Mesh(new THREE.SphereGeometry(0.122, 20, 14), hair);
    back.scale.set(1.02, 1.05, 0.8);
    back.position.set(0, 0.15, -0.06);
    this.hair.add(cap, back);
    this.hairStrands = [];
    // mechas: duas cortinas laterais que caem do rosto até o peito, a massa das costas e pontas onduladas
    const locks = [
      // [x, y, z, raio, alongamento, inclinação]
      [-0.1, 0.06, 0.0, 0.05, 1.5, 0.1], [0.1, 0.06, 0.0, 0.05, 1.5, -0.1],
      [-0.108, -0.03, 0.012, 0.048, 1.5, -0.12], [0.108, -0.03, 0.012, 0.048, 1.5, 0.12],
      [-0.1, -0.11, 0.02, 0.046, 1.5, 0.14], [0.1, -0.11, 0.02, 0.046, 1.5, -0.14],
      [-0.07, 0.0, -0.075, 0.075, 2.2, 0.06], [0.07, 0.0, -0.075, 0.075, 2.2, -0.06], [0, 0.01, -0.095, 0.085, 2.1, 0],
      [-0.115, -0.13, 0.03, 0.04, 1.5, -0.35], [0.115, -0.13, 0.03, 0.04, 1.5, 0.35],
      [-0.07, -0.16, -0.07, 0.05, 1.4, -0.3], [0.07, -0.16, -0.07, 0.05, 1.4, 0.3], [0, -0.17, -0.09, 0.055, 1.4, 0],
    ];
    for (const [x, y, z, r, k, tilt] of locks) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), hair);
      l.scale.set(0.8, k, 0.75);
      l.position.set(x, y + 0.1, z);
      l.rotation.z = tilt;
      l.userData.base = l.position.clone();
      l.userData.weight = Math.max(0, -(y - 0.1)) * 4;
      this.hair.add(l);
      this.hairStrands.push(l);
    }

    // Braços e pernas: malha contínua com ossos (sem bolinha no cotovelo e no joelho)
    this.root.updateMatrixWorld(true);
    const arm = (side) => {
      const { root, mid } = skinnedLimb(this.torso, new THREE.Vector3(side * 0.19, 0.4, 0), 0.27, 0.25,
        [[0, 0.048], [0.08, 0.046], [0.2, 0.038], [0.27, 0.033], [0.33, 0.036], [0.45, 0.029], [0.52, 0.024]], skin, this.root);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 10), skin);
      hand.scale.set(0.8, 1.35, 0.55);
      hand.position.y = -0.29;
      mid.add(hand);
      return { shoulder: root, elbow: mid };
    };
    this.armL = arm(1);
    this.armR = arm(-1);
    for (const sx of [-1, 1]) {
      const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 12), skin);
      deltoid.scale.set(1, 0.9, 0.9);
      deltoid.position.set(sx * 0.178, 0.395, 0);
      this.torso.add(deltoid);
    }
    for (const [a, side] of [[this.armL, 1], [this.armR, -1]]) a.shoulder.rotation.z = side * 0.12;

    const leg = (side) => {
      const { root, mid } = skinnedLimb(this.hips, new THREE.Vector3(side * 0.085, -0.02, 0), 0.42, 0.43,
        [[0, 0.075], [0.15, 0.07], [0.32, 0.056], [0.42, 0.049], [0.52, 0.054], [0.62, 0.048], [0.8, 0.032], [0.85, 0.03]], skin, this.root);
      const short = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.08, 0.22, 16), shorts);
      short.position.y = -0.1;
      root.add(short);
      const ankle = new THREE.Group();
      ankle.position.y = -0.43;
      const sneaker = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.15, 4, 12).rotateX(Math.PI / 2), shoe);
      sneaker.scale.set(1, 0.75, 1);
      sneaker.position.set(0, -0.025, 0.05);
      const sneakerSole = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.16, 4, 12).rotateX(Math.PI / 2), sole);
      sneakerSole.scale.set(1.02, 0.28, 1);
      sneakerSole.position.set(0, -0.06, 0.05);
      ankle.add(sneaker, sneakerSole);
      mid.add(ankle);
      return { hip: root, knee: mid, ankle };
    };
    this.legL = leg(1);
    this.legR = leg(-1);

    // Sombra simples no chão
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.38, 20),
      new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.22, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.11;
    this.root.add(shadow);

    this.phase = 0;
    this.mode = 'run';
    this.shadow = shadow;
    this.bike = makeBike();
    this.bike.visible = false;
    this.root.add(this.bike);
    this.crank = 0;
    this.gait = 0; // 0 = parada, 1 = andando/correndo
    this.time = 0;
  }

  // speedKmh: velocidade atual. moved: metros andados neste quadro.
  setMode(mode) {
    this.mode = mode;
    this.bike.visible = mode === 'bike';
    this.shadow.scale.set(mode === 'bike' ? 1.6 : 1, mode === 'bike' ? 3.2 : 1, 1);
    this.hips.rotation.set(0, 0, 0);
    this.torso.rotation.set(0, 0, 0);
    this.hips.position.set(0, 0.93, 0);
    if (mode === 'run') {
      [this.armL, this.armR].forEach((a, i) => (a.shoulder.rotation.z = (i ? -1 : 1) * 0.12));
    }
  }

  update(dt, speedKmh, moved) {
    if (this.mode === 'bike') return this.updateBike(dt, speedKmh, moved);
    this.time += dt;
    const target = speedKmh > 0.3 ? 1 : 0;
    this.gait += (target - this.gait) * Math.min(1, dt * 4);
    const run = smoothstep(5.5, 7.5, speedKmh); // 0 = caminhada, 1 = corrida

    // Cadência (passos por minuto) e comprimento do passo coerentes com a velocidade.
    const cadence = run > 0.5 ? clamp(150 + (speedKmh - 8) * 4.5, 150, 192) : clamp(95 + speedKmh * 5, 100, 130);
    const stepLen = speedKmh / 3.6 / (cadence / 60);
    if (moved > 0) this.phase += (moved / (stepLen * 2)) * Math.PI * 2;
    else this.phase += dt * 0.5 * this.gait;
    const p = this.phase;
    const g = this.gait;

    const thighAmp = lerp(0.4, 0.62 + Math.min(0.22, (speedKmh - 8) * 0.03), run) * g;
    const s = Math.sin(p);
    const c = Math.cos(p);

    // Coxas (negativo = para frente)
    this.legL.hip.rotation.x = -s * thighAmp - 0.05 * run;
    this.legR.hip.rotation.x = s * thighAmp - 0.05 * run;
    // Joelhos dobram mais na fase de recuperação
    const kneeAmp = lerp(0.5, 1.6, run) * g;
    this.legL.knee.rotation.x = 0.08 + kneeAmp * Math.max(0, Math.sin(p + 1.2)) ** 1.5;
    this.legR.knee.rotation.x = 0.08 + kneeAmp * Math.max(0, Math.sin(p + 1.2 + Math.PI)) ** 1.5;
    this.legL.ankle.rotation.x = -this.legL.hip.rotation.x * 0.3 - this.legL.knee.rotation.x * 0.2;
    this.legR.ankle.rotation.x = -this.legR.hip.rotation.x * 0.3 - this.legR.knee.rotation.x * 0.2;

    // Braços em oposição às pernas, cotovelo dobrado na corrida
    const armAmp = lerp(0.35, 0.7, run) * g;
    const sa = Math.sin(p - 0.25); // o braço segue a perna com um leve atraso
    this.armL.shoulder.rotation.x = sa * armAmp;
    this.armR.shoulder.rotation.x = -sa * armAmp;
    const elbow = lerp(0.25, 1.45, run * g);
    this.armL.elbow.rotation.x = -elbow - 0.15 * Math.max(0, -s) * run;
    this.armR.elbow.rotation.x = -elbow - 0.15 * Math.max(0, s) * run;

    // Quique vertical (dois por ciclo) e balanço do quadril
    const bounce = lerp(0.015, 0.05, run) * g;
    this.hips.position.y = 0.93 - 0.03 * run * g + bounce * Math.abs(c);
    this.hips.rotation.y = s * 0.08 * g;
    this.hips.rotation.z = c * 0.035 * g; // quadril desce do lado da perna no ar
    this.torso.rotation.y = -s * 0.12 * g;
    this.torso.rotation.z = -c * 0.03 * g;
    this.head.rotation.y = s * 0.06 * g; // cabeça compensa a rotação do tronco
    this.torso.rotation.x = lerp(0.03, 0.12, run) * g;
    this.head.rotation.x = -this.torso.rotation.x * 0.8;

    // Cabelo balança com o quique e fica um pouco para trás com o vento
    const wind = clamp(speedKmh / 14, 0, 1);
    const sway = Math.sin(p * 2 - 0.8);
    for (const strand of this.hairStrands) {
      const w = strand.userData.weight;
      strand.position.copy(strand.userData.base);
      strand.position.y += sway * 0.012 * w * g;
      strand.position.z += -0.025 * w * wind;
      strand.position.x += Math.sin(p - 0.5) * 0.008 * w * g;
    }

    // Parada: respiração leve
    if (g < 0.05) {
      this.torso.scale.setScalar(1 + Math.sin(this.time * 2) * 0.006);
    }
  }
}

// ---------- Bike ----------
Runner.prototype.updateBike = function (dt, speedKmh, moved) {
  this.time += dt;
  const B = this.bike.userData;
  // pedivela: ~5,5 m por volta do pedal (marcha média)
  if (moved > 0) this.crank += (moved / 5.5) * Math.PI * 2;
  B.crank.rotation.x = this.crank;
  B.wheels.forEach((w) => (w.rotation.x += moved / 0.34));

  // Pose: sentada no selim, tronco inclinado, mãos no guidão
  this.hips.position.set(0, 0.99, -0.26);
  this.hips.rotation.set(0, 0, 0);
  this.torso.rotation.set(0.72, 0, 0);
  this.torso.scale.setScalar(1);
  this.head.rotation.x = -0.62;
  // Braços por cinemática inversa até o guidão (y 0,98, z 0,36)
  this.root.updateMatrixWorld(true);
  const la = 0.27, lb = 0.28, tilt = this.torso.rotation.x;
  for (const [arm, side] of [[this.armL, 1], [this.armR, -1]]) {
    arm.shoulder.rotation.set(0, 0, 0);
    arm.shoulder.updateMatrixWorld(true);
    const sp = this.root.worldToLocal(arm.shoulder.getWorldPosition(new THREE.Vector3()));
    const dy = 1.0 - sp.y, dz = 0.36 - sp.z;
    const D = clamp(Math.hypot(dy, dz), 0.2, la + lb - 0.01);
    const phi = Math.atan2(-dz, -dy);
    const alpha = Math.acos(clamp((la * la + D * D - lb * lb) / (2 * la * D), -1, 1));
    const beta = Math.acos(clamp((la * la + lb * lb - D * D) / (2 * la * lb), -1, 1));
    arm.shoulder.rotation.set(phi + alpha - tilt, 0, side * 0.06);
    arm.elbow.rotation.x = -(Math.PI - beta);
  }
  // Pernas por cinemática inversa até o pedal
  const lt = 0.42, ls = 0.47;
  const bb = B.bbPos;
  for (const [leg, off] of [[this.legL, 0], [this.legR, Math.PI]]) {
    const a = this.crank + off;
    const py = bb.y + Math.sin(-a) * 0.17 + 0.07;
    const pz = bb.z + Math.cos(-a) * 0.17;
    const hy = this.hips.position.y - 0.02, hz = this.hips.position.z;
    const dy = py - hy, dz = pz - hz;
    const D = clamp(Math.hypot(dy, dz), 0.25, lt + ls - 0.005);
    const phi = Math.atan2(-dz, -dy);
    const alpha = Math.acos(clamp((lt * lt + D * D - ls * ls) / (2 * lt * D), -1, 1));
    const beta = Math.acos(clamp((lt * lt + ls * ls - D * D) / (2 * lt * ls), -1, 1));
    leg.hip.rotation.x = phi - alpha;
    leg.knee.rotation.x = Math.PI - beta;
    leg.ankle.rotation.x = -(leg.hip.rotation.x + leg.knee.rotation.x) + 0.1;
  }
  // Cabelo: vento proporcional à velocidade
  const wind = clamp(speedKmh / 30, 0, 1);
  for (const strand of this.hairStrands) {
    strand.position.copy(strand.userData.base);
    strand.position.z += -0.03 * strand.userData.weight * wind;
    strand.position.y += Math.sin(this.time * 9 + strand.userData.weight) * 0.004 * wind;
  }
};

function makeBike() {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshLambertMaterial({ color: '#1f6f5c' });
  const dark = new THREE.MeshLambertMaterial({ color: '#202322' });
  const metal = new THREE.MeshLambertMaterial({ color: '#b9bcb8' });
  const tube = (a, b, r = 0.022, m = frameMat) => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const len = va.distanceTo(vb);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), m);
    t.position.copy(va).add(vb).multiplyScalar(0.5);
    t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
    g.add(t);
    return t;
  };
  const R = 0.34;
  const rear = [0, R, -0.5], front = [0, R, 0.52];
  const bb = [0, 0.3, -0.06], seatTop = [0, 0.86, -0.24], headTop = [0, 0.86, 0.36], headBot = [0, 0.7, 0.4];
  tube(bb, seatTop);
  tube(seatTop, headTop);
  tube(bb, headBot, 0.026);
  tube(headTop, headBot, 0.026);
  for (const x of [-0.05, 0.05]) {
    tube([x, ...rear.slice(1)], [0, ...bb.slice(1)], 0.014);
    tube([x, ...rear.slice(1)], [0, ...seatTop.slice(1)], 0.014);
    tube([x, ...front.slice(1)], [0, ...headBot.slice(1)], 0.016, metal);
  }
  // selim e guidão
  tube([0, 0.86, -0.24], [0, 0.95, -0.27], 0.016, metal);
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.26), dark);
  saddle.position.set(0, 0.97, -0.26);
  g.add(saddle);
  tube([0, 0.86, 0.36], [0, 0.98, 0.34], 0.016, metal);
  tube([-0.2, 0.98, 0.36], [0.2, 0.98, 0.36], 0.014, dark);
  // rodas
  const wheels = [];
  for (const c of [rear, front]) {
    const w = new THREE.Group();
    w.position.set(...c);
    const tire = new THREE.Mesh(new THREE.TorusGeometry(R - 0.02, 0.022, 6, 28), dark);
    tire.rotation.y = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R - 0.05, 0.008, 4, 28), metal);
    rim.rotation.y = Math.PI / 2;
    w.add(tire, rim);
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.004, (R - 0.05) * 2, 0.012), metal);
      sp.rotation.x = (i / 6) * Math.PI;
      w.add(sp);
    }
    g.add(w);
    wheels.push(w);
  }
  // pedivela
  const crank = new THREE.Group();
  crank.position.set(...bb);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.01, 4, 20), metal);
  ring.rotation.y = Math.PI / 2;
  ring.position.x = 0.04;
  crank.add(ring);
  for (const [x, rot] of [[0.07, 0], [-0.07, Math.PI]]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.17, 0.03), dark);
    arm.position.set(x, 0, 0);
    arm.geometry.translate(0, 0.085, 0);
    arm.rotation.x = rot + Math.PI / 2;
    const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.02, 0.06), dark);
    pedal.position.set(x * 1.6, Math.cos(rot) * 0, 0);
    arm.add(pedal);
    pedal.position.set(0, 0.17, 0);
    crank.add(arm);
  }
  g.add(crank);
  g.userData = { wheels, crank, bbPos: new THREE.Vector3(...bb) };
  return g;
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
function smoothstep(a, b, v) {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}
