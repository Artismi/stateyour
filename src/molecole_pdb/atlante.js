// atlante.js — L'ATLANTE MOLECOLARE: molecole vere del Protein Data Bank dentro stateyour.
//
// TUTTE LE MOLECOLE: qualunque grafo (SMILES) diventa 3D (costruttore.js); le specie che la chimica di questo universo forma
// nel punto guardato si aprono con un clic (universo.js); le molecole conosciute da PubChem, dal PDB e dal suo dizionario dei
// ligandi, i cristalli dalla COD, le proteine previste dall'AlphaFold DB, da ESMFold o da un motore locale (fonti.js); catene da
// una sequenza (sequenza.js). Lo schermo dice sempre da dove viene ciò che si guarda.
// ATTENZIONE, DETTO ANCHE SULLO SCHERMO: le molecole del PDB (wwPDB, dati CC0) sono misure di laboratorio
// sulla Terra; NON sono nate dalla chimica dell'universo simulato. Il moto è quello dei modi normali di una rete elastica
// (anm.js): moti dalla struttura, non una simulazione completa.
//
// Si apre sopra la scena (dentro .tele, così la ghiera del visore e la rotella vera arrivano a questa tela), alla scala dei
// nanometri, con la barra di scala. Trascina = ruota, Maiusc+trascina = sposta, rotella = avvicina/allontana, Esc = chiudi.
// Uso: import { apriAtlante } from './atlante.js'; apriAtlante('1HHO')   (o window.__atlante.apri('1HHO'))
import { leggiStruttura, nodiRete } from './pdb.js';
import { creaResa } from './resa.js';
import { carica as daFonte, interpreta, CHIAVE_MOTORE, motoreLocale } from './fonti.js';

export const ESEMPI = [
  { codice: '1CRN', file: '1crn.cif', nome: 'crambina', nota: 'una piccola proteina di semi (46 residui)', doi: '10.2210/pdb1CRN/pdb' },
  { codice: '1HHO', file: '1hho.cif', nome: 'emoglobina', nota: 'ossiemoglobina umana, un dimero αβ con due eme', doi: '10.2210/pdb1HHO/pdb' },
  { codice: '1BNA', file: '1bna.pdb', nome: 'DNA', nota: 'il dodecamero di Dickerson, B-DNA', doi: '10.2210/pdb1BNA/pdb' },
  { codice: '1BL8', file: '1bl8.pdb', nome: 'canale KcsA', nota: 'il canale del potassio, quattro catene nella membrana', doi: '10.2210/pdb1BL8/pdb' },
];
// molecole piccole d'esempio, dal grafo (costruttore.js)
export const PICCOLE = [
  { nome: 'acqua', smiles: 'O' }, { nome: 'glicina', smiles: 'NCC(=O)O' }, { nome: 'benzene', smiles: 'c1ccccc1' },
  { nome: 'ATP', smiles: 'Nc1ncnc2c1ncn2[C@@H]1O[C@H](COP(=O)(O)OP(=O)(O)OP(=O)(O)O)[C@@H](O)[C@H]1O' },
  { nome: 'colesterolo', smiles: 'C[C@H](CCCC(C)C)[C@H]1CC[C@@H]2[C@@]1(CC[C@H]3[C@H]2CC=C4[C@@]3(CC[C@@H](C4)O)C)C' },
];
const AVVISI = {
  pdb: '<b>Dal Protein Data Bank</b> (wwPDB, dati CC0): misure di laboratorio di molecole terrestri, <b>non nate dalla chimica dell\'universo simulato</b>.',
  universo: '<b>Nata dalle regole di questo universo</b> (molecole_reazioni.js, reazioni.js): una specie della rete nel punto guardato. Il 3D è dal grafo (geometria di distanza + MMFF94s).',
  smiles: '<b>Dal grafo</b>: geometria di distanza e campo di forze MMFF94s (openchemlib, BSD-3). Una molecola possibile; se questo universo la forma dipende dalle sue regole e dal luogo.',
  pubchem: '<b>Da PubChem</b> (NCBI, dati pubblici): una molecola conosciuta sulla Terra, non nata dalla chimica dell\'universo simulato.',
  ccd: '<b>Dal dizionario dei ligandi del PDB</b> (Chemical Component Dictionary, CC0): coordinate ideali.',
  cod: '<b>Dalla Crystallography Open Database</b> (CC0): un cristallo misurato, ripetuto dalla sua cella.',
  alphafold: '<b>Prevista da un modello addestrato</b> (AlphaFold DB, EMBL-EBI, CC-BY 4.0): non una misura, non un calcolo fisico.',
  esm: '<b>Prevista da un modello addestrato</b> (ESMFold, Meta AI): non una misura, non un calcolo fisico.',
  locale: '<b>Prevista da un modello addestrato</b> (il motore locale): non una misura, non un calcolo fisico.',
  proteina: '<b>Costruita dalla sequenza</b>: la geometria dei residui con l\'elica o l\'estesa scelta. <b>Non è il ripiegamento vero</b>: quello di una proteina qualunque non si calcola qui (servono modelli addestrati come AlphaFold o ESMFold).',
  dna: '<b>Costruito dalla sequenza</b>: la doppia elica B di Arnott (10 coppie per giro, 3,38 Å per passo).',
};

const CSS = `
.atlante { position: absolute; inset: 0; z-index: 6; background: #f4f1ea; color: #1c1b18; font: 12px/1.4 ui-monospace, Menlo, monospace; }
.atlante canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; touch-action: none; cursor: grab; }
.atlante .pannello { position: absolute; left: 12px; top: 12px; width: 360px; max-height: calc(100% - 60px); overflow: auto; background: rgba(255,255,255,.92); border: 1px solid #d8d3c6; border-radius: 6px; padding: 10px 12px; }
.atlante h3 { margin: 0 0 6px; font-size: 14px; letter-spacing: .02em; }
.atlante .riga { display: flex; gap: 4px; flex-wrap: wrap; margin: 6px 0; align-items: center; }
.atlante .lista { max-height: 180px; overflow: auto; border-top: 1px solid #e4dfd3; margin-top: 6px; padding-top: 4px; }
.atlante .lista button { margin: 1px; padding: 1px 5px; font-size: 11px; }
.atlante select { font: inherit; }
.atlante input[type=text] { width: 230px; padding: 3px 5px; border: 1px solid #b9b3a6; border-radius: 3px; font: inherit; }
.atlante button { font: inherit; border: 1px solid #d8d3c6; background: #fff; padding: 3px 8px; border-radius: 4px; cursor: pointer; }
.atlante button:hover, .atlante button.on { border-color: #1c1b18; }
.atlante .avviso { color: #6b665c; margin: 6px 0 0; font-size: 11px; }
.atlante .avviso b { color: #1c1b18; font-weight: 600; }
.atlante .info { margin-top: 6px; overflow-wrap: anywhere; } .atlante .errore { color: #b8412b; }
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
      <div class="riga"><input type="text" spellcheck="false" placeholder="nome, SMILES, 1HHO, ccd:ATP, cod:…, P69905, seq:…, dna:…" title="un nome (inglese, da PubChem) · uno SMILES · cid:2244 · un codice PDB · ccd:ATP (ligando del PDB) · cod:9008564 (cristallo) · un codice UniProt (AlphaFold DB) · seq:MKT… o estesa:MKT… (proteina dalla sequenza) · dna:ACGT… · esm:MKT… (ESMFold) · locale:MKT… (motore locale)"><button data-a="vai">apri</button></div>
      <div class="riga">${ESEMPI.map((e) => `<button data-codice="${e.codice}" title="${e.nota} — PDB ${e.codice}, doi:${e.doi}">${e.codice} ${e.nome}</button>`).join('')}</div>
      <div class="riga">${PICCOLE.map((e) => `<button data-smiles="${e.smiles}" title="${e.smiles}">${e.nome}</button>`).join('')}</div>
      <div class="riga"><button data-a="universo" title="le specie che le regole di questo universo formano nel punto guardato">specie dell'universo, qui</button>
        <label title="per le proteine da sequenza">forma <select data-a="forma"><option value="elica">elica α</option><option value="estesa">estesa β</option></select></label>
        <button data-a="motore" title="l'indirizzo di un motore di previsione locale (Boltz, ColabFold/OpenFold)">motore locale…</button></div>
      <div class="lista" hidden></div>
      <div class="riga"><button data-a="colori" title="per catena, per struttura secondaria (elica, foglietto) o per elemento">colori: catene</button><button data-a="moto" class="on" title="i modi normali della rete elastica">moti: sì</button>
        <label title="l'ampiezza del moto, in Å">ampiezza <input type="range" min="0" max="4" step="0.1" value="1.5" data-a="amp" style="width:70px;vertical-align:middle"></label></div>
      <div class="info"></div>
      <p class="avviso fonte">${AVVISI.pdb}</p>
      <p class="avviso">Tutte le molecole stanno <b>in potenza</b> nelle regole della chimica di questo universo: la rete ne genera di nuove a ogni generazione, e ognuna si apre qui.</p>
      <p class="avviso moti">Moto: <b>moti dalla struttura, non una simulazione completa</b> (modi normali di una rete elastica, ANM).</p>
    </div>
    <button class="chiudi" title="chiudi (Esc)">chiudi ✕</button>
    <div class="scala"><i></i><span></span></div>`;
  genitore.appendChild(el);
  const tela = el.querySelector('canvas'), info = el.querySelector('.info'), campo = el.querySelector('input[type=text]'), avviso = el.querySelector('.avviso.fonte'), lista = el.querySelector('.lista'), bColori = el.querySelector('[data-a="colori"]');
  const resa = creaResa(tela);
  const cam = { R: [1, 0, 0, 0, 1, 0, 0, 0, 1], dist: 80, centro: [0, 0, 0], fov: 30 * Math.PI / 180 };
  const st = { forma: 'elica', s: null, base: null, P: null, nodo: null, modi: null, colori: 'catene', moto: true, amp: 1.5, t0: performance.now(), vivo: false, sporco: true, filo: null, giro: 0 };

  // ---------- la struttura: un esempio del repository, o da una delle fonti (fonti.js, con la memoria su disco del deposito)
  async function daQualunque(testo) {
    const e = ESEMPI.find((x) => x.codice === String(testo).trim().toUpperCase());
    if (e) { const t = await (await fetch(new URL(`./esempi/${e.file}`, import.meta.url))).text(); return { tipo: 'pdb', s: leggiStruttura(t), fonte: `RCSB PDB ${e.codice} · ${e.nome}, doi:${e.doi}` }; }
    return daFonte(testo, { forma: st.forma });
  }
  async function carica(testo) {
    testo = String(testo || '').trim(); campo.value = testo; const q = interpreta(testo);
    info.textContent = `${testo.slice(0, 60)}: si apre…`; const giro = ++st.giro;
    try {
      const { s, fonte, tipo } = await daQualunque(testo); if (giro !== st.giro) return;
      const colori = s.piccola || s.cristallo ? 'elementi' : st.colori === 'elementi' ? 'catene' : st.colori;
      const r = resa.carica(s, { colori }); st.coloriQui = colori; bColori.textContent = `colori: ${colori}`;
      st.s = s; st.base = new Float32Array(3 * r.atomi); resa.stato.scelti.forEach((a, i) => { st.base[3 * i] = s.x[a]; st.base[3 * i + 1] = s.y[a]; st.base[3 * i + 2] = s.z[a]; });
      st.P = new Float32Array(st.base); st.modi = null; st.tipo = tipo;
      cam.centro = r.centro.slice(); cam.dist = r.raggio / Math.tan(cam.fov / 2) * 1.15;
      { const pan = el.querySelector('.pannello'), dx = tela.clientWidth > 900 ? (pan.offsetWidth + 24) / 2 : 0, k = 2 * cam.dist * Math.tan(cam.fov / 2) / Math.max(1, tela.clientHeight); for (let i = 0; i < 3; i++) cam.centro[i] -= k * dx * cam.R[i]; } // (la molecola a destra del pannello)
      el.querySelector('.avviso.moti').hidden = !!(s.piccola || s.cristallo);
      avviso.innerHTML = AVVISI[tipo] || AVVISI.smiles;
      const residui = new Set(resa.stato.scelti.map((a) => `${s.catene[a]}${s.seq[a]}`)).size;
      const quanto = s.piccola ? `${r.atomi} atomi, ${s.legami.length / 2} legami` : s.cristallo ? `${r.atomi} atomi` : `${r.atomi.toLocaleString('it')} atomi (acqua tolta), ${residui} residui, catene ${r.catene.join(' ')}`;
      const nome = PICCOLE.find((p) => p.smiles === testo)?.nome;
      info.innerHTML = `<b>${esc(nome || s.codice || (q.tipo === 'pdb' ? q.valore : ''))}</b> ${esc(s.titolo || '').slice(0, 120)}<br>${quanto} · <span class="anm">${s.piccola || s.cristallo ? 'moti: solo per le catene' : 'modi: in calcolo…'}</span><br><span style="color:#6b665c">fonte: ${esc(fonte)}</span>`;
      st.sporco = true; if (!s.piccola && !s.cristallo) modi(s, giro);
    } catch (err) { if (giro === st.giro) info.innerHTML = `<span class="errore">${esc(testo.slice(0, 60))}: ${esc(err.message || err)}${navigator.onLine === false ? ' (non c\'è la rete: si apre ciò che è già nella memoria, e gli esempi)' : ''}</span>`; }
  }
  // le specie della rete chimica nel punto guardato (universo.js): un bottone per ciascuna
  async function specie() {
    lista.hidden = false; lista.textContent = 'la rete si calcola…';
    try { const { specieQui } = await import('./universo.js'), q = specieQui();
      lista.innerHTML = `<div class="avviso">${esc(q.dove)}: ${q.tutte} specie dalle regole, ${q.reazioni} reazioni. Le molecole stanno tutte <b>in potenza</b> nelle regole: a ogni generazione la rete ne forma di nuove. Clic per aprirne una.</div>` +
        q.specie.map((x) => `<button data-universo="${esc(x.chiave)}" title="${esc(x.chiave)}${x.abbondanza != null ? ` · ${x.abbondanza.toPrecision(2)} molecole in media` : ''}">${esc(x.formula)}</button>`).join('');
    } catch (e) { lista.innerHTML = `<span class="errore">la rete non si calcola: ${esc(e.message || e)}</span>`; }
  }
  // ---------- i modi ANM nel filo; ogni atomo segue il nodo del suo residuo
  function modi(s, giro) {
    const r = nodiRete(s); if (r.nNodi < 3) { const span = info.querySelector('.anm'); if (span) span.textContent = 'moti: solo per le catene'; return; }
    st.nodo = Int32Array.from(resa.stato.scelti, (a) => r.nodoDi[a]);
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
    if (b.dataset.smiles) { carica(b.dataset.smiles); return; }
    if (b.dataset.universo) { carica(`universo:${b.dataset.universo}`); return; }
    if (b.dataset.a === 'universo') { if (lista.hidden) specie(); else lista.hidden = true; return; }
    if (b.dataset.a === 'motore') { const u = prompt('Indirizzo del motore locale di previsione (Boltz, ColabFold/OpenFold), che riceve { sequence } e risponde PDB o mmCIF. Vuoto per toglierlo.', motoreLocale() || 'http://localhost:8765/prevedi'); if (u !== null) { try { if (u.trim()) localStorage.setItem(CHIAVE_MOTORE, u.trim()); else localStorage.removeItem(CHIAVE_MOTORE); } catch { /* niente */ } } return; }
    if (b.dataset.a === 'vai') carica(campo.value);
    if (b.dataset.a === 'colori') { const giro = ['catene', 'struttura', 'elementi'], c = giro[(giro.indexOf(st.coloriQui || st.colori) + 1) % 3]; if (c !== 'elementi') st.colori = c; st.coloriQui = c; b.textContent = `colori: ${c}`; if (st.s) resa.colora(c); st.sporco = true; }
    if (b.dataset.a === 'moto') { st.moto = !st.moto; b.classList.toggle('on', st.moto); b.textContent = `moti: ${st.moto ? 'sì' : 'no'}`; if (!st.moto && st.base) { resa.posizioni(st.base); st.sporco = true; } }
  });
  el.addEventListener('input', (e) => { if (e.target.dataset.a === 'amp') st.amp = +e.target.value; });
  el.addEventListener('change', (e) => { if (e.target.dataset.a === 'forma') { st.forma = e.target.value; if (/^(seq|proteina):/i.test(campo.value) || st.tipo === 'proteina') carica(campo.value); } });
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
