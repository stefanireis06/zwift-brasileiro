// Treino por trechos: cada trecho tem duração (min) e velocidade (km/h).
// A meta é a distância. Se os trechos acabarem antes, segue no ritmo do último.
// Os botões + e − ajustam a velocidade do trecho atual; no trecho seguinte volta ao programado.

export const DEFAULTS = {
  run: { segments: [{ min: 5, kmh: 8 }, { min: 10, kmh: 10 }, { min: 5, kmh: 7 }], step: 0.5, max: 25 },
  bike: { segments: [{ min: 5, kmh: 16 }, { min: 20, kmh: 24 }, { min: 5, kmh: 15 }], step: 1, max: 70 },
};

const STORE_KEY = 'treino-br:v2';

// Guarda o último treino de cada modo e o último cenário escolhido.
export function loadLast() {
  const fresh = (mode) => ({ segments: DEFAULTS[mode].segments.map((s) => ({ ...s })), goalKm: null });
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(STORE_KEY));
  } catch {}
  const cfg = { mode: 'run', sceneId: null, beep: true, run: fresh('run'), bike: fresh('bike'), ...(saved || {}) };
  for (const m of ['run', 'bike']) {
    if (!cfg[m] || !Array.isArray(cfg[m].segments) || !cfg[m].segments.length) cfg[m] = fresh(m);
  }
  // treino salvo pela primeira versão do app
  try {
    const old = JSON.parse(localStorage.getItem('treino-br:last'));
    if (!saved && old && Array.isArray(old.segments)) {
      cfg.run.segments = old.segments;
      cfg.run.goalKm = old.goalKm;
      cfg.beep = old.beep !== false;
    }
  } catch {}
  return cfg;
}

export function saveLast(cfg) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(cfg));
  } catch {}
}

export class Workout {
  constructor({ segments, goalKm, step = 0.5, max = 30 }) {
    this.max = max;
    this.segments = segments.filter((s) => s.min > 0 && s.kmh >= 0);
    this.goal = goalKm * 1000;
    this.step = step;
    this.elapsed = 0;
    this.distance = 0;
    this.offset = 0;
    this.segIndex = 0;
    this.segStart = 0;
    this.finished = false;
    this.listeners = {};
    this._warned = -1;
    this.over = 0; // segundos acima do programado
    this.under = {}; // segundos abaixo do programado, por trecho
    this.samples = [[0, 0]]; // [segundos, metros] a cada 10 m, para os recordes
  }

  // Menor tempo para cobrir `meters` em qualquer trecho do treino (melhor esforço).
  bestEffort(meters) {
    const a = this.samples;
    if (this.distance < meters - 1) return null;
    let best = Infinity, i = 0;
    for (let j = 1; j < a.length; j++) {
      while (i + 1 < j && a[j][1] - a[i + 1][1] >= meters) i++;
      const dd = a[j][1] - a[i][1];
      if (dd >= meters - 1) best = Math.min(best, (a[j][0] - a[i][0]) * (meters / dd));
    }
    return best < Infinity ? best : null;
  }

  on(evt, fn) {
    (this.listeners[evt] ||= []).push(fn);
  }
  emit(evt, data) {
    (this.listeners[evt] || []).forEach((fn) => fn(data));
  }

  get inFreeRun() {
    return this.segIndex >= this.segments.length;
  }
  get segment() {
    return this.segments[Math.min(this.segIndex, this.segments.length - 1)];
  }
  get programmedKmh() {
    return this.segment ? this.segment.kmh : 0;
  }
  get speedKmh() {
    return Math.max(0, Math.round((this.programmedKmh + this.offset) * 10) / 10);
  }
  get segRemaining() {
    if (this.inFreeRun) return Infinity;
    return this.segment.min * 60 - (this.elapsed - this.segStart);
  }
  get nextSegment() {
    return this.segments[this.segIndex + 1];
  }

  adjust(dir) {
    const next = Math.max(0, Math.min(Math.max(this.max, this.programmedKmh), this.speedKmh + dir * this.step));
    this.offset = Math.round((next - this.programmedKmh) * 10) / 10;
    this.emit('change');
  }

  // Retrato do treino, para continuar depois de fechar o app
  snapshot() {
    const { segments, goal, elapsed, distance, offset, segIndex, segStart, samples, over, under } = this;
    return { segments, goal, elapsed, distance, offset, segIndex, segStart, samples, over, under };
  }
  restore(o) {
    for (const k of ['segments', 'goal', 'elapsed', 'distance', 'offset', 'segIndex', 'segStart', 'samples', 'over', 'under']) if (o[k] != null) this[k] = o[k];
    this._warned = this.segIndex;
    return this;
  }
  // Soma um tempo que passou com o app fora da tela. Retorna os metros.
  catchUp(sec) {
    let m = 0;
    for (let left = sec; left > 0 && !this.finished; left -= 0.5) m += this.tick(Math.min(0.5, left));
    return m;
  }

  // Avança o tempo. Retorna os metros percorridos.
  tick(dt) {
    if (this.finished) return 0;
    const meters = (this.speedKmh / 3.6) * dt;
    if (this.offset > 0) this.over += dt;
    else if (this.offset < 0) this.under[this.segIndex] = (this.under[this.segIndex] || 0) + dt;
    this.elapsed += dt;
    this.distance += meters;
    if (this.distance - this.samples[this.samples.length - 1][1] >= 10) this.samples.push([this.elapsed, this.distance]);

    if (!this.inFreeRun) {
      const rem = this.segRemaining;
      if (rem <= 5 && this.nextSegment && this._warned !== this.segIndex) {
        this._warned = this.segIndex;
        this.emit('warn', this.nextSegment);
      }
      if (rem <= 0) {
        this.segIndex++;
        this.segStart = this.elapsed + rem;
        this.offset = 0;
        this.emit('segment', this.segIndex);
      }
    }

    if (this.distance >= this.goal) {
      this.distance = this.goal;
      this.samples.push([this.elapsed, this.distance]);
      this.finished = true;
      this.emit('finish');
    }
    return meters;
  }
}

const OPEN_KEY = 'treino-br:atual';
export function saveOpen(o) {
  try {
    if (o) localStorage.setItem(OPEN_KEY, JSON.stringify(o));
    else localStorage.removeItem(OPEN_KEY);
  } catch {}
}
// Treino que ficou aberto: vale por 12 horas e a partir de 50 m
export function loadOpen() {
  try {
    const o = JSON.parse(localStorage.getItem(OPEN_KEY));
    if (o && Date.now() - o.at < 12 * 3600e3 && o.w.distance >= 50 && Array.isArray(o.w.segments) && o.w.segments.length) return o;
  } catch {}
  saveOpen(null);
  return null;
}

export function totalMinutes(segments) {
  return segments.reduce((s, x) => s + (Number(x.min) || 0), 0);
}
export function totalKm(segments) {
  return segments.reduce((s, x) => s + ((Number(x.min) || 0) / 60) * (Number(x.kmh) || 0), 0);
}

export function fmtTime(sec) {
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const mm = String(m).padStart(h ? 2 : 1, '0');
  return (h ? h + ':' : '') + mm + ':' + String(s).padStart(2, '0');
}

export function fmtPace(kmh) {
  if (kmh < 0.5) return '–:––';
  return fmtTime(3600 / kmh);
}

export const fmtNum = (n, d = 1) => n.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
