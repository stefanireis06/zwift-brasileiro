// Número que rola: só o dígito que mudou gira, todos para o mesmo lado, e um toque no meio do caminho
// muda o destino sem voltar ao começo. A caixa tem largura reservada no CSS, então nada em volta anda.
const K = 260, C = 32; // mola "painel", massa 1
const A = C / 2, W = Math.sqrt(K - A * A);
function mola(t, x, para, v) {
  const d = x - para, b = (v + A * d) / W, e = Math.exp(-A * t), c = Math.cos(W * t), s = Math.sin(W * t);
  return [para + e * (d * c + b * s), e * ((b * W - A * d) * c - (d * W + A * b) * s)];
}
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
const mod = (n) => ((n % 10) + 10) % 10;

export function rola(el) {
  let texto = null, valor = 0, cols = [], raf = 0, antes = 0;
  const pinta = (c) => {
    const n = Math.floor(c.x + 1e-4), f = Math.max(0, c.x - n);
    const d = (k) => (c.casa > 1 && mod(k) === 0 ? '' : mod(k)); // dezena que acabou de nascer não mostra zero
    c.a.textContent = d(n);
    c.a.style.transform = `translateY(${(-f * 100).toFixed(2)}%)`;
    c.b.textContent = f < 1e-3 ? '' : d(n + 1);
    c.b.style.transform = `translateY(${((1 - f) * 100).toFixed(2)}%)`;
  };
  const passo = (agora) => {
    const dt = Math.min(0.05, (agora - antes) / 1000);
    antes = agora;
    let anda = false;
    for (const c of cols) {
      if (c.x === c.para) continue;
      [c.x, c.v] = mola(dt, c.x, c.para, c.v);
      if (Math.abs(c.x - c.para) < 0.004 && Math.abs(c.v) < 0.05) [c.x, c.v] = [c.para, 0];
      else anda = true;
      pinta(c);
    }
    raf = anda ? requestAnimationFrame(passo) : 0;
  };
  // colunas contadas da direita: a unidade continua unidade quando o número ganha uma casa
  const monta = (t) => {
    const velhas = cols;
    cols = [];
    el.replaceChildren();
    const digitos = t.replace(/\D/g, '');
    let i = digitos.length;
    for (const ch of t) {
      if (!/\d/.test(ch)) {
        el.append(ch);
        continue;
      }
      i--;
      let c = velhas[i];
      if (!c) {
        c = { el: document.createElement('span'), casa: i, a: document.createElement('i'), b: document.createElement('i'), x: 0, v: 0, para: 0 };
        c.el.className = 'rol';
        c.el.append(c.a, c.b);
      }
      cols[i] = c;
      el.append(c.el);
    }
  };
  return (t, v, seco = false) => {
    if (t === texto) return;
    const forma = (s) => (s || '').replace(/\d/g, '0');
    if (forma(t) !== forma(texto)) monta(t);
    const sobe = v >= valor, ds = t.replace(/\D/g, '');
    cols.forEach((c, i) => {
      const d = Number(ds[ds.length - 1 - i]), de = mod(Math.round(c.para));
      c.para = Math.round(c.para) + (sobe ? mod(d - de) : -mod(de - d));
      if (seco || texto == null || calmo.matches) [c.x, c.v] = [c.para, 0];
      pinta(c);
    });
    texto = t;
    valor = v;
    el.setAttribute('aria-label', `${t} km/h`);
    if (!raf && cols.some((c) => c.x !== c.para)) {
      antes = performance.now();
      raf = requestAnimationFrame(passo);
    }
  };
}
