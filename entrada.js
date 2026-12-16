/* Pantalla de entrada: si la aplicación ya está en el aparato pasa directa; si no, pide la clave de acceso. */
(async () => {
  'use strict';
  if (window.top !== window.self) return; // nadie puede meterla dentro de otra página
  const P = globalThis.PUERTA, $ = s => document.querySelector(s), di = (t, mal) => { $('#m').textContent = t; $('#m').className = mal ? 'e' : ''; }, dentro = () => location.replace('app/' + location.hash);
  const listo = async () => { await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); await Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(no, 12000, new Error('La aplicación no termina de prepararse. Cierra esta pantalla del todo y vuelve a abrirla.')))]); if (!navigator.serviceWorker.controller) await Promise.race([new Promise(r => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true })), new Promise(r => setTimeout(r, 4000))]); };
  if (!('serviceWorker' in navigator) || !globalThis.crypto?.subtle) { $('main').hidden = false; $('form').hidden = true; $('main').append('Este navegador es antiguo o está en modo privado. Actualízalo o usa uno normal.'); return; }
  try { await listo(); if (await P.hay(await P.activa())) {
    // Al abrir no hay nada a medias: si ha salido una versión nueva, se entra ya con ella. Sin internet o si tarda, se entra con la que hay.
    if (navigator.onLine !== false) try { const tope = (x, ms) => Promise.race([x, new Promise(r => setTimeout(r, ms, ''))]), f = await tope(fetch('v.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : ''), 2500), v = f && f.v !== await P.activa() && await tope(P.buscar(), 10000); if (v) await P.activar(v); } catch { /* se avisa dentro */ }
    return dentro(); } if (await P.conLlave()) { const v = await P.buscar(); if (v) { await P.activar(v); return dentro(); } } } catch (e) { if (e.clave) di(e.message + ' Escribe la nueva.', true); }
  $('main').hidden = false; $('#c').focus(); let fallos = 0;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!$('#c').value && !$('button').disabled) location.reload(); }); // entrada nueva: se usa ya
  $('#f').addEventListener('change', async e => { const a = e.target.files[0]; if (!a) return; $('#c').value = P.sacar((await a.slice(0, 5000).text())); e.target.value = ''; $('form').requestSubmit ? $('form').requestSubmit() : $('button').click(); });
  $('#ver').addEventListener('change', e => { $('#c').type = e.target.checked ? 'text' : 'password'; });
  $('form').addEventListener('submit', async e => {
    e.preventDefault(); const b = $('button'); b.disabled = true; di('Conectando');
    try { await listo(); await P.abrir($('#c').value, di); $('#c').value = ''; dentro(); }
    catch (x) { di(x.message, true); if (x.clave) for (let s = Math.min(30, 2 ** fallos++); s; s--) { di(`${x.message} Compruébala y vuelve a probar en ${s} s.`, true); await new Promise(r => setTimeout(r, 1000)); } di(x.message, true); b.disabled = false; $('#c').select(); }
  });
})();
