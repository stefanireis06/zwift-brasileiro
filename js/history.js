// Histórico de treinos e recordes pessoais (RP), guardados só no aparelho.
const KEY = 'treino-br:hist';

// Distâncias com recorde de tempo (melhor esforço dentro de qualquer treino)
export const PR_DISTANCES = { run: [1, 5, 10, 21.1], bike: [10, 20, 40] };

export function loadHistory() {
  try {
    const h = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(h) ? h : [];
  } catch {
    return [];
  }
}

function saveHistory(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {}
}

// Recordes calculados a partir de uma lista de treinos de um modo.
export function recordsOf(list, mode) {
  const runs = list.filter((r) => r.mode === mode);
  const rec = { longest: null, fastest: null, efforts: {} };
  for (const r of runs) {
    if (!rec.longest || r.km > rec.longest.km) rec.longest = r;
    if (r.km >= (mode === 'run' ? 1 : 5) && (!rec.fastest || r.avg > rec.fastest.avg)) rec.fastest = r;
    for (const [k, sec] of Object.entries(r.efforts || {})) {
      if (sec && (!rec.efforts[k] || sec < rec.efforts[k].sec)) rec.efforts[k] = { sec, run: r };
    }
  }
  return rec;
}

// Salva um treino e devolve os recordes que ele bateu.
export function addWorkout(entry) {
  const list = loadHistory();
  const before = recordsOf(list, entry.mode);
  list.push(entry);
  saveHistory(list);
  const prs = [];
  for (const [k, sec] of Object.entries(entry.efforts || {})) {
    const old = before.efforts[k];
    if (sec && (!old || sec < old.sec - 0.5)) prs.push({ kind: 'effort', km: Number(k), sec, old: old?.sec ?? null });
  }
  if (before.longest && entry.km > before.longest.km + 0.01) prs.push({ kind: 'longest', km: entry.km, old: before.longest.km });
  return { prs };
}

export function deleteWorkout(id) {
  saveHistory(loadHistory().filter((r) => r.id !== id));
}

export function restoreWorkout(entry) {
  saveHistory([...loadHistory(), entry]);
}

// Soma dos últimos 7 dias
export function weekTotals(list, mode, now = Date.now()) {
  const from = now - 7 * 864e5;
  const recent = list.filter((r) => r.mode === mode && r.date >= from);
  return { km: recent.reduce((s, r) => s + r.km, 0), count: recent.length };
}

// Recomenda cenários para uma distância: quão bem a distância encaixa no percurso
// e há quanto tempo você não passa por lá.
export function recommend(scenes, km, list, now = Date.now()) {
  const scored = scenes.map((sc) => {
    const outBack = sc.closedShape === false;
    const laps = km / sc.lapKm;
    let fit, why;
    if (outBack && laps <= 1) {
      // ida e volta: ideal é virar e voltar ao ponto de partida
      const half = km / 2;
      if (Math.abs(laps - 1) < 0.08) {
        fit = 1;
        why = `ida e volta completa, termina onde começou`;
      } else {
        fit = 0.92 - (1 - laps) * 0.9;
        why = `vai ${fmt(half)} km e volta, sem fazer a rota inteira`;
        if (laps < 0.5) why = `${fmt(km)} km só de ida, a rota tem ${fmt(sc.lapKm / 2)} km para cada lado`;
      }
    } else {
      const whole = Math.round(laps);
      const off = Math.abs(laps - whole);
      fit = whole >= 1 ? 1 - off * 1.4 : 0.6 - (1 - laps) * 0.6;
      if (whole >= 1 && off < 0.06) why = whole === 1 ? `exatamente 1 volta` : `${whole} voltas certinhas`;
      else if (laps < 1) why = `${Math.round(laps * 100)}% de uma volta`;
      else why = `${fmt(laps)} voltas`;
      if (whole > 4) fit -= (whole - 4) * 0.05; // muitas voltas cansam a vista
    }
    const last = list.filter((r) => r.sceneId === sc.id).reduce((m, r) => Math.max(m, r.date), 0);
    const days = last ? (now - last) / 864e5 : Infinity;
    const fresh = days === Infinity ? 0.25 : Math.min(days, 14) / 14 * 0.25;
    const note = days === Infinity ? 'você ainda não treinou aqui' : days < 1 ? 'você treinou aqui hoje' : `última vez há ${Math.round(days)} ${Math.round(days) === 1 ? 'dia' : 'dias'}`;
    return { scene: sc, score: fit + fresh, why, note };
  });
  return scored.sort((a, b) => b.score - a.score);
}

const fmt = (n) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
