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
  /** Descomprime sin ayuda del navegador: los iPad anteriores a iPadOS 16.4 no traen DecompressionStream. */
  function inflar(e) {
    let o = new Uint8Array(e.length * 4), n = 0, i = 10, acu = 0, hay = 0;
    const cabe = k => { if (n + k > o.length) { const x = new Uint8Array(Math.max(o.length * 2, n + k)); x.set(o); o = x; } };
    const bits = k => { while (hay < k) { acu |= e[i++] << hay; hay += 8; } const v = acu & ((1 << k) - 1); acu >>>= k; hay -= k; return v; };
    const arbol = L => { const c = new Uint16Array(16), d = new Uint16Array(16), s = new Uint16Array(L.length); L.forEach(l => l && c[l]++); for (let j = 1; j < 16; j++) d[j] = d[j - 1] + c[j - 1]; L.forEach((l, j) => { if (l) s[d[l]++] = j; }); return { c, s }; };
    const leer = a => { let cod = 0, pri = 0, ix = 0; for (let l = 1; l < 16; l++) { cod |= bits(1); const c = a.c[l]; if (cod - c < pri) return a.s[ix + cod - pri]; ix += c; pri = (pri + c) << 1; cod <<= 1; } throw new Error('El archivo descargado no es válido.'); };
    const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
    const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], dx = k => k < 2 ? 0 : (k >> 1) - 1;
    for (let fin = 0; !fin;) {
      fin = bits(1); const t = bits(2); let A, B;
      if (t === 0) { acu = hay = 0; const k = e[i] | e[i + 1] << 8; i += 4; cabe(k); o.set(e.subarray(i, i + k), n); n += k; i += k; continue; }
      if (t === 1) { A = arbol(Array.from({ length: 288 }, (_, j) => j < 144 ? 8 : j < 256 ? 9 : j < 280 ? 7 : 8)); B = arbol(Array(30).fill(5)); }
      else { const a = bits(5) + 257, b = bits(5) + 1, c = bits(4) + 4, q = Array(19).fill(0), L = []; for (let j = 0; j < c; j++) q[[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15][j]] = bits(3); const C = arbol(q);
        while (L.length < a + b) { const s = leer(C); if (s < 16) L.push(s); else { const v = s === 16 ? L[L.length - 1] : 0; for (let r = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); r--;) L.push(v); } } A = arbol(L.slice(0, a)); B = arbol(L.slice(a)); }
      for (let s; (s = leer(A)) !== 256;) { if (s < 256) { cabe(1); o[n++] = s; continue; } s -= 257; let k = LB[s] + bits(LX[s]); const z = leer(B), d = DB[z] + bits(dx(z)); cabe(k); while (k--) { o[n] = o[n - d]; n++; } }
    }
    return o.subarray(0, n);
  }
  const descomprimir = async d => 'DecompressionStream' in g ? new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('gzip'))).text() : new TextDecoder().decode(inflar(new Uint8Array(d)));
  /** Baja el paquete y comprueba que ha llegado entero: su nombre lleva la huella. Así una red que corta o cambia la descarga no parece una clave mala. */
  async function paquete(f, di) {
    for (let vez = 1; ; vez++) {
      const corte = new AbortController(); let t; const vivo = () => { clearTimeout(t); t = setTimeout(() => corte.abort(), 30000); };
      try {
        vivo(); const r = await fetch(url(f.archivo), { cache: 'no-store', signal: corte.signal }); if (!r.ok) throw new Error('estado ' + r.status); let b;
        if (r.body?.getReader) { const l = r.body.getReader(), P = []; let n = 0; for (let x; !(x = await l.read()).done;) { vivo(); P.push(x.value); n += x.value.length; di(`Descargando: ${(n / 1048576).toFixed(1)} MB`); } b = new Uint8Array(n); n = 0; for (const x of P) { b.set(x, n); n += x.length; } }
        else b = new Uint8Array(await r.arrayBuffer());
        const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join(''); if (f.archivo !== 'p-' + h.slice(0, 16) + '.bin') throw new Error('incompleto');
        return b;
      } catch { if (vez === 3) throw new Error('La descarga no llega bien, y no es por la clave. Prueba con otra wifi o compartiendo internet desde el móvil.'); di('La descarga se ha cortado. Lo intento otra vez.'); }
      finally { clearTimeout(t); }
    }
  }
  /** Acepta la clave suelta o el texto entero del archivo que la lleva. */
  const sacar = t => limpia((t.toUpperCase().match(/\b[A-Z0-9]{4}(?:-[A-Z0-9]{4}){4}\b/) || [t])[0]);
  async function bajar(f, llave, di = () => {}) {
    if (!/^[\w.-]+$/.test(f.v) || !/^[\w.-]+$/.test(f.archivo)) throw new Error('El archivo descargado no es válido.');
    const b = await paquete(f, di); let d; di('Abriendo');
    // AES-GCM comprueba a la vez la clave y que nadie haya cambiado ni un byte; la versión va atada al cifrado.
    try { d = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(f.iv), additionalData: new TextEncoder().encode(f.v) }, llave, b); } catch { const e = new Error('La clave de acceso no es correcta.'); e.clave = true; throw e; }
    const A = JSON.parse(await descomprimir(d)), c = await caches.open('encerado-' + f.v);
    for (const [p, [tipo, b]] of Object.entries(A)) await c.put(url('app/' + p), new Response(un64(b), { headers: { 'content-type': tipo } }));
  }
  async function activar(v) { await (await caches.open('puerta-activa')).put(url('version'), new Response(v)); for (const k of await caches.keys()) if (k.startsWith('encerado-') && k !== 'encerado-' + v) await caches.delete(k); }
  async function abrir(clave, di) {
    clave = sacar(clave); const n = clave.length; if (n !== 20) throw new Error(`La clave de acceso tiene 20 letras y números, y has escrito ${n}. No es la contraseña de tu cuaderno.`);
    const raras = [...new Set(clave.match(/[01ILO]/g))]; if (raras.length) throw new Error(`Has escrito ${raras.join(', ')}, y la clave nunca lleva O, I, L, cero ni uno. Mira bien esas letras.`);
    const f = await ficha(), ll = await derivar(clave, f); await bajar(f, ll, di); try { await kv('readwrite', s => s.put({ ll, sal: f.sal }, 'llave')); } catch { /* se entra igual; solo habrá que repetir la clave para actualizar */ } await activar(f.v); }
  /** Con la llave ya guardada: baja la versión nueva si la hay. Devuelve su número, o '' si no hay nada que hacer. */
  async function buscar() { const t = await kv('readonly', s => s.get('llave')); if (!t) return ''; const f = await ficha(); if (f.v === await activa() && await hay(f.v)) return ''; if (f.sal !== t.sal) { const e = new Error('La clave de acceso ha cambiado.'); e.clave = true; throw e; } if (!await hay(f.v)) await bajar(f, t.ll); return f.v; }
  g.PUERTA = { raiz: raiz.href, activa, hay, abrir, buscar, activar, inflar, sacar, conLlave: async () => !!(await kv('readonly', s => s.get('llave'))), limpia };
})(globalThis);
