// Conquistas da dona do app: cada uma libera uma novidade nos cenários (js/clima.js desenha).
// Tudo sai do histórico do aparelho; o que já foi liberado não volta a trancar.
import { loadHistory } from './history.js';
import { planned } from './plan.js';

const KEY = 'treino-br:conq';
export const RIO_SP = 430; // km somados, corrida e bike
const CARTA = 5; // treinos bem feitos no mesmo lugar
const SERRA_KM = 11.9; // até o mirante da Serra do Rio do Rastro

export const load = () => {
  let c = null;
  try {
    c = JSON.parse(localStorage.getItem(KEY));
  } catch {}
  return { got: {}, noite: {}, out: [], clima: {}, ipe: false, feira: false, ...(c || {}) };
};
export const save = (c) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(c));
  } catch {}
};

export const dkey = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const monday = (t) => {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
};

// Treinos do plano na semana de t, com o que já foi feito (no app ou marcado como feito fora dele)
export function weekPlan(t = Date.now(), hist = loadHistory(), c = load()) {
  const a = monday(t), b = new Date(a.getFullYear(), a.getMonth(), a.getDate() + 7);
  const rows = [];
  for (const mode of ['run', 'bike']) {
    for (const p of planned(mode)) {
      if (p.date < a || p.date >= b || p.type === 'opcional') continue;
      const key = `${mode}:${dkey(p.date)}`;
      const app = hist.some((h) => h.plan === key && h.ok);
      rows.push({ key, mode, date: p.date, title: p.title, app, done: app || c.out.includes(key) });
    }
  }
  return rows.sort((x, y) => x.date - y.date);
}
export function toggleOut(key) {
  const c = load();
  c.out = c.out.includes(key) ? c.out.filter((k) => k !== key) : [...c.out.slice(-200), key];
  save(c);
}

const good = (h) => h.ok && h.total > 0 && h.got / h.total >= 0.85 && h.sec >= 1200;
const byScene = (hist) => {
  const n = {};
  for (const h of hist) if (good(h)) n[h.sceneId] = (n[h.sceneId] || 0) + 1;
  return n;
};
const sum = (hist) => hist.reduce((s, h) => s + (h.km || 0), 0);
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;

// tag: classe do cartão. prog devolve { a, b, txt }.
export const LIST = [
  { id: 'embalo', name: 'Pegou o embalo', how: 'Faça todos os treinos do plano em uma semana.', gift: 'Feirinha na rua',
    prog: (h, c) => { const w = weekPlan(Date.now(), h, c), n = w.filter((x) => x.done).length; return { a: n, b: w.length || 1, txt: w.length ? `${n} de ${w.length} nesta semana` : 'sem treinos do plano nesta semana' }; } },
  { id: 'freio', name: 'Pé no freio', how: 'Termine um treino leve de 20 minutos ou mais sem passar da velocidade programada.', gift: 'Neblina na serra',
    prog: (h) => one(h.some((x) => x.ok && x.leve && !x.over && x.sec >= 1200)) },
  { id: 'relogio', name: 'Relógio suíço', how: 'Termine um treino sem perder nenhuma flor. Vale a partir de 3 km na corrida e 10 km na bike.', gift: 'Ipês floridos',
    prog: (h) => one(h.some((x) => x.ok && x.total > 0 && x.got >= x.total && x.km >= (x.mode === 'run' ? 3 : 10))) },
  { id: 'tiro', name: 'Até o último tiro', how: 'Complete todos os tiros de um treino forte, sem baixar a velocidade neles.', gift: 'Chuva de verão',
    prog: (h) => one(h.some((x) => x.ok && x.tiros)) },
  { id: 'serra', name: 'Subiu a serra', how: 'Suba a Serra do Rio do Rastro até o mirante em um treino só, 12 km.', gift: 'Rio do Rastro à noite',
    prog: (h) => { const m = Math.max(0, ...h.filter((x) => x.sceneId === 'rastro').map((x) => x.km)); return { a: Math.min(m, SERRA_KM), b: SERRA_KM, txt: m ? `sua maior subida: ${fmt(Math.min(m, 12))} de 12 km` : 'você ainda não subiu' }; } },
  { id: 'carta', name: 'Carta da casa', how: `Faça ${CARTA} treinos completos no mesmo lugar, pegando quase todas as flores.`, gift: 'Esse lugar à noite',
    prog: (h, c) => { const n = Math.max(0, ...Object.entries(byScene(h)).filter(([k]) => !c.noite[k]).map(([, v]) => v)); return { a: Math.min(n, CARTA), b: CARTA, txt: `${Math.min(n, CARTA)} de ${CARTA} no mesmo lugar` }; } },
  { id: 'riosp', name: 'Rio a São Paulo', how: `Some ${RIO_SP} km de corrida e bike, a distância pela Dutra.`, gift: 'Um cenário novo, você escolhe',
    prog: (h) => { const k = sum(h); return { a: Math.min(k, RIO_SP), b: RIO_SP, txt: `${plural(Math.floor(Math.min(k, RIO_SP)), 'km', 'km')} de ${RIO_SP}` }; } },
];
const one = (on) => ({ a: on ? 1 : 0, b: 1, txt: '' });
const fmt = (n) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

// Confere o histórico e guarda o que foi liberado agora. Devolve as novidades: [{ item, sceneId? }]
export function check() {
  const h = loadHistory(), c = load(), fresh = [];
  for (const it of LIST) {
    const p = it.prog(h, c);
    if (!c.got[it.id] && p.a >= p.b) {
      if (it.id === 'embalo' && !weekPlan(Date.now(), h, c).length) continue;
      c.got[it.id] = Date.now();
      if (it.id !== 'carta') fresh.push({ item: it });
    }
  }
  const carta = LIST.find((x) => x.id === 'carta');
  for (const [k, n] of Object.entries(byScene(h))) {
    if (n >= CARTA && !c.noite[k]) {
      c.noite[k] = Date.now();
      fresh.push({ item: carta, sceneId: k });
    }
  }
  save(c);
  return fresh;
}

// O que dá para ligar em cada cenário
const NEBLINA = ['paineiras', 'graciosa'];
export const IPES = ['ibirapuera', 'centro', 'lagoa', 'aterro', 'paineiras', 'graciosa', 'pinheiros', 'niteroi'];
export const FEIRA = ['ibirapuera', 'centro', 'ipanema', 'salvador', 'lagoa', 'niteroi'];
export function options(id, c = load()) {
  const clima = [];
  if (c.noite[id] || (id === 'rastro' && c.got.serra)) clima.push(['noite', 'Noite']);
  if (c.got.tiro) clima.push(['chuva', 'Chuva']);
  if (c.got.freio && NEBLINA.includes(id)) clima.push(['neblina', 'Neblina']);
  return { clima, ipe: !!c.got.relogio && IPES.includes(id), feira: !!c.got.embalo && FEIRA.includes(id) };
}
// O que está ligado agora neste cenário
export function active(id, c = load()) {
  const o = options(id, c);
  return { clima: o.clima.some(([k]) => k === c.clima[id]) ? c.clima[id] : null, ipe: o.ipe && c.ipe, feira: o.feira && c.feira };
}

// Resumo do treino para o histórico: o que as conquistas precisam saber
export function facts(w, { ok, got, total, planKey, easyMax }) {
  const S = w.segments;
  const hard = S.map((s, i) => !/^Plano/.test(s.label || '') && S.length > 1 && (!i || s.kmh >= S[i - 1].kmh + 0.5) && (i === S.length - 1 || s.kmh >= S[i + 1].kmh + 0.5));
  const n = hard.filter(Boolean).length;
  return {
    ok, got, total, plan: ok && planKey ? planKey : null,
    over: w.over > 5, // um toque errado, logo corrigido, não conta
    leve: S.every((s) => s.kmh <= easyMax + 0.05),
    tiros: n >= 2 && w.segIndex >= S.length - 1 && !hard.some((on, i) => on && w.under[i] > 5),
  };
}
