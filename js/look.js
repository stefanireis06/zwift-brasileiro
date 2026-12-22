import * as THREE from '../vendor/three.min.js';

// Direção de arte do 3D (uma só para todos os cenários):
// - luz de fim de manhã, quente, vinda sempre do mesmo lado; sombras azuladas, nunca cinza
// - terminador macio (meio desenho, meio volume) e uma luz de contorno que separa as formas do fundo
// - oclusão barata: base das paredes e baixo das copas mais escuros, sem pós-processamento
// - cor final com mais saturação nas cores médias e highlights quentes
// Tudo isso entra direto nos shaders do Three (Lambert), sem passes extras: cabe no iPhone 13.

export const SUN_DIR = new THREE.Vector3(-400, 300, 200).normalize();
export const TIME = { value: 0 };
// Folga do aparelho: se ficar lento, o main.js diminui o alcance do detalhe e desliga as sombras.
export const QUALITY = { reach: 1, version: 0 };

let installed = false;
export function installLook() {
  if (installed) return;
  installed = true;
  const C = THREE.ShaderChunk;

  // Terminador macio: a luz direta vira uma rampa curta em vez do cosseno puro
  C.lights_lambert_pars_fragment = C.lights_lambert_pars_fragment.replace(
    'float dotNL = saturate( dot( geometryNormal, directLight.direction ) );',
    // visual 16-bit: luz em três faixas suaves (sombra, meia-luz, luz), sem degradê contínuo
    'float dNL = dot( geometryNormal, directLight.direction );\n\tfloat dotNL = 0.5 * smoothstep( -0.02, 0.06, dNL ) + 0.3 * smoothstep( 0.28, 0.36, dNL ) + 0.2 * smoothstep( 0.62, 0.7, dNL );'
  );

  // Cor final: exposição, saturação, sombras puxando para o azul e luzes para o mel
  C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace(
    'vec3 CustomToneMapping( vec3 color ) { return color; }',
    `vec3 CustomToneMapping( vec3 color ) {
      color *= toneMappingExposure;
      float l = dot( color, vec3( 0.2126, 0.7152, 0.0722 ) );
      color = mix( vec3( l ), color, 1.26 );
      vec3 cool = vec3( 0.93, 0.87, 1.12 ), warm = vec3( 1.08, 1.01, 0.88 ); // sombra violeta, luz mel
      color *= mix( cool, warm, smoothstep( 0.05, 0.7, l ) );
      color = color / ( 1.0 + max( color - 0.85, 0.0 ) * 0.9 );
      return max( color, 0.0 );
    }`
  );

  const L = THREE.ShaderLib.lambert;
  L.vertexShader = L.vertexShader
    .replace('void main() {', 'varying float vWY;\n#ifdef WET\nvarying vec2 vWP;\n#endif\n#ifdef BLOCKS\nvarying vec3 vBP;\nvarying vec3 vBN;\n#endif\nvoid main() {')
    .replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      #ifdef BLOCKS
        vBP = position; vBN = normal;
        #ifdef USE_INSTANCING
          vBP *= vec3( length( instanceMatrix[0].xyz ), length( instanceMatrix[1].xyz ), length( instanceMatrix[2].xyz ) );
        #endif
      #endif
      vec4 lookW = vec4( transformed, 1.0 );
      #ifdef USE_INSTANCING
        lookW = instanceMatrix * lookW;
      #endif
      vWY = ( modelMatrix * lookW ).y;
      #ifdef WET
        vWP = ( modelMatrix * lookW ).xz;
      #endif`
    );
  L.fragmentShader = L.fragmentShader
    .replace('void main() {', 'varying float vWY;\n#ifdef WET\nvarying vec2 vWP;\nfloat wh( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }\nfloat wn( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( wh( i ), wh( i + vec2( 1.0, 0.0 ) ), f.x ), mix( wh( i + vec2( 0.0, 1.0 ) ), wh( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }\n#endif\n#ifdef BLOCKS\nvarying vec3 vBP;\nvarying vec3 vBN;\n#endif\nvoid main() {')
    // parede em blocos com tons próximos (alvenaria), só de perto: de longe viraria chiado no pixel
    .replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      #ifdef BLOCKS
      if ( abs( vBN.y ) < 0.5 ) {
        float bu = abs( vBN.x ) > 0.5 ? vBP.z : vBP.x;
        float row = floor( vBP.y / 0.55 + 0.01 );
        vec2 bc = vec2( floor( bu / 1.25 + 0.5 * mod( row, 2.0 ) ), row );
        float bh = fract( sin( dot( bc, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
        diffuseColor.rgb *= 1.0 + ( bh - 0.55 ) * 0.17 * ( 1.0 - smoothstep( 35.0, 85.0, length( vViewPosition ) ) );
      }
      #endif`
    )
    .replace(
      '#include <opaque_fragment>',
      `{
        vec3 wN = normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
        // oclusão: faces viradas para baixo e pé das paredes
        // (mais leve que antes: no pixel, baixo de copa escuro virava mancha chapada)
        float ao = mix( 0.8, 1.0, smoothstep( -0.9, 0.35, wN.y ) );
        ao *= mix( mix( 0.84, 1.0, smoothstep( 0.0, 2.2, vWY ) ), 1.0, smoothstep( 0.6, 0.95, wN.y ) );
        outgoingLight *= ao;
        // contorno: luz de céu nas bordas, mais forte do lado oposto ao sol
        vec3 V = normalize( vViewPosition );
        float fres = pow( 1.0 - saturate( dot( normal, V ) ), 3.0 );
        vec3 sunV = normalize( ( viewMatrix * vec4( ${SUN_DIR.x.toFixed(3)}, ${SUN_DIR.y.toFixed(3)}, ${SUN_DIR.z.toFixed(3)}, 0.0 ) ).xyz );
        float back = 0.55 + 0.45 * saturate( -dot( normal, sunV ) + 0.3 );
        #ifdef WET
          // chão molhado: mais escuro, com poças que devolvem a cor do céu
          if ( wN.y > 0.9 && vWY < 0.25 && vWY > -0.12 ) {
            float pud = smoothstep( 0.5, 0.62, wn( vWP * vec2( 0.42, 0.36 ) ) * 0.7 + wn( vWP * 1.3 ) * 0.3 );
            float gl = pow( 1.0 - saturate( dot( normal, V ) ), 2.0 );
            outgoingLight *= 0.72 - 0.16 * pud;
            outgoingLight = mix( outgoingLight, fogColor * 1.25, ( 0.12 + 0.62 * gl ) * ( 0.25 + 0.75 * pud ) );
          }
        #endif
        outgoingLight += fres * back * vec3( 1.0, 0.92, 0.78 ) * ( 0.22 + 0.5 * diffuseColor.rgb );
      }
      #include <opaque_fragment>`
    );
}

// Copas que balançam com o vento (só nos materiais marcados)
export function swayMaterial(mat, amount = 0.08) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = TIME;
    sh.vertexShader = sh.vertexShader
      .replace('void main() {', 'uniform float uTime;\nvoid main() {')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        {
          vec3 o = vec3( 0.0 );
          #ifdef USE_INSTANCING
            o = instanceMatrix[3].xyz;
          #endif
          float ph = o.x * 0.21 + o.z * 0.17;
          float k = max( position.y + 0.5, 0.0 );
          transformed.x += sin( uTime * 1.3 + ph ) * ${amount.toFixed(3)} * k;
          transformed.z += cos( uTime * 1.1 + ph * 1.3 ) * ${(amount * 0.7).toFixed(3)} * k;
        }`
      );
  };
  mat.customProgramCacheKey = () => `sway${amount}`;
  return mat;
}

// Liga sombras reais perto da personagem: um sol que acompanha a câmera.
export function setupShadows(renderer, scene, root) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  let sun = null;
  scene.traverse((o) => {
    if (o.isDirectionalLight && !sun) sun = o;
  });
  if (!sun) return null;
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const c = sun.shadow.camera;
  c.left = -56; c.right = 56; c.top = 56; c.bottom = -56; c.near = 10; c.far = 420;
  c.updateProjectionMatrix();
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = 3;
  sun.shadow.intensity = 0.72; // sombra mais clara, sem buraco escuro debaixo das copas
  if (!sun.target.parent) scene.add(sun.target);
  // cenários com sol próprio (ex.: pôr do sol) guardam a direção em userData.dir
  const dir = sun.userData.dir ? sun.userData.dir.clone().normalize() : SUN_DIR.clone();
  sun.position.copy(dir).multiplyScalar(200);
  sun.userData.dir = dir;

  const box = new THREE.Box3(), size = new THREE.Vector3();
  root.traverse((o) => {
    if (!o.isMesh || o.userData.sky || o.parent?.userData.sky) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!m || m.isMeshBasicMaterial || m.transparent || m.isShaderMaterial) return;
    o.receiveShadow = true;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    box.copy(o.geometry.boundingBox);
    box.getSize(size);
    // chão, faixas e água não projetam; tudo que tem volume projeta
    const flat = size.y < 0.6 && Math.max(size.x, size.z) > 6;
    const huge = !o.isInstancedMesh && Math.max(size.x, size.z) > 400;
    // instâncias espalhadas pelo mapa inteiro custariam caro no passe de sombra
    const g = o.geometry;
    const tris = ((g.index ? g.index.count : g.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1);
    o.castShadow = o.userData.noCast ? false : o.userData.cast || (!flat && !huge && tris < 40000);
  });
  return sun;
}

export function followShadow(sun, target) {
  if (!sun) return;
  // passo de 2 m para a sombra não "nadar" quando a câmera anda
  const x = Math.round(target.x / 2) * 2, z = Math.round(target.z / 2) * 2;
  sun.target.position.set(x, 0, z);
  sun.position.set(x, 0, z).addScaledVector(sun.userData.dir, 200);
}

// ---------- Céu ----------
// Cúpula em degradê de três cores, com halo do sol e nuvens fofas ao redor.
export function makeSkyDome(top, horizon, sunDir = SUN_DIR, glow = 0) {
  const t = new THREE.Color(top), h = new THREE.Color(horizon);
  const zen = t.clone().offsetHSL(0.01, 0.12, -0.08);
  const mat = new THREE.ShaderMaterial({
    uniforms: { zen: { value: zen }, top: { value: t }, hor: { value: h }, sun: { value: sunDir }, glow: { value: glow } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 zen, top, hor, sun; uniform float glow; varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir);
        float y = max(d.y, 0.0);
        vec3 c = mix(hor, top, smoothstep(0.0, 0.28, pow(y, 0.7)));
        c = mix(c, zen, smoothstep(0.3, 1.0, y));
        float s = max(dot(d, sun), 0.0);
        // halo do sol mais contido (no pixel um halo largo vira discos), e um brilho largo opcional (pôr do sol)
        c += vec3(1.0, 0.86, 0.6) * (pow(s, 24.0) * 0.18 + pow(s, 180.0) * 0.6);
        c += vec3(1.0, 0.62, 0.32) * glow * (pow(s, 5.0) * 0.45 + pow(s, 60.0) * 0.5) * (1.0 - smoothstep(0.0, 0.5, d.y));
        c = mix(c, hor * 1.02, smoothstep(0.04, -0.04, d.y));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 16), mat);
  sky.renderOrder = -2;
  sky.userData.sky = true;
  return sky;
}

// Nuvens: bolhas brancas agrupadas, com base lilás. Ficam presas à câmera (bem longe) e derivam devagar.
export function makeClouds(horizon, seed = 3) {
  let a = seed;
  const rnd = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  const g = new THREE.Group();
  g.userData.sky = true;
  const puff = new THREE.IcosahedronGeometry(1, 2);
  const mat = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: new THREE.Color(horizon).multiplyScalar(0.35), fog: false });
  const count = 16;
  const per = 6;
  const mesh = new THREE.InstancedMesh(puff, mat, count * per);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const under = new THREE.Color('#d9d4ec'), top = new THREE.Color('#ffffff'), c = new THREE.Color();
  let i = 0;
  for (let k = 0; k < count; k++) {
    const ang = (k / count) * Math.PI * 2 + rnd() * 0.3;
    const r = 1300 + rnd() * 700;
    const cx = Math.cos(ang) * r, cz = Math.sin(ang) * r, cy = 170 + rnd() * 260;
    const w = 60 + rnd() * 90;
    for (let j = 0; j < per; j++) {
      const u = (j / (per - 1) - 0.5) * 2;
      const sz = w * (0.45 + (1 - Math.abs(u)) * 0.45 + rnd() * 0.15);
      p.set(cx + u * w * 1.1 * Math.cos(ang + 1.57), cy + (1 - Math.abs(u)) * w * 0.25 + rnd() * 10, cz + u * w * 1.1 * Math.sin(ang + 1.57));
      s.set(sz, sz * 0.62, sz);
      m.compose(p, q, s);
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, c.copy(under).lerp(top, 0.55 + 0.45 * (1 - Math.abs(u))));
      i++;
    }
  }
  mesh.frustumCulled = false;
  mesh.userData.sky = true;
  g.add(mesh);
  return g;
}

// Pétalas de ipê flutuando perto da câmera (poucas, discretas)
export function makePetals() {
  const n = 70;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 40;
    pos[i * 3 + 1] = Math.random() * 9;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 40;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const cv = document.createElement('canvas');
  cv.width = cv.height = 32;
  const x = cv.getContext('2d');
  const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,236,170,1)');
  gr.addColorStop(0.45, 'rgba(242,200,75,0.9)');
  gr.addColorStop(1, 'rgba(242,200,75,0)');
  x.fillStyle = gr;
  x.fillRect(0, 0, 32, 32);
  const mat = new THREE.PointsMaterial({ size: 0.16, map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, opacity: 0.85 });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.userData.petals = true;
  return pts;
}

export function updatePetals(pts, center, t, dt) {
  const a = pts.geometry.attributes.position;
  for (let i = 0; i < a.count; i++) {
    let x = a.getX(i), y = a.getY(i), z = a.getZ(i);
    y -= dt * (0.25 + (i % 5) * 0.06);
    x += Math.sin(t * 0.7 + i) * dt * 0.4;
    z += Math.cos(t * 0.5 + i * 1.7) * dt * 0.3;
    // mantém a nuvem de pétalas em volta da câmera
    if (y < 0) y += 9;
    if (x - center.x > 20) x -= 40; else if (x - center.x < -20) x += 40;
    if (z - center.z > 20) z -= 40; else if (z - center.z < -20) z += 40;
    a.setXYZ(i, x, y, z);
  }
  a.needsUpdate = true;
}
