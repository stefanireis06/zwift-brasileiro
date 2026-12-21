import * as THREE from '../../vendor/three.min.js';
import { mulberry32 } from './common.js';
// Pisos desenhados em pedras de tons próximos. Quase brancos, para a cor vir da faixa.
const cache = new Map();
export function groundTex(kind) {
  if (cache.has(kind)) return cache.get(kind);
  const N = 256, cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const c = cv.getContext('2d'), r = mulberry32(5);
  const pick = (a) => a[Math.floor(r() * a.length)];
  if (kind === 'slab') { // lajes de pedra
    c.fillStyle = '#c4bdb4'; c.fillRect(0, 0, N, N);
    const p = ['#ffffff', '#f3efe9', '#fbf8f4', '#e6e0d8'];
    for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { c.fillStyle = pick(p); c.fillRect(x * 64 + (y % 2) * 32 + 1, y * 32 + 1, 62, 30); }
  } else if (kind === 'mosaic') { // pedra portuguesa em faixas diagonais cruzadas (desenho nosso)
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const a = (x + y) % 8, b = (x - y + 16) % 8;
      c.fillStyle = a < 2 ? '#575058' : b < 2 ? '#b4aaa2' : '#fffaf0';
      c.fillRect(x * 16, y * 16, 16, 16);
    }
  } else if (kind === 'grass') { // tufinhos de capim esparsos
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, N, N);
    for (let i = 0; i < 46; i++) { const x = r() * 246, y = r() * 246; c.fillStyle = pick(['#d3dcc4', '#c6d2b4', '#e6ecd6']); c.fillRect(x, y, 5, 12); c.fillRect(x + 5, y + 4, 4, 8); }
  } else if (kind === 'asphalt') { // remendos e juntas discretas
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, N, N);
    for (let i = 0; i < 5; i++) { c.fillStyle = pick(['#e4e0e2', '#ece9ea']); c.fillRect(r() * 200, r() * 200, 24 + r() * 50, 14 + r() * 46); }
  } else if (kind === 'path') { // ciclovia pintada: emendas do concreto
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, N, N);
    c.fillStyle = '#e2d6d2'; c.fillRect(0, 0, N, 5);
    for (let i = 0; i < 4; i++) { c.fillStyle = '#efe8e5'; c.fillRect(r() * 190, r() * 190, 20 + r() * 40, 20 + r() * 30); }
  } else if (kind === 'sand') { // areia com marcas de vento
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, N, N);
    for (let i = 0; i < 22; i++) { c.fillStyle = pick(['#f0e9da', '#f6f0e4']); c.fillRect(r() * 210, r() * 250, 20 + r() * 44, 4); }
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  cache.set(kind, t);
  return t;
}
