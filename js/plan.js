// Planos da Stefani: meia maratona de SP (Runna, 30/11/2026 → 04/04/2027) e a Fase 1 (Base)
// do plano de bike até o 70.3 (21/12/2026 → 04/04/2027). As fases 2 e 3 da bike são proposta
// e só entram quando ela aprovar.
// Cada treino vira trechos (min, km/h) a partir das velocidades de cada zona, que ela ajusta no app.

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

// ---------- Corrida: semanas começam na segunda ----------
const RUN_START = new Date(2026, 10, 30); // seg 30/11/2026
// [quarta, sexta, domingo] de cada semana: [tipo, km]
const RUN_WEEKS = [
  [['easy', 4.5], ['rolling400', 4.4], ['hillyLong', 6]],
  [['easy', 5.5], ['easy', 4.5], ['progLong', 7]],
  [['rep400', 6], ['easy', 5.5], ['hotspotLong', 8]],
  [['easy', 4.5], ['easy', 4.5], ['long', 5]],
  [['progressive', 5.5], ['easy', 7], ['hillyProgLong', 9]],
  [['easy', 8], ['easy', 6.5], ['hillyProgLong', 10]],
  [['hillRepeats', 7.2], ['easy', 8], ['hillyLong', 11]],
  [['easy', 6], ['easy', 6], ['long', 6.5]],
  [['rep1k', 7.5], ['easy', 8], ['hotspotLong', 12]],
  [['easy', 8], ['easy', 7.5], ['progLong', 13]],
  [['tempo2k', 7], ['easy', 8], ['hillyLong', 15]],
  [['easy', 8], ['easy', 7.5], ['hillyProgLong', 17]],
  [['onOffKs', 5], ['easy', 6], ['long', 8]],
  [['easy', 8], ['easy', 7], ['racePractice', 19]],
  [['repMile', 7.5], ['easy', 8], ['progLong', 17]],
  [['easy', 8], ['easy', 7.5], ['hotspotLong', 14]],
  [['rolling400', 5], ['easy', 7.5], ['long', 11]],
  [['raceKs', 5.5], null, ['race', 21.1]],
];
const RUN_NAMES = {
  easy: 'Corrida leve', long: 'Longão', progressive: 'Corrida progressiva', progLong: 'Longão progressivo',
  hillyLong: 'Longão com subidas', hillyProgLong: 'Longão progressivo com subidas', hotspotLong: 'Longão com blocos fortes',
  rolling400: 'Rolling 400s', rep400: 'Tiros de 400 m', rep1k: 'Tiros de 1 km', repMile: 'Tiros de 1,6 km',
  tempo2k: 'Tempo de 2 km', onOffKs: 'On/off de 1 km', hillRepeats: 'Tiros de subida', raceKs: 'Km no ritmo de prova',
  racePractice: 'Longão simulado de prova', race: 'Meia Maratona de SP',
};

// ---------- Bike, Fase 1 (Base) ----------
const BIKE_START = new Date(2026, 11, 21); // seg 21/12/2026
// por semana: { seg, ter, qui, sab } em minutos e tipo
const L = (min) => ['leve', min], A = (min) => ['aerobica', min], O = (min) => ['opcional', min];
const BIKE_WEEKS = [
  { light: true, d: [L(45), A(60), A(45), O(20)], swim: true },
  { d: [L(45), A(75), A(45), O(30)], swim: true },
  { d: [L(45), A(75), A(45), O(30)], swim: true },
  { d: [L(45), A(75), A(45), O(30)], swim: true },
  { light: true, d: [L(45), A(60), A(45), O(20)], swim: true },
  { d: [L(45), A(75), A(45), O(30)], swim: true },
  { d: [L(45), A(75), A(45), O(30)], swim: true },
  { d: [L(45), A(75), A(45), O(30)], swim: true },
  { d: [L(45), A(75), A(45), O(30)], swim: true },
  { light: true, d: [L(45), A(60), A(45), O(20)], swim: true },
  { d: [L(45), A(75), A(45), null] },
  { d: [L(45), A(75), A(45), null] },
  { d: [L(45), A(75), A(45), null] },
  { d: [L(45), A(75), A(45), null] },
  { race: true, d: [L(30), L(30), null, null] },
];
const BIKE_DAYS = [0, 1, 3, 5]; // seg, ter, qui, sáb

const dayKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

// Lista de treinos planejados de um modo: [{ date, title, note, build(speeds) }]
let cache = {};
export function planned(mode) {
  if (cache[mode]) return cache[mode];
  const out = [];
  if (mode === 'run') {
    RUN_WEEKS.forEach((wk, w) => {
      [2, 4, 6].forEach((dow, i) => {
        const it = wk[i];
        if (!it) return;
        const [type, km] = it;
        out.push({ date: addDays(RUN_START, w * 7 + dow), week: w + 1, type, km, title: RUN_NAMES[type], plan: 'Meia Maratona de SP' });
      });
    });
  } else {
    BIKE_WEEKS.forEach((wk, w) => {
      wk.d.forEach((it, i) => {
        if (!it) return;
        const [type, min] = it;
        const dow = BIKE_DAYS[i];
        let note = '';
        if (wk.swim && (dow === 0 || dow === 3)) note = 'Dia de natação. Sem aula, vale esta bike.';
        if (type === 'opcional') note = 'Opcional, depois do longão de corrida.';
        if (wk.light) note = note ? `${note} Semana leve.` : 'Semana leve.';
        if (wk.race) note = 'Semana da prova.';
        const title = type === 'aerobica' ? `Aeróbica de ${min} min` : type === 'leve' ? `Leve de ${min} min` : `Giro opcional de ${min} min`;
        out.push({ date: addDays(BIKE_START, w * 7 + dow), week: w + 1, type, min, title, note, plan: 'Bike até o 70.3, fase Base' });
      });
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
      s = [warm(), ...reps(km > 4.6 ? 6 : 5, 0.4, F, minFor(0.4, E), E, 'Tiro de 400 m'), cool()];
      break;
    case 'rep400':
      s = [warm(), ...reps(8, 0.4, F, 1.5, W, 'Tiro de 400 m'), cool()];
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
  // meta = o que os trechos somam (prova fica nos 21,1 km)
  const total = s.reduce((a, x) => a + (x.min / 60) * x.kmh, 0);
  // a distância do plano manda; se os trechos somam menos, ela segue no ritmo do último até completar
  return { segments: s, goalKm: type === 'race' ? km : Math.max(km, Math.round(total * 10) / 10) };
}

function buildBike(p, S) {
  const { type, min } = p;
  let s;
  if (type === 'aerobica') s = [seg(10, S.spin, 'Giro leve'), seg(min - 20, S.z2, 'Zona 2, respiração tranquila'), seg(10, S.spin, 'Giro leve')];
  else if (type === 'leve') {
    const w = min <= 30 ? 5 : 10;
    s = [seg(w, S.spin, 'Giro leve'), seg(min - 2 * w, S.z2, 'Zona 2'), seg(w, S.spin, 'Giro leve')];
  } else s = [seg(5, S.spin, 'Giro leve'), seg(min - 10, S.z2, 'Zona 2'), seg(5, S.spin, 'Giro leve')];
  const km = s.reduce((a, x) => a + (x.min / 60) * x.kmh, 0);
  return { segments: s, goalKm: Math.round(km * 10) / 10 };
}
