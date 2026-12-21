import * as THREE from '../../vendor/three.min.js';
import { makeSkyDome, makeClouds } from '../look.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pointInPolygon(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i];
    const [xj, zj] = poly[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

// Céu estilizado: cúpula em degradê com halo do sol e nuvens (ver js/look.js).
export function makeSky(top, bottom, sunDir, glow = 0) {
  const g = new THREE.Group();
  g.add(sunDir ? makeSkyDome(top, bottom, sunDir, glow) : makeSkyDome(top, bottom), makeClouds(bottom));
  g.userData.followCamera = true;
  return g;
}

// Ruído de valor 2D suave (0..1), determinístico.
function hash2(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
export function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// Esfera irregular (copa de árvore): icosaedro com vértices empurrados por ruído.
export function lumpyGeometry(radius, amount, seed) {
  const geo = new THREE.IcosahedronGeometry(radius, 1);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const k = hash2(Math.round(v.x * 100) + seed, Math.round(v.y * 100) * 7 + Math.round(v.z * 100) * 13);
    v.multiplyScalar(1 + (k - 0.5) * 2 * amount);
    v.y *= v.y < 0 ? 0.7 : 1; // fundo achatado
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  // normais suaves: soma as normais das faces que dividem o mesmo ponto (copa macia, sem facetas)
  geo.computeVertexNormals();
  const nor = geo.attributes.normal, acc = new Map(), key = (i) => `${Math.round(pos.getX(i) * 1e4)},${Math.round(pos.getY(i) * 1e4)},${Math.round(pos.getZ(i) * 1e4)}`;
  for (let i = 0; i < pos.count; i++) {
    const k = key(i), a = acc.get(k) || [0, 0, 0];
    a[0] += nor.getX(i); a[1] += nor.getY(i); a[2] += nor.getZ(i);
    acc.set(k, a);
  }
  for (let i = 0; i < pos.count; i++) {
    const a = acc.get(key(i));
    v.set(a[0], a[1], a[2]).normalize();
    // um pouco da direção radial deixa a copa ainda mais redonda na luz
    const r = new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)).normalize();
    v.lerp(r, 0.35).normalize();
    nor.setXYZ(i, v.x, v.y, v.z);
  }
  nor.needsUpdate = true;
  return geo;
}
