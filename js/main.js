import * as THREE from '../vendor/three.min.js';
import { IBIRAPUERA } from './scenes/ibirapuera.js';
import { Runner } from './runner.js';
import { Workout, loadLast, saveLast, totalMinutes, totalKm, fmtTime, fmtPace, fmtNum } from './workout.js';
import { keepAwake } from './wakelock.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const TIME_SCALE = Number(params.get('fast')) || 1; // só para testes
const SHOW_STATS = params.has('stats');

// ---------- Catálogo de cenários ----------
const SCENES = [
  IBIRAPUERA,
  { id: 'ipanema', name: 'Calçadão de Ipanema e Leblon', mode: 'run', lapKm: 8, soon: true },
  { id: 'lencois', name: 'Lençóis Maranhenses', mode: 'run', lapKm: 10, soon: true },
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
const sky = scene.children.find((c) => c.userData?.followCamera) || scene.getObjectByProperty('renderOrder', -1);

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

// ---------- Tela de montagem ----------
function renderScenes() {
  const box = $('scenes');
  box.innerHTML = '';
  SCENES.forEach((s, i) => {
    const b = document.createElement('button');
    b.className = 'card-scene' + (i === 0 ? ' on' : '');
    b.disabled = !!s.soon;
    const left = document.createElement('div');
    const name = document.createElement('b');
    name.textContent = s.name;
    const info = document.createElement('span');
    info.textContent = `Volta de ${s.lapKm} km`;
    left.append(name, info);
    const tag = document.createElement('em');
    tag.textContent = s.soon ? 'em breve' : '';
    b.append(left, tag);
    box.appendChild(b);
  });
}

function renderGoal() {
  $('goal').value = cfg.goalKm;
  const chips = $('goalChips');
  chips.innerHTML = '';
  [3, 5, 6, 8, 10, 15, 21].forEach((km) => {
    const c = document.createElement('button');
    c.className = 'chip' + (Number(cfg.goalKm) === km ? ' on' : '');
    c.textContent = `${km} km`;
    c.addEventListener('click', () => {
      cfg.goalKm = km;
      renderGoal();
      renderSegSummary();
    });
    chips.appendChild(c);
  });
  const laps = cfg.goalKm / IBIRAPUERA.lapKm;
  $('lapInfo').textContent =
    laps <= 1 ? `Menos de uma volta no ${IBIRAPUERA.name}.` : `${fmtNum(laps, laps % 1 ? 1 : 0)} voltas no ${IBIRAPUERA.name}.`;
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
    const min = document.createElement('input');
    min.type = 'number';
    min.inputMode = 'decimal';
    min.min = '0.5';
    min.step = '0.5';
    min.value = s.min;
    const kmh = document.createElement('input');
    kmh.type = 'number';
    kmh.inputMode = 'decimal';
    kmh.min = '1';
    kmh.step = '0.5';
    kmh.value = s.kmh;
    const pace = document.createElement('span');
    pace.className = 'pace';
    pace.textContent = fmtPace(Number(s.kmh));
    const del = document.createElement('button');
    del.className = 'del';
    del.textContent = '×';
    del.setAttribute('aria-label', 'Remover trecho');
    del.disabled = cfg.segments.length === 1;
    min.addEventListener('input', () => {
      s.min = parseFloat(min.value.replace(',', '.')) || 0;
      renderSegSummary();
    });
    kmh.addEventListener('input', () => {
      s.kmh = parseFloat(kmh.value.replace(',', '.')) || 0;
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
  let txt = `${fmtNum(mins, mins % 1 ? 1 : 0)} min · cerca de ${fmtNum(km, 1)} km programados.`;
  if (km < cfg.goalKm - 0.05) txt += ` Depois disso você segue no ritmo do último trecho até ${fmtNum(cfg.goalKm, cfg.goalKm % 1 ? 1 : 0)} km.`;
  else if (km > cfg.goalKm + 0.05) txt += ` O treino termina ao chegar em ${fmtNum(cfg.goalKm, cfg.goalKm % 1 ? 1 : 0)} km.`;
  txt += ' Os botões + e − valem até o fim do trecho.';
  $('segSummary').textContent = txt;
}

$('goal').addEventListener('input', () => {
  const v = parseFloat($('goal').value.replace(',', '.'));
  if (v > 0) {
    cfg.goalKm = v;
    document.querySelectorAll('#goalChips .chip').forEach((c) => c.classList.toggle('on', parseFloat(c.textContent) === v));
    const laps = v / IBIRAPUERA.lapKm;
    $('lapInfo').textContent = laps <= 1 ? `Menos de uma volta no ${IBIRAPUERA.name}.` : `${fmtNum(laps, laps % 1 ? 1 : 0)} voltas no ${IBIRAPUERA.name}.`;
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

// ---------- Bipe (sem música, só aviso) ----------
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
    showBanner(`Em 5 s: ${fmtNum(next.kmh)} km/h`, 5000);
    beep(660, 0.1, 2);
  });
  workout.on('segment', () => {
    const txt = workout.inFreeRun ? 'Trechos concluídos, siga no ritmo!' : `Trecho ${workout.segIndex + 1}: ${fmtNum(workout.speedKmh)} km/h`;
    showBanner(txt, 2500);
    beep(990, 0.25);
  });
  workout.on('finish', finish);

  runnerDist = 0;
  $('setup').hidden = true;
  $('hud').hidden = false;
  $('hGoal').textContent = `de ${fmtNum(cfg.goalKm, cfg.goalKm % 1 ? 1 : 0)} km`;
  updateHud(true);
  countdown();
});

function countdown() {
  state = 'countdown';
  const el = $('countdown');
  el.hidden = false;
  let n = 3;
  const step = () => {
    if (n === 0) {
      el.textContent = 'Já!';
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

$('plus').addEventListener('click', () => workout && workout.adjust(1));
$('minus').addEventListener('click', () => workout && workout.adjust(-1));
$('pause').addEventListener('click', () => {
  if (state === 'running') state = 'paused';
  else if (state === 'paused') state = 'running';
  $('pause').classList.toggle('paused', state === 'paused');
  $('pause').textContent = state === 'paused' ? '▶' : '❚❚';
});
$('cam').addEventListener('click', () => (camView = (camView + 1) % CAM_VIEWS.length));
$('stop').addEventListener('click', () => {
  if (state === 'running') state = 'paused';
  $('confirm').hidden = false;
});
$('confirmNo').addEventListener('click', () => {
  $('confirm').hidden = true;
  if (state === 'paused' && !$('pause').classList.contains('paused')) state = 'running';
});
$('confirmYes').addEventListener('click', () => {
  $('confirm').hidden = true;
  finish(true);
});
$('again').addEventListener('click', () => {
  $('summary').hidden = true;
  $('hud').hidden = true;
  $('setup').hidden = false;
  $('pause').classList.remove('paused');
  $('pause').textContent = '❚❚';
  state = 'setup';
  renderSegments();
  renderGoal();
});

function finish(early = false) {
  state = 'done';
  keepAwake(false);
  beep(880, 0.15, 3);
  $('sTitle').textContent = early ? 'Treino encerrado' : 'Treino concluído! 🎉';
  $('sDist').textContent = fmtNum(workout.distance / 1000, 2);
  $('sTime').textContent = fmtTime(workout.elapsed);
  const avg = workout.elapsed > 0 ? workout.distance / 1000 / (workout.elapsed / 3600) : 0;
  $('sPace').textContent = fmtPace(avg);
  $('summary').hidden = false;
}

// Se o app for para o segundo plano no meio do treino, pausa.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && state === 'running') {
    state = 'paused';
    $('pause').classList.add('paused');
    $('pause').textContent = '▶';
  }
});

let bannerTimer = 0;
function showBanner(text, ms) {
  const b = $('banner');
  b.textContent = text;
  b.hidden = false;
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => (b.hidden = true), ms);
}

// ---------- HUD ----------
let hudAcc = 0;
function updateHud(force) {
  if (!workout) return;
  const v = workout.speedKmh;
  $('hSpeed').textContent = fmtNum(v);
  $('hPace').textContent = fmtPace(v);
  $('hTime').textContent = fmtTime(workout.elapsed);
  $('hDist').textContent = fmtNum(workout.distance / 1000, 2);
  $('hProg').style.width = `${(workout.distance / workout.goal) * 100}%`;
  const seg = $('hSeg');
  if (workout.inFreeRun) {
    seg.textContent = `Ritmo livre · volta ${Math.floor(workout.distance / route.length) + 1}`;
  } else {
    const adj = workout.offset ? ` (${workout.offset > 0 ? '+' : ''}${fmtNum(workout.offset)})` : '';
    seg.innerHTML = '';
    const a = document.createTextNode(`Trecho ${workout.segIndex + 1}/${workout.segments.length} · `);
    const b = document.createElement('b');
    b.textContent = `${fmtNum(workout.programmedKmh)} km/h${adj}`;
    const c = document.createTextNode(` · faltam ${fmtTime(workout.segRemaining)}`);
    seg.append(a, b, c);
  }
}

// ---------- Minimapa ----------
const mm = $('minimap');
const mctx = mm.getContext('2d');
const mmPts = world.minimap;
const xs = mmPts.map((p) => p[0]), zs = mmPts.map((p) => p[1]);
const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
const mmScale = 160 / Math.max(maxX - minX, maxZ - minZ);
const mmX = (x) => 100 + (x - (minX + maxX) / 2) * mmScale;
const mmY = (z) => 100 + (z - (minZ + maxZ) / 2) * mmScale;
function drawMinimap(pos) {
  mctx.clearRect(0, 0, 200, 200);
  mctx.lineWidth = 9;
  mctx.lineJoin = 'round';
  mctx.strokeStyle = 'rgba(255,255,255,0.35)';
  mctx.beginPath();
  mmPts.forEach(([x, z], i) => (i ? mctx.lineTo(mmX(x), mmY(z)) : mctx.moveTo(mmX(x), mmY(z))));
  mctx.closePath();
  mctx.stroke();
  mctx.fillStyle = '#ffd23f';
  mctx.beginPath();
  mctx.arc(mmX(pos.x), mmY(pos.z), 13, 0, Math.PI * 2);
  mctx.fill();
}

// ---------- Laço principal ----------
let runnerDist = 0;
const pos = new THREE.Vector3(), tan = new THREE.Vector3();
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
const desired = new THREE.Vector3(), look = new THREE.Vector3();
let last = performance.now();
let fpsFrames = 0, fpsTime = 0, lowFps = 0, mmAcc = 0;
let statsEl = null;
if (SHOW_STATS) {
  statsEl = document.createElement('div');
  Object.assign(statsEl.style, { position: 'fixed', left: '8px', top: '50%', font: '12px monospace', background: '#000a', color: '#0f0', padding: '4px 6px', zIndex: 9, pointerEvents: 'none' });
  document.body.appendChild(statsEl);
}
window.__stats = { fps: 0 };
if (SHOW_STATS) window.__dbg = { camera, runner, get workout() { return workout; } };

function frame(now) {
  requestAnimationFrame(frame);
  if (document.visibilityState === 'hidden') {
    last = now;
    return;
  }
  const rawDt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const dt = rawDt * TIME_SCALE;

  let moved = 0;
  let speed = 0;
  if (state === 'running' && workout) {
    moved = workout.tick(dt);
    speed = workout.speedKmh;
  } else if (state === 'countdown' || state === 'paused' || state === 'done') {
    speed = 0;
  }
  runnerDist += moved;

  route.sample(runnerDist, pos, tan);
  runner.root.position.copy(pos);
  runner.root.rotation.y = Math.atan2(tan.x, tan.z);
  runner.update(rawDt, speed, moved / TIME_SCALE);

  // Câmera
  const left = new THREE.Vector3(tan.z, 0, -tan.x).normalize();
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
  const k = 1 - Math.exp(-rawDt * 5);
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
    if (hudAcc > 0.2) {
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

// ---------- Offline / instalação ----------
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
