import * as THREE from '../../vendor/three.min.js';
import { NIGHT } from './vox.js';

// Fachadas com janelas no tamanho real, em qualquer prédio.
// A textura é repetida por andar (cellH metros) e por módulo de janela (cellW metros),
// calculados no shader a partir do tamanho do prédio. Assim um prédio de 80 m tem
// 25 andares de janelas e não 1 janela gigante. Funciona em InstancedMesh e em Mesh comum.

const cache = new Map();

// style: 'grid' (janelas soltas), 'band' (faixas de vidro corridas), 'tall' (janelas altas e estreitas),
// 'balcony' (varandas de prédio da orla), 'arch' (janelas em arco, prédios antigos)
function facadeTexture(style) {
  if (cache.has(style)) return cache.get(style);
  const N = 4, S = 64; // 4x4 módulos, para variar o tom do vidro
  const c = document.createElement('canvas');
  c.width = c.height = N * S;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, N * S, N * S);
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let cy = 0; cy < N; cy++) {
    for (let cx = 0; cx < N; cx++) {
      const x = cx * S, y = cy * S;
      // visual 16-bit: vidro num tom só (a variação virava ruído no pixel)
      rnd(); rnd();
      const glass = 'hsl(205, 16%, 42%)';
      g.fillStyle = glass;
      const R = (c2, a2, b2, w2, h2) => { g.fillStyle = c2; g.fillRect(x + a2, y + b2, w2, h2); };
      const light = 'rgba(235,245,248,0.55)', shade = 'rgba(40,30,50,0.28)', trim = '#fffdf6';
      if (style === 'band') {
        R(shade, 0, 14, S, 4); R(glass, 0, 18, S, 28); R(light, 6, 20, 14, 10); R(trim, 0, 46, S, 5); R(shade, 0, 51, S, 3); R(trim, S - 4, 14, 4, 34);
      } else if (style === 'tall') {
        R(trim, 18, 2, 28, 58); R(glass, 22, 6, 20, 50); R(trim, 30, 6, 4, 50); R(trim, 22, 26, 20, 3); R(shade, 22, 6, 20, 4); R('rgba(255,255,255,0.7)', 0, 0, 5, S); R(shade, 5, 0, 3, S);
      } else if (style === 'balcony') {
        R(glass, 6, 6, 52, 40); R(light, 10, 8, 12, 24); R(trim, 31, 6, 3, 40); R(shade, 6, 6, 52, 5); R('#c7dcdd', 0, 38, S, 12); R(trim, 0, 36, S, 3); R(trim, 0, 50, S, 5); R(shade, 0, 55, S, 5);
      } else if (style === 'arch') {
        const arc = (c2, cx, top, r, bot) => { g.fillStyle = c2; g.beginPath(); g.moveTo(x + cx - r, y + bot); g.lineTo(x + cx - r, y + top); g.arc(x + cx, y + top, r, Math.PI, 0); g.lineTo(x + cx + r, y + bot); g.closePath(); g.fill(); };
        arc(trim, 32, 24, 17, 58); arc(glass, 32, 25, 12, 56); R(trim, 30, 13, 4, 43); R(trim, 20, 34, 24, 3); R(trim, 12, 56, 40, 4); R(shade, 12, 60, 40, 3);
      } else {
        R(trim, 9, 10, 46, 42); R(glass, 13, 14, 38, 34); R(light, 16, 16, 10, 14); R(trim, 30, 14, 4, 34); R(shade, 13, 14, 38, 4); R(trim, 6, 50, 52, 5); R(shade, 6, 55, 52, 3);
      }
    }
  }
  // canto liso (cor da parede) para o telhado
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.generateMipmaps = true;
  cache.set(style, t);
  return t;
}

export function facadeMat(color = '#ffffff', { style = 'grid', cellW = 3.4, cellH = 3.1, ground = 0, emissive = null, some = [80, 210] } = {}) {
  const mat = new THREE.MeshLambertMaterial({ color, map: facadeTexture(style) });
  if (emissive) {
    mat.emissive = new THREE.Color(emissive);
    mat.emissiveIntensity = 0.15;
  }
  mat.defines = { BLOCKS: 1 };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uCell = { value: new THREE.Vector2(cellW * 4, cellH * 4) };
    sh.uniforms.uNight = NIGHT;
    sh.uniforms.uGround = { value: ground };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec2 uCell;\nuniform float uGround;\nvarying float vRoof;\nvarying float vY;\nvarying float vSeed;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec3 fScale = vec3(1.0);
        #ifdef USE_INSTANCING
          fScale = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        #endif
        vec3 fp = position * fScale;
        vSeed = 0.0;
        #ifdef USE_INSTANCING
          vSeed = floor(instanceMatrix[3].x) + floor(instanceMatrix[3].z) * 3.0;
        #endif
        vRoof = step(0.5, abs(normal.y));
        vY = fp.y;
        float fu = abs(normal.x) > 0.5 ? fp.z : fp.x;
        vMapUv = vRoof > 0.5 ? vec2(0.001, 0.001) : vec2(fu / uCell.x, fp.y / uCell.y);`
      );
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vRoof;\nvarying float vY;\nvarying float vSeed;\nuniform float uGround, uNight;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        // à noite, parte das janelas acende (uNight passa de 1 só na versão noturna)
        if (uNight > 1.05 && vRoof < 0.5) {
          vec2 cu = vMapUv * 4.0, cf = fract(cu), ci = floor(cu);
          float on = step(fract(sin(dot(ci, vec2(12.99, 78.23)) + vSeed) * 43758.5), 0.34);
          on *= step(0.24, cf.x) * step(cf.x, 0.76) * step(0.26, cf.y) * step(cf.y, 0.78);
          totalEmissiveRadiance += on * vec3(1.0, 0.66, 0.3) * 0.95;
        }`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        // de longe as janelas viram um tom liso da parede: no pixel grosso elas só fariam chiado
        float fFar = smoothstep( ${some[0].toFixed(1)}, ${some[1].toFixed(1)}, length( vViewPosition ) );
        diffuseColor.rgb = mix( diffuseColor.rgb, diffuse * vec3( 0.8, 0.8, 0.86 ), fFar );
        if (vRoof > 0.5) diffuseColor.rgb *= 0.78;
        if (uGround > 0.0 && vY < uGround && vRoof < 0.5) diffuseColor.rgb *= vY < uGround * 0.85 ? 0.42 : 0.9;`
      );
  };
  mat.customProgramCacheKey = () => `facade-${style}-${cellW}-${cellH}-${ground}-${some}`;
  return mat;
}
