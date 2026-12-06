// 설치형 앱(PWA)용 서비스 워커: 항상 최신을 먼저 받고, 오프라인일 때만 저장해 둔 것을 써요.
const C = "uta-v1";
self.addEventListener("install", (e) => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== C).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/")) return;
  e.respondWith(
    fetch(e.request).then((r) => { const c = r.clone(); caches.open(C).then((ch) => ch.put(e.request, c)).catch(() => {}); return r; })
      .catch(() => caches.match(e.request).then((m) => m || caches.match("/")))
  );
});
