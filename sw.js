// Guarda o app no aparelho para abrir rápido e funcionar sem internet.
const VERSION = 'v21';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/main.js', 'js/profile.js', 'js/history.js',
  'js/plan.js', 'js/owner.js', 'js/conquistas.js', 'js/clima.js', 'img/conquistas/embalo.webp', 'img/conquistas/freio.webp', 'img/conquistas/relogio.webp', 'img/conquistas/tiro.webp', 'img/conquistas/serra.webp', 'img/conquistas/carta.webp', 'data/plano.enc', 'js/scenes/vox.js', 'js/scenes/ground.js', 'js/scenes/plants.js', 'js/scenes/marcos.js', 'js/scenes/marcos2.js', 'js/scenes/marcos3.js', 'js/scenes/marcos4.js', 'js/scenes/marcos5.js', 'js/scenes/trajeto.js', 'js/look.js', 'js/game.js', 'js/race.js', 'js/crowd.js', 'js/scenes/arch.js', 'js/scenes/facade.js', 'icons/favicon.svg', 'icons/favicon-32.png', 'fonts/Geist-Variable.woff2', 'fonts/GeistMono-Variable.woff2', 'js/route.js', 'js/runner.js', 'js/workout.js', 'js/wakelock.js',
  'js/scenes/common.js', 'js/scenes/ibirapuera.js', 'js/scenes/index.js', 'js/scenes/corridor.js', 'js/scenes/props.js',
  'js/scenes/centro.js', 'js/scenes/salvador.js', 'js/scenes/ipanema.js', 'js/scenes/paineiras.js', 'js/scenes/lagoa.js', 'js/scenes/aterro.js', 'js/scenes/pinheiros.js', 'js/scenes/rastro.js', 'js/scenes/graciosa.js', 'js/scenes/niteroi.js', 'js/pixel.js', 'vendor/three.min.js',
  'media/keepawake.mp4', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
// Rede primeiro (pega atualizações), cache se estiver offline.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
