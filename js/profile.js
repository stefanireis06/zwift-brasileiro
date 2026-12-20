// Perfil do treino: barras em degrau, largura = duração, altura = velocidade.
// Feito = creme, trecho atual = amarelo-ipê, por vir = hachurado,
// ritmo livre até a meta = contorno tracejado.
const NS = 'http://www.w3.org/2000/svg';

export function timeline(segments, goalKm) {
  const parts = [];
  let t = 0, km = 0;
  for (const s of segments) {
    if (!(s.min > 0)) continue;
    let dur = s.min * 60;
    const segKm = (dur / 3600) * s.kmh;
    let cut = false;
    if (km + segKm >= goalKm && s.kmh > 0) {
      dur = ((goalKm - km) / s.kmh) * 3600;
      cut = true;
    }
    parts.push({ t0: t, t1: t + dur, kmh: s.kmh });
    t += dur;
    km += (dur / 3600) * s.kmh;
    if (cut) return { parts, total: t };
  }
  const last = parts[parts.length - 1];
  if (last && km < goalKm && last.kmh > 0) {
    const dur = ((goalKm - km) / last.kmh) * 3600;
    parts.push({ t0: t, t1: t + dur, kmh: last.kmh, free: true });
    t += dur;
  }
  return { parts, total: t };
}

export function profileSVG(svg, segments, goalKm, elapsed) {
  const [, , W, H] = svg.getAttribute('viewBox').split(' ').map(Number);
  const { parts, total } = timeline(segments, goalKm);
  const defs = svg.querySelector('defs');
  svg.replaceChildren();
  if (defs) svg.appendChild(defs);
  if (!parts.length || total <= 0) return;
  const maxKmh = Math.max(...parts.map((p) => p.kmh), 1);
  const x = (t) => (t / total) * W;
  const h = (kmh) => Math.max(4, (kmh / maxKmh) * (H - 2));
  const gap = 1.5;
  const rect = (x0, x1, kmh, cls) => {
    if (x1 - x0 <= 0.2) return;
    const r = document.createElementNS(NS, 'rect');
    r.setAttribute('x', x0.toFixed(2));
    r.setAttribute('width', (x1 - x0).toFixed(2));
    r.setAttribute('y', (H - h(kmh)).toFixed(2));
    r.setAttribute('height', h(kmh).toFixed(2));
    r.setAttribute('rx', 2);
    r.setAttribute('class', cls);
    svg.appendChild(r);
  };
  for (const p of parts) {
    const x0 = x(p.t0) + gap / 2, x1 = x(p.t1) - gap / 2;
    if (p.free) {
      if (elapsed == null || elapsed < p.t0) rect(x0, x1, p.kmh, 'free');
      else {
        const xc = Math.min(x1, x(elapsed));
        rect(x0, xc, p.kmh, 'done');
        rect(xc, x1, p.kmh, 'free');
      }
      continue;
    }
    if (elapsed == null) rect(x0, x1, p.kmh, 'done');
    else if (elapsed >= p.t1) rect(x0, x1, p.kmh, 'done');
    else if (elapsed < p.t0) rect(x0, x1, p.kmh, 'next');
    else {
      const xc = x(elapsed);
      rect(x0, xc, p.kmh, 'done');
      rect(xc, x1, p.kmh, 'now');
    }
  }
}
