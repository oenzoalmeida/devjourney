/* Cache offline: pré-cache de todo o shell (HTML, CSS, JS, ícones) e cache sob demanda dos runtimes em vendor/.
   Só GET da mesma origem; nenhuma requisição a outros domínios. Ao mudar qualquer arquivo do shell, suba a versão V.
   Estratégia: cache primeiro; respostas 200 de vendor/ entram no cache na primeira vez. Navegação sem rede cai em index.html. */
const V = "dj-1.1.5";
const isDevJourneyCache = (key) => /^dj-\d+\.\d+\.\d+$/.test(key);
const SHELL = ["./", "index.html", "preview.html", "manifest.webmanifest", "css/app.css", "css/app.css?v=1.1.4", "icons/icon.svg", "icons/icon.svg?v=1.1.4", "icons/favicon.ico", "icons/icon-192.png", "icons/icon-512.png", "js/html-grader.js", "js/main.js", "js/preview-frame.js", "js/preview.js", "js/runners.js", "js/store.js", "js/ui.js", "js/content/_h.js", "js/content/index.js", "js/content/t01-fundamentos.js", "js/content/t02-html-css.js", "js/content/t03-javascript.js", "js/content/t04-python.js", "js/content/t05-sql.js", "js/content/t06-algoritmos.js", "js/content/t07-estruturas.js", "js/content/t08-git.js", "js/content/t09-redes.js", "js/content/t10-so.js", "js/content/t11-seguranca.js", "js/content/t12-engenharia.js", "js/labs/git.js", "js/labs/terminal.js", "js/sims/sims.js", "js/views/challenge.js", "js/views/core.js", "js/views/labs.js", "js/views/viz.js", "js/viz/algos.js", "js/workers/common.js", "js/workers/js-worker.js", "js/workers/py-worker.js", "js/workers/sql-worker.js"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V && isDevJourneyCache(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { cacheName: V }).then((hit) => hit || fetch(e.request).then((r) => {
    if (r.status === 200 && r.type === "basic") { const copy = r.clone(); caches.open(V).then((c) => c.put(e.request, copy)); }
    return r;
  }).catch(() => (e.request.mode === "navigate" ? caches.match("index.html", { cacheName: V }) : Response.error()))));
});
