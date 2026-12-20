// Mantém a tela do iPhone ligada durante o treino.
// 1) Screen Wake Lock API (Safari 16.4+; na Tela de Início funciona do iOS 18.4 em diante).
// 2) Reserva: um vídeo mudo de 2 s em loop, o truque clássico que impede o bloqueio.

let sentinel = null;
let video = null;
let wanted = false;

function ensureVideo() {
  if (video) return video;
  video = document.createElement('video');
  video.src = 'media/keepawake.mp4';
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.setAttribute('playsinline', '');
  video.setAttribute('muted', '');
  Object.assign(video.style, { position: 'fixed', width: '1px', height: '1px', opacity: '0.01', pointerEvents: 'none', bottom: '0', left: '0' });
  document.body.appendChild(video);
  return video;
}

async function acquire() {
  if ('wakeLock' in navigator) {
    try {
      sentinel = await navigator.wakeLock.request('screen');
      sentinel.addEventListener('release', () => (sentinel = null));
    } catch {
      sentinel = null;
    }
  }
  // Sempre liga o vídeo também: no PWA de versões antigas do iOS a API aceita o pedido mas não segura a tela.
  try {
    await ensureVideo().play();
  } catch {}
}

export async function keepAwake(on) {
  wanted = on;
  if (on) {
    await acquire();
  } else {
    if (sentinel) await sentinel.release().catch(() => {});
    sentinel = null;
    if (video) video.pause();
  }
}

export function wakeStatus() {
  return { api: !!sentinel, video: !!video && !video.paused };
}

document.addEventListener('visibilitychange', () => {
  if (wanted && document.visibilityState === 'visible') acquire();
});
