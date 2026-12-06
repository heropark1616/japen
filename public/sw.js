// 서비스 워커는 쓰지 않아요: 예전에 등록된 것이 있으면 스스로 지우고 저장해 둔 캐시도 비워요.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.map((k) => caches.delete(k))))
    .then(() => self.registration.unregister())
    .then(() => self.clients.matchAll({ type: "window" }))
    .then((cs) => cs.forEach((c) => { try { c.navigate(c.url); } catch (e) {} }))
));
