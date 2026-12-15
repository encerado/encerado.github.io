/* Encerado · puerta: descarga la aplicación cifrada, la abre con la clave de acceso y la deja en el aparato.
   La clave no se guarda: se guarda una llave derivada que el navegador no deja extraer, para poder abrir las versiones nuevas. */
(function (g) {
  'use strict';
  const raiz = new URL(document.querySelector('meta[name=encerado]') ? '../' : './', document.baseURI), url = x => new URL(x, raiz).href;
  const bd = () => new Promise((si, no) => { const p = indexedDB.open('encerado-puerta', 1); p.onupgradeneeded = () => p.result.createObjectStore('kv'); p.onsuccess = () => si(p.result); p.onerror = () => no(p.error); });
  const kv = async (modo, f) => { const b = await bd(); try { return await new Promise((si, no) => { const x = b.transaction('kv', modo), r = f(x.objectStore('kv')); x.oncomplete = () => si(r?.result); x.onerror = x.onabort = () => no(x.error); }); } finally { b.close(); } };
  const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), limpia = c => c.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const activa = async () => (await (await caches.open('puerta-activa')).match(url('version')))?.text();
  const hay = async v => !!v && !!(await (await caches.open('encerado-' + v)).match(url('app/index.html')));
  async function ficha() { let r; try { r = await fetch(url('v.json'), { cache: 'no-store' }); } catch { throw new Error('No hay conexión. La primera vez hace falta internet.'); } if (!r.ok) throw new Error('No se ha podido descargar la aplicación.'); return r.json(); }
  async function derivar(clave, f) {
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(limpia(clave)), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: un64(f.sal), iterations: f.vueltas, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  }
  async function bajar(f, llave) {
    if (!/^[\w.-]+$/.test(f.v) || !/^[\w.-]+$/.test(f.archivo)) throw new Error('El archivo descargado no es válido.');
    const r = await fetch(url(f.archivo), { cache: 'no-store' }); if (!r.ok) throw new Error('No se ha podido descargar la aplicación.'); let d;
    // AES-GCM comprueba a la vez la clave y que nadie haya cambiado ni un byte; la versión va atada al cifrado.
    try { d = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(f.iv), additionalData: new TextEncoder().encode(f.v) }, llave, await r.arrayBuffer()); } catch { const e = new Error('La clave de acceso no es correcta.'); e.clave = true; throw e; }
    const A = JSON.parse(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('gzip'))).text()), c = await caches.open('encerado-' + f.v);
    for (const [p, [tipo, b]] of Object.entries(A)) await c.put(url('app/' + p), new Response(un64(b), { headers: { 'content-type': tipo } }));
  }
  async function activar(v) { await (await caches.open('puerta-activa')).put(url('version'), new Response(v)); for (const k of await caches.keys()) if (k.startsWith('encerado-') && k !== 'encerado-' + v) await caches.delete(k); }
  async function abrir(clave) { const f = await ficha(), ll = await derivar(clave, f); await bajar(f, ll); await kv('readwrite', s => s.put({ ll, sal: f.sal }, 'llave')); await activar(f.v); }
  /** Con la llave ya guardada: baja la versión nueva si la hay. Devuelve su número, o '' si no hay nada que hacer. */
  async function buscar() { const t = await kv('readonly', s => s.get('llave')); if (!t) return ''; const f = await ficha(); if (f.v === await activa() && await hay(f.v)) return ''; if (f.sal !== t.sal) { const e = new Error('La clave de acceso ha cambiado.'); e.clave = true; throw e; } if (!await hay(f.v)) await bajar(f, t.ll); return f.v; }
  g.PUERTA = { raiz: raiz.href, activa, hay, abrir, buscar, activar, conLlave: async () => !!(await kv('readonly', s => s.get('llave'))), limpia };
})(globalThis);
