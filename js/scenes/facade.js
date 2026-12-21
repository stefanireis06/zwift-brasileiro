import * as THREE from '../../vendor/three.min.js';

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
      if (style === 'band') {
        g.fillRect(x, y + 18, S, 30);
        g.fillStyle = 'rgba(255,255,255,0.35)';
        g.fillRect(x + S - 3, y + 18, 3, 30);
      } else if (style === 'tall') {
        g.fillRect(x + 22, y + 6, 20, 50);
      } else if (style === 'balcony') {
        g.fillRect(x + 6, y + 8, 52, 38);
        g.fillStyle = 'rgba(255,255,255,0.92)';
        g.fillRect(x, y + 40, S, 14); // guarda-corpo da varanda
        g.fillStyle = 'rgba(0,0,0,0.12)';
        g.fillRect(x, y + 54, S, 4);
      } else if (style === 'arch') {
        g.beginPath();
        g.moveTo(x + 20, y + 58);
        g.lineTo(x + 20, y + 26);
        g.arc(x + 32, y + 26, 12, Math.PI, 0);
        g.lineTo(x + 44, y + 58);
        g.closePath();
        g.fill();
        g.fillStyle = 'rgba(0,0,0,0.1)';
        g.fillRect(x, y + 60, S, 4);
      } else {
        g.fillRect(x + 12, y + 14, 40, 34);
        g.fillStyle = 'rgba(0,0,0,0.1)';
        g.fillRect(x, y + 58, S, 6); // laje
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

export function facadeMat(color = '#ffffff', { style = 'grid', cellW = 3.4, cellH = 3.1, ground = 0, emissive = null } = {}) {
  const mat = new THREE.MeshLambertMaterial({ color, map: facadeTexture(style) });
  if (emissive) {
    mat.emissive = new THREE.Color(emissive);
    mat.emissiveIntensity = 0.15;
  }
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uCell = { value: new THREE.Vector2(cellW * 4, cellH * 4) };
    sh.uniforms.uGround = { value: ground };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec2 uCell;\nuniform float uGround;\nvarying float vRoof;\nvarying float vY;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec3 fScale = vec3(1.0);
        #ifdef USE_INSTANCING
          fScale = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        #endif
        vec3 fp = position * fScale;
        vRoof = step(0.5, abs(normal.y));
        vY = fp.y;
        float fu = abs(normal.x) > 0.5 ? fp.z : fp.x;
        vMapUv = vRoof > 0.5 ? vec2(0.001, 0.001) : vec2(fu / uCell.x, fp.y / uCell.y);`
      );
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vRoof;\nvarying float vY;\nuniform float uGround;')
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        // de longe as janelas viram um tom liso da parede: no pixel grosso elas só fariam chiado
        float fFar = smoothstep( 45.0, 120.0, length( vViewPosition ) );
        diffuseColor.rgb = mix( diffuseColor.rgb, diffuse * vec3( 0.8, 0.8, 0.86 ), fFar );
        if (vRoof > 0.5) diffuseColor.rgb *= 0.78;
        if (uGround > 0.0 && vY < uGround && vRoof < 0.5) diffuseColor.rgb *= vY < uGround * 0.85 ? 0.42 : 0.9;`
      );
  };
  mat.customProgramCacheKey = () => `facade-${style}-${cellW}-${cellH}-${ground}`;
  return mat;
}
