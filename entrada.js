/* Pantalla de entrada: si la aplicación ya está en el aparato pasa directa; si no, pide la clave de acceso. */
(async () => {
  'use strict';
  if (window.top !== window.self) return; // nadie puede meterla dentro de otra página
  const P = globalThis.PUERTA, $ = s => document.querySelector(s), di = (t, mal) => { $('#m').textContent = t; $('#m').className = mal ? 'e' : ''; }, dentro = () => location.replace('app/' + location.hash);
  const listo = async () => { await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) await Promise.race([new Promise(r => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true })), new Promise(r => setTimeout(r, 4000))]); };
  if (!('serviceWorker' in navigator) || !globalThis.crypto?.subtle || !('DecompressionStream' in globalThis)) { $('main').hidden = false; $('form').hidden = true; $('main').append('Este navegador es antiguo o está en modo privado. Actualízalo o usa uno normal.'); return; }
  try { await listo(); if (await P.hay(await P.activa())) return dentro(); if (await P.conLlave()) { const v = await P.buscar(); if (v) { await P.activar(v); return dentro(); } } } catch (e) { if (e.clave) di(e.message + ' Escribe la nueva.', true); }
  $('main').hidden = false; $('#c').focus(); let fallos = 0;
  $('form').addEventListener('submit', async e => {
    e.preventDefault(); const b = $('button'); b.disabled = true; di('Descargando y abriendo');
    try { await listo(); await P.abrir($('#c').value); $('#c').value = ''; dentro(); }
    catch (x) { di(x.message, true); if (x.clave) await new Promise(r => setTimeout(r, Math.min(30, 2 ** fallos++) * 1000)); b.disabled = false; $('#c').select(); }
  });
})();
