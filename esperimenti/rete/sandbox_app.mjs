// sandbox_app.mjs — la mappa 2D della sandbox (sandbox.html). Il modello è in sandbox_modello.mjs.
import { SEMI, GRADINI, st, calcola, colore, riassuntoHTML, dettaglioHTML, $ } from './sandbox_modello.mjs';
let R = null;
function disegna() {
  const cv = $('mappa'), D = R.D, G = D.G, px = cv.width / G, x2 = cv.getContext('2d'), im = x2.createImageData(cv.width, cv.height);
  for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) { const c = Math.floor(y / px) * G + Math.floor(x / px), k = colore(R, c), i = (y * cv.width + x) * 4; im.data[i] = k[0]; im.data[i + 1] = k[1]; im.data[i + 2] = k[2]; im.data[i + 3] = 255; }
  x2.putImageData(im, 0, 0);
  if (st.sel != null) { const x = st.sel % G, y = (st.sel / G) | 0; x2.strokeStyle = '#fff'; x2.lineWidth = 2; x2.strokeRect(x * px, y * px, px, px); }
  x2.fillStyle = 'rgba(0,0,0,.55)'; x2.fillRect(8, cv.height - 26, 116, 18); x2.fillStyle = '#fff'; x2.fillRect(14, cv.height - 15, 100 / D.passoKm * px / 1, 3); x2.font = '11px system-ui'; x2.fillText('100 km', 14, cv.height - 18);
}
function aggiorna() { R = calcola(); disegna(); $('riassunto').innerHTML = riassuntoHTML(R); $('punto').innerHTML = dettaglioHTML(R, st.sel); $('gradino').textContent = GRADINI[st.g]; $('resaV').textContent = `${(st.resa * 100).toFixed(0)}%`; }
window.addEventListener('DOMContentLoaded', () => {
  $('seme').innerHTML = SEMI.map((d, i) => `<option value="${i}">seme ${d.seme} — ${d.nome.replace('cosmo 1/galassia 0/', '')}</option>`).join('');
  $('seme').onchange = (e) => { st.seme = +e.target.value; st.sel = null; aggiorna(); };
  $('g').oninput = (e) => { st.g = +e.target.value; aggiorna(); };
  $('resa').oninput = (e) => { st.resa = +e.target.value / 100; aggiorna(); };
  for (const b of document.querySelectorAll('[data-strato]')) b.onclick = () => { st.strato = b.dataset.strato; document.querySelectorAll('[data-strato]').forEach((x) => x.classList.toggle('su', x === b)); disegna(); };
  $('mappa').onclick = (e) => { const r = $('mappa').getBoundingClientRect(), G = R.D.G; st.sel = Math.floor(((e.clientY - r.top) / r.height) * G) * G + Math.floor(((e.clientX - r.left) / r.width) * G); disegna(); $('punto').innerHTML = dettaglioHTML(R, st.sel); };
  $('resa').value = Math.round(st.resa * 100); aggiorna();
});
