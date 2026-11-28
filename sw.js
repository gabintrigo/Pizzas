/* Compras: guarda a app no telemóvel para abrir depressa e sem rede. Os dados vêm sempre do Supabase. */
const VERSAO = "ce3ad434a2";
const CACHE = "compras-" + VERSAO;
const EXTERNOS = "compras-externos";
const BASE = ["./", "index.html", "ligacao.js?v=" + VERSAO, "ecra.js?v=" + VERSAO, "supabase.js?v=" + VERSAO, "manifest.webmanifest", "icone-180.png", "icone-192.png", "icone-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith("compras-") && k !== CACHE && k !== EXTERNOS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin === self.location.origin) {
    if (r.mode === "navigate") {
      // a página: primeiro da rede (para ter sempre a versão nova), sem rede a guardada
      e.respondWith(
        fetch(r).then((res) => {
          if (res.ok) { const copia = res.clone(); caches.open(CACHE).then((c) => c.put("index.html", copia)); }
          return res;
        }).catch(() => caches.match("index.html", { ignoreSearch: true }))
      );
      return;
    }
    e.respondWith(
      caches.match(r).then((m) => m || fetch(r).then((res) => {
        if (res.ok) { const copia = res.clone(); caches.open(CACHE).then((c) => c.put(r, copia)); }
        return res;
      }))
    );
    return;
  }
  if (u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com" || u.hostname === "cdnjs.cloudflare.com") {
    e.respondWith(
      caches.open(EXTERNOS).then((c) => c.match(r).then((m) => m || fetch(r).then((res) => {
        if (res.ok || res.type === "opaque") c.put(r, res.clone());
        return res;
      })))
    );
  }
  // Supabase e o resto: sempre pela rede
});
