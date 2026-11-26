// Nome e versão do cache do aplicativo
const NOME_CACHE = "cafe-mobile-v6";

// Arquivos necessários para o funcionamento do aplicativo
const ARQUIVOS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/style.css",
  "./js/dados.js",
  "./js/app.js",
  "./js/camera.js",
];

// Instala o Service Worker e armazena os arquivos no cache
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(NOME_CACHE).then((cache) => {
      return cache.addAll(ARQUIVOS);
    }),
  );

  self.skipWaiting();
});

// Ativa o Service Worker e remove caches antigos
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((nomes) => {
        return Promise.all(
          nomes
            .filter((nome) => nome !== NOME_CACHE)
            .map((nome) => caches.delete(nome)),
        );
      })
      .then(() => self.clients.claim()),
  );
});

// Intercepta as requisições e utiliza os arquivos salvos
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") {
    return;
  }

  const url = new URL(event.request.url);

  // Não interfere em solicitações para outros sites
  if (url.origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((arquivoEmCache) => {
      if (arquivoEmCache) {
        return arquivoEmCache;
      }

      return fetch(event.request);
    }),
  );
});
