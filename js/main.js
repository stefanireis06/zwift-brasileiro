import * as THREE from '../vendor/three.min.js';
import { PixelPipeline } from './pixel.js';
import { installLook, setupShadows, followShadow, makePetals, updatePetals, TIME, QUALITY } from './look.js';
import { Stage } from './stage.js';
import { SCENES } from './scenes/index.js';
import { Race } from './race.js';
import { Crowd } from './crowd.js';
import { Game, settle, loadGame, levelOf, dayStreak } from './game.js';
import { CLIMA, dress } from './clima.js';
import { NIGHT, Vox, voxMat } from './scenes/vox.js';
import { Runner } from './runner.js';
import { Workout, DEFAULTS, loadLast, saveLast, saveOpen, loadOpen, totalMinutes, totalKm, fmtTime, fmtPace, fmtNum } from './workout.js';
import { keepAwake } from './wakelock.js';
import { profileSVG, timeline } from './profile.js';
import { rola } from './rola.js';
import { unlock, tryCode, hasCode } from './owner.js';
import { ZONES, defaultSpeeds, setPlans, planned, nextPlanned, isToday, buildWorkout } from './plan.js';
import * as conq from './conquistas.js';
import { loadHistory, addWorkout, recordsOf, recommend, deleteWorkout, restoreWorkout, PR_DISTANCES } from './history.js';

const $ = (id) => document.getElementById(id);
// Some com um fade curto. Se voltar a aparecer no meio da saída, a saída é cancelada.
const saindo = new Map();
function show(id) {
  clearTimeout(saindo.get(id));
  $(id).classList.remove('out');
  $(id).hidden = false;
}
function hide(id) {
  const e = $(id);
  if (e.hidden || e.classList.contains('out')) return;
  e.classList.add('out');
  saindo.set(id, setTimeout(() => {
    e.hidden = true;
    e.classList.remove('out');
  }, 140));
}
// Troca de texto em botão de dois estados: um cruza com o outro na mesma caixa
function swap(btn, b) {
  btn.classList.toggle('b', b);
  [...btn.children].forEach((c, i) => c.setAttribute('aria-hidden', String((i === 1) !== b)));
}
const fmtMin = (min) => {
  const m = Math.round(min);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
};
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
renderer.debug.checkShaderErrors = SHOW_STATS; // conferir cada shader trava a abertura; só nos testes
installLook();
renderer.toneMapping = THREE.CustomToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.info.autoReset = false;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

// Visual 16-bit: imagem pequena ampliada, paleta, traço perto e placas nítidas (js/pixel.js).
// ?px=4 fixa o tamanho do pixel; ?nopx desliga (visual antigo, para comparar).
const pixel = new PixelPipeline(renderer, { px: Number(params.get('px')) || 0, enabled: !params.has('nopx') });

const stage = new Stage(renderer);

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
let waiting = hasCode(); // o plano ainda está abrindo: guarda o lugar dele na tela
let owner = false; // versão da dona: plano, conquistas e novidades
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

let clima = null, climaKey = '';
function loadScene(sc) {
  // novidades liberadas pelas conquistas (só na versão da dona)
  const on = owner ? conq.active(sc.id) : { clima: null, ipe: false, feira: false };
  const key = JSON.stringify(on);
  if (world && current && current.id === sc.id && key === climaKey) return;
  climaKey = key;
  stage.finish();
  Object.assign(CLIMA, on);
  for (const o of worldObjs) {
    scene.remove(o);
    disposeObj(o);
  }
  const before = new Set(scene.children);
  world = sc.build(scene);
  clima = dress(scene, scene.children.filter((c) => !before.has(c)), world, sc.id, NIGHT, { Vox, voxMat });
  worldObjs = scene.children.filter((c) => !before.has(c));
  petals.visible = CLIMA.clima !== 'chuva';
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
  camPos.set(0, 0, 0);
  pixel.markSharp(scene);
  stage.begin(scene, runner.root); // céu e chão primeiro, o resto aos poucos (js/stage.js)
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

let scenesOf = null;
function renderScenes() {
  const box = $('scenes'), list = scenesFor(mode());
  const at = list.findIndex((s) => current && s.id === current.id);
  if (scenesOf !== mode()) {
    scenesOf = mode();
    const mark = el('i', 'mark');
    mark.style.setProperty('--i', Math.max(0, at)); // já nasce no lugar
    box.replaceChildren(mark, ...list.map(sceneRow));
  }
  box.firstChild.style.setProperty('--i', Math.max(0, at));
  [...box.children].slice(1).forEach((b, i) => {
    b.classList.toggle('on', i === at);
    b.setAttribute('aria-pressed', i === at);
  });
}
function sceneRow(s) {
  const ns = 'http://www.w3.org/2000/svg';
  const b = el('button', 'scene-card');
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 40 40');
  svg.classList.add('shape');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', shapePath(s.shape, s.closedShape !== false));
  svg.appendChild(path);
  const txt = el('div');
  const way = (s.meta || '').includes(',') && !/^(volta|ida)/.test(s.meta) ? s.meta.split(',')[0] : '';
  const sub = way || `${s.closedShape === false ? 'ida e volta' : 'volta'}${s.hora ? `, ${s.hora}` : ''}`;
  txt.append(el('span', 'name', s.name), el('span', 'meta', sub[0].toUpperCase() + sub.slice(1)));
  b.append(svg, txt, el('span', 'km', `${fmtKm(s.lapKm)} km`));
  // a distância fica se ela já foi escolhida ou se veio do plano; senão, vem a do cenário
  b.addEventListener('click', () => chooseScene(s, !goalPicked && !plan().planDate));
  return b;
}

function chooseScene(s, resetGoal) {
  cfg.sceneId = s.id;
  arrival.skip = null;
  if (resetGoal) plan().goalKm = s.goalKm;
  loadScene(s);
  renderScenes();
  renderExtras();
  renderGoal();
  renderSegSummary();
}

// ---------- Sugestão de rota para a distância ----------
function renderSuggest() {
  const box = $('suggest');
  const km = Number(plan().goalKm);
  box.replaceChildren();
  if (!(km > 0)) return;
  const [best] = recommend(scenesFor(mode()), km, loadHistory());
  if (!best) return;
  const why = best.why.length + best.scene.name.length < 40 ? `${best.why}, ${best.note}` : best.why; // cabe em duas linhas
  box.append(`Para ${fmtKm(km)} km, `, el('b', '', best.scene.name), `: ${why}.`);
}

let goalPicked = false;
const lapNum = (km) => fmtNum(km / current.lapKm, (km / current.lapKm) % 1 ? 1 : 0);
function lapText(km) {
  const laps = km / current.lapKm;
  if (laps < 1) return `${fmtNum(laps * 100, 0)}% da volta`;
  if (Math.abs(laps - 1) < 0.01) return '1 volta';
  return `${fmtNum(laps, laps % 1 ? 1 : 0)} voltas`;
}

function sizeGoal() {
  const g = $('goal');
  const digits = g.value.replace(/\D/g, '').length || 1;
  g.style.width = `${digits * 0.56 + (g.value.length - digits > 0 ? 0.24 : 0) + 0.06}em`;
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
    c.dataset.km = km;
    c.setAttribute('aria-pressed', Number(plan().goalKm) === km);
    c.textContent = fmtKm(km);
    c.setAttribute('aria-label', `${fmtKm(km)} km`);
    c.addEventListener('click', () => {
      plan().goalKm = km;
      goalPicked = true;
      renderGoal();
      renderSegSummary();
    });
    chips.appendChild(c);
  });
  const on = chips.querySelector('.on');
  if (on) chips.scrollLeft = on.offsetLeft - chips.clientWidth / 2 + on.offsetWidth / 2;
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
  $('segSummary').textContent =
    km < goal - 0.05 && last ? `${fmtMin(mins)} de trechos, depois ${fmtNum(last.kmh)} km/h até ${fmtKm(goal)} km`
    : km > goal + 0.05 ? `Acaba em ${fmtKm(goal)} km, antes do fim dos trechos`
    : `${segs.length} ${segs.length === 1 ? 'trecho' : 'trechos'} em ${fmtMin(mins)}`;
  const total = timeline(segs, goal).total / 60;
  $('dockScene').textContent = current.name;
  $('dockInfo').textContent = `${fmtKm(goal)} km${total > 0 ? `, ${fmtMin(total)}` : ''}`;
  profileSVG($('profileSetup'), segs, goal, null);
}

function renderWeek() {
  const list = loadHistory();
  // um traço por dia, hoje no fim
  const today = new Date().setHours(0, 0, 0, 0);
  const days = Array.from({ length: 7 }, (_, i) => {
    const from = new Date(today).setDate(new Date(today).getDate() - 6 + i), to = new Date(from).setDate(new Date(from).getDate() + 1);
    return list.filter((x) => x.mode === mode() && x.date >= from && x.date < to).reduce((a, x) => a + x.km, 0);
  });
  const top = Math.max(...days, 0.1), sum = days.reduce((a, x) => a + x, 0);
  $('weekKm').textContent = fmtNum(sum, sum >= 100 || sum === 0 ? 0 : 1);
  $('weekBars').replaceChildren(...days.map((km, i) => {
    const b = el('i', km > 0 ? (i === 6 ? 'km now' : 'km') : '');
    b.style.height = km > 0 ? `${Math.max(25, (km / top) * 100)}%` : '4px';
    return b;
  }));
  $('weekCard').setAttribute('aria-label', `Histórico. ${fmtNum(sum, 1)} km nos últimos 7 dias de ${mode() === 'run' ? 'corrida' : 'bike'}`);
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
  card.classList.toggle('wait', !p && waiting);
  $('speedsBtn').hidden = !p;
  if (!p) {
    card.hidden = !waiting;
    if (waiting) {
      // esqueleto com o formato do bloco de verdade
      $('planWhen').textContent = 'sex 25 dez, semana 4';
      $('planTitle').textContent = 'Treino do dia';
      $('planNote').textContent = '4,5 km, 39 min';
    }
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
  $('planTitle').textContent = p.title;
  const w = buildWorkout(p, mode(), cfg.speeds[mode()]);
  const note = planSummary(p, w) + (p.note ? `. ${p.note}` : '');
  $('planNote').textContent = note;
  $('planPrev').disabled = i <= 0;
  $('planNext').disabled = i >= list.length - 1;
  // se o plano mudou depois que ela carregou o dia, libera o botão para carregar de novo
  const loaded = plan().planDate === dkey(d) && JSON.stringify(plan().segments) === JSON.stringify(w.segments);
  const btn = $('planLoad');
  btn.disabled = loaded;
  swap(btn, loaded);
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
  const box = $('speeds');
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
function expand(btn, box) {
  const open = $(box).hidden;
  $(box).hidden = !open;
  $(btn).setAttribute('aria-expanded', String(open));
  return open;
}
$('speedsBtn').addEventListener('click', () => expand('speedsBtn', 'speeds'));

function renderSetup() {
  renderLevel();
  renderConqCard();
  renderWeek();
  renderPlan();
  if (world) loadScene(pickScene());
  else current = pickScene(); // na abertura o painel aparece antes do 3D (ver o fim do arquivo)
  runner.setMode(mode());
  renderModeTabs();
  renderScenes();
  renderExtras();
  renderGoal();
  renderSegments();
}

document.querySelectorAll('[data-mode]').forEach((b) =>
  b.addEventListener('click', () => {
    if (cfg.mode === b.dataset.mode) return;
    cfg.mode = b.dataset.mode;
    cfg.sceneId = null;
    goalPicked = false;
    $('speeds').hidden = true;
    $('speedsBtn').setAttribute('aria-expanded', 'false');
    renderSetup();
  })
);
$('goal').addEventListener('focus', () => $('goal').select());
$('goal').addEventListener('input', () => {
  sizeGoal();
  const v = parseFloat($('goal').value.replace(',', '.'));
  if (v > 0 && v <= 300) {
    plan().goalKm = v;
    goalPicked = true;
    document.querySelectorAll('#goalChips .chip').forEach((c) => c.classList.toggle('on', Number(c.dataset.km) === v));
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
async function startAudio() {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    await audio.resume();
  } catch {}
}
function beep(freq = 880, dur = 0.12, times = 1) {
  if (!cfg.beep || !audio || quiet) return;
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
  await startAudio();
  keepAwake(true);

  openWorkout(new Workout({ ...DEFAULTS[mode()], segments: p.segments, goalKm: p.goalKm }), null);
  countdown();
});

// Prepara a tela do treino. saved: treino retomado depois de fechar o app.
function openWorkout(w, saved) {
  workout = w;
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

  runnerDist = w.distance;
  camView = 0;
  arrival.passed = null;
  game.reset(world.route, w.goal);
  race.reset(world, current, w.goal);
  if (saved) game.resume(w.distance, saved.flowers || 0);
  gameShown = -1;
  $('setup').hidden = true;
  $('hud').hidden = false;
  $('hGoal').textContent = `de ${fmtKm(w.goal / 1000)} km`;
  updateHud();
  pixel.markSharp(scene);
}

const tick = (t) => el('span', '', t);
let countId = 0;
function countdown() {
  state = 'countdown';
  const box = $('countdown');
  show('countdown');
  box.classList.remove('go');
  let n = 3;
  const mine = ++countId;
  const step = () => {
    if (mine !== countId || state !== 'countdown') return; // encerrou durante a contagem
    if (n === 0) {
      box.replaceChildren(tick('Já'));
      box.classList.add('go');
      beep(1180, 0.3);
      setTimeout(() => hide('countdown'), 600);
      state = 'running';
      race.start();
      return;
    }
    box.replaceChildren(tick(n));
    beep(740, 0.12);
    n--;
    setTimeout(step, 1000);
  };
  step();
}

function setPaused(p) {
  state = p ? 'paused' : 'running';
  const btn = $('pause');
  swap(btn, p);
  btn.setAttribute('aria-label', p ? 'Continuar' : 'Pausar');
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
  if (state === 'countdown') {
    // ainda não começou: volta direto para a montagem
    countId++;
    $('countdown').hidden = true;
    keepAwake(false);
    toSetup();
    return;
  }
  pausedBeforeConfirm = state === 'paused';
  if (state === 'running') state = 'paused';
  show('confirm');
});
$('confirmNo').addEventListener('click', () => {
  hide('confirm');
  if (state === 'paused' && !pausedBeforeConfirm) state = 'running';
});
$('confirmYes').addEventListener('click', () => {
  hide('confirm');
  finish(true);
});
$('again').addEventListener('click', toSetup);
function toSetup() {
  hide('summary');
  $('hud').hidden = true;
  $('setup').hidden = false;
  setPaused(false);
  state = 'setup';
  runnerDist = 0;
  game.hide();
  workout = null;
  saveOpen(null);
  hidePlate();
  renderSetup();
}

function finish(early) {
  state = 'done';
  saveOpen(null);
  hidePlate();
  keepAwake(false);
  beep(880, 0.15, 3);
  $('sTitle').textContent = early ? 'Treino encerrado' : 'Treino concluído';
  $('sDist').textContent = fmtNum(workout.distance / 1000, 2);
  $('sTime').textContent = fmtTime(workout.elapsed);
  const avg = workout.elapsed > 0 ? workout.distance / 1000 / (workout.elapsed / 3600) : 0;
  $('sPaceLabel').textContent = mode() === 'run' ? 'ritmo médio' : 'média';
  $('sPace').textContent = mode() === 'run' ? fmtPace(avg) : `${fmtNum(avg)} km/h`;
  $('sLapsLabel').textContent = current.short || 'voltas';
  $('sLaps').textContent = lapNum(workout.distance / 1000);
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
      ...conq.facts(workout, {
        ok: !early || workout.distance >= workout.goal - 5,
        got: game.flowers,
        total: game.total,
        planKey: plan().planDate ? `${mode()}:${plan().planDate}` : null,
        easyMax: mode() === 'run' ? Math.max(cfg.speeds.run.easy, cfg.speeds.run.long) : cfg.speeds.bike.z2,
      }),
    });
    prCount = res.prs.length;
    const lines = res.prs.map((p) =>
      p.kind === 'longest'
        ? [`Maior distância`, `${fmtNum(p.km, 2)} km`, `antes ${fmtNum(p.old, 2)} km`]
        : [`${fmtKm(p.km)} km`, fmtTime(p.sec), p.old ? `antes ${fmtTime(p.old)}` : 'primeira marca']
    );
    if (lines.length) {
      pr.append(el('h2', '', lines.length > 1 ? 'Novos recordes' : 'Novo recorde'));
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
  showNews(owner ? conq.check() : []);
  show('summary');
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
}
function renderLevel() {
  const g = loadGame();
  const L = levelOf(g.xp);
  $('lvlNum').textContent = L.level;
  $('lvlXp').textContent = `${L.into} de ${L.need} XP`;
  $('lvlFill').style.width = `${L.pct * 100}%`;
  const st = dayStreak(g);
  $('lvlStreak').textContent = st > 1 ? `${st} dias seguidos` : '';
}
function renderGameSummary(r) {
  const box = $('sStars');
  box.innerHTML = '';
  let lit = 0;
  for (const st of r.stars) {
    const d = document.createElement('div');
    d.className = 'star' + (st.on ? ' on' : '');
    d.innerHTML = '<svg><use href="#i-star"/></svg>';
    if (st.on) d.style.setProperty('--i', lit++);
    d.append(st.label);
    box.append(d);
  }
  $('sXp').textContent = `+${r.xp} XP`;
  $('sFlw').textContent = `${game.flowers} de ${game.total} flores`;
  const fill = $('sFill');
  fill.style.transition = 'none';
  fill.style.width = `${(r.up ? 0 : r.before.pct) * 100}%`;
  // a barra só anda depois que a última estrela pousa
  setTimeout(() => {
    fill.style.transition = '';
    fill.style.width = `${r.after.pct * 100}%`;
  }, 800 + lit * 120);
  $('sLvl').textContent = r.up
    ? `Subiu para o nível ${r.after.level}.`
    : `Nível ${r.after.level}, faltam ${r.after.need - r.after.into} XP para o próximo.`;
}

// ---------- Conquistas e novidades (só na versão da dona) ----------
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const conqImg = (id) => {
  if (id === 'riosp') return null;
  const i = el('img');
  i.src = `img/conquistas/${id}.webp`;
  i.alt = '';
  return i;
};
function renderConqCard() {
  $('conqCard').hidden = !owner && !waiting;
  $('levelBar').hidden = owner || waiting;
  $('conqCard').classList.toggle('wait', !owner);
  const c = conq.load();
  $('conqN').textContent = conq.LIST.filter((x) => c.got[x.id]).length;
  $('conqOf').textContent = `de ${conq.LIST.length}`;
  $('conqPips').replaceChildren(...conq.LIST.map((x, i, l) => el('i', i < l.filter((y) => c.got[y.id]).length ? 'on' : '')));
}
let conqSel = null;
function renderConq() {
  const c = conq.load(), h = loadHistory();
  // Rio a São Paulo pela Dutra (distâncias aproximadas)
  const it = conq.LIST.find((x) => x.id === 'riosp'), p = it.prog(h, c), k = p.a / p.b;
  const stops = [[0, 'Rio', 296, 60], [160, 'Resende', 214, 34], [262, 'Aparecida', 138, 26], [335, 'São José', 84, 44], [430, 'São Paulo', 14, 58]];
  const pts = stops.map((s) => [s[2], s[3]]);
  let cut = [pts[0]];
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1], b = stops[i];
    const u = Math.min(1, Math.max(0, (p.a - a[0]) / (b[0] - a[0])));
    if (u > 0) cut.push([a[2] + (b[2] - a[2]) * u, a[3] + (b[3] - a[3]) * u]);
  }
  const line = (l) => 'M' + l.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L');
  const anchor = (i) => (i === 0 ? 'end' : i === stops.length - 1 ? 'start' : 'middle');
  $('conqRoad').innerHTML = `<div class="road-top"><span class="road-num">${Math.floor(p.a)}<small>km</small></span><p><b>${it.name}</b>${c.got.riosp ? 'Escolha o cenário novo' : `faltam ${Math.ceil(p.b - p.a)} km`}</p></div>
    <svg viewBox="0 0 310 84" role="img" aria-label="${Math.floor(p.a)} de ${p.b} km do Rio a São Paulo"><path class="way" d="${line(pts)}"/>${k > 0 ? `<path class="gone" d="${line(cut)}"/>` : ''}
    ${stops.map((s, i) => `<circle cx="${s[2]}" cy="${s[3]}" r="5"${p.a >= s[0] ? ' class="on"' : ''}/><text x="${s[2] + (i === 0 ? 10 : i === stops.length - 1 ? -8 : 0)}" y="${s[3] + (i === 0 || i === stops.length - 1 ? 22 : -13)}" text-anchor="${anchor(i)}">${s[1]}</text>`).join('')}</svg>
    <p class="note">${c.got.riosp ? 'Você chegou. Peça ao Claude o cenário que quer.' : 'Corrida e bike somadas. Na chegada, você escolhe um cenário novo.'}</p>`;
  // grade compacta: imagem e nome. O toque mostra embaixo como ganhar e o que libera.
  const grid = $('conqGrid'), list = conq.LIST.filter((x) => x.id !== 'riosp');
  const prog = (x) => x.prog(h, c);
  if (!conqSel) conqSel = (list.filter((x) => !c.got[x.id]).sort((a, b) => prog(b).a / prog(b).b - prog(a).a / prog(a).b)[0] || list[0]).id;
  grid.innerHTML = '';
  for (const x of list) {
    const on = !!c.got[x.id], q = prog(x);
    const d = el('button', 'ccell' + (on ? ' on' : ''));
    d.type = 'button';
    d.setAttribute('aria-pressed', x.id === conqSel);
    const im = el('span', 'cimg');
    if (on) im.append(conqImg(x.id));
    else if (q.b > 1) {
      const b = el('i');
      b.style.width = `${(q.a / q.b) * 100}%`;
      im.append(b);
    }
    d.append(im, el('span', 'cname', x.name));
    d.addEventListener('click', () => {
      conqSel = x.id;
      renderConq();
    });
    grid.append(d);
  }
  const x = list.find((y) => y.id === conqSel), on = !!c.got[x.id], q = prog(x);
  const places = Object.keys(c.noite).map((k) => SCENES.find((y) => y.id === k)?.name).filter(Boolean).join(', ');
  const det = $('conqDet');
  det.innerHTML = '';
  det.append(el('p', '', x.how), el('p', 'cgift' + (on ? ' on' : ''), on ? `Liberou: ${x.id === 'carta' ? `noite em ${places}` : x.gift.toLowerCase()}` : `Libera: ${x.gift.toLowerCase()}`));
  if (q.txt && (!on || x.id === 'carta')) det.append(el('p', 'cprog', q.txt));
  const rows = conq.weekPlan(Date.now(), h, c), box = $('conqRows');
  $('conqWeek').hidden = !rows.length;
  box.innerHTML = '';
  for (const r of rows) {
    const l = el('label', 'wk');
    l.append(el('span', '', r.date.toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric' }).replace('.', '').replace(',', '')), el('span', '', `${r.mode === 'bike' ? 'Bike: ' : ''}${r.title}`));
    if (r.app) l.append(el('small', '', 'feito no app'));
    else {
      const s = el('input', 'switch');
      s.type = 'checkbox';
      s.checked = r.done;
      s.disabled = r.date > new Date();
      s.setAttribute('aria-label', `Fiz fora do app: ${r.title}`);
      s.addEventListener('change', () => {
        conq.toggleOut(r.key);
        const news = conq.check();
        renderConq();
        if (news.length) $('conqGrid').scrollIntoView({ behavior: 'smooth' });
      });
      l.append(s);
    }
    box.append(l);
  }
}
$('conqCard').addEventListener('click', () => {
  conqSel = null;
  renderConq();
  $('setup').hidden = true;
  $('conquistas').hidden = false;
  $('conquistas').scrollTop = 0;
});
$('conqBack').addEventListener('click', () => {
  $('conquistas').hidden = true;
  $('setup').hidden = false;
  renderConqCard();
  renderExtras();
});
// Liga e desliga o que já foi liberado para o cenário escolhido
function renderExtras() {
  const o = owner && current ? conq.options(current.id) : { clima: [] };
  const box = $('extraChips');
  box.innerHTML = '';
  $('extras').hidden = !(o.clima.length || o.ipe || o.feira);
  if ($('extras').hidden) return;
  const c = conq.load(), now = conq.active(current.id, c);
  const chip = (text, on, fn) => {
    const b = el('button', 'chip' + (on ? ' on' : ''), text);
    b.type = 'button';
    b.setAttribute('aria-pressed', on);
    b.addEventListener('click', () => {
      fn(c);
      conq.save(c);
      loadScene(current);
      renderExtras();
    });
    box.append(b);
  };
  for (const [k, t] of o.clima) chip(t, now.clima === k, () => (c.clima[current.id] = now.clima === k ? null : k));
  if (o.ipe) chip('Ipês floridos', now.ipe, () => (c.ipe = !c.ipe));
  if (o.feira) chip('Feirinha', now.feira, () => (c.feira = !c.feira));
}
function showNews(list) {
  const box = $('sConq');
  box.innerHTML = '';
  box.hidden = !list.length;
  $('sXp').hidden = $('sLvl').hidden = owner; // na versão da dona, as conquistas ficam no lugar dos níveis
  $('sFill').parentElement.hidden = owner;
  for (const { item, sceneId } of list) {
    const d = el('div'), t = el('div'), im = conqImg(item.id);
    const where = sceneId && SCENES.find((s) => s.id === sceneId)?.name;
    t.append(el('span', '', 'Conquista nova'), el('b', '', item.name), el('p', '', item.id === 'riosp' ? 'Você já pode escolher um cenário novo.' : `Liberou: ${where ? `${where} à noite` : item.gift.toLowerCase()}. Ligue na escolha do cenário.`));
    if (im) d.append(im);
    d.append(t);
    box.append(d);
  }
}

// ---------- Tela de histórico ----------
let histMode = 'run';
const fmtDate = (t) => new Date(t).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '').replace(' de ', ' ');

function renderHistory() {
  document.querySelectorAll('[data-hmode]').forEach((b) => {
    const on = b.dataset.hmode === histMode;
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', on);
  });
  const list = loadHistory();
  const rec = recordsOf(list, histMode);
  const from = (x) => `${fmtDate(x.date)}, ${x.scene}`;
  const L = rec.longest, F = rec.fastest;
  const big = el('span', 'big', L ? fmtNum(L.km, 1) : '0'), a = el('div');
  big.append(el('small', '', 'km'));
  a.append(big, el('p', '', L ? `Maior distância, ${fmtDate(L.date)}` : 'Sua maior distância aparece aqui'));
  $('prTop').replaceChildren(a);

  const line = (left, right, sub, sub2) => {
    const d = el('div', 'line' + (right ? '' : ' none'));
    d.append(el('b', '', left), el('span', 'val', right || 'sem marca'));
    if (sub) d.append(el('small', '', sub), el('small', '', sub2 || ''));
    return d;
  };
  $('prGrid').replaceChildren(
    ...PR_DISTANCES[histMode].map((k) => {
      const e = rec.efforts[k];
      return line(`${fmtKm(k)} km`, e && fmtTime(e.sec), e && from(e.run));
    }),
    line(histMode === 'run' ? 'Melhor ritmo médio' : 'Maior média', F && (histMode === 'run' ? `${fmtPace(F.avg)} /km` : `${fmtNum(F.avg)} km/h`), F && from(F))
  );

  const runs = list.filter((x) => x.mode === histMode).sort((x, y) => y.date - x.date);
  if (!runs.length) {
    $('histList').replaceChildren(el('p', 'empty', `Termine ${histMode === 'run' ? 'uma corrida' : 'um pedal'} e o treino aparece aqui.`));
    return;
  }
  $('histList').replaceChildren(...runs.map((x) => {
    const d = line(`${fmtNum(x.km, 2)} km`, fmtTime(x.sec), from(x), histMode === 'run' ? `${fmtPace(x.avg)} /km` : `${fmtNum(x.avg)} km/h`);
    d.classList.add('x');
    const del = el('button', 'del');
    del.innerHTML = '<svg><use href="#i-x"/></svg>';
    del.setAttribute('aria-label', `Apagar treino de ${fmtDate(x.date)}`);
    // apaga na hora e deixa desfazer, em vez de perguntar antes
    del.addEventListener('click', () => {
      deleteWorkout(x.id);
      undone = x;
      $('undoWhat').textContent = `${fmtNum(x.km, 2)} km, ${from(x)}`;
      show('undo');
      renderHistory();
    });
    d.append(del);
    return d;
  }));
}
let undone = null;
$('undoBtn').addEventListener('click', () => {
  if (undone) restoreWorkout(undone);
  undone = null;
  hide('undo');
  renderHistory();
});

$('weekCard').addEventListener('click', () => {
  histMode = mode();
  renderHistory();
  $('setup').hidden = true;
  $('history').hidden = false;
  $('history').scrollTop = 0;
});
$('histBack').addEventListener('click', () => {
  $('history').hidden = true;
  $('undo').hidden = true;
  undone = null;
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
// Fora da tela o iPhone congela o app. Na volta o tempo perdido entra no treino:
// sozinho até 2 minutos; acima disso, o app pergunta (pode ter sido uma parada de verdade).
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    hiddenAt = state === 'running' ? Date.now() : 0;
    autosave(true);
    return;
  }
  if (!hiddenAt || state !== 'running') return;
  const from = hiddenAt, gap = (Date.now() - from) / 1000;
  hiddenAt = 0;
  if (gap < 2) return;
  if (gap <= 120) return addAway(gap);
  setPaused(true);
  $('awayText').textContent = `O app ficou ${fmtTime(gap)} fora da tela. Você continuou treinando?`;
  show('away');
  $('awayYes').onclick = () => {
    hide('away');
    setPaused(false);
    addAway((Date.now() - from) / 1000);
  };
  $('awayNo').onclick = () => {
    hide('away');
    setPaused(false);
  };
});
let quiet = false;
function addAway(sec) {
  quiet = true;
  const m = workout.catchUp(sec * TIME_SCALE);
  quiet = false;
  runnerDist += m;
  // as flores desse pedaço contam, se estava no ritmo
  game.resume(runnerDist, game.flowers + (workout.offset >= 0 ? game.between(runnerDist - m, runnerDist) : 0));
  camPos.set(0, 0, 0);
  if (state === 'running') showToast(`+${fmtTime(sec)}`, 'tempo fora da tela somado', 3500);
  updateHud();
}

// ---------- Guarda o treino aberto ----------
let saveAcc = 0;
function autosave(now) {
  if (!workout || workout.finished || !['running', 'paused'].includes(state)) return;
  if (!now && saveAcc < 5) return;
  saveAcc = 0;
  saveOpen({ at: Date.now(), mode: mode(), sceneId: current.id, planDate: plan().planDate || null, flowers: game.flowers, w: workout.snapshot() });
}
window.addEventListener('pagehide', () => autosave(true));

function offerOpen() {
  const o = loadOpen();
  if (!o) return;
  const sc = SCENES.find((x) => x.id === o.sceneId);
  if (!sc) return saveOpen(null);
  $('openText').textContent = `${sc.name}: ${fmtNum(o.w.distance / 1000, 2)} km em ${fmtTime(o.w.elapsed)}.`;
  show('open');
  const enter = () => {
    hide('open');
    cfg.mode = o.mode;
    cfg.sceneId = o.sceneId;
    renderSetup();
    plan().planDate = o.planDate;
    openWorkout(new Workout({ ...DEFAULTS[o.mode], segments: o.w.segments, goalKm: o.w.goal / 1000 }).restore(o.w), o);
  };
  $('openGo').onclick = async () => {
    await startAudio();
    keepAwake(true);
    enter();
    countdown();
  };
  $('openSave').onclick = () => {
    enter();
    finish(true);
  };
  $('openDrop').onclick = () => {
    hide('open');
    saveOpen(null);
  };
}

let toastTimer = 0;
function showToast(big, small, ms) {
  if (quiet) return;
  const t = $('toast');
  t.innerHTML = '';
  const s = document.createElement('small');
  s.textContent = small;
  t.append(s, document.createTextNode(big));
  t.classList.toggle('long', big.length > 12);
  show('toast');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => hide('toast'), ms);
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
      if (camView !== 0) showToast(lm.name, 'passando por', 3000);
      arrival.passed = lm;
      beep(1320, 0.08);
    }
  }
}

// ---------- Chegada aos marcos ----------
// Perto de um marco a câmera abre, vira para ele e uma placa mostra o nome.
const arrival = { k: 0, lm: null, passed: null, fov: 0 };
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const aim = new THREE.Vector3(), aimDir = new THREE.Vector3(), aimSide = new THREE.Vector3(), lmAt = new THREE.Vector3();
// Medidas do marco vistas da rota: distância lateral e para onde olhar
function viewOf(lm) {
  if (lm.view) return lm.view;
  if (!lm.box || lm.look === false) return (lm.view = { off: true });
  const c = lm.box.getCenter(new THREE.Vector3()), top = lm.box.max.y;
  world.route.sample(lm.d, lmAt);
  const lat = Math.hypot(c.x - lmAt.x, c.z - lmAt.z);
  if (lat < 9) return (lm.view = { off: true });
  return (lm.view = { x: c.x, z: c.z, lat, y: Math.min(Math.max(2.2, top * 0.28), 5 + lat * 0.3) });
}
function updateArrival(dt, speed) {
  let want = 0, lm = null;
  const nx = camView === 0 && ['running', 'paused', 'tour'].includes(state) ? nextLandmark(runnerDist) : null;
  if (nx) {
    const v = viewOf(nx.lm);
    const from = Math.min(90, Math.max(24, (speed / 3.6) * 8, Math.min((v.lat || 20) * 1.5 + 10, (speed / 3.6) * 15 + 8)));
    if (nx.gap < from) {
      lm = nx.lm;
      want = v.off ? 0 : smooth((from - nx.gap) / (from * 0.3)) * smooth((nx.gap - 3) / 7);
    }
  }
  if (lm) {
    if (arrival.lm !== lm) {
      arrival.lm = lm;
      const p = $('plate');
      p.textContent = lm.name;
      if (lm.fact) {
        const sm = document.createElement('small');
        sm.textContent = lm.fact;
        p.append(sm);
      }
      show('plate');
      beep(1320, 0.08);
    }
  } else if (arrival.lm) hidePlate();
  arrival.k += (want - arrival.k) * (1 - Math.exp(-dt * 6));
}
function hidePlate() {
  arrival.lm = null;
  hide('plate');
}
function aimAtLandmark() {
  const v = arrival.lm ? arrival.lm.view : arrival.last;
  if (!v || v.off || arrival.k < 0.004) return 0;
  arrival.last = v;
  const wide = camera.aspect > 1;
  aim.set(v.x, 0, v.z);
  aimDir.copy(aim).sub(pos).setY(0).normalize();
  aimSide.set(aimDir.z, 0, -aimDir.x);
  desired.lerp(lmAt.copy(pos).addScaledVector(aimDir, wide ? -6.2 : -6.8).addScaledVector(aimSide, wide ? -2.5 : -0.7).setY(pos.y + 2.2), arrival.k);
  // olha para um ponto perto, na direção do marco: o giro fica suave
  const far = Math.max(20, Math.hypot(v.x - pos.x, v.z - pos.z));
  look.lerp(aim.copy(pos).addScaledVector(aimDir, 14).setY(2.2 + ((v.y * (wide ? 1 : 0.6) - 2.2) * 20.8) / (far + 6.8)), arrival.k);
  return arrival.k;
}

// ---------- Passeio (sem treino): cinco marcos do cenário, um depois do outro ----------
let tour = null;
function startTour() {
  const seen = new Set();
  const all = (world.landmarks || []).filter((l) => !l.back && !seen.has(l.name) && seen.add(l.name) && !viewOf(l).off);
  if (!all.length) return;
  const n = Math.min(5, all.length);
  tour = { stops: Array.from({ length: n }, (_, i) => all[Math.floor((i * all.length) / n)]), i: -1, t: 0 };
  state = 'tour';
  camView = 0;
  workout = null;
  race.reset(world, current, world.route.length);
  $('setup').hidden = true;
  $('tourUi').hidden = false;
  nextStop();
}
function nextStop() {
  tour.i++;
  if (tour.i >= tour.stops.length) return endTour();
  tour.t = 0;
  const lm = tour.stops[tour.i], v = viewOf(lm);
  runnerDist = Math.max(0, lm.d - Math.min(60, Math.max(28, v.lat * 0.9)));
  camPos.set(0, 0, 0);
  arrival.k = 0;
  hidePlate();
}
function endTour() {
  tour = null;
  $('tourUi').hidden = true;
  toSetup();
}
$('tourBtn').addEventListener('click', startTour);
$('tourEnd').addEventListener('click', endTour);

// ---------- Painel ----------
const speedNum = rola($('hSpeed'));
function updateHud() {
  if (!workout) return;
  const v = workout.speedKmh, wide = v >= 10 || workout.segments.some((x) => x.kmh >= 10);
  $('hSpeed').classList.toggle('w4', wide);
  $('hSpeed').classList.toggle('w3', !wide);
  speedNum(fmtNum(v), v);
  $('hPaceLabel').textContent = mode() === 'run' ? 'ritmo' : 'volta';
  $('hPace').textContent = mode() === 'run' ? fmtPace(v) : `${Math.floor(workout.distance / world.route.length) + 1}`;
  $('hTime').textContent = fmtTime(workout.elapsed);
  $('hDist').textContent = fmtNum(workout.distance / 1000, 2);
  profileSVG($('profileHud'), workout.segments, workout.goal / 1000, workout.elapsed);
  const line = $('hSeg');
  line.innerHTML = '';
  if (workout.inFreeRun) {
    const left = (workout.goal - workout.distance) / 1000;
    line.append(el('span', '', 'Ritmo livre, faltam '), bold(`${fmtNum(left, 2)} km`));
  } else {
    const next = workout.nextSegment, lb = workout.segment.label;
    if (lb) line.append(el('span', 'lb', lb), el('span', '', ' '));
    line.append(bold(fmtTime(workout.segRemaining)));
    if (next) line.append(el('span', '', ', depois '), bold(fmtNum(next.kmh)));
  }
  // mexeu na velocidade: a programada fica à vista
  $('hUnit').textContent = workout.offset ? `plano ${fmtNum(workout.programmedKmh)}` : 'km/h';
  const nx = nextLandmark(runnerDist);
  $('hNextName').textContent = nx ? nx.lm.name : '';
  $('hNextGap').textContent = nx ? fmtDist(nx.gap) : '';
}
function bold(text) {
  const b = document.createElement('b');
  b.textContent = text;
  return b;
}

// ---------- Laço principal ----------
const pos = new THREE.Vector3(), tan = new THREE.Vector3(), left = new THREE.Vector3();
const desired = new THREE.Vector3(), look = new THREE.Vector3();
let last = performance.now();
let fpsFrames = 0, fpsTime = 0, lowFps = 0, hudAcc = 0;
let statsEl = null;
if (SHOW_STATS) {
  statsEl = document.createElement('div');
  Object.assign(statsEl.style, { position: 'fixed', left: '8px', top: '50%', font: '12px monospace', background: '#000a', color: '#0f0', padding: '4px 8px', zIndex: 9, pointerEvents: 'none' });
  document.body.appendChild(statsEl);
}
window.__stats = { fps: 0 };

let shown = false;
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
  if (tour) {
    speed = mode() === 'run' ? 9 : 14;
    moved = (speed / 3.6) * dt;
    tour.t += dt;
    if (tour.t > 9) nextStop();
    if (!tour) moved = speed = 0;
  } else if (state === 'running' && workout) {
    moved = workout.tick(dt);
    speed = workout.speedKmh;
  }
  const prevDist = runnerDist;
  runnerDist += moved;
  if (moved > 0 && !tour) checkPassed(prevDist, runnerDist);

  world.route.sample(runnerDist, pos, tan);
  runner.root.position.copy(pos);
  runner.root.rotation.y = Math.atan2(tan.x, tan.z);
  runner.update(rawDt, speed, moved / TIME_SCALE);

  left.set(tan.z, 0, -tan.x).normalize();
  let open = 0;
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
    updateArrival(rawDt, speed || 8);
    open = aimAtLandmark();
  }
  const fov = (camera.aspect > 1 ? 55 + open : 66 + open * 12);
  if (Math.abs(fov - camera.fov) > 0.02) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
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

  if (state !== 'setup' && !tour) {
    const onPace = !workout || workout.offset >= 0;
    const ev = game.update(now / 1000, rawDt, runnerDist, onPace);
    // quando a câmera vira para um marco, o pórtico do km se recolhe para não tapar a vista
    game.gates[0].scale.y = Math.max(0.001, 1 - arrival.k * 1.4);
    if (ev.length) handleGame(ev);
    if (hudGameOn !== onPace) {
      hudGameOn = onPace;
      $('hGame').classList.toggle('off', !onPace);
    }
  }
  crowd.update(Math.min(rawDt, 0.1), runnerDist, camera.position);
  clima(rawDt, runnerDist, camera);
  race.update(now / 1000, rawDt, runnerDist, workout ? workout.elapsed : 0, state !== 'setup');
  world.update(now / 1000, runnerDist);
  const opening = stage.busy;
  if (stage.next(now)) {
    renderer.info.reset();
    pixel.render(scene, camera);
    stage.drawn();
  }
  if (!shown) {
    shown = true;
    canvas.classList.add('on');
  }

  if (state !== 'setup' && !tour) {
    saveAcc += rawDt;
    autosave();
    hudAcc += rawDt;
    if (hudAcc > 0.25) {
      hudAcc = 0;
      updateHud();
    }
  }

  // Ajuste automático de resolução para manter a fluidez
  // (a abertura não conta: preparar o cenário não é lentidão do aparelho)
  if (opening) {
    fpsFrames = 0;
    fpsTime = 0;
    return;
  }
  fpsFrames++;
  fpsTime += rawDt;
  if (fpsTime >= 2) {
    const fps = fpsFrames / fpsTime;
    window.__stats.fps = fps;
    if (statsEl) statsEl.textContent = `${fps.toFixed(0)} fps · dpr ${pixelRatio} · px ${pixel.pixelSize()} (${pixel.low}) · ${renderer.info.render.calls} draws · ${renderer.info.render.triangles} tris`;
    if (fps < 45 && !params.has('hq') && (pixel.enabled ? pixel.extra < 2 && !params.has('px') : pixelRatio > 1)) {
      if (++lowFps >= 2) {
        // primeiro encurta o trecho com detalhe fino, que é o que mais pesa
        if (QUALITY.reach > 0.5) {
          QUALITY.reach = QUALITY.reach > 0.8 ? 0.72 : 0.5;
          QUALITY.version++;
          lowFps = 0;
        } else {
        // no visual 16-bit, pixel um pouco maior alivia o aparelho sem borrar
        if (pixel.enabled) pixel.extra++;
        else {
          pixelRatio = Math.max(1, pixelRatio - 0.25);
          renderer.setPixelRatio(pixelRatio);
        }
        resize();
        lowFps = 0;
        }
      }
    } else lowFps = 0;
    fpsFrames = 0;
    fpsTime = 0;
  }
}

// O plano de treino é só da dona do app: vem num arquivo cifrado e abre com o código dela (js/owner.js).
function showOwner(data) {
  owner = !!data;
  setPlans(data);
  planIdx = { run: null, bike: null };
  // código antigo: o plano mudou e só o link novo abre o atual; melhor sem plano do que com o errado
  const old = !!(data && data.old);
  $('codeBox').hidden = (owner && !old) || waiting;
  $('codeOpen').firstChild.textContent = old ? 'O plano mudou: colar o link novo' : 'Tenho um código de treino';
  document.body.classList.toggle('visitor', !data);
}
showOwner(null);
renderSetup();
offerOpen();
const unlocked = unlock().catch(() => null).then((data) => {
  const waited = waiting;
  waiting = false;
  if (!data && !waited) return;
  showOwner(data);
  if (state === 'setup') renderSetup();
});
// Primeiro o painel na tela, depois o cenário. Espera um instante pelo plano da dona, para não montar duas vezes.
const firstScene = () => { if (!world) loadScene(current); };
document.addEventListener('click', firstScene, { capture: true, once: true }); // tocou antes de o 3D chegar: monta já
requestAnimationFrame(() => setTimeout(async () => {
  await Promise.race([unlocked.catch(() => {}), new Promise((ok) => setTimeout(ok, 800))]);
  firstScene();
  requestAnimationFrame(frame);
}));
$('codeOpen').addEventListener('click', () => {
  if (expand('codeOpen', 'codeForm')) $('code').focus();
});
$('codeForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = await tryCode($('code').value);
  $('codeMsg').textContent = data ? '' : 'Código não confere. Veja se copiou inteiro.';
  if (!data) return;
  showOwner(data);
  renderSetup();
  $('setup').scrollTo({ top: 0, behavior: 'smooth' });
});

if (SHOW_STATS) {
  window.__dbg = {
    camera, runner, scene, SCENES, crowd,
    get workout() { return workout; },
    get world() { return world; },
    get dist() { return runnerDist; },
    get state() { return state; },
    arrival, QUALITY,
    jump(m) { runnerDist = m; camPos.set(0, 0, 0); },
  };
}

// ---------- Offline ----------
// O app abre pelo que está guardado no aparelho. Se sair versão nova, ela é baixada por trás e entra
// sozinha se a pessoa ainda não mexeu em nada; senão, na próxima abertura.
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  const sw = navigator.serviceWorker, had = !!sw.controller;
  let touched = false;
  for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => (touched = true), { capture: true, once: true });
  sw.addEventListener('controllerchange', () => { if (had && !touched && state === 'setup') location.reload(); });
  const reg = () => sw.register('sw.js').catch(() => {});
  if (had) reg();
  else setTimeout(reg, 6000); // na primeira visita, não disputa a internet com a abertura
}
