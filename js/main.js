import * as THREE from '../vendor/three.min.js';
import { PixelPipeline } from './pixel.js';
import { installLook, setupShadows, followShadow, makePetals, updatePetals, TIME } from './look.js';
import { SCENES } from './scenes/index.js';
import { Race } from './race.js';
import { Crowd } from './crowd.js';
import { Game, settle, loadGame, levelOf, dayStreak } from './game.js';
import { Runner } from './runner.js';
import { Workout, DEFAULTS, loadLast, saveLast, totalMinutes, totalKm, fmtTime, fmtPace, fmtNum } from './workout.js';
import { keepAwake } from './wakelock.js';
import { profileSVG } from './profile.js';
import { ZONES, defaultSpeeds, planned, nextPlanned, isToday, buildWorkout } from './plan.js';
import { loadHistory, addWorkout, recordsOf, weekTotals, recommend, deleteWorkout, PR_DISTANCES } from './history.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const TIME_SCALE = Number(params.get('fast')) || 1; // só para testes
const SHOW_STATS = params.has('stats');
const fmtKm = (km) => fmtNum(km, km % 1 ? 1 : 0);
const fmtDist = (m) => (m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${fmtNum(m / 1000, 1)} km`);
const CHIPS = { run: [3, 5, 6, 8, 10, 15, 21], bike: [10, 15, 20, 30, 40, 50] };

// ---------- Renderizador ----------
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
let pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
renderer.setPixelRatio(pixelRatio);
renderer.outputColorSpace = THREE.SRGBColorSpace;
installLook();
renderer.toneMapping = THREE.CustomToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

// Visual 16-bit: imagem pequena ampliada, paleta, traço perto e placas nítidas (js/pixel.js).
// ?px=4 fixa o tamanho do pixel; ?nopx desliga (visual antigo, para comparar).
const pixel = new PixelPipeline(renderer, { px: Number(params.get('px')) || 0, enabled: !params.has('nopx') });

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 3500);

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  pixel.setSize(w, h);
  camera.aspect = w / h;
  camera.fov = w > h ? 55 : 66;
  // Em retrato o painel cobre o alto da tela: desloca a imagem para baixo
  // para o horizonte (e os marcos) aparecerem logo abaixo dele.
  if (w > h) camera.clearViewOffset();
  else camera.setViewOffset(w, h, 0, -h * 0.085, w, h);
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

const runner = new Runner();
scene.add(runner.root);
runner.root.traverse((o) => {
  if (o.isMesh && !o.material.transparent) o.castShadow = true;
});
const game = new Game(scene);
const race = new Race(scene);
const crowd = new Crowd(scene);
const petals = makePetals();
scene.add(petals);

// ---------- Estado ----------
const cfg = loadLast();
let workout = null;
let state = 'setup'; // setup | countdown | running | paused | done
let camView = 0;
const CAM_VIEWS = {
  run: [
    { back: 4.6, up: 2.0, side: 0, ahead: 8, lift: 1.7 },
    { back: 9.5, up: 4.6, side: 0, ahead: 10, lift: 1.6 },
    { back: 0.5, up: 1.5, side: 4.2, ahead: 0.5 },
  ],
  bike: [
    { back: 5.6, up: 2.2, side: 0, ahead: 9, lift: 1.8 },
    { back: 11, up: 5, side: 0, ahead: 12, lift: 1.7 },
    { back: 0.4, up: 1.4, side: 4.8, ahead: 0.6 },
  ],
};
cfg.speeds = cfg.speeds || {};
for (const m of ['run', 'bike']) cfg.speeds[m] = { ...defaultSpeeds(m), ...(cfg.speeds[m] || {}) };
const mode = () => cfg.mode;
const plan = () => cfg[cfg.mode];

// ---------- Cenários ----------
let world = null;
let worldObjs = [];
let followers = [];
let sunLight = null;
let current = null;
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();

function disposeObj(o) {
  o.traverse((c) => {
    if (c.geometry) c.geometry.dispose();
    if (c.material) {
      (Array.isArray(c.material) ? c.material : [c.material]).forEach((m) => {
        if (m.map) m.map.dispose();
        m.dispose();
      });
    }
  });
}

function loadScene(sc) {
  if (current && current.id === sc.id) return;
  for (const o of worldObjs) {
    scene.remove(o);
    disposeObj(o);
  }
  const before = new Set(scene.children);
  world = sc.build(scene);
  worldObjs = scene.children.filter((c) => !before.has(c));
  followers = [];
  scene.traverse((o) => {
    if (o.userData?.followCamera) followers.push(o);
  });
  sunLight = setupShadows(renderer, scene, scene);
  runner.root.traverse((o) => {
    if (o.isMesh) o.receiveShadow = false;
  });
  current = sc;
  race.reset(world, sc, plan().goalKm * 1000);
  crowd.reset(world, sc);
  prepMinimap();
  camPos.set(0, 0, 0);
  pixel.markSharp(scene);
}

const scenesFor = (m) => SCENES.filter((s) => s.mode === m);
function pickScene() {
  const list = scenesFor(mode());
  return list.find((s) => s.id === cfg.sceneId) || list[0];
}

// ---------- Montagem ----------
function shapePath(points, closed) {
  const xs = points.map((p) => p[0]), zs = points.map((p) => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
  const s = 36 / Math.max(maxX - minX, maxZ - minZ, 1);
  const ox = 20 - ((minX + maxX) / 2) * s, oz = 20 - ((minZ + maxZ) / 2) * s;
  return 'M' + points.map(([x, z]) => `${(x * s + ox).toFixed(1)} ${(z * s + oz).toFixed(1)}`).join('L') + (closed ? 'Z' : '');
}

function renderModeTabs() {
  document.querySelectorAll('[data-mode]').forEach((b) => {
    const on = b.dataset.mode === mode();
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', on);
  });
}

function renderScenes() {
  const box = $('scenes');
  box.innerHTML = '';
  const ns = 'http://www.w3.org/2000/svg';
  for (const s of scenesFor(mode())) {
    const b = document.createElement('button');
    b.className = 'scene-card' + (current && s.id === current.id ? ' on' : '');
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 40 40');
    svg.classList.add('shape');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', shapePath(s.shape, s.closedShape !== false));
    svg.appendChild(path);
    const txt = document.createElement('div');
    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = s.name;
    const meta = document.createElement('span');
    meta.className = 'meta';
    meta.textContent = s.meta || `volta de ${fmtKm(s.lapKm)} km`;
    txt.append(name, meta);
    b.append(svg, txt, document.createElement('span'));
    b.addEventListener('click', () => chooseScene(s, true));
    box.appendChild(b);
  }
}

function chooseScene(s, resetGoal) {
  cfg.sceneId = s.id;
  if (resetGoal) plan().goalKm = s.goalKm;
  loadScene(s);
  renderScenes();
  renderGoal();
  renderSegSummary();
}

// ---------- Sugestão de rota para a distância ----------
function renderSuggest() {
  const box = $('suggest');
  box.innerHTML = '';
  const km = Number(plan().goalKm);
  if (!(km > 0)) return;
  const top = recommend(scenesFor(mode()), km, loadHistory()).slice(0, 2);
  const head = document.createElement('p');
  head.className = 'label';
  head.textContent = `Rotas para ${fmtKm(km)} km`;
  box.append(head);
  top.forEach((r, i) => {
    const row = document.createElement('div');
    row.className = 'sug' + (i === 0 ? ' best' : '');
    const t = document.createElement('div');
    const n = document.createElement('span');
    n.className = 'name';
    n.textContent = r.scene.name;
    const w = document.createElement('span');
    w.className = 'why';
    w.textContent = `${r.why}. ${r.note[0].toUpperCase()}${r.note.slice(1)}.`;
    t.append(n, w);
    row.append(t);
    if (current && r.scene.id === current.id) {
      const tag = document.createElement('span');
      tag.className = 'sug-on';
      tag.textContent = 'escolhida';
      row.append(tag);
    } else {
      const b = document.createElement('button');
      b.className = 'sug-use';
      b.textContent = 'Usar';
      b.setAttribute('aria-label', `Usar ${r.scene.name}`);
      b.addEventListener('click', () => chooseScene(r.scene, false));
      row.append(b);
    }
    box.append(row);
  });
}

function lapText(km) {
  const laps = km / current.lapKm;
  if (laps < 1) return `${fmtNum(laps * 100, 0)}% da volta`;
  if (Math.abs(laps - 1) < 0.01) return '1 volta';
  return `${fmtNum(laps, laps % 1 ? 1 : 0)} voltas`;
}

function sizeGoal() {
  const g = $('goal');
  g.style.width = `${Math.max(1, g.value.length) * 0.62 + 0.08}em`;
}

function renderGoal() {
  if (!(plan().goalKm > 0)) plan().goalKm = current.goalKm;
  $('goal').value = fmtKm(plan().goalKm);
  sizeGoal();
  $('lapInfo').textContent = lapText(plan().goalKm);
  const chips = $('goalChips');
  chips.innerHTML = '';
  const values = [...new Set([...CHIPS[mode()], current.goalKm])].sort((a, b) => a - b);
  values.forEach((km) => {
    const c = document.createElement('button');
    c.className = 'chip' + (Number(plan().goalKm) === km ? ' on' : '');
    c.textContent = `${km}`;
    c.setAttribute('aria-label', `${km} km`);
    c.addEventListener('click', () => {
      plan().goalKm = km;
      renderGoal();
      renderSegSummary();
    });
    chips.appendChild(c);
  });
  renderSuggest();
}

function renderSegments() {
  const box = $('segments');
  box.innerHTML = '';
  const segs = plan().segments;
  segs.forEach((s, i) => {
    const row = document.createElement('div');
    row.className = 'seg-row';
    const n = document.createElement('span');
    n.className = 'n';
    n.textContent = i + 1;
    const mk = (val, label) => {
      const el = document.createElement('input');
      el.type = 'text';
      el.inputMode = 'decimal';
      el.autocomplete = 'off';
      el.value = fmtNum(val, val % 1 ? 1 : 0);
      el.setAttribute('aria-label', `${label} do trecho ${i + 1}`);
      el.addEventListener('focus', () => el.select());
      return el;
    };
    const min = mk(s.min, 'Minutos');
    const kmh = mk(s.kmh, 'Velocidade');
    const pace = document.createElement('span');
    pace.className = 'pace';
    const paceText = (v) => (mode() === 'run' ? fmtPace(v) : fmtNum(((Number(s.min) || 0) / 60) * v, 1));
    pace.textContent = paceText(Number(s.kmh));
    const del = document.createElement('button');
    del.className = 'del';
    del.innerHTML = '<svg><use href="#i-x"/></svg>';
    del.setAttribute('aria-label', `Remover trecho ${i + 1}`);
    del.disabled = segs.length === 1;
    const num = (el) => parseFloat(el.value.replace(',', '.')) || 0;
    const edited = () => {
      if (plan().planDate) {
        plan().planDate = null;
        renderPlan();
      }
    };
    min.addEventListener('input', () => {
      s.min = num(min);
      edited();
      pace.textContent = paceText(s.kmh);
      renderSegSummary();
    });
    kmh.addEventListener('input', () => {
      s.kmh = num(kmh);
      edited();
      pace.textContent = paceText(s.kmh);
      renderSegSummary();
    });
    del.addEventListener('click', () => {
      segs.splice(i, 1);
      edited();
      renderSegments();
    });
    row.append(n, min, kmh, pace, del);
    if (s.label) {
      const lb = document.createElement('span');
      lb.className = 'seg-label';
      lb.textContent = s.label;
      row.appendChild(lb);
    }
    box.appendChild(row);
  });
  document.querySelector('.seg-head span:nth-child(4)').textContent = mode() === 'run' ? 'ritmo' : 'km';
  renderSegSummary();
}

function renderSegSummary() {
  const segs = plan().segments;
  const goal = plan().goalKm;
  const mins = totalMinutes(segs);
  const km = totalKm(segs);
  const last = segs[segs.length - 1];
  let txt = `${fmtKm(mins)} min programados, cerca de ${fmtNum(km, 1)} km.`;
  if (km < goal - 0.05 && last) txt += ` Depois você segue a ${fmtNum(last.kmh)} km/h até completar ${fmtKm(goal)} km.`;
  else if (km > goal + 0.05) txt += ` O treino acaba antes, ao chegar em ${fmtKm(goal)} km.`;
  $('segSummary').textContent = txt;
  profileSVG($('profileSetup'), segs, goal, null);
}

function renderWeek() {
  const list = loadHistory();
  const w = weekTotals(list, mode());
  $('weekKm').textContent = fmtNum(w.km, w.km >= 100 || w.km === 0 ? 0 : 1);
  const total = list.filter((r) => r.mode === mode()).length;
  $('weekNote').textContent = !total
    ? 'Seus treinos e recordes ficam guardados aqui'
    : w.count
      ? `${w.count} ${w.count === 1 ? 'treino' : 'treinos'} de ${mode() === 'run' ? 'corrida' : 'bike'}`
      : `nenhum treino de ${mode() === 'run' ? 'corrida' : 'bike'} esta semana`;
}

// ---------- Treino do plano ----------
const WD = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MO = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const dkey = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
let planIdx = { run: null, bike: null };

function planList() {
  return planned(mode());
}
function currentPlanItem() {
  const list = planList();
  if (planIdx[mode()] == null) {
    const nx = nextPlanned(mode());
    planIdx[mode()] = nx ? list.indexOf(nx) : list.length - 1;
  }
  return list[planIdx[mode()]];
}
function planSummary(p, w) {
  const segs = w.segments;
  const main = segs.filter((x) => !/Aquecimento|Desaquecimento|Recuperação|Giro leve/.test(x.label));
  const top = Math.max(...main.map((x) => x.kmh));
  const mins = totalMinutes(segs);
  const parts = [`${fmtKm(w.goalKm)} km`, `${fmtKm(Math.round(mins))} min`];
  if (main.length && top) parts.push(mode() === 'run' && top >= cfg.speeds.run.tempo ? `pico de ${fmtNum(top)} km/h` : `${fmtNum(top)} km/h`);
  return parts.join(', ');
}
function renderPlan() {
  const p = currentPlanItem();
  const card = $('planCard');
  if (!p) {
    card.hidden = true;
    return;
  }
  card.hidden = false;
  const list = planList();
  const i = planIdx[mode()];
  const today = isToday(p);
  const d = p.date;
  const dateTxt = `${WD[d.getDay()]} ${d.getDate()} ${MO[d.getMonth()]}`;
  const when = $('planWhen');
  when.textContent = today ? `Hoje, ${dateTxt}` : `${dateTxt}, semana ${p.week}`;
  when.classList.toggle('now', today);
  card.classList.toggle('today', today);
  $('planTitle').textContent = p.title;
  const w = buildWorkout(p, mode(), cfg.speeds[mode()]);
  const note = planSummary(p, w) + (p.note ? `. ${p.note}` : '');
  $('planNote').textContent = note;
  $('planPrev').disabled = i <= 0;
  $('planNext').disabled = i >= list.length - 1;
  const loaded = plan().planDate === dkey(d);
  const btn = $('planLoad');
  btn.disabled = loaded;
  btn.textContent = loaded ? 'Carregado' : 'Carregar treino';
  renderSpeeds();
}
function loadPlanItem(p) {
  const w = buildWorkout(p, mode(), cfg.speeds[mode()]);
  plan().segments = w.segments.map((x) => ({ ...x }));
  plan().goalKm = w.goalKm;
  plan().planDate = dkey(p.date);
  saveLast(cfg);
  renderGoal();
  renderSegments();
  renderPlan();
}
function renderSpeeds() {
  const box = $('speedRows');
  box.innerHTML = '';
  const S = cfg.speeds[mode()];
  ZONES[mode()].forEach(([k, name]) => {
    const row = document.createElement('label');
    row.className = 'speed-row';
    const n = document.createElement('span');
    n.className = 'name';
    n.textContent = name;
    const inp = document.createElement('input');
    inp.type = 'text';
    inp.inputMode = 'decimal';
    inp.autocomplete = 'off';
    inp.value = fmtNum(S[k], S[k] % 1 ? 1 : 0);
    inp.setAttribute('aria-label', `${name}, km/h`);
    inp.addEventListener('focus', () => inp.select());
    const pace = document.createElement('span');
    pace.className = 'pace';
    const pt = () => (mode() === 'run' ? `${fmtPace(S[k])}/km` : 'km/h');
    pace.textContent = pt();
    inp.addEventListener('input', () => {
      const v = parseFloat(inp.value.replace(',', '.'));
      if (!(v > 0 && v < 80)) return;
      S[k] = v;
      pace.textContent = pt();
      saveLast(cfg);
      clearTimeout(speedTimer);
      speedTimer = setTimeout(() => {
        // treino carregado do plano acompanha a nova velocidade
        const p = currentPlanItem();
        const cur = planList().find((x) => dkey(x.date) === plan().planDate);
        if (cur) {
          const w = buildWorkout(cur, mode(), S);
          plan().segments = w.segments.map((x) => ({ ...x }));
          plan().goalKm = w.goalKm;
          renderGoal();
          renderSegments();
        }
        if (p) {
          const nw = buildWorkout(p, mode(), S);
          $('planNote').textContent = planSummary(p, nw) + (p.note ? `. ${p.note}` : '');
        }
      }, 400);
    });
    row.append(n, inp, pace);
    box.appendChild(row);
  });
}
let speedTimer = 0;
$('planPrev').addEventListener('click', () => {
  planIdx[mode()] = Math.max(0, planIdx[mode()] - 1);
  renderPlan();
});
$('planNext').addEventListener('click', () => {
  planIdx[mode()] = Math.min(planList().length - 1, planIdx[mode()] + 1);
  renderPlan();
});
$('planLoad').addEventListener('click', () => loadPlanItem(currentPlanItem()));
$('speedsBtn').addEventListener('click', () => {
  const open = $('speeds').hidden;
  $('speeds').hidden = !open;
  $('speedsBtn').setAttribute('aria-expanded', String(open));
});

function renderSetup() {
  renderLevel();
  renderWeek();
  renderPlan();
  loadScene(pickScene());
  runner.setMode(mode());
  renderModeTabs();
  renderScenes();
  renderGoal();
  renderSegments();
}

document.querySelectorAll('[data-mode]').forEach((b) =>
  b.addEventListener('click', () => {
    if (cfg.mode === b.dataset.mode) return;
    cfg.mode = b.dataset.mode;
    cfg.sceneId = null;
    renderSetup();
  })
);
$('goal').addEventListener('focus', () => $('goal').select());
$('goal').addEventListener('input', () => {
  sizeGoal();
  const v = parseFloat($('goal').value.replace(',', '.'));
  if (v > 0 && v <= 300) {
    plan().goalKm = v;
    document.querySelectorAll('#goalChips .chip').forEach((c) => c.classList.toggle('on', Number(c.textContent) === v));
    $('lapInfo').textContent = lapText(v);
    renderSegSummary();
    clearTimeout(sugTimer);
    sugTimer = setTimeout(renderSuggest, 250);
  }
});
let sugTimer = 0;
$('addSeg').addEventListener('click', () => {
  const segs = plan().segments;
  const last = segs[segs.length - 1] || DEFAULTS[mode()].segments[0];
  segs.push({ min: last.min, kmh: last.kmh });
  if (plan().planDate) plan().planDate = null;
  renderPlan();
  renderSegments();
});
$('beep').checked = cfg.beep !== false;
$('beep').addEventListener('change', () => (cfg.beep = $('beep').checked));

const standalone = window.navigator.standalone || matchMedia('(display-mode: standalone)').matches;
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
$('installHint').hidden = standalone || !isIOS;

// ---------- Bipe (aviso curto, sem música) ----------
let audio = null;
function beep(freq = 880, dur = 0.12, times = 1) {
  if (!cfg.beep || !audio) return;
  for (let i = 0; i < times; i++) {
    const t = audio.currentTime + i * 0.2;
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(audio.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
}

// ---------- Fluxo do treino ----------
let runnerDist = 0;

$('start').addEventListener('click', async () => {
  const p = plan();
  p.segments = p.segments.filter((s) => s.min > 0);
  if (!p.segments.length) p.segments = DEFAULTS[mode()].segments.map((s) => ({ ...s }));
  if (!(p.goalKm > 0)) p.goalKm = current.goalKm;
  cfg.sceneId = current.id;
  saveLast(cfg);
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    await audio.resume();
  } catch {}
  keepAwake(true);

  workout = new Workout({ segments: p.segments, goalKm: p.goalKm, step: DEFAULTS[mode()].step });
  workout.on('warn', (next) => {
    showToast(`${fmtNum(next.kmh)} km/h`, next.label ? `em 5 s: ${next.label}` : 'em 5 segundos', 5000);
    beep(660, 0.1, 2);
  });
  workout.on('segment', () => {
    if (workout.inFreeRun) showToast('Ritmo livre', 'trechos concluídos', 2500);
    else showToast(`${fmtNum(workout.speedKmh)} km/h`, workout.segment.label || `trecho ${workout.segIndex + 1}`, 2500);
    beep(990, 0.25);
  });
  workout.on('finish', () => {
    // cruza a chegada: festa no pórtico e só então o resumo
    state = 'celebrate';
    race.celebrate();
    beep(1320, 0.18, 2);
    setTimeout(() => state === 'celebrate' && finish(false), 2600);
  });

  runnerDist = 0;
  camView = 0;
  game.reset(world.route, p.goalKm * 1000);
  race.reset(world, current, p.goalKm * 1000);
  gameShown = -1;
  $('setup').hidden = true;
  $('hud').hidden = false;
  $('hGoal').textContent = `de ${fmtKm(p.goalKm)} km`;
  updateHud();
  drawMinimap(world.route.sample(0).pos);
  pixel.markSharp(scene);
  countdown();
});

function countdown() {
  state = 'countdown';
  const el = $('countdown');
  el.hidden = false;
  el.classList.remove('go');
  let n = 3;
  const step = () => {
    if (n === 0) {
      el.textContent = 'Já';
      el.classList.add('go');
      beep(1180, 0.3);
      setTimeout(() => (el.hidden = true), 600);
      state = 'running';
      race.start();
      return;
    }
    el.textContent = n;
    beep(740, 0.12);
    n--;
    setTimeout(step, 1000);
  };
  step();
}

function setPaused(p) {
  state = p ? 'paused' : 'running';
  const btn = $('pause');
  btn.classList.toggle('paused', p);
  btn.setAttribute('aria-label', p ? 'Continuar' : 'Pausar');
  btn.querySelector('use').setAttribute('href', p ? '#i-play' : '#i-pause');
}

$('plus').addEventListener('click', () => { if (workout) { workout.adjust(1); updateHud(); } });
$('minus').addEventListener('click', () => { if (workout) { workout.adjust(-1); updateHud(); } });
$('pause').addEventListener('click', () => {
  if (state === 'running') setPaused(true);
  else if (state === 'paused') setPaused(false);
});
$('cam').addEventListener('click', () => (camView = (camView + 1) % CAM_VIEWS[mode()].length));
let pausedBeforeConfirm = false;
$('stop').addEventListener('click', () => {
  pausedBeforeConfirm = state === 'paused';
  if (state === 'running') state = 'paused';
  $('confirm').hidden = false;
});
$('confirmNo').addEventListener('click', () => {
  $('confirm').hidden = true;
  if (state === 'paused' && !pausedBeforeConfirm) state = 'running';
});
$('confirmYes').addEventListener('click', () => {
  $('confirm').hidden = true;
  finish(true);
});
$('again').addEventListener('click', () => {
  $('summary').hidden = true;
  $('hud').hidden = true;
  $('setup').hidden = false;
  setPaused(false);
  state = 'setup';
  runnerDist = 0;
  game.hide();
  renderSetup();
});

function finish(early) {
  state = 'done';
  keepAwake(false);
  beep(880, 0.15, 3);
  $('sTitle').textContent = early ? 'Treino encerrado' : 'Treino concluído';
  $('sDist').textContent = fmtNum(workout.distance / 1000, 2);
  $('sTime').textContent = fmtTime(workout.elapsed);
  const avg = workout.elapsed > 0 ? workout.distance / 1000 / (workout.elapsed / 3600) : 0;
  $('sPaceLabel').textContent = mode() === 'run' ? 'ritmo médio' : 'média';
  $('sPace').textContent = mode() === 'run' ? fmtPace(avg) : `${fmtNum(avg)} km/h`;
  $('sLapsLabel').textContent = current.short || 'voltas';
  $('sLaps').textContent = lapText(workout.distance / 1000);
  let prCount = 0;
  const pr = $('sPR');
  pr.hidden = true;
  pr.innerHTML = '';
  if (workout.distance >= 200) {
    const efforts = {};
    for (const k of PR_DISTANCES[mode()]) {
      const t = workout.bestEffort(k * 1000);
      if (t) efforts[k] = Math.round(t);
    }
    const res = addWorkout({
      id: Date.now().toString(36),
      date: Date.now(),
      mode: mode(),
      sceneId: current.id,
      scene: current.name,
      km: Math.round(workout.distance) / 1000,
      sec: Math.round(workout.elapsed),
      avg: Math.round(avg * 100) / 100,
      early: !!early,
      efforts,
    });
    prCount = res.prs.length;
    const lines = res.prs.map((p) =>
      p.kind === 'longest'
        ? [`Maior distância`, `${fmtNum(p.km, 2)} km`, `antes ${fmtNum(p.old, 2)} km`]
        : [`${fmtKm(p.km)} km`, fmtTime(p.sec), p.old ? `antes ${fmtTime(p.old)}` : 'primeira marca']
    );
    if (lines.length) {
      const h = document.createElement('p');
      h.className = 'label';
      h.textContent = lines.length > 1 ? 'Novos recordes' : 'Novo recorde';
      pr.append(h);
      for (const [a, b, c] of lines) {
        const row = document.createElement('p');
        row.className = 'pr-row';
        const x = document.createElement('span');
        x.textContent = a;
        const y = document.createElement('b');
        y.textContent = b;
        const z = document.createElement('small');
        z.textContent = c;
        row.append(x, y, z);
        pr.append(row);
      }
      pr.hidden = false;
    }
  }
  game.active = false;
  $('sGame').hidden = workout.distance < 200;
  if (workout.distance >= 200) {
    const goalDone = !early || workout.distance >= workout.goal - 5;
    const planDone = plan().planDate === dkey(new Date()) && goalDone;
    renderGameSummary(settle({ km: workout.distance / 1000, flowers: game.flowers, total: game.total, goalDone, planDone, prs: prCount }));
  }
  $('summary').hidden = false;
}

// ---------- Jogo ----------
let gameShown = -1, hudGameOn = true;
function handleGame(ev) {
  for (const e of ev) {
    if (e.type === 'flower') beep(e.big ? 1568 : 1760, e.big ? 0.12 : 0.04);
    else if (e.type === 'combo') {
      beep(1320, 0.06, 2);
      const m = $('gMult');
      m.classList.remove('pop');
      void m.offsetWidth;
      m.classList.add('pop');
    } else if (e.type === 'km') {
      showToast(`Km ${e.km}`, 'portal cruzado', 2200);
      beep(1175, 0.1, 3);
    }
  }
  renderGamePill(true);
}
function renderGamePill(bump) {
  if (gameShown === game.flowers && !bump) return;
  gameShown = game.flowers;
  $('gCount').textContent = game.flowers;
  const m = $('gMult');
  m.hidden = game.mult < 2;
  m.textContent = `x${game.mult}`;
  if (bump) {
    const pill = $('hGame');
    pill.classList.remove('bump');
    void pill.offsetWidth;
    pill.classList.add('bump');
  }
}
function renderLevel() {
  const g = loadGame();
  const L = levelOf(g.xp);
  $('lvlNum').textContent = L.level;
  $('lvlLabel').textContent = `Nível ${L.level}`;
  $('lvlXp').textContent = `${L.into} de ${L.need} XP`;
  $('lvlFill').style.width = `${Math.max(2, L.pct * 100)}%`;
  const st = dayStreak(g);
  const el = $('lvlStreak');
  el.innerHTML = '';
  if (st > 0) {
    const b = document.createElement('b');
    b.textContent = st;
    el.append(b, st === 1 ? 'dia' : 'dias seguidos');
  } else if (g.flowers) {
    const b = document.createElement('b');
    b.textContent = g.flowers;
    el.append(b, 'flores');
  }
}
function renderGameSummary(r) {
  const box = $('sStars');
  box.innerHTML = '';
  for (const st of r.stars) {
    const d = document.createElement('div');
    d.className = 'star' + (st.on ? ' on' : '');
    d.innerHTML = '<svg><use href="#i-star"/></svg>';
    d.append(st.label);
    box.append(d);
  }
  $('sXp').textContent = `+${r.xp} XP`;
  $('sFlw').textContent = `${game.flowers} de ${game.total} flores`;
  const fill = $('sFill');
  fill.style.transition = 'none';
  fill.style.width = `${(r.up ? 0 : r.before.pct) * 100}%`;
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      fill.style.transition = '';
      fill.style.width = `${Math.max(2, r.after.pct * 100)}%`;
    })
  );
  $('sLvl').textContent = r.up
    ? `Subiu para o nível ${r.after.level}.`
    : `Nível ${r.after.level}, faltam ${r.after.need - r.after.into} XP para o próximo.`;
}

// ---------- Tela de histórico ----------
let histMode = 'run';
let pendingDel = null;
const fmtDate = (t) => new Date(t).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '').replace(' de ', ' ');

function renderHistory() {
  document.querySelectorAll('[data-hmode]').forEach((b) => {
    const on = b.dataset.hmode === histMode;
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', on);
  });
  const list = loadHistory();
  const rec = recordsOf(list, histMode);
  const grid = $('prGrid');
  grid.innerHTML = '';
  const tile = (label, value, sub) => {
    const t = document.createElement('div');
    t.className = 'pr-tile' + (value ? '' : ' empty');
    const l = document.createElement('span');
    l.className = 'label';
    l.textContent = label;
    const v = document.createElement('span');
    v.className = 'pr-val';
    v.textContent = value || '–';
    const s2 = document.createElement('span');
    s2.className = 'pr-sub';
    s2.textContent = sub || 'ainda sem marca';
    t.append(l, v, s2);
    grid.append(t);
  };
  for (const k of PR_DISTANCES[histMode]) {
    const e = rec.efforts[k];
    tile(`${fmtKm(k)} km`, e && fmtTime(e.sec), e && `${fmtDate(e.run.date)}, ${e.run.scene}`);
  }
  const L = rec.longest, F = rec.fastest;
  tile('Maior distância', L && `${fmtNum(L.km, 1)} km`, L && `${fmtDate(L.date)}, ${L.scene}`);
  tile(histMode === 'run' ? 'Melhor ritmo médio' : 'Maior média', F && (histMode === 'run' ? fmtPace(F.avg) : `${fmtNum(F.avg)} km/h`), F && `${fmtDate(F.date)}, ${fmtNum(F.km, 1)} km`);

  const box = $('histList');
  box.innerHTML = '';
  const runs = list.filter((r) => r.mode === histMode).sort((a, b) => b.date - a.date);
  if (!runs.length) {
    const p = document.createElement('p');
    p.className = 'note';
    p.textContent = histMode === 'run' ? 'Nenhuma corrida ainda. Termine um treino e ele aparece aqui.' : 'Nenhum pedal ainda. Termine um treino e ele aparece aqui.';
    box.append(p);
    return;
  }
  for (const r of runs) {
    const row = document.createElement('div');
    row.className = 'hist-row';
    const d = document.createElement('span');
    d.className = 'hist-date';
    d.textContent = fmtDate(r.date);
    const mid = document.createElement('div');
    const n = document.createElement('span');
    n.className = 'name';
    n.textContent = `${fmtNum(r.km, 2)} km`;
    const m = document.createElement('span');
    m.className = 'why';
    m.textContent = `${r.scene}, ${fmtTime(r.sec)}, ${histMode === 'run' ? fmtPace(r.avg) + ' /km' : fmtNum(r.avg) + ' km/h'}`;
    mid.append(n, m);
    const del = document.createElement('button');
    del.className = 'del';
    del.innerHTML = '<svg><use href="#i-x"/></svg>';
    del.setAttribute('aria-label', `Apagar treino de ${fmtDate(r.date)}`);
    del.addEventListener('click', () => {
      pendingDel = r.id;
      $('delWhat').textContent = `${fmtDate(r.date)}, ${fmtNum(r.km, 2)} km em ${r.scene}`;
      $('confirmDel').hidden = false;
    });
    row.append(d, mid, del);
    box.append(row);
  }
}

$('weekCard').addEventListener('click', () => {
  histMode = mode();
  renderHistory();
  $('setup').hidden = true;
  $('history').hidden = false;
  $('history').scrollTop = 0;
});
$('histBack').addEventListener('click', () => {
  $('history').hidden = true;
  $('setup').hidden = false;
  renderWeek();
  renderSuggest();
});
document.querySelectorAll('[data-hmode]').forEach((b) =>
  b.addEventListener('click', () => {
    histMode = b.dataset.hmode;
    renderHistory();
  })
);
$('delNo').addEventListener('click', () => ($('confirmDel').hidden = true));
$('delYes').addEventListener('click', () => {
  if (pendingDel) deleteWorkout(pendingDel);
  pendingDel = null;
  $('confirmDel').hidden = true;
  renderHistory();
});

// Se o app for para o segundo plano no meio do treino, pausa.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && state === 'running') setPaused(true);
});

let toastTimer = 0;
function showToast(big, small, ms) {
  const t = $('toast');
  t.innerHTML = '';
  const s = document.createElement('small');
  s.textContent = small;
  t.append(s, document.createTextNode(big));
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), ms);
}

// ---------- Marcos pelo caminho ----------
function nextLandmark(d) {
  const lms = world.landmarks || [];
  if (!lms.length) return null;
  const lap = world.route.length;
  const x = ((d % lap) + lap) % lap;
  let best = null, bestGap = Infinity;
  for (const lm of lms) {
    let gap = lm.d - x;
    if (gap <= 0) gap += lap;
    if (gap < bestGap) {
      bestGap = gap;
      best = lm;
    }
  }
  return { lm: best, gap: bestGap };
}
function checkPassed(prev, now) {
  const lms = world.landmarks || [];
  if (!lms.length || now <= prev) return;
  const lap = world.route.length;
  for (const lm of lms) {
    const k = Math.floor((now - lm.d) / lap);
    const crossAt = lm.d + k * lap;
    if (crossAt > prev && crossAt <= now) {
      showToast(lm.name, 'passando por', 3000);
      beep(1320, 0.08);
    }
  }
}

// ---------- Painel ----------
function updateHud() {
  if (!workout) return;
  const v = workout.speedKmh;
  $('hSpeed').textContent = fmtNum(v);
  $('hPaceLabel').textContent = mode() === 'run' ? 'ritmo' : 'volta';
  $('hPace').textContent = mode() === 'run' ? fmtPace(v) : `${Math.floor(workout.distance / world.route.length) + 1}`;
  $('hTime').textContent = fmtTime(workout.elapsed);
  $('hDist').textContent = fmtNum(workout.distance / 1000, 2);
  profileSVG($('profileHud'), workout.segments, workout.goal / 1000, workout.elapsed);
  const line = $('hSeg');
  line.innerHTML = '';
  if (workout.inFreeRun) {
    const left = (workout.goal - workout.distance) / 1000;
    line.append('Ritmo livre, faltam ', bold(`${fmtNum(left, 2)} km`));
  } else {
    const next = workout.nextSegment;
    const adj = workout.offset ? ` (programado ${fmtNum(workout.programmedKmh)})` : '';
    const lb = workout.segment.label;
    if (lb) line.append(`${lb}: `);
    line.append(bold(fmtTime(workout.segRemaining)), lb ? adj : ` neste ritmo${adj}`);
    if (next) line.append(', depois ', bold(`${fmtNum(next.kmh)} km/h`));
  }
  const nx = nextLandmark(runnerDist);
  const el = $('hNext');
  el.innerHTML = '';
  if (nx) el.append(bold(nx.lm.name), ` em ${fmtDist(nx.gap)}`);
}
function bold(text) {
  const b = document.createElement('b');
  b.textContent = text;
  return b;
}

// ---------- Minimapa ----------
const mm = $('minimap');
const mctx = mm.getContext('2d');
let mmPts = [], mmX = (x) => x, mmY = (z) => z;
function prepMinimap() {
  mmPts = world.minimap;
  const xs = mmPts.map((p) => p[0]), zs = mmPts.map((p) => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
  const sc = 120 / Math.max(maxX - minX, maxZ - minZ);
  mmX = (x) => 80 + (x - (minX + maxX) / 2) * sc;
  mmY = (z) => 80 + (z - (minZ + maxZ) / 2) * sc;
}
function drawMinimap(pos) {
  mctx.clearRect(0, 0, 160, 160);
  mctx.lineWidth = 6;
  mctx.lineJoin = 'round';
  mctx.lineCap = 'round';
  mctx.strokeStyle = 'rgba(239,232,214,0.35)';
  mctx.beginPath();
  mmPts.forEach(([x, z], i) => (i ? mctx.lineTo(mmX(x), mmY(z)) : mctx.moveTo(mmX(x), mmY(z))));
  mctx.closePath();
  mctx.stroke();
  mctx.fillStyle = '#f2c84b';
  mctx.beginPath();
  mctx.arc(mmX(pos.x), mmY(pos.z), 10, 0, Math.PI * 2);
  mctx.fill();
}

// ---------- Laço principal ----------
const pos = new THREE.Vector3(), tan = new THREE.Vector3(), left = new THREE.Vector3();
const desired = new THREE.Vector3(), look = new THREE.Vector3();
let last = performance.now();
let fpsFrames = 0, fpsTime = 0, lowFps = 0, mmAcc = 0, hudAcc = 0;
let statsEl = null;
if (SHOW_STATS) {
  statsEl = document.createElement('div');
  Object.assign(statsEl.style, { position: 'fixed', left: '8px', top: '50%', font: '12px monospace', background: '#000a', color: '#0f0', padding: '4px 8px', zIndex: 9, pointerEvents: 'none' });
  document.body.appendChild(statsEl);
}
window.__stats = { fps: 0 };

function frame(now) {
  requestAnimationFrame(frame);
  if (document.visibilityState === 'hidden' || !world) {
    last = now;
    return;
  }
  const rawDt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const dt = rawDt * TIME_SCALE;

  let moved = 0, speed = 0;
  if (state === 'running' && workout) {
    moved = workout.tick(dt);
    speed = workout.speedKmh;
  }
  const prevDist = runnerDist;
  runnerDist += moved;
  if (moved > 0) checkPassed(prevDist, runnerDist);

  world.route.sample(runnerDist, pos, tan);
  runner.root.position.copy(pos);
  runner.root.rotation.y = Math.atan2(tan.x, tan.z);
  runner.update(rawDt, speed, moved / TIME_SCALE);

  left.set(tan.z, 0, -tan.x).normalize();
  if (state === 'setup') {
    const a = now / 9000;
    desired.set(pos.x + Math.sin(a) * 6.5, pos.y + 2.4, pos.z + Math.cos(a) * 6.5);
    look.set(pos.x, 1.1, pos.z);
  } else if (state === 'celebrate' || state === 'done') {
    // na chegada a câmera passa à frente e olha de volta para o pórtico
    desired.copy(pos).addScaledVector(tan, 7.5).addScaledVector(left, 1.5);
    desired.y += 2.2;
    look.copy(pos).addScaledVector(tan, -2);
    look.y += 2.2;
  } else {
    const v = CAM_VIEWS[mode()][camView];
    desired.copy(pos).addScaledVector(tan, -v.back).addScaledVector(left, v.side);
    desired.y += v.up;
    look.copy(pos).addScaledVector(tan, v.ahead);
    look.y += v.lift ?? 1.1;
  }
  const k = 1 - Math.exp(-rawDt * 5 * Math.max(1, Math.sqrt(TIME_SCALE)));
  if (camPos.lengthSq() === 0) {
    camPos.copy(desired);
    camLook.copy(look);
  }
  camPos.lerp(desired, k);
  camLook.lerp(look, k);
  camera.position.copy(camPos);
  camera.lookAt(camLook);
  for (const f of followers) {
    f.position.copy(camera.position);
    if (f.children[1]) f.children[1].rotation.y = now / 400000;
  }
  followShadow(sunLight, pos);
  TIME.value = now / 1000;
  updatePetals(petals, camera.position, now / 1000, rawDt);

  if (state !== 'setup') {
    const onPace = !workout || workout.offset >= 0;
    const ev = game.update(now / 1000, rawDt, runnerDist, onPace);
    if (ev.length) handleGame(ev);
    if (hudGameOn !== onPace) {
      hudGameOn = onPace;
      $('hGame').classList.toggle('off', !onPace);
    }
  }
  crowd.update(Math.min(rawDt, 0.1), runnerDist);
  race.update(now / 1000, rawDt, runnerDist, workout ? workout.elapsed : 0, state !== 'setup');
  world.update(now / 1000, runnerDist);
  renderer.info.reset();
  pixel.render(scene, camera);

  if (state !== 'setup') {
    hudAcc += rawDt;
    if (hudAcc > 0.25) {
      hudAcc = 0;
      updateHud();
    }
    mmAcc += rawDt;
    if (mmAcc > 0.5) {
      mmAcc = 0;
      drawMinimap(pos);
    }
  }

  // Ajuste automático de resolução para manter a fluidez
  fpsFrames++;
  fpsTime += rawDt;
  if (fpsTime >= 2) {
    const fps = fpsFrames / fpsTime;
    window.__stats.fps = fps;
    if (statsEl) statsEl.textContent = `${fps.toFixed(0)} fps · dpr ${pixelRatio} · px ${pixel.pixelSize()} (${pixel.low}) · ${renderer.info.render.calls} draws · ${renderer.info.render.triangles} tris`;
    if (fps < 45 && (pixel.enabled ? pixel.extra < 2 && !params.has('px') : pixelRatio > 1)) {
      if (++lowFps >= 2) {
        // no visual 16-bit, pixel um pouco maior alivia o aparelho sem borrar
        if (pixel.enabled) pixel.extra++;
        else {
          pixelRatio = Math.max(1, pixelRatio - 0.25);
          renderer.setPixelRatio(pixelRatio);
        }
        resize();
        lowFps = 0;
      }
    } else lowFps = 0;
    fpsFrames = 0;
    fpsTime = 0;
  }
}

renderSetup();
requestAnimationFrame(frame);

if (SHOW_STATS) {
  window.__dbg = {
    camera, runner, scene, SCENES, crowd,
    get workout() { return workout; },
    get world() { return world; },
    get dist() { return runnerDist; },
    jump(m) { runnerDist = m; camPos.set(0, 0, 0); },
  };
}

// ---------- Offline ----------
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
