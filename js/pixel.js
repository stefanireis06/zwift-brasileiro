import * as THREE from '../vendor/three.min.js';

// Visual 16-bit limpo:
// - a cena 3D é desenhada numa imagem pequena e ampliada sem suavizar (pixel grosso)
// - as cores caem numa paleta própria, quente e macia, sem dithering
// - um traço fino escuro, tirado da profundidade, só no que está perto da câmera; some com a distância
// - placas e textos ficam fora do filtro: são redesenhados nítidos, em resolução cheia, por cima
// O painel (HUD) é HTML e continua nítido.

export const SHARP_LAYER = 1;

export class PixelPipeline {
  constructor(renderer, opts = {}) {
    this.renderer = renderer;
    this.px = opts.px || 0; // tamanho do pixel em px CSS (0 = automático)
    this.extra = 0; // pixel maior se o aparelho estiver lento
    this.enabled = opts.enabled !== false;
    this.noSharp = /nosharp/.test(location.search);
    this.rt = new THREE.WebGLRenderTarget(4, 4, {
      type: THREE.HalfFloatType,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      generateMipmaps: false,
      depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType),
    });
    this.rt.texture.colorSpace = THREE.LinearSRGBColorSpace;
    this.mat = new THREE.ShaderMaterial({
      uniforms: {
        tColor: { value: this.rt.texture },
        tDepth: { value: this.rt.depthTexture },
        uTexel: { value: new THREE.Vector2(1, 1) },
        uNear: { value: 0.1 },
        uFar: { value: 3500 },
        uQ: { value: new THREE.Vector3(opts.levels || 11, 0.04, 24) }, // degraus de brilho, saturação, matiz
        uLine: { value: new THREE.Vector3(12, 42, 0.9) }, // perto, some em, força
        uPalMix: { value: opts.palMix ?? 1 },
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `
        #include <packing>
        uniform sampler2D tColor, tDepth;
        uniform vec2 uTexel;
        uniform float uNear, uFar, uPalMix;
        uniform vec3 uLine;
        uniform vec3 uQ;
        varying vec2 vUv;
        float viewZ(vec2 uv) {
          float d = texture2D(tDepth, uv).x;
          return -perspectiveDepthToViewZ(d, uNear, uFar);
        }
        vec3 toLab(vec3 c) {
          float l = pow(0.4122214708*c.r + 0.5363325363*c.g + 0.0514459929*c.b, 1.0/3.0);
          float m = pow(0.2119034982*c.r + 0.6806995451*c.g + 0.1073969566*c.b, 1.0/3.0);
          float s = pow(0.0883024619*c.r + 0.2817188376*c.g + 0.6299787005*c.b, 1.0/3.0);
          return vec3(0.2104542553*l + 0.7936177850*m - 0.0040720468*s,
                      1.9779984951*l - 2.4285922050*m + 0.4505937099*s,
                      0.0259040371*l + 0.7827717662*m - 0.8086757660*s);
        }
        vec3 fromLab(vec3 L) {
          float l = L.x + 0.3963377774*L.y + 0.2158037573*L.z;
          float m = L.x - 0.1055613458*L.y - 0.0638541728*L.z;
          float s = L.x - 0.0894841775*L.y - 1.2914855480*L.z;
          l = l*l*l; m = m*m*m; s = s*s*s;
          return vec3( 4.0767416621*l - 3.3077115913*m + 0.2309699292*s,
                      -1.2684380046*l + 2.6097574011*m - 0.3413193965*s,
                      -0.0041960863*l - 0.7034186147*m + 1.7076147010*s);
        }
        void main() {
          // centro do pixel grande: tudo dentro dele tem a mesma cor
          vec2 cell = floor(vUv / uTexel);
          vec2 uv = (cell + 0.5) * uTexel;
          float dRaw = texture2D(tDepth, uv).x;
          vec3 col = texture2D(tColor, uv).rgb;
          // cor final do jogo (mesma curva de tons do resto) e paleta
          col = toneMapping(col);
          col = clamp(col, 0.0, 1.0);
          vec3 lab = toLab(col);
          // grade dos rascunhos: cores um pouco mais macias e sombras puxando para o lilás
          float dk = 1.0 - smoothstep(0.25, 0.85, lab.x);
          lab.yz *= 0.9;
          lab.y += 0.014 * dk;
          lab.z -= 0.045 * dk;
          // paleta limitada sem trocar o matiz: brilho em degraus (as faixas de luz),
          // saturação em poucos níveis e matiz em passos de 12 graus
          float L = floor(lab.x * uQ.x + 0.5) / uQ.x;
          float C = length(lab.yz);
          float h = atan(lab.z, lab.y);
          float Cq = floor(C / uQ.y + 0.5) * uQ.y;
          float hq = floor(h / (6.2831853 / uQ.z) + 0.5) * (6.2831853 / uQ.z);
          vec3 q = vec3(L, Cq * cos(hq), Cq * sin(hq));
          lab = mix(lab, q, uPalMix);
          col = max(fromLab(lab), 0.0);
          // traço: borda do objeto mais perto (vizinho bem mais fundo), só perto da câmera
          if (dRaw < 1.0) {
            float zc = viewZ(uv);
            float fade = 1.0 - smoothstep(uLine.x, uLine.y, zc);
            if (fade > 0.0) {
              float th = 0.03 * zc + 0.25;
              float edge = 0.0;
              // pixel do objeto da frente na borda com o fundo: traço de 1 pixel, como nos rascunhos
              if (viewZ(uv + vec2(uTexel.x, 0.0)) - zc > th) edge = 1.0;
              if (viewZ(uv - vec2(uTexel.x, 0.0)) - zc > th) edge = 1.0;
              if (viewZ(uv + vec2(0.0, uTexel.y)) - zc > th) edge = 1.0;
              if (viewZ(uv - vec2(0.0, uTexel.y)) - zc > th) edge = 1.0;
              vec3 ink = mix(vec3(0.07, 0.055, 0.1), col * vec3(0.3, 0.26, 0.38), 0.35);
              col = mix(col, ink, edge * fade * uLine.z);
            }
          }
          gl_FragColor = linearToOutputTexel(vec4(col, 1.0));
          // profundidade do pixel grande, para as placas nítidas ficarem atrás do que as cobre
          // (empurrada 2% para o fundo, para a placa vencer a própria profundidade em blocos)
          if (dRaw < 1.0) {
            float z = viewZ(uv);
            gl_FragDepth = viewZToPerspectiveDepth(-(z * 1.02 + 0.05), uNear, uFar);
          } else gl_FragDepth = 1.0;
        }`,
      // o WebGL só grava profundidade com o teste ligado: testa sempre, para gravar a dos pixels grandes
      // (sem isso as placas nítidas passavam por cima do que fica na frente delas)
      depthTest: true,
      depthFunc: THREE.AlwaysDepth,
      depthWrite: true,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    this.quad.frustumCulled = false;
    this.qScene = new THREE.Scene();
    this.qScene.add(this.quad);
    this.qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.size = new THREE.Vector2();
    this.hasSharp = false;
  }

  pixelSize() {
    const w = window.innerWidth, h = window.innerHeight;
    // pixel fino como nos rascunhos aprovados (~450 linhas na menor dimensão, nunca menor que 1,5 px)
    const auto = Math.max(1.5, Math.min(4, Math.min(w, h) / 450));
    return (this.px || auto) + this.extra * 0.5;
  }

  setSize(w, h) {
    const px = this.pixelSize();
    const lw = Math.max(32, Math.round(w / px)), lh = Math.max(32, Math.round(h / px));
    this.rt.setSize(lw, lh);
    this.mat.uniforms.uTexel.value.set(1 / lw, 1 / lh);
    this.low = [lw, lh];
  }

  // Liga o redesenho nítido nas placas e textos: malhas com textura marcada como texto.
  markSharp(root) {
    let n = 0;
    root.traverse((o) => {
      if (o.isLight) {
        o.layers.enable(SHARP_LAYER);
        return;
      }
      if (!o.isMesh || o.layers.isEnabled(SHARP_LAYER)) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      if (mats.some((m) => m && m.map && m.map.userData && m.map.userData.text)) {
        o.layers.enable(SHARP_LAYER);
        n++;
      }
    });
    if (n) this.hasSharp = true;
    return n;
  }

  // Prepara os shaders da cena com a mesma saída usada no desenho (imagem pequena)
  compile(scene, camera) {
    const r = this.renderer, mask = camera.layers.mask;
    camera.layers.enable(SHARP_LAYER);
    r.setRenderTarget(this.enabled ? this.rt : null);
    try {
      return r.compileAsync(scene, camera);
    } finally {
      r.setRenderTarget(null);
      camera.layers.mask = mask;
    }
  }

  render(scene, camera) {
    const r = this.renderer;
    if (!this.enabled) {
      r.render(scene, camera);
      return;
    }
    // 1) cena inteira (placas incluídas, para o traço e a profundidade) na imagem pequena
    const mask = camera.layers.mask;
    camera.layers.enable(SHARP_LAYER);
    r.shadowMap.autoUpdate = false;
    r.shadowMap.needsUpdate = true;
    r.setRenderTarget(this.rt);
    r.render(scene, camera);
    r.setRenderTarget(null);
    // 2) amplia com paleta e traço, gravando a profundidade dos pixels grandes
    this.mat.uniforms.uNear.value = camera.near;
    this.mat.uniforms.uFar.value = camera.far;
    const auto = r.autoClear;
    r.autoClear = true;
    r.render(this.qScene, this.qCam);
    // 3) placas e textos de novo, nítidos, por cima
    if (this.hasSharp && !this.noSharp) {
      r.autoClear = false;
      camera.layers.set(SHARP_LAYER);
      const bg = scene.background;
      scene.background = null;
      r.render(scene, camera);
      scene.background = bg;
    }
    camera.layers.mask = mask;
    r.autoClear = auto;
  }
}

// Textura de texto: marca para ser redesenhada nítida (ver PixelPipeline.markSharp)
export function textTex(t) {
  t.userData = t.userData || {};
  t.userData.text = true;
  return t;
}
