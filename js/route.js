import * as THREE from '../vendor/three.min.js';

// Uma rota fechada (volta) em metros. O cenário é estilizado, não é o traçado real.
export class LoopRoute {
  // keepShape: usa os pontos como estão (cenários de rota longa, já em metros) e só mapeia
  // a distância nominal para a fração da curva; escalar em torno da origem deslocaria a rota.
  constructor(controlPoints, lengthMeters, keepShape = false) {
    const raw = new THREE.CatmullRomCurve3(
      controlPoints.map(([x, z]) => new THREE.Vector3(x, 0, z)),
      true,
      'centripetal'
    );
    // Escala a curva para que a volta tenha exatamente `lengthMeters`.
    const scale = keepShape ? 1 : lengthMeters / raw.getLength();
    this.curve = new THREE.CatmullRomCurve3(
      raw.points.map((p) => p.clone().multiplyScalar(scale)),
      true,
      'centripetal'
    );
    this.curve.arcLengthDivisions = 4000;
    this.length = keepShape ? lengthMeters : this.curve.getLength();
    this._tmpP = new THREE.Vector3();
    this._tmpT = new THREE.Vector3();
  }

  // Posição e direção num ponto da volta, medido em metros desde a largada.
  sample(distance, outPos, outTangent) {
    const u = (((distance % this.length) + this.length) % this.length) / this.length;
    this.curve.getPointAt(u, outPos || this._tmpP);
    this.curve.getTangentAt(u, outTangent || this._tmpT);
    return { pos: outPos || this._tmpP, tangent: outTangent || this._tmpT };
  }

  // Ponto deslocado para o lado (positivo = esquerda de quem corre).
  sideOffset(distance, offset, out = new THREE.Vector3()) {
    const pos = new THREE.Vector3();
    const tan = new THREE.Vector3();
    this.sample(distance, pos, tan);
    const left = new THREE.Vector3(tan.z, 0, -tan.x).normalize();
    return out.copy(pos).addScaledVector(left, offset);
  }

  // Lista de pontos 2D (x, z) igualmente espaçados, usada no minimapa e no chão.
  points2D(count) {
    return this.curve.getSpacedPoints(count).map((p) => [p.x, p.z]);
  }
}
