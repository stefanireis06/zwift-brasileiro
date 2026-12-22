import * as THREE from '../vendor/three.min.js';
// Novidades que as conquistas liberam (só para a dona do app): noite, chuva, neblina, ipês floridos e feirinha.
// O cenário é montado como sempre; dress() troca céu, luz e névoa e põe por cima o que é novo.
export const CLIMA = { clima: null, ipe: false, feira: false };

const col = (c) => new THREE.Color(c);
const SKY = {
  noite: { top: '#1b2350', hor: '#4a4a86', zen: '#0d1233', fog: '#2f3263', sun: '#a9b8ff', sunI: 0.95, hemi: ['#7681c8', '#34344f', 1.0], cloud: ['#4b5188', '#1a1d40'], night: 1.7, near: 70, far: 620 },
  chuva: { top: '#6f7f96', hor: '#b4bcc4', zen: '#55647c', fog: '#a3adb8', sun: '#d8dfe8', sunI: 0.75, hemi: ['#d3dbe6', '#6a6f6c', 1.5], cloud: ['#8b95a6', '#4a5260'], night: 1.0, near: 30, far: 380 },
  neblina: { top: '#d5dfe0', hor: '#e9eee8', zen: '#b7cad2', fog: '#dfe7e2', sun: '#fff1d4', sunI: 1.05, hemi: ['#f2f6f4', '#7f8f80', 1.55], cloud: ['#f2f5f4', '#8f9a9a'], night: 0.7, near: 5, far: 96 },
};
// Lugares sem luminária: a noite acende postes baixos na beira da pista [metros do trajeto, de cada lado]
const POSTS = { rastro: { every: 13, off: [6.3, -3.1] }, graciosa: { every: 26, off: [7, -3.6] }, paineiras: { every: 26, off: [7, -3.4] } };
// Feirinha: onde fica (metros do trajeto, para o lado) e de quanto em quanto aparece
const FAIR = {
  ibirapuera: { off: [5.6, -5.6], from: 90 }, centro: { off: [5.4, -5.4], from: 230 }, ipanema: { off: [6.2, -3.4], from: 90 },
  salvador: { off: [6.4, -4], from: 90 }, lagoa: { off: [6, -6], from: 90 }, niteroi: { off: [4.8, -5.4], from: 90 },
};

export function dress(scene, objs, world, id, NIGHT, lib) {
  const each = (fn) => objs.forEach((o) => o.traverse(fn)); // só o cenário: personagem e pórticos ficam como são
  const { clima, ipe, feira } = CLIMA;
  const g = new THREE.Group();
  const ups = [];
  const route = world.route;
  const C = SKY[clima];
  each((o) => {
    for (const m of o.material ? [].concat(o.material) : []) {
      if (!m.isMeshLambertMaterial) continue;
      const wet = clima === 'chuva' && m.fog; // a poça usa a cor da névoa
      if (!!m.defines?.WET !== wet) {
        m.defines = { ...(m.defines || {}) };
        if (wet) m.defines.WET = 1;
        else delete m.defines.WET;
        m.needsUpdate = true;
      }
    }
  });
  if (C) {
    NIGHT.value = Math.max(C.night, clima === 'noite' ? 0 : NIGHT.value);
    scene.background = col(C.hor);
    scene.fog.color.set(C.fog);
    scene.fog.near = Math.min(scene.fog.near, C.near);
    scene.fog.far = Math.min(scene.fog.far, C.far);
    each((o) => {
      if (o.isHemisphereLight) { o.color.set(C.hemi[0]); o.groundColor.set(C.hemi[1]); o.intensity = C.hemi[2]; }
      else if (o.isDirectionalLight) { o.color.set(C.sun); o.intensity = C.sunI; if (clima !== 'neblina') o.userData.dir?.setY(Math.max(o.userData.dir.y, 0.6)).normalize(); }
      if (o.userData?.followCamera && o.children[0]?.material?.uniforms?.zen) {
        const u = o.children[0].material.uniforms;
        u.top.value.set(C.top); u.hor.value.set(C.hor); u.zen.value.set(C.zen); u.glow.value = 0;
        if (clima !== 'neblina') u.sun.value = new THREE.Vector3(0, -1, 0); // sem halo de sol
        const cm = o.children[1].children[0].material;
        cm.color.set(C.cloud[0]); cm.emissive.set(C.cloud[1]);
        o.children[1].visible = clima !== 'neblina';
        if (clima === 'noite') o.add(...stars());
      } else if (clima && o.material?.isMeshLambertMaterial && o.material.emissive && !o.material.vertexColors) {
        // água e vidro brilhavam com a luz do dia
        const m = o.material, q = m.color;
        if (clima === 'noite' && (q.b > q.r * 1.15 || m.emissive.b > m.emissive.r)) m.emissiveIntensity *= 0.12;
      } else if (o.material?.isMeshBasicMaterial && !o.material.map?.userData?.text && !o.userData.sky && clima === 'noite') o.material.color.multiplyScalar(0.42);
    });
  }
  if (clima === 'noite') ups.push(lights(g, each, route, POSTS[id], 1));
  if (clima === 'chuva') { ups.push(lights(g, each, route, null, 0.8)); ups.push(rain(g)); }
  if (ipe) ups.push(petalsOnGround(g, route));
  if (feira && FAIR[id]) ups.push(fair(g, world, FAIR[id], lib));
  scene.add(g);
  return (dt, d, cam, t) => { for (const u of ups) u(dt, d, cam, t); };
}

function stars() {
  let a = 7;
  const rnd = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  const p = [];
  for (let i = 0; i < 420; i++) {
    const an = rnd() * 6.283, y = 0.06 + rnd() * 0.9, r = Math.sqrt(1 - y * y);
    p.push(Math.cos(an) * r * 2600, y * 2600, Math.sin(an) * r * 2600);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#e9ecff', size: 1.1, sizeAttenuation: false, fog: false, depthWrite: false }));
  pts.renderOrder = -1;
  const moon = new THREE.Mesh(new THREE.CircleGeometry(95, 28), new THREE.MeshBasicMaterial({ color: '#fff6dc', fog: false }));
  moon.position.set(-900, 1150, -1900);
  moon.lookAt(0, 0, 0);
  for (const o of [pts, moon]) { o.userData.sky = true; o.frustumCulled = false; }
  return [pts, moon];
}

const glowTex = (stops) => {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const x = cv.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  stops.forEach(([k, a]) => r.addColorStop(k, `rgba(255,255,255,${a})`));
  x.fillStyle = r;
  x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
};

// Poças de luz embaixo das luminárias e um clarão em volta da lâmpada
function lights(g, each, route, posts, k) {
  const N = 26;
  const pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: col('#ffb45e').multiplyScalar(0.95 * k), map: glowTex([[0, 0.85], [0.35, 0.55], [0.7, 0.18], [1, 0]]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2 }), N);
  const halo = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: col('#ffc878').multiplyScalar(0.7 * k), map: glowTex([[0, 1], [0.2, 0.6], [0.55, 0.14], [1, 0]]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), N);
  const near = new THREE.PointLight('#ffb870', 0, 15, 1.2); // luz quente em quem passa embaixo
  for (const m of [pool, halo]) { m.frustumCulled = false; m.count = 0; m.renderOrder = 3; g.add(m); }
  g.add(near);
  let post = null, lampM = null;
  if (posts) {
    const b = [], add = (x, y, z, sx, sy, sz) => b.push(new THREE.BoxGeometry(sx, sy, sz).translate(x, y + sy / 2, z));
    add(0, 0, 0, 0.4, 0.4, 0.4); add(0, 0.4, 0, 0.16, 3.6, 0.16); add(0.35, 3.9, 0, 0.9, 0.12, 0.12);
    const mk = (list, m) => { const x = new THREE.InstancedMesh(merge(list), m, N); x.frustumCulled = false; x.count = 0; g.add(x); return x; };
    post = mk(b, new THREE.MeshLambertMaterial({ color: '#3c4650' }));
    lampM = mk([new THREE.BoxGeometry(0.5, 0.14, 0.3).translate(0.7, 3.82, 0)], new THREE.MeshBasicMaterial({ color: '#ffe9b8' }));
  }
  const src = [];
  const fixed = [];
  each((o) => o.userData.lamp != null && (o.isInstancedMesh ? src : fixed).push(o));
  const m4 = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), e = new THREE.Euler(), me = new THREE.Vector3(), tan = new THREE.Vector3(), tp = new THREE.Vector3();
  let spots = [], acc = 1;
  return (dt, d, cam) => {
    route.sample(d, me, tan);
    acc += dt;
    if (acc > 0.35) {
      acc = 0;
      spots = [];
      if (posts) {
        const i0 = Math.floor(d / posts.every);
        let n = 0;
        for (let i = i0 - 1; i < i0 + 12; i++) {
          const side = i & 1, off = posts.off[side], at = i * posts.every;
          route.sideOffset(at, off, p);
          route.sample(at, s, tp);
          q.setFromEuler(e.set(0, Math.atan2(tp.x, tp.z) + (off > 0 ? 0 : Math.PI), 0)); // braço para a pista
          m4.compose(p, q, s.set(1, 1, 1));
          post.setMatrixAt(n, m4);
          lampM.setMatrixAt(n++, m4);
          const inw = -Math.sign(off);
          route.sideOffset(at, off + inw * 0.7, p);
          const head = p.clone();
          route.sideOffset(at, off + inw * 1.7, p);
          spots.push({ x: p.x, z: p.z, hx: head.x, hz: head.z, h: 3.85, r: 10 });
        }
        post.count = lampM.count = n;
        post.instanceMatrix.needsUpdate = lampM.instanceMatrix.needsUpdate = true;
      }
      for (const o of src) for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m4);
        m4.decompose(p, q, s);
        if ((p.x - me.x) ** 2 + (p.z - me.z) ** 2 > 130 * 130 || s.y < 0.2) continue;
        const arm = new THREE.Vector3(0, 0, o.userData.lamp * s.y).applyQuaternion(q);
        spots.push({ x: p.x + arm.x, z: p.z + arm.z, hx: p.x + arm.x, hz: p.z + arm.z, h: (o.userData.lamp ? 5.25 : 4.6) * s.y, r: 11 });
      }
      for (const o of fixed) {
        o.getWorldPosition(p);
        spots.push({ x: p.x, z: p.z, hx: p.x, hz: p.z, h: 4.6, r: 12 });
      }
      for (const b of spots) b.d2 = (b.x - me.x) ** 2 + (b.z - me.z) ** 2 + ((b.x - me.x) * tan.x + (b.z - me.z) * tan.z < -12 ? 4e4 : 0); // as de trás ficam por último
      spots.sort((a, b) => a.d2 - b.d2);
      spots.length = Math.min(spots.length, N);
      pool.count = halo.count = spots.length;
      spots.forEach((b, i) => {
        pool.setMatrixAt(i, m4.compose(p.set(b.x, 0.14, b.z), q.identity(), s.set(b.r, 1, b.r)));
      });
      pool.instanceMatrix.needsUpdate = true;
    }
    spots.forEach((b, i) => halo.setMatrixAt(i, m4.compose(p.set(b.hx, b.h, b.hz), cam.quaternion, s.setScalar(2.3))));
    halo.instanceMatrix.needsUpdate = true;
    const b = spots[0];
    if (b) {
      // perto da luminária a luz vem dela; longe, fica um resto fraco em cima de quem corre
      const u = Math.max(0, 1 - Math.sqrt((b.hx - me.x) ** 2 + (b.hz - me.z) ** 2) / 15);
      near.position.set(me.x - tan.x * 2, 4.2, me.z - tan.z * 2).lerp(p.set(b.hx, b.h - 0.3, b.hz), u);
      near.intensity = k * (7 + 10 * u);
    }
  };
}

function rain(g) {
  const n = 520, R = 17, H = 13;
  const base = new Float32Array(n * 3), pos = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) base.set([(Math.random() - 0.5) * 2 * R, Math.random() * H, (Math.random() - 0.5) * 2 * R], i * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const drops = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#e8f0f8', transparent: true, opacity: 0.42, depthWrite: false, fog: false }));
  // respingos: anéis claros que abrem no chão
  const M = 46, ring = new THREE.InstancedMesh(new THREE.RingGeometry(0.7, 1, 10).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#dfe8f0', transparent: true, opacity: 0.32, depthWrite: false }), M);
  const sp = Array.from({ length: M }, () => ({ x: 0, z: 0, a: 9 + Math.random() }));
  for (const o of [drops, ring]) { o.frustumCulled = false; o.renderOrder = 4; g.add(o); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), f = new THREE.Vector3();
  const wrap = (v, c, r) => v - Math.floor((v - c + r) / (2 * r)) * 2 * r;
  return (dt, d, cam) => {
    const c = cam.position;
    for (let i = 0; i < n; i++) {
      let y = base[i * 3 + 1] - dt * (13 + (i % 5));
      if (y < 0) y += H;
      base[i * 3 + 1] = y;
      const x = wrap(base[i * 3], c.x, R), z = wrap(base[i * 3 + 2], c.z, R);
      pos.set([x, y, z, x + 0.06, y + 0.62, z + 0.03], i * 6);
    }
    geo.attributes.position.needsUpdate = true;
    cam.getWorldDirection(f);
    sp.forEach((o, i) => {
      o.a += dt * 3.4;
      if (o.a > 1) {
        const k = 3 + Math.random() * 15, w = (Math.random() - 0.5) * k * 1.1;
        Object.assign(o, { x: c.x + f.x * k - f.z * w, z: c.z + f.z * k + f.x * w, a: Math.random() * 0.3 });
      }
      ring.setMatrixAt(i, m4.compose(p.set(o.x, 0.12, o.z), q, s.setScalar(0.04 + o.a * 0.13)));
    });
    ring.instanceMatrix.needsUpdate = true;
  };
}

// Tapete de pétalas nas beiradas da pista
function petalsOnGround(g, route) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const x = cv.getContext('2d');
  let a = 11;
  const rnd = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 130; i++) {
    const an = rnd() * 6.283, r = Math.pow(rnd(), 0.7) * 58, z = 4 + rnd() * 4;
    x.fillStyle = ['#ffd23e', '#f2b92e', '#ffe27a'][i % 3];
    x.fillRect(64 + Math.cos(an) * r - z / 2, 64 + Math.sin(an) * r - z / 2, z, z);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  const N = 220, STEP = 2.2;
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }), N);
  m.frustumCulled = false;
  m.receiveShadow = true;
  g.add(m);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  const h = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return v - Math.floor(v); };
  const pink = new THREE.Color('#ff9fd0'), white = new THREE.Color('#ffffff');
  let last = null;
  return (dt, d) => {
    const i0 = Math.floor(d / STEP) - 5;
    if (i0 === last) return;
    last = i0;
    let n = 0;
    for (let i = i0; n < N; i++) {
      for (const e of [-1, 1]) {
        if (n >= N) break;
        const b = i * 2 + (e > 0), dense = 0.55 + 0.45 * Math.max(0, Math.sin(i * 0.21 + e));
        if (h(b, 1) > dense) { if (i > i0 + 130) n = N; continue; }
        route.sideOffset(i * STEP, e * (1.1 + h(b, 2) * 4.2), p);
        p.y = 0.115;
        m.setMatrixAt(n, m4.compose(p, q.setFromAxisAngle(up, h(b, 3) * 6), s.setScalar(1.6 + h(b, 4) * 1.8)));
        m.setColorAt(n++, c.copy(h(b, 5) < 0.22 ? pink : white));
      }
    }
    m.count = Math.min(n, N);
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  };
}

// Feirinha: um quarteirão de barracas de cada lado, a cada 1,2 km
function fair(g, world, F, { Vox, voxMat }) {
  const route = world.route, kinds = barracas(Vox);
  const meshes = kinds.map((geo) => { const m = new THREE.InstancedMesh(geo, voxMat(), 16); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.count = 0; g.add(m); return m; });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), t = new THREE.Vector3(), tan = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
  const marks = world.landmarks.filter((l) => l.box).map((l) => l.d); // a barraca não fica na frente de um marco
  let last = -1;
  return (dt, d) => {
    const L = route.length, dd = ((d % L) + L) % L, k = Math.max(0, Math.round((dd - F.from - 25) / 1200));
    if (k === last) return;
    last = k;
    const n = meshes.map(() => 0);
    for (let i = 0; i < 10; i++) for (let e = 0; e < 2; e++) {
      if ((i * 7 + e * 3 + k) % 11 === 0) continue; // um vão ou outro
      const at = F.from + k * 1200 + i * 5.6 + e * 2.4, off = F.off[e];
      if (marks.some((m) => Math.abs(m - at - 8) < 26)) continue;
      route.sideOffset(at, off, p);
      route.sample(at, t, tan);
      const j = (i * 2 + e * 3 + k) % kinds.length;
      if (n[j] >= 16) continue;
      q.setFromAxisAngle(up, Math.atan2(tan.x, tan.z) + (off > 0 ? 0 : Math.PI)); // balcão (+x) virado para a pista
      meshes[j].setMatrixAt(n[j]++, m4.compose(p, q, one));
    }
    meshes.forEach((m, j) => { m.count = n[j]; m.instanceMatrix.needsUpdate = true; });
  };
}
function barracas(Vox) {
  const wood = '#a8683c', iron = '#4a4038', cream = '#f7ecd6';
  const base = (seed, c, fill) => {
    const v = new Vox(seed);
    v.add(0, 0, 0, 1.7, 0.86, 3.6, wood, 0.05);
    for (let i = 0; i < 9; i++) v.add(0.87, 0.05, -1.6 + i * 0.4, 0.05, 0.72, 0.34, i % 2 ? c : cream); // saia de pano listrado
    v.add(0, 0.86, 0, 1.9, 0.08, 3.8, '#c98a52');
    for (const x of [-0.85, 0.95]) for (const z of [-1.75, 1.75]) v.add(x, 0, z, 0.09, x > 0 ? 2.45 : 2.85, 0.09, iron);
    // toldo inclinado em duas águas curtas, listrado, com bandô recortado
    for (let i = 0; i < 9; i++) {
      const z = -1.84 + i * 0.46, cc = i % 2 ? cream : c;
      v.add(0.1, 2.62, z, 2.5, 0.09, 0.46, cc, 0, -0.2);
      v.add(1.3, 2.14 - (i % 2) * 0.06, z, 0.06, 0.3 + (i % 2) * 0.06, 0.44, cc);
    }
    v.lit(0.6, 2.2, -0.9, 0.16, 0.2, 0.16, '#ffdf9a'); v.lit(0.6, 2.2, 0.9, 0.16, 0.2, 0.16, '#ffdf9a');
    fill(v);
    return v.geo();
  };
  const crates = (cols) => (v) => {
    for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) {
      const z = -1.35 + i * 0.9, x = 0.45 - k * 0.75, y = 0.94 + k * 0.24, cc = cols[(i + k * 2) % cols.length];
      v.add(x, y, z, 0.66, 0.2, 0.8, '#d8a468', 0.05);
      for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) v.add(x - 0.2 + a * 0.2, y + 0.16 + v.r() * 0.05, z - 0.27 + b * 0.18, 0.17, 0.17, 0.16, cc, 0.1, 0, v.r());
    }
  };
  const flowers = (v) => {
    const F = ['#e2685a', '#f2c84b', '#f6e9ee', '#d884b0', '#ef8a4a', '#8f6ad8'];
    for (let k = 0; k < 2; k++) for (let i = 0; i < 5; i++) {
      const z = -1.45 + i * 0.72, x = 0.5 - k * 0.8, y = 0.94 + k * 0.28, cc = F[(i + k * 2) % 6];
      v.add(x, y, z, 0.36, 0.36, 0.36, ['#8fa8a8', '#c9b48a'][i % 2]);
      for (let a = 0; a < 16; a++) v.add(x + (v.r() - 0.5) * 0.52, y + 0.36 + v.r() * 0.42, z + (v.r() - 0.5) * 0.52, 0.13, 0.13, 0.13, a % 3 ? cc : '#5f8f44', 0.08, 0, v.r());
    }
  };
  const pastel = (v) => {
    v.add(-0.3, 0.94, -0.7, 0.8, 0.5, 1.3, '#c9ccc8'); v.add(-0.3, 1.44, -0.7, 0.86, 0.06, 1.36, '#8a8f8c');
    for (let i = 0; i < 6; i++) v.add(0.62, 0.94, -1.3 + i * 0.28, 0.4, 0.1, 0.2, '#e3b45a', 0.08);
    for (let i = 0; i < 5; i++) { v.add(0.5, 0.94, 0.4 + i * 0.28, 0.16, 0.34, 0.16, ['#ef8a4a', '#e2685a', '#8ab84a'][i % 3]); v.add(0.5, 1.28, 0.4 + i * 0.28, 0.18, 0.04, 0.18, cream); }
    for (let i = 0; i < 4; i++) v.add(-0.55, 0.94, 0.4 + i * 0.36, 0.3, 0.5, 0.3, '#5f9a4a', 0.1);
  };
  return [
    base(301, '#3f7a5a', crates(['#e8913a', '#d8503c', '#8fb84a', '#f2c84b'])),
    base(302, '#d8583e', flowers),
    base(303, '#2f6f9a', crates(['#c23a44', '#f2d04b', '#6a9a46', '#9a4a8a'])),
    base(304, '#e0a030', pastel),
  ];
}

function merge(list) {
  const pos = [], nor = [];
  for (const b of list) { const n = b.toNonIndexed(); pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}
