const CACHE_NAME = "tramiven-pwa-v1";
const APP_SHELL = [
  "/",
  "/index.html",
  "/fila-cero.html",
  "/manifest.webmanifest",
  "/logos/tramiven-mark.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

function isCacheablePublicApi(pathname) {
  return (
    pathname === "/api/v1/catalog/meta" ||
    pathname === "/api/v1/procedures" ||
    pathname.startsWith("/api/v1/procedures/")
  );
}

function isStaticAsset(pathname) {
  return (
    pathname.startsWith("/assets/") ||
    pathname.startsWith("/logos/") ||
    pathname.startsWith("/icons/") ||
    pathname.startsWith("/citizens/") ||
    pathname.startsWith("/diagrams/")
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Nunca interceptar SSE en tiempo real, rutas de autenticación ni estado vivo de colas
  if (
    url.pathname.endsWith("/stream") ||
    url.pathname.startsWith("/api/v1/backoffice") ||
    url.pathname.startsWith("/api/v1/queue") ||
    url.pathname.startsWith("/api/v1/interop") ||
    url.pathname.startsWith("/api/v1/receipts")
  ) {
    return;
  }

  // Navegación HTML: network-first con fallback al shell en caché si cae internet
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return res;
        })
        .catch(() =>
          caches
            .match(url.pathname.includes("fila-cero") ? "/fila-cero.html" : "/index.html")
            .then((cached) => cached || caches.match("/"))
        )
    );
    return;
  }

  // Catálogo público: network-first con respaldo offline
  if (isCacheablePublicApi(url.pathname)) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return res;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Assets estáticos (fuentes, logos, diagramas, bundles): stale-while-revalidate
  if (isStaticAsset(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkPromise = fetch(request)
          .then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return res;
          })
          .catch(() => cached);
        return cached || networkPromise;
      })
    );
  }
});
