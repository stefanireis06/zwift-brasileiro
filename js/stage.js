// Abertura em etapas: o cenário aparece aos poucos em vez de esperar tudo ficar pronto.
// Cada tipo de material novo obriga o aparelho a preparar um programa de vídeo. Desenhar tudo no
// primeiro quadro deixava a tela vazia até o último ficar pronto. Aqui entram primeiro o céu, o chão
// e a personagem, depois o resto, e a etapa seguinte só entra quando a placa de vídeo termina a anterior.
const fn0 = (() => {}).toString();

function signature(o) {
  const m = Array.isArray(o.material) ? o.material[0] : o.material;
  const kind = o.isPoints ? 'p' : o.isLine ? 'l' : 'm';
  return [
    kind, m.type, m.isShaderMaterial ? m.uuid : '', m.customProgramCacheKey ? m.customProgramCacheKey().slice(0, 400) : fn0,
    !!m.map, !!m.emissiveMap, !!m.alphaMap, m.alphaTest > 0, m.vertexColors, m.flatShading, m.fog, m.side, m.transparent,
    !!o.isInstancedMesh, !!o.instanceColor, o.receiveShadow,
  ].join('|');
}

export class Stage {
  constructor(renderer) {
    this.gl = renderer.getContext();
    this.steps = [];
    this.forced = [];
    this.fence = null;
    this.pace = 1;
    this.sentAt = 0;
  }

  get busy() {
    return this.steps.length > 0 || !!this.fence;
  }

  // Esconde tudo e monta a fila. `first` é o que aparece logo depois do céu (a personagem).
  begin(scene, first) {
    this.finish();
    const early = new Set();
    first.traverse((o) => early.add(o));
    const groups = new Map();
    scene.traverse((o) => {
      if (!o.material || !o.geometry || !o.layers.mask) return;
      const tier = o.userData.sky || o.parent?.userData.sky ? 0 : early.has(o) ? 2 : 1;
      const key = signature(o) + (tier === 1 ? '' : `#${tier}`);
      let g = groups.get(key);
      if (!g) groups.set(key, (g = { tier, size: 0, items: [] }));
      if (tier === 1 && !o.isInstancedMesh) {
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        g.size = Math.max(g.size, o.geometry.boundingSphere.radius || 0);
      }
      g.items.push([o, o.layers.mask]);
      o.layers.mask = 0;
    });
    const all = [...groups.values()];
    const rest = all.filter((g) => g.tier === 1).sort((a, b) => b.size - a.size);
    // céu, chão (o maior de todos), personagem, e o resto do maior para o menor
    this.steps = [...all.filter((g) => g.tier === 0), ...rest.splice(0, 1), ...all.filter((g) => g.tier === 2), ...rest];
    this.pace = 1;
  }

  reveal(n) {
    for (const g of this.steps.splice(0, n)) {
      for (const [o, mask] of g.items) o.layers.mask |= mask;
      // um de cada tipo é desenhado mesmo fora da vista, para não engasgar quando aparecer no treino
      const o = g.items[0][0];
      if (o.frustumCulled) {
        o.frustumCulled = false;
        this.forced.push(o);
      }
    }
  }

  finish() {
    this.reveal(this.steps.length);
    this.release();
    if (this.fence) this.gl.deleteSync(this.fence);
    this.fence = null;
  }

  release() {
    for (const o of this.forced) o.frustumCulled = true;
    this.forced = [];
  }

  // Chamado antes de desenhar. Devolve false enquanto a etapa anterior ainda está na placa de vídeo.
  next(now) {
    if (this.fence) {
      const s = this.gl.clientWaitSync(this.fence, 0, 0);
      // depois de 4 s sem resposta segue assim mesmo, para nunca ficar preso
      const late = s === this.gl.TIMEOUT_EXPIRED;
      if (late && now - this.sentAt < 4000) return false;
      this.gl.deleteSync(this.fence);
      this.fence = null;
      // etapa rápida: a próxima leva mais coisas de uma vez
      this.pace = late || now - this.sentAt < 60 ? Math.min(8, this.pace * 2) : 1;
    }
    if (this.steps.length) {
      this.reveal(this.pace);
      this.sent = true;
      this.sentAt = now;
    }
    return true;
  }

  // Chamado depois de desenhar uma etapa.
  drawn() {
    if (!this.sent) return;
    this.sent = false;
    this.release();
    this.fence = this.gl.fenceSync(this.gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    this.gl.flush();
  }
}
