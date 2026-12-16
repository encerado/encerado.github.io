/* Sirve la aplicación desde el aparato. Fuera solo están la puerta y el paquete cifrado; lo de «app/» no existe en internet. */
const P = 'puerta-2026-12-16-ccad52', raiz = new URL('./', location).href, F = ['./', 'index.html', 'entrada.js', 'entrada.css', 'puerta.js', 'manifest.webmanifest', 'icono.svg', 'icono-180.png', 'icono-192.png', 'icono-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(P).then(c => c.addAll(F.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('puerta-') && x !== P && x !== 'puerta-activa').map(x => caches.delete(x)))).then(() => self.clients.claim())
  // Quien tenga abierta la versión anterior (acaba de entrar: esto solo se mira al abrir) vuelve a la puerta, que pone la nueva.
  .then(() => self.clients.matchAll({ type: 'window' })).then(l => { for (const c of l) if (c.url.startsWith(raiz + 'app/')) c.navigate(raiz + c.url.slice(c.url.indexOf('#') < 0 ? c.url.length : c.url.indexOf('#'))).catch(() => {}); })));
async function app(q) {
  const v = await (await (await caches.open('puerta-activa')).match(raiz + 'version'))?.text(), r = v && await (await caches.open('encerado-' + v)).match(q.mode === 'navigate' ? raiz + 'app/index.html' : q, { ignoreSearch: true });
  return r || (q.mode === 'navigate' ? Response.redirect(raiz, 302) : new Response('', { status: 404 }));
}
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET' || !q.url.startsWith(raiz)) return; const p = q.url.slice(raiz.length).split(/[?#]/)[0];
  if (p.startsWith('app/')) e.respondWith(app(q)); else if (p !== 'v.json' && !p.endsWith('.bin')) e.respondWith(caches.open(P).then(c => c.match(q, { ignoreSearch: true })).then(r => r || fetch(q)));
});
