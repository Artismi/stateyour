// atlante.js — L'ATLANTE MOLECOLARE: molecole vere del Protein Data Bank dentro stateyour.
//
// ATTENZIONE, DETTO ANCHE SULLO SCHERMO: queste molecole vengono dal PDB (wwPDB, dati CC0), cioè da misure di laboratorio
// sulla Terra; NON sono nate dalla chimica dell'universo simulato. Il moto è quello dei modi normali di una rete elastica
// (anm.js): moti dalla struttura, non una simulazione completa.
//
// Si apre sopra la scena (dentro .tele, così la ghiera del visore e la rotella vera arrivano a questa tela), alla scala dei
// nanometri, con la barra di scala. Trascina = ruota, Maiusc+trascina = sposta, rotella = avvicina/allontana, Esc = chiudi.
// Uso: import { apriAtlante } from './atlante.js'; apriAtlante('1HHO')   (o window.__atlante.apri('1HHO'))
import { leggiStruttura, nodiRete } from './pdb.js';
import { creaResa } from './resa.js';
import { ricorda } from '../camera/deposito.js';

export const ESEMPI = [
  { codice: '1CRN', file: '1crn.cif', nome: 'crambina', nota: 'una piccola proteina di semi (46 residui)', doi: '10.2210/pdb1CRN/pdb' },
  { codice: '1HHO', file: '1hho.cif', nome: 'emoglobina', nota: 'ossiemoglobina umana, un dimero αβ con due eme', doi: '10.2210/pdb1HHO/pdb' },
  { codice: '1BNA', file: '1bna.pdb', nome: 'DNA', nota: 'il dodecamero di Dickerson, B-DNA', doi: '10.2210/pdb1BNA/pdb' },
  { codice: '1BL8', file: '1bl8.pdb', nome: 'canale KcsA', nota: 'il canale del potassio, quattro catene nella membrana', doi: '10.2210/pdb1BL8/pdb' },
];

const CSS = `
.atlante { position: absolute; inset: 0; z-index: 6; background: #f4f1ea; color: #1c1b18; font: 12px/1.4 ui-monospace, Menlo, monospace; }
.atlante canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; touch-action: none; cursor: grab; }
.atlante .pannello { position: absolute; left: 12px; top: 12px; width: 330px; background: rgba(255,255,255,.92); border: 1px solid #d8d3c6; border-radius: 6px; padding: 10px 12px; }
.atlante h3 { margin: 0 0 6px; font-size: 14px; letter-spacing: .02em; }
.atlante .riga { display: flex; gap: 4px; flex-wrap: wrap; margin: 6px 0; align-items: center; }
.atlante input[type=text] { width: 70px; text-transform: uppercase; padding: 3px 5px; border: 1px solid #b9b3a6; border-radius: 3px; font: inherit; }
.atlante button { font: inherit; border: 1px solid #d8d3c6; background: #fff; padding: 3px 8px; border-radius: 4px; cursor: pointer; }
.atlante button:hover, .atlante button.on { border-color: #1c1b18; }
.atlante .avviso { color: #6b665c; margin: 6px 0 0; font-size: 11px; }
.atlante .avviso b { color: #1c1b18; font-weight: 600; }
.atlante .info { margin-top: 6px; } .atlante .errore { color: #b8412b; }
.atlante .chiudi { position: absolute; right: 12px; top: 12px; }
.atlante .scala { position: absolute; left: 14px; bottom: 12px; display: flex; gap: 8px; align-items: center; pointer-events: none; }
.atlante .scala i { display: block; height: 6px; border: 1.5px solid #1c1b18; border-top: none; }
`;

let unico = null;
export function apriAtlante(codice = '1HHO', { dentro = null } = {}) {
  if (!unico) unico = crea(dentro || document.querySelector('.tele') || document.body);
  unico.mostra(true); unico.carica(codice); return unico;
}
export function chiudiAtlante() { unico?.mostra(false); }

function crea(genitore) {
  if (!document.getElementById('atlante-css')) { const s = document.createElement('style'); s.id = 'atlante-css'; s.textContent = CSS; document.head.appendChild(s); }
  const el = document.createElement('div'); el.className = 'atlante'; el.hidden = true;
  el.innerHTML = `<canvas></canvas>
    <div class="pannello">
      <h3>Atlante molecolare</h3>
      <div class="riga"><input type="text" maxlength="4" spellcheck="false" placeholder="1HHO" title="un codice PDB di 4 caratteri"><button data-a="vai">carica</button></div>
      <div class="riga">${ESEMPI.map((e) => `<button data-codice="${e.codice}" title="${e.nota} — PDB ${e.codice}, doi:${e.doi}">${e.codice} ${e.nome}</button>`).join('')}</div>
      <div class="riga"><button data-a="colori" title="per catena o per struttura secondaria (elica, foglietto)">colori: catene</button><button data-a="moto" class="on" title="i modi normali della rete elastica">moti: sì</button>
        <label title="l'ampiezza del moto, in Å">ampiezza <input type="range" min="0" max="4" step="0.1" value="1.5" data-a="amp" style="width:70px;vertical-align:middle"></label></div>
      <div class="info"></div>
      <p class="avviso"><b>Dal Protein Data Bank</b> (wwPDB, dati CC0): misure di laboratorio di molecole terrestri, <b>non nate dalla chimica dell'universo simulato</b>.</p>
      <p class="avviso moti">Moto: <b>moti dalla struttura, non una simulazione completa</b> (modi normali di una rete elastica, ANM).</p>
    </div>
    <button class="chiudi" title="chiudi (Esc)">chiudi ✕</button>
    <div class="scala"><i></i><span></span></div>`;
  genitore.appendChild(el);
  const tela = el.querySelector('canvas'), info = el.querySelector('.info'), campo = el.querySelector('input[type=text]');
  const resa = creaResa(tela);
  const cam = { R: [1, 0, 0, 0, 1, 0, 0, 0, 1], dist: 80, centro: [0, 0, 0], fov: 30 * Math.PI / 180 };
  const st = { s: null, base: null, P: null, nodo: null, modi: null, colori: 'catene', moto: true, amp: 1.5, t0: performance.now(), vivo: false, sporco: true, filo: null, giro: 0 };

  // ---------- la struttura: un esempio del repository, o da RCSB (con la memoria su disco del deposito)
  async function testoDi(codice) {
    const e = ESEMPI.find((x) => x.codice === codice);
    if (e) return (await fetch(new URL(`./esempi/${e.file}`, import.meta.url))).text();
    return ricorda('pdb-rcsb', codice, async () => {
      const r = await fetch(`https://files.rcsb.org/download/${codice}.cif`); if (!r.ok) throw new Error(`RCSB risponde ${r.status}`); return r.text();
    });
  }
  async function carica(codice) {
    codice = String(codice || '').trim().toUpperCase(); campo.value = codice;
    if (!/^[0-9][A-Z0-9]{3}$/.test(codice)) { info.innerHTML = '<span class="errore">Un codice PDB ha 4 caratteri e comincia con una cifra (per esempio 1HHO).</span>'; return; }
    info.textContent = `${codice}: si carica…`; const giro = ++st.giro;
    try {
      const testo = await testoDi(codice); if (giro !== st.giro) return;
      const s = leggiStruttura(testo), r = resa.carica(s, { colori: st.colori });
      st.s = s; st.base = new Float32Array(3 * r.atomi); resa.stato.scelti.forEach((a, i) => { st.base[3 * i] = s.x[a]; st.base[3 * i + 1] = s.y[a]; st.base[3 * i + 2] = s.z[a]; });
      st.P = new Float32Array(st.base); st.modi = null;
      cam.centro = r.centro; cam.dist = r.raggio / Math.tan(cam.fov / 2) * 1.15;
      const residui = new Set(resa.stato.scelti.map((a) => `${s.catene[a]}${s.seq[a]}`)).size, e = ESEMPI.find((x) => x.codice === codice);
      info.innerHTML = `<b>${codice}</b>${e ? ` · ${e.nome}` : ''} — ${esc(s.titolo || '').slice(0, 120)}<br>${r.atomi.toLocaleString('it')} atomi (acqua tolta), ${residui} residui, catene ${r.catene.join(' ')} · <span class="anm">modi: in calcolo…</span><br><span style="color:#6b665c">fonte: RCSB PDB ${codice}, doi:10.2210/pdb${codice}/pdb</span>`;
      st.sporco = true; modi(s, giro);
    } catch (err) { if (giro === st.giro) info.innerHTML = `<span class="errore">${codice}: ${esc(err.message || err)}${navigator.onLine === false ? ' (non c\'è la rete: ci sono gli esempi)' : ''}</span>`; }
  }
  // ---------- i modi ANM nel filo; ogni atomo segue il nodo del suo residuo
  function modi(s, giro) {
    const r = nodiRete(s); st.nodo = Int32Array.from(resa.stato.scelti, (a) => r.nodoDi[a]);
    st.filo?.terminate(); const filo = st.filo = new Worker(new URL('./anm.worker.js', import.meta.url), { type: 'module' });
    filo.onmessage = (ev) => {
      filo.terminate(); if (giro !== st.giro) return; const span = info.querySelector('.anm');
      if (ev.data.errore) { if (span) span.textContent = `modi: ${ev.data.errore}`; return; }
      st.modi = { ...ev.data, nNodi: r.nNodi }; st.t0 = performance.now();
      if (span) span.textContent = `${ev.data.lambda.length} modi ANM su ${r.nNodi} nodi${r.passo > 1 ? ` (uno ogni ${r.passo} residui)` : ''}, ${(ev.data.ms / 1000).toFixed(1)} s`;
    };
    filo.postMessage({ posizioni: r.posizioni, rc: 15 * Math.cbrt(r.passo), quanti: 10 });
  }
  // le posizioni a un istante: Σ_k A_k sin(ω_k t + φ_k) v_k, con A_k ∝ 1/√λ_k (equipartizione) e ω_k ∝ √λ_k
  function muovi(t) {
    const M = st.modi; if (!M || !st.moto) return false;
    const N = M.nNodi, D = new Float32Array(3 * N), l0 = M.lambda[0];
    for (let k = 0; k < M.lambda.length; k++) {
      const r = Math.sqrt(M.lambda[k] / l0), c = st.amp * Math.sqrt(N) / r * Math.sin(2 * Math.PI * t / 3.2 * r + k * 1.7) / Math.sqrt(M.lambda.length);
      for (let j = 0; j < 3 * N; j++) D[j] += c * M.modi[k * M.n + j];
    }
    const P = st.P, B = st.base, nodo = st.nodo;
    for (let i = 0; i < nodo.length; i++) { const j = nodo[i]; if (j < 0) continue; P[3 * i] = B[3 * i] + D[3 * j]; P[3 * i + 1] = B[3 * i + 1] + D[3 * j + 1]; P[3 * i + 2] = B[3 * i + 2] + D[3 * j + 2]; }
    resa.posizioni(P); return true;
  }
  // ---------- la barra di scala in nanometri
  const scala = el.querySelector('.scala');
  function barra() {
    const aPx = 2 * cam.dist * Math.tan(cam.fov / 2) / Math.max(1, tela.clientHeight) / 10; // nm per pixel CSS
    const voluto = 120 * aPx, e = Math.floor(Math.log10(voluto)), m = [1, 2, 5, 10].find((v) => v * 10 ** e >= voluto * 0.6) * 10 ** e;
    scala.querySelector('i').style.width = `${m / aPx}px`;
    scala.querySelector('span').textContent = m >= 1 ? `${+m.toPrecision(3)} nm` : `${+(m * 10).toPrecision(3)} Å`;
  }
  function fotogramma() {
    if (!st.vivo) return; requestAnimationFrame(fotogramma);
    const mosso = muovi((performance.now() - st.t0) / 1000);
    if (st.s && (mosso || st.sporco)) { resa.disegna(cam); barra(); st.sporco = false; }
  }
  // ---------- i comandi: trascina, rotella, i bottoni
  let presa = null;
  tela.addEventListener('pointerdown', (e) => { presa = { x: e.clientX, y: e.clientY, sposta: e.shiftKey || e.button === 2 }; tela.setPointerCapture(e.pointerId); tela.style.cursor = 'grabbing'; });
  tela.addEventListener('pointerup', () => { presa = null; tela.style.cursor = ''; });
  tela.addEventListener('contextmenu', (e) => e.preventDefault());
  tela.addEventListener('pointermove', (e) => {
    if (!presa) return; const dx = e.clientX - presa.x, dy = e.clientY - presa.y; presa.x = e.clientX; presa.y = e.clientY;
    if (presa.sposta) { const k = 2 * cam.dist * Math.tan(cam.fov / 2) / tela.clientHeight, R = cam.R; for (let i = 0; i < 3; i++) cam.centro[i] -= k * (dx * R[i] - dy * R[3 + i]); }
    else { const a = Math.hypot(dx, dy) * 0.008; if (a > 0) cam.R = mul(rot(dy / Math.hypot(dx, dy), dx / Math.hypot(dx, dy), a), cam.R); }
    st.sporco = true;
  });
  tela.addEventListener('wheel', (e) => { e.preventDefault(); e.stopPropagation(); const r = resa.stato.raggio; cam.dist = Math.min(r * 12, Math.max(3, cam.dist * Math.exp(e.deltaY * (e.deltaMode ? 0.05 : 0.0015)))); st.sporco = true; }, { passive: false });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('chiudi')) { mostra(false); return; }
    if (b.dataset.codice) { carica(b.dataset.codice); return; }
    if (b.dataset.a === 'vai') carica(campo.value);
    if (b.dataset.a === 'colori') { st.colori = st.colori === 'catene' ? 'struttura' : 'catene'; b.textContent = `colori: ${st.colori}`; if (st.s) resa.colora(st.colori); st.sporco = true; }
    if (b.dataset.a === 'moto') { st.moto = !st.moto; b.classList.toggle('on', st.moto); b.textContent = `moti: ${st.moto ? 'sì' : 'no'}`; if (!st.moto && st.base) { resa.posizioni(st.base); st.sporco = true; } }
  });
  el.addEventListener('input', (e) => { if (e.target.dataset.a === 'amp') st.amp = +e.target.value; });
  campo.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') carica(campo.value); });
  const tasti = (e) => { if (!el.hidden && e.key === 'Escape') { e.stopPropagation(); mostra(false); } };
  window.addEventListener('keydown', tasti, true);
  window.addEventListener('resize', () => { st.sporco = true; });
  function mostra(si) { el.hidden = !si; if (si && !st.vivo) { st.vivo = true; st.sporco = true; requestAnimationFrame(fotogramma); } if (!si) st.vivo = false; }
  return { mostra, carica, resa, cam, stato: st, elemento: el };
}

// una rotazione di angolo a attorno all'asse (ax, ay, 0) dello schermo, e il prodotto di due 3×3 (per righe)
function rot(ax, ay, a) {
  const c = Math.cos(a), s = Math.sin(a), t = 1 - c;
  return [t * ax * ax + c, t * ax * ay, s * ay, t * ax * ay, t * ay * ay + c, -s * ax, -s * ay, s * ax, c];
}
function mul(A, B) { const C = new Array(9).fill(0); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) C[3 * i + j] += A[3 * i + k] * B[3 * k + j]; return C; }
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

if (typeof window !== 'undefined') window.__atlante = { apri: apriAtlante, chiudi: chiudiAtlante };
