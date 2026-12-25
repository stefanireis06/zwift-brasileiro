// Treinos montados a partir de um plano: cada treino vira trechos (min, km/h) com as velocidades
// de cada zona, que se ajustam no app.

export const ZONES = {
  run: [
    ['walk', 'Caminhada', 5.5],
    ['easy', 'Leve', 7.0],
    ['long', 'Longão', 6.8],
    ['race', 'Ritmo de prova', 7.6],
    ['tempo', 'Tempo', 8.5],
    ['fast', 'Tiro', 9.5],
  ],
  bike: [
    ['spin', 'Giro leve', 14],
    ['z2', 'Zona 2', 17],
    ['race', 'Ritmo de prova', 19],
    ['firm', 'Firme', 20],
    ['hard', 'Forte', 22],
  ],
};

export function defaultSpeeds(mode) {
  return Object.fromEntries(ZONES[mode].map(([k, , v]) => [k, v]));
}

// Tipos de treino de corrida que o app sabe montar
const RUN_NAMES = {
  easy: 'Corrida leve', long: 'Longão', progressive: 'Corrida progressiva', progLong: 'Longão progressivo',
  hillyLong: 'Longão com subidas', hillyProgLong: 'Longão progressivo com subidas', hotspotLong: 'Longão com blocos fortes',
  rolling400: 'Rolling 400s', rep400: 'Tiros de 400 m', rep1k: 'Tiros de 1 km', repMile: 'Tiros de 1,6 km',
  tempo2k: 'Tempo de 2 km', onOffKs: 'On/off de 1 km', hillRepeats: 'Tiros de subida', raceKs: 'Km no ritmo de prova',
  racePractice: 'Longão simulado de prova', race: 'Dia da prova',
};

// O plano: { run: { start: [ano, mês - 1, dia], weeks: [[[dia da semana (0 = seg), tipo, km], ...], ...] },
//            bike: { start, days: [[ano, mês, dia, minutos, tipo], ...] } }.
// Visitante não tem plano. O conteúdo vem cifrado (js/owner.js).
let DATA = null;
export function setPlans(d) {
  DATA = d;
  cache = {};
}

const dayKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

// Lista de treinos planejados de um modo: [{ date, title, note, build(speeds) }]
let cache = {};
export function planned(mode) {
  if (cache[mode]) return cache[mode];
  const P = DATA && DATA[mode];
  if (!P) return [];
  const START = new Date(...P.start);
  const out = [];
  if (mode === 'run') {
    P.weeks.forEach((wk, w) => {
      wk.forEach(([dow, type, km]) => {
        out.push({ date: addDays(START, w * 7 + dow), week: w + 1, type, km, title: RUN_NAMES[type] });
      });
    });
  } else {
    P.days.forEach(([y, mo, d, min, type]) => {
      const date = new Date(y, mo - 1, d);
      const week = Math.floor(Math.round((date - START) / 864e5) / 7) + 1;
      const title = type === 'brick' ? `Bike de ${min} min antes da corrida` : type === 'aerobica' ? `Aeróbica de ${min} min` : `Leve de ${min} min`;
      const note = type === 'brick' ? 'Brick: sai da bike e já corre, em até 10 min.' : '';
      out.push({ date, week, type, min, title, note });
    });
  }
  cache[mode] = out;
  return out;
}

// Treino de hoje, ou o próximo do plano
export function nextPlanned(mode, from = new Date()) {
  const today = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const list = planned(mode);
  return list.find((p) => p.date >= today) || null;
}
export function isToday(p, now = new Date()) {
  return dayKey(p.date) === dayKey(now);
}

// ---------- Montagem dos trechos ----------
const minFor = (km, kmh) => Math.max(0.5, Math.round((km / kmh) * 60 * 2) / 2);
const r1 = (v) => Math.round(v * 2) / 2;
const seg = (min, kmh, label) => ({ min: Math.round(min * 10) / 10, kmh: Math.round(kmh * 10) / 10, label });

// Devolve { segments, goalKm, steps } com um resumo em texto de cada parte
export function buildWorkout(p, mode, S) {
  if (mode === 'bike') return buildBike(p, S);
  const { type, km } = p;
  const E = S.easy, Lg = S.long, T = S.tempo, F = S.fast, W = S.walk, R = S.race;
  const warm = () => seg(8, r1(E - 0.5), 'Aquecimento');
  const cool = () => seg(5, r1(E - 0.5), 'Desaquecimento');
  const reps = (n, km1, fast, recMin, recKmh, label) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      out.push(seg(minFor(km1, fast), fast, `${label} ${i + 1} de ${n}`));
      if (i < n - 1) out.push(seg(recMin, recKmh, 'Recuperação'));
    }
    return out;
  };
  let s = [];
  switch (type) {
    case 'easy':
      s = [warm(), seg(minFor(km - (8 / 60) * r1(E - 0.5), E), E, 'Leve, dá pra conversar')];
      break;
    case 'long':
      s = [warm(), seg(minFor(km - (8 / 60) * r1(E - 0.5), Lg), Lg, 'Longão tranquilo')];
      break;
    case 'progressive':
    case 'progLong': {
      const base = type === 'progLong' ? Lg : E;
      const third = km / 3;
      s = [seg(minFor(third, base - 0.3), r1(base - 0.3), 'Começo solto'), seg(minFor(third, base), base, 'Meio confortável'), seg(minFor(third, base + 0.8), r1(base + 0.8), 'Final mais firme')];
      break;
    }
    case 'hillyLong':
    case 'hillyProgLong': {
      // sem subida de verdade: blocos com inclinação na esteira
      const blockKm = (6 / 60) * Lg + (2 / 60) * (Lg - 0.5);
      const hills = Math.max(3, Math.round((km - (8 / 60) * r1(E - 0.5)) / blockKm));
      s = [warm()];
      for (let i = 0; i < hills; i++) {
        const sp = type === 'hillyProgLong' ? r1(Lg + (i / hills) * 0.8) : Lg;
        s.push(seg(2, r1(sp - 0.5), 'Subida: inclinação 3 a 4%'), seg(6, sp, 'Plano'));
      }
      break;
    }
    case 'hotspotLong': {
      const blocks = km >= 12 ? 4 : 3;
      const fastKm = blocks * (4 / 60) * R;
      const easyMin = Math.max(5, Math.round((((km - (8 / 60) * r1(E - 0.5) - fastKm) / Lg) * 60) / (blocks + 1)));
      s = [warm()];
      for (let i = 0; i < blocks; i++) s.push(seg(easyMin, Lg, 'Longão'), seg(4, R, `Bloco forte ${i + 1} de ${blocks}`));
      s.push(seg(easyMin, Lg, 'Longão'));
      break;
    }
    case 'rolling400':
      s = [warm(), ...reps(5, 0.4, F, minFor(0.4, E), E, 'Tiro de 400 m'), cool()];
      break;
    case 'rep400':
      s = [warm(), ...reps(km < 5 ? 6 : 8, 0.4, F, 1.5, W, 'Tiro de 400 m'), cool()];
      break;
    case 'rep1k':
      s = [warm(), ...reps(4, 1, T + 0.5, 2, W, 'Tiro de 1 km'), cool()];
      break;
    case 'repMile':
      s = [warm(), ...reps(3, 1.6, T, 3, W, 'Tiro de 1,6 km'), cool()];
      break;
    case 'tempo2k':
      s = [seg(15, E, 'Aquecimento'), seg(minFor(2, T), T, 'Tempo, 2 km'), seg(3, E, 'Recuperação'), seg(minFor(2, T), T, 'Tempo, 2 km'), cool()];
      break;
    case 'onOffKs':
      s = [];
      for (let i = 0; i < 5; i++) s.push(seg(minFor(1, i % 2 ? E : T), i % 2 ? E : T, i % 2 ? 'Km leve' : 'Km forte'));
      if (km > 5) s = [warm(), ...s, cool()];
      break;
    case 'hillRepeats':
      s = [warm(), ...reps(8, 0.25, r1(E + 0.5), 2, W, 'Subida: inclinação 6%'), cool()];
      break;
    case 'raceKs':
      s = [warm(), ...reps(3, 1, R, 2, E, 'Km no ritmo de prova'), cool()];
      break;
    case 'racePractice':
      s = [seg(15, Lg, 'Começo tranquilo'), seg(minFor(km - (15 / 60) * Lg, R), R, 'Ritmo de prova')];
      break;
    case 'race':
      s = [seg(minFor(km, R), R, 'Ritmo de prova')];
      break;
  }
  // a distância do plano manda: se os trechos somam menos, segue no ritmo do último até completar;
  // se somam mais, o treino termina quando a distância bate
  return { segments: s, goalKm: km };
}

function buildBike(p, S) {
  const { type, min } = p;
  let s;
  if (type === 'aerobica') s = [seg(10, S.spin, 'Giro leve'), seg(min - 20, S.z2, 'Zona 2, respiração tranquila'), seg(10, S.spin, 'Giro leve')];
  else if (type === 'leve' || type === 'brick') {
    const w = min <= 30 ? 5 : 10;
    s = [seg(w, S.spin, 'Giro leve'), seg(min - 2 * w, S.z2, 'Zona 2'), seg(w, S.spin, 'Giro leve')];
  } else s = [seg(5, S.spin, 'Giro leve'), seg(min - 10, S.z2, 'Zona 2'), seg(5, S.spin, 'Giro leve')];
  const km = s.reduce((a, x) => a + (x.min / 60) * x.kmh, 0);
  return { segments: s, goalKm: Math.round(km * 10) / 10 };
}
