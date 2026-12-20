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

export class Runner {
  constructor() {
    const skin = mat(COLORS.skin), hair = mat(COLORS.hair), top = mat(COLORS.top);
    const shorts = mat(COLORS.shorts), shoe = mat(COLORS.shoe), sole = mat(COLORS.sole);

    this.root = new THREE.Group();
    this.hips = new THREE.Group();
    this.hips.position.y = 0.93;
    this.root.add(this.hips);

    // Bermuda
    const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.165, 0.2, 14), shorts);
    pelvis.scale.z = 0.75;
    pelvis.position.y = 0.02;
    this.hips.add(pelvis);

    // Tronco (gira um pouco para frente com a velocidade)
    this.torso = new THREE.Group();
    this.torso.position.y = 0.1;
    this.hips.add(this.torso);
    const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.15, 0.2, 14), top);
    waist.scale.z = 0.72;
    waist.position.y = 0.08;
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.135, 0.24, 14), top);
    chest.scale.z = 0.72;
    chest.position.y = 0.3;
    const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), skin);
    shoulders.scale.set(1.15, 0.45, 0.72);
    shoulders.position.y = 0.42;
    this.torso.add(waist, chest, shoulders);

    // Pescoço e cabeça
    this.head = new THREE.Group();
    this.head.position.y = 0.5;
    this.torso.add(this.head);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.1, 8), skin);
    neck.position.y = 0.02;
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 12), skin);
    face.scale.set(0.92, 1.08, 1);
    face.position.y = 0.16;
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), skin);
    nose.position.set(0, 0.15, 0.105);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.003, 4, 10), mat(COLORS.ring));
    ring.position.set(0.012, 0.13, 0.112);
    ring.rotation.y = Math.PI / 2;
    this.head.add(neck, face, nose, ring);

    // Cabelo: topo com risca no meio e volume ondulado até o peito
    this.hair = new THREE.Group();
    this.head.add(this.hair);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.118, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), hair);
    cap.position.set(0, 0.175, -0.008);
    cap.rotation.x = -0.25;
    this.hair.add(cap);
    this.hairStrands = [];
    const lumps = [
      // [x, y, z, raio] em volta da cabeça e caindo pelos ombros
      [-0.1, 0.1, -0.02, 0.07], [0.1, 0.1, -0.02, 0.07],
      [-0.12, 0.02, -0.03, 0.07], [0.12, 0.02, -0.03, 0.07],
      [-0.13, -0.07, -0.02, 0.065], [0.13, -0.07, -0.02, 0.065],
      [-0.12, -0.15, 0.0, 0.06], [0.12, -0.15, 0.0, 0.06],
      [0, 0.12, -0.1, 0.09], [-0.07, 0.03, -0.11, 0.085], [0.07, 0.03, -0.11, 0.085],
      [-0.08, -0.07, -0.1, 0.08], [0.08, -0.07, -0.1, 0.08], [0, -0.04, -0.12, 0.085],
      [-0.05, -0.16, -0.08, 0.07], [0.05, -0.16, -0.08, 0.07],
    ];
    for (const [x, y, z, r] of lumps) {
      const s = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), hair);
      s.position.set(x, y + 0.12, z);
      s.userData.base = s.position.clone();
      s.userData.weight = Math.max(0, -(y - 0.12)) * 4; // mais embaixo = balança mais
      this.hair.add(s);
      this.hairStrands.push(s);
    }
    // "Cortina" lisa nas costas, para o cabelo não parecer um amontoado de bolinhas
    const curtain = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), hair);
    curtain.scale.set(0.15, 0.2, 0.075);
    curtain.position.set(0, 0.06, -0.1);
    curtain.userData.base = curtain.position.clone();
    curtain.userData.weight = 0.5;
    this.hair.add(curtain);
    this.hairStrands.push(curtain);

    // Braços
    const arm = (side) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.19, 0.4, 0);
      const upper = capsule(0.042, 0.2, skin);
      const elbow = new THREE.Group();
      elbow.position.y = -0.27;
      const fore = capsule(0.036, 0.19, skin);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), skin);
      hand.position.y = -0.27;
      elbow.add(fore, hand);
      shoulder.add(upper, elbow);
      shoulder.rotation.z = side * 0.12;
      this.torso.add(shoulder);
      return { shoulder, elbow };
    };
    this.armL = arm(1);
    this.armR = arm(-1);

    // Pernas
    const leg = (side) => {
      const hip = new THREE.Group();
      hip.position.set(side * 0.085, -0.02, 0);
      const short = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.2, 10), shorts);
      short.position.y = -0.09;
      const thigh = capsule(0.062, 0.3, skin);
      const knee = new THREE.Group();
      knee.position.y = -0.42;
      const shin = capsule(0.05, 0.32, skin);
      const ankle = new THREE.Group();
      ankle.position.y = -0.43;
      const sneaker = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.24), shoe);
      sneaker.position.set(0, -0.02, 0.05);
      const sneakerSole = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.025, 0.25), sole);
      sneakerSole.position.set(0, -0.06, 0.05);
      ankle.add(sneaker, sneakerSole);
      knee.add(shin, ankle);
      hip.add(short, thigh, knee);
      this.hips.add(hip);
      return { hip, knee, ankle };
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
    this.gait = 0; // 0 = parada, 1 = andando/correndo
    this.time = 0;
  }

  // speedKmh: velocidade atual. moved: metros andados neste quadro.
  update(dt, speedKmh, moved) {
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

    const thighAmp = lerp(0.45, 0.85 + Math.min(0.3, (speedKmh - 8) * 0.04), run) * g;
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
    this.armL.shoulder.rotation.x = s * armAmp;
    this.armR.shoulder.rotation.x = -s * armAmp;
    const elbow = lerp(0.25, 1.45, run * g);
    this.armL.elbow.rotation.x = -elbow - 0.15 * Math.max(0, -s) * run;
    this.armR.elbow.rotation.x = -elbow - 0.15 * Math.max(0, s) * run;

    // Quique vertical (dois por ciclo) e balanço do quadril
    const bounce = lerp(0.015, 0.05, run) * g;
    this.hips.position.y = 0.93 - 0.03 * run * g + bounce * Math.abs(c);
    this.hips.rotation.y = s * 0.08 * g;
    this.torso.rotation.y = -s * 0.12 * g;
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

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
function smoothstep(a, b, v) {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}
