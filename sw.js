// L'appli s'ouvre tout de suite avec la copie gardée, et la met à jour derrière pour la fois suivante.
// L'outil lui-même (outil.json, outil.bin) est géré par app.js.
const NOM = 'tours-2', COQUE = ['./', 'app.css', 'app.js', 'coffre.js', 'mots.js', 'pdf/pdf.min.js', 'pdf/pdf.worker.min.js', 'manifest.webmanifest', 'icones/icone-180.png', 'icones/icone-192.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(NOM).then((c) => c.addAll(COQUE.map((u) => new Request(u, {cache: 'reload'}))).then(() => c.add('cle.json').catch(() => {}))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('tours-') && k !== NOM).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || /\/(outil\.(json|bin)|donnees\.bin)$/.test(u.pathname)) return;
  const cle = e.request.mode === 'navigate' ? new URL('./', self.registration.scope).href : u.origin + u.pathname;
  const neuf = fetch(cle, {cache: 'no-cache'}).then(async (r) => { if (r.ok) await (await caches.open(NOM)).put(cle, r.clone()); return r; });
  e.waitUntil(neuf.catch(() => {}));
  e.respondWith(caches.open(NOM).then((c) => c.match(cle)).then((garde) => garde || neuf));
});
