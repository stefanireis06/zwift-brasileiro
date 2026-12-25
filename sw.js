// Guarda o app no aparelho para abrir rápido e funcionar sem internet.
const VERSION = 'v27';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/main.js', 'js/profile.js', 'js/history.js', 'js/rola.js',
  'js/plan.js', 'js/owner.js', 'js/conquistas.js', 'js/clima.js', 'img/conquistas/embalo.webp', 'img/conquistas/freio.webp', 'img/conquistas/relogio.webp', 'img/conquistas/tiro.webp', 'img/conquistas/serra.webp', 'img/conquistas/carta.webp', 'data/plano.enc', 'data/plano-2.enc', 'js/stage.js', 'js/scenes/vox.js', 'js/scenes/ground.js', 'js/scenes/plants.js', 'js/scenes/marcos.js', 'js/scenes/marcos2.js', 'js/scenes/marcos3.js', 'js/scenes/marcos4.js', 'js/scenes/marcos5.js', 'js/scenes/trajeto.js', 'js/look.js', 'js/game.js', 'js/race.js', 'js/crowd.js', 'js/scenes/arch.js', 'js/scenes/facade.js', 'icons/favicon.svg', 'icons/favicon-32.png', 'fonts/Geist-Variable.woff2', 'fonts/GeistMono-Variable.woff2', 'js/route.js', 'js/runner.js', 'js/workout.js', 'js/wakelock.js',
  'js/scenes/common.js', 'js/scenes/ibirapuera.js', 'js/scenes/index.js', 'js/scenes/corridor.js', 'js/scenes/props.js',
  'js/scenes/centro.js', 'js/scenes/salvador.js', 'js/scenes/ipanema.js', 'js/scenes/paineiras.js', 'js/scenes/lagoa.js', 'js/scenes/aterro.js', 'js/scenes/pinheiros.js', 'js/scenes/rastro.js', 'js/scenes/graciosa.js', 'js/scenes/niteroi.js', 'js/scenes/niteroi-mapa.js', 'js/scenes/tracados.js', 'js/pixel.js', 'vendor/three.min.js',
  'media/keepawake.mp4', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
];
self.addEventListener('install', (e) => {
  // cache: 'reload' pega os arquivos novos de verdade, e não os que o navegador guardou há pouco
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
// Primeiro o que está no aparelho; a rede só entra para o que faltar. Versão nova = VERSION nova (e ?v= novo no index.html).
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // vídeo pedido em pedaços: rede primeiro (o Safari não aceita o arquivo inteiro do cache)
  if (req.headers.has('range')) return e.respondWith(fetch(req).catch(() => caches.match(req, { ignoreSearch: true })));
  e.respondWith(
    caches.open(VERSION).then(async (c) => {
      const hit = await c.match(req, { ignoreSearch: true });
      if (hit) return hit;
      const res = await fetch(req);
      if (res.status === 200) c.put(req, res.clone());
      return res;
    })
  );
});
