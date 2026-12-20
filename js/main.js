import * as THREE from '../vendor/three.min.js';
import { IBIRAPUERA, IBIRAPUERA_CONTROL } from './scenes/ibirapuera.js';
import { Runner } from './runner.js';
import { Workout, loadLast, saveLast, totalMinutes, totalKm, fmtTime, fmtPace, fmtNum } from './workout.js';
import { keepAwake } from './wakelock.js';
import { profileSVG } from './profile.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const TIME_SCALE = Number(params.get('fast')) || 1; // só para testes
const SHOW_STATS = params.has('stats');
const fmtKm = (km) => fmtNum(km, km % 1 ? 1 : 0);

// ---------- Catálogo de cenários ----------
const SCENES = [
  { ...IBIRAPUERA, shape: IBIRAPUERA_CONTROL },
  { id: 'ipanema', name: 'Ipanema e Leblon', lapKm: 8, soon: true,
    shape: [[0, 0], [100, -8], [200, -4], [300, 6], [400, 2], [400, 14], [300, 18], [200, 8], [100, 4], [0, 12]] },
  { id: 'lencois', name: 'Lençóis Maranhenses', lapKm: 10, soon: true,
    shape: [[0, 0], [60, -40], [140, -20], [200, 30], [170, 90], [90, 110], [20, 80], [-20, 40]] },
];

// ---------- Renderizador ----------
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
let pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
renderer.setPixelRatio(pixelRatio);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 3500);

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w > h ? 55 : 66;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

const world = IBIRAPUERA.build(scene);
const route = world.route;
const runner = new Runner();
scene.add(runner.root);
let sky = null;
scene.traverse((o) => { if (o.userData?.followCamera) sky = o; });

// ---------- Estado ----------
const cfg = loadLast();
let workout = null;
let state = 'setup'; // setup | countdown | running | paused | done
let camView = 0;
const CAM_VIEWS = [
  { back: 4.6, up: 2.0, side: 0, ahead: 4 },
  { back: 9.5, up: 4.6, side: 0, ahead: 6 },
  { back: 0.5, up: 1.5, side: 4.2, ahead: 0.5 },
];

// ---------- Montagem ----------
function shapePath(points) {
  const xs = points.map((p) => p[0]), zs = points.map((p) => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
  const s = 36 / Math.max(maxX - minX, maxZ - minZ);
  const ox = 20 - ((minX + maxX) / 2) * s, oz = 20 - ((minZ + maxZ) / 2) * s;
  return 'M' + points.map(([x, z]) => `${(x * s + ox).toFixed(1)} ${(z * s + oz).toFixed(1)}`).join('L') + 'Z';
}

function renderScenes() {
  const box = $('scenes');
  box.innerHTML = '';
  SCENES.forEach((s, i) => {
    const b = document.createElement('button');
    b.className = 'scene-card' + (i === 0 ? ' on' : '');
    b.disabled = !!s.soon;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 40 40');
    svg.classList.add('shape');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', shapePath(s.shape));
    svg.appendChild(path);
    const txt = document.createElement('div');
    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = s.name;
    const meta = document.createElement('span');
    meta.className = 'meta';
    meta.textContent = `volta de ${s.lapKm} km`;
    txt.append(name, meta);
    const tag = document.createElement('span');
    tag.className = 'soon';
    tag.textContent = s.soon ? 'em breve' : '';
    b.append(svg, txt, tag);
    box.appendChild(b);
  });
}

function lapText(km) {
  const laps = km / IBIRAPUERA.lapKm;
  if (laps < 1) return `${fmtNum(laps * 100, 0)}% da volta`;
  if (laps === 1) return '1 volta';
  return `${fmtNum(laps, laps % 1 ? 1 : 0)} voltas`;
}

function sizeGoal() {
  const g = $('goal');
  g.style.width = `${Math.max(1, g.value.length) * 0.62 + 0.08}em`;
}

function renderGoal() {
  $('goal').value = fmtKm(cfg.goalKm);
  sizeGoal();
  $('lapInfo').textContent = lapText(cfg.goalKm);
  const chips = $('goalChips');
  chips.innerHTML = '';
  [3, 5, 6, 8, 10, 15, 21].forEach((km) => {
    const c = document.createElement('button');
    c.className = 'chip' + (Number(cfg.goalKm) === km ? ' on' : '');
    c.textContent = `${km}`;
    c.setAttribute('aria-label', `${km} km`);
    c.addEventListener('click', () => {
      cfg.goalKm = km;
      renderGoal();
      renderSegSummary();
    });
    chips.appendChild(c);
  });
}

function renderSegments() {
  const box = $('segments');
  box.innerHTML = '';
  cfg.segments.forEach((s, i) => {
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
    pace.textContent = fmtPace(Number(s.kmh));
    const del = document.createElement('button');
    del.className = 'del';
    del.innerHTML = '<svg><use href="#i-x"/></svg>';
    del.setAttribute('aria-label', `Remover trecho ${i + 1}`);
    del.disabled = cfg.segments.length === 1;
    const num = (el) => parseFloat(el.value.replace(',', '.')) || 0;
    min.addEventListener('input', () => {
      s.min = num(min);
      renderSegSummary();
    });
    kmh.addEventListener('input', () => {
      s.kmh = num(kmh);
      pace.textContent = fmtPace(s.kmh);
      renderSegSummary();
    });
    del.addEventListener('click', () => {
      cfg.segments.splice(i, 1);
      renderSegments();
    });
    row.append(n, min, kmh, pace, del);
    box.appendChild(row);
  });
  renderSegSummary();
}

function renderSegSummary() {
  const mins = totalMinutes(cfg.segments);
  const km = totalKm(cfg.segments);
  const last = cfg.segments[cfg.segments.length - 1];
  let txt = `${fmtKm(mins)} min programados, cerca de ${fmtNum(km, 1)} km.`;
  if (km < cfg.goalKm - 0.05 && last) txt += ` Depois você segue a ${fmtNum(last.kmh)} km/h até completar ${fmtKm(cfg.goalKm)} km.`;
  else if (km > cfg.goalKm + 0.05) txt += ` O treino acaba antes, ao chegar em ${fmtKm(cfg.goalKm)} km.`;
  $('segSummary').textContent = txt;
  profileSVG($('profileSetup'), cfg.segments, cfg.goalKm, null);
}

$('goal').addEventListener('focus', () => $('goal').select());
$('goal').addEventListener('input', () => {
  sizeGoal();
  const v = parseFloat($('goal').value.replace(',', '.'));
  if (v > 0 && v <= 200) {
    cfg.goalKm = v;
    document.querySelectorAll('#goalChips .chip').forEach((c) => c.classList.toggle('on', Number(c.textContent) === v));
    $('lapInfo').textContent = lapText(v);
    renderSegSummary();
  }
});
$('addSeg').addEventListener('click', () => {
  const last = cfg.segments[cfg.segments.length - 1] || { min: 5, kmh: 8 };
  cfg.segments.push({ min: last.min, kmh: last.kmh });
  renderSegments();
});
$('beep').checked = cfg.beep !== false;
$('beep').addEventListener('change', () => (cfg.beep = $('beep').checked));

const standalone = window.navigator.standalone || matchMedia('(display-mode: standalone)').matches;
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
$('installHint').hidden = standalone || !isIOS;

renderScenes();
renderGoal();
renderSegments();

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
$('start').addEventListener('click', async () => {
  cfg.segments = cfg.segments.filter((s) => s.min > 0);
  if (!cfg.segments.length) cfg.segments = [{ min: 10, kmh: 8 }];
  if (!(cfg.goalKm > 0)) cfg.goalKm = 5;
  saveLast(cfg);
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    await audio.resume();
  } catch {}
  keepAwake(true);

  workout = new Workout({ segments: cfg.segments, goalKm: cfg.goalKm, step: 0.5 });
  workout.on('warn', (next) => {
    showToast(`${fmtNum(next.kmh)} km/h`, 'em 5 segundos', 5000);
    beep(660, 0.1, 2);
  });
  workout.on('segment', () => {
    if (workout.inFreeRun) showToast('Ritmo livre', 'trechos concluídos', 2500);
    else showToast(`${fmtNum(workout.speedKmh)} km/h`, `trecho ${workout.segIndex + 1}`, 2500);
    beep(990, 0.25);
  });
  workout.on('finish', () => finish(false));

  runnerDist = 0;
  $('setup').hidden = true;
  $('hud').hidden = false;
  $('hGoal').textContent = `de ${fmtKm(cfg.goalKm)} km`;
  updateHud();
  drawMinimap(route.sample(0).pos);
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
$('cam').addEventListener('click', () => (camView = (camView + 1) % CAM_VIEWS.length));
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
  renderSegments();
  renderGoal();
});

function finish(early) {
  state = 'done';
  keepAwake(false);
  beep(880, 0.15, 3);
  $('sTitle').textContent = early ? 'Treino encerrado' : 'Treino concluído';
  $('sDist').textContent = fmtNum(workout.distance / 1000, 2);
  $('sTime').textContent = fmtTime(workout.elapsed);
  const avg = workout.elapsed > 0 ? workout.distance / 1000 / (workout.elapsed / 3600) : 0;
  $('sPace').textContent = fmtPace(avg);
  $('sLaps').textContent = lapText(workout.distance / 1000);
  $('summary').hidden = false;
}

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

// ---------- Painel ----------
function updateHud() {
  if (!workout) return;
  const v = workout.speedKmh;
  $('hSpeed').textContent = fmtNum(v);
  $('hPace').textContent = fmtPace(v);
  $('hTime').textContent = fmtTime(workout.elapsed);
  $('hDist').textContent = fmtNum(workout.distance / 1000, 2);
  profileSVG($('profileHud'), workout.segments, workout.goal / 1000, workout.elapsed);
  const line = $('hSeg');
  line.innerHTML = '';
  if (workout.inFreeRun) {
    const left = (workout.goal - workout.distance) / 1000;
    line.append(`Ritmo livre, faltam `, bold(`${fmtNum(left, 2)} km`));
  } else {
    const next = workout.nextSegment;
    const adj = workout.offset ? ` (programado ${fmtNum(workout.programmedKmh)})` : '';
    line.append(bold(fmtTime(workout.segRemaining)), ` neste ritmo${adj}`);
    if (next) line.append(`, depois `, bold(`${fmtNum(next.kmh)} km/h`));
  }
}
function bold(text) {
  const b = document.createElement('b');
  b.textContent = text;
  return b;
}

// ---------- Minimapa ----------
const mm = $('minimap');
const mctx = mm.getContext('2d');
const mmPts = world.minimap;
const xs = mmPts.map((p) => p[0]), zs = mmPts.map((p) => p[1]);
const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
const mmScale = 120 / Math.max(maxX - minX, maxZ - minZ);
const mmX = (x) => 80 + (x - (minX + maxX) / 2) * mmScale;
const mmY = (z) => 80 + (z - (minZ + maxZ) / 2) * mmScale;
function drawMinimap(pos) {
  mctx.clearRect(0, 0, 160, 160);
  mctx.lineWidth = 6;
  mctx.lineJoin = 'round';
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
let runnerDist = 0;
const pos = new THREE.Vector3(), tan = new THREE.Vector3(), left = new THREE.Vector3();
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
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
  if (document.visibilityState === 'hidden') {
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
  runnerDist += moved;

  route.sample(runnerDist, pos, tan);
  runner.root.position.copy(pos);
  runner.root.rotation.y = Math.atan2(tan.x, tan.z);
  runner.update(rawDt, speed, moved / TIME_SCALE);

  left.set(tan.z, 0, -tan.x).normalize();
  if (state === 'setup') {
    const a = now / 9000;
    desired.set(pos.x + Math.sin(a) * 6, pos.y + 2.4, pos.z + Math.cos(a) * 6);
    look.set(pos.x, 1.1, pos.z);
  } else {
    const v = CAM_VIEWS[camView];
    desired.copy(pos).addScaledVector(tan, -v.back).addScaledVector(left, v.side);
    desired.y += v.up;
    look.copy(pos).addScaledVector(tan, v.ahead);
    look.y += 1.1;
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
  if (sky) sky.position.copy(camera.position);

  world.update(now / 1000);
  renderer.render(scene, camera);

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
    if (statsEl) statsEl.textContent = `${fps.toFixed(0)} fps · dpr ${pixelRatio} · ${renderer.info.render.calls} draws · ${renderer.info.render.triangles} tris`;
    if (fps < 45 && pixelRatio > 1) {
      if (++lowFps >= 2) {
        pixelRatio = Math.max(1, pixelRatio - 0.25);
        renderer.setPixelRatio(pixelRatio);
        resize();
        lowFps = 0;
      }
    } else lowFps = 0;
    fpsFrames = 0;
    fpsTime = 0;
  }
}
requestAnimationFrame(frame);

if (SHOW_STATS) window.__dbg = { camera, runner, get workout() { return workout; } };

// ---------- Offline ----------
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
