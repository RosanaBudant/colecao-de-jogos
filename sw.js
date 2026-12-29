// Service worker: guarda os arquivos do app para funcionar offline.

// Troque a versão sempre que mudar algum arquivo do app (v1 → v2 → v3…).
const VERSAO_CACHE = 'colecao-v2';

// Arquivos que o app precisa para funcionar sem internet.
const ARQUIVOS = [
  './',
  'index.html',
  'css/style.css',
  'js/app.js',
  'data/jogos.json',
  'manifest.webmanifest',
  'icons/apple-touch-icon.png',
  'icons/favicon-32.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png'
];

// INSTALL: baixa e guarda todos os arquivos da lista.
self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches.open(VERSAO_CACHE)
      // { cache: 'reload' } força baixar da rede, sem pegar versão velha
      .then(cache => cache.addAll(
        ARQUIVOS.map(url => new Request(url, { cache: 'reload' }))
      ))
      .then(() => self.skipWaiting())
  );
});

// ACTIVATE: apaga os caches de versões antigas.
self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys()
      .then(nomes => Promise.all(
        nomes
          .filter(nome => nome !== VERSAO_CACHE)
          .map(nome => caches.delete(nome))
      ))
      .then(() => self.clients.claim())
  );
});

// FETCH: responde com o que está guardado; se não tiver, busca na rede.
self.addEventListener('fetch', (evento) => {
  if (evento.request.method !== 'GET') {
    return;
  }

  evento.respondWith(
    caches.match(evento.request, { ignoreSearch: true })
      .then(resposta => resposta || fetch(evento.request))
  );
});