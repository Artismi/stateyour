// bagno_mw.js — LA DINAMICA VERA DELL'ACQUA LIQUIDA nelle celle del mezzo pieno (molecole_pdb/bagno_pieno.js), al posto
// dell'agitazione attorno alla casa (bagno_pieno.worker.js) per le molecole d'acqua delle celle vicine al punto guardato.
//   · le MOBILI sono le molecole d'acqua (H₂O) della fase liquida della cella: un sito mW sull'ossigeno;
//   · il CONTORNO sono le molecole d'acqua delle 26 celle vicine entro 2·rc dalla cella (ferme nella loro casa: esercitano
//     forze, non si muovono). Le celle non si parlano fra loro: lo stato di una cella dopo k passi è una funzione pura di
//     (luogo, cella, k), chiunque la chieda e in qualunque ordine;
//   · il RILASSAMENTO all'equilibrio a T (mw_reversibile.js): le molecole impacchettate non sono nella struttura
//     dell'acqua, e senza di esso la cella si scalderebbe a ~1700 K. Si fa nei primi passi, uno per fotogramma (si vede
//     l'acqua che si assesta), finché l'energia smette di scendere; poi la dinamica reversibile senza termostato;
//   · IL TEMPO (PROGETTO_DINAMICA.md, regime C): lo stato è una funzione pura del tempo fine del bagno τ (fs, da quando
//     ci si entra). Il tempo è diviso in FINESTRE di W fs; la finestra k parte dalle posizioni d'equilibrio della cella con
//     velocità di Maxwell–Boltzmann tratte da serie(indirizzo, «dinamica/cella i,j,k/finestra k»), si rilassa (passi
//     deterministici) e poi procede con la dinamica reversibile: lo stato a τ si raggiunge andando avanti o indietro di
//     passi esatti. W è un'impostazione di calcolo (quanto si può scorrere senza ricominciare), non cambia la fisica:
//     al confine fra due finestre le molecole tornano a una nuova configurazione d'equilibrio (un salto, dichiarato).
//   · gli IONI Na⁺ e Cl⁻ entrano nella dinamica con i parametri di DeMille e Molinero 2009 (mw_legge.js), nella cella e nel
//     contorno.
// LIMITI (dichiarati): le altre specie del liquido (bicarbonato, altri ioni, gas sciolti) non entrano nella dinamica (restano
// col moto di prima e l'acqua non le sente); l'orientamento delle molecole d'acqua resta quello di prima (mW è un sito solo,
// senza idrogeni); il bordo fra due celle è il contorno fermo dell'altra.
import { creaStato, avanti, indietro, nuovoRilassamento, passoRilassamento, posizioni, temperatura, DT } from './mw_reversibile.js';
import { RC_SW } from './mw_legge.js';
import { serie } from '../camera/eredita.js';

const RC = RC_SW;
const eAcqua = (c, b) => b.n === 3 && c.el[b.primo] === 'O' && c.el[b.primo + 1] === 'H' && c.el[b.primo + 2] === 'H';
// il tipo di mw_legge.js (0 acqua, 1 Na⁺, 2 Cl⁻) o −1 se il corpo non entra nella dinamica
const tipoDi = (c, b) => (eAcqua(c, b) ? 0 : b.n === 1 && c.el[b.primo] === 'NA' ? 1 : b.n === 1 && c.el[b.primo] === 'CL' ? 2 : -1);
const liquido = (M, b) => M.fasi[b.fase]?.stato === 'liquido';

export const IMPOSTAZIONI_MW = {
  finestraFs: 20000, // A MANO, dichiarato: 20 ps = 2000 passi per finestra (solo calcolo: quanto si scorre senza ricominciare)
  passiPerFotogramma: 6, // A MANO, dichiarato: al più tanti passi per cella per fotogramma; se il tempo corre di più, lo stato insegue
};

/** Prepara la dinamica di una cella per la finestra `finestra` del secondo `secondo` del mondo (0: il primo, i nomi di prima). cellaDi(i,j,k) dà la cella finita (bagno_pieno.js, cella).
 *  null se non c'è acqua liquida. */
export function preparaCellaMW(M, c, cellaDi, finestra = 0, secondo = 0) {
  const mobili = [], posM = [], tipi = [];
  c.corpi.forEach((b, q) => { const t = tipoDi(c, b); if (t >= 0 && liquido(M, b)) { mobili.push(q); tipi.push(t); posM.push(c.pos[3 * b.primo], c.pos[3 * b.primo + 1], c.pos[3 * b.primo + 2]); } });
  if (!tipi.some((t) => t === 0) || mobili.length < 2) return null;
  const L = M.L, lo = [c.i * L - 2 * RC, c.j * L - 2 * RC, c.k * L - 2 * RC], hi = [(c.i + 1) * L + 2 * RC, (c.j + 1) * L + 2 * RC, (c.k + 1) * L + 2 * RC], posF = [];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let d = -1; d <= 1; d++) { if (!a && !b && !d) continue;
    const V = cellaDi(c.i + a, c.j + b, c.k + d);
    for (const x of V.corpi) { const t = tipoDi(V, x); if (t < 0 || !liquido(M, x)) continue; const p = [V.pos[3 * x.primo], V.pos[3 * x.primo + 1], V.pos[3 * x.primo + 2]];
      if (p.every((v, e) => v > lo[e] && v < hi[e])) { posF.push(...p); tipi.push(t); } } }
  const n = mobili.length, mob = new Uint8Array(n + posF.length / 3); mob.fill(1, 0, n);
  const s = serie(M.indirizzo, `dinamica/cella ${c.ch}${secondo ? ` secondo ${secondo}` : ''}${finestra ? `/finestra ${finestra}` : ''}`); let q = 0; const r = () => Math.min(1 - 1e-12, Math.max(1e-12, s(q++)));
  const S = creaStato(Float64Array.from([...posM, ...posF]), 0, M.T, r, { mobili: mob, tipi: Uint8Array.from(tipi) });
  return { S, T: M.T, mobili, casa: Float64Array.from(posM), R: nuovoRilassamento(), passiRilassamento: null, passi: 0, finestra };
}

/** Un passo (10 fs) della cella: nel rilassamento col termostato, poi la dinamica reversibile. */
export function passoCellaMW(D) {
  if (D.R) { if (passoRilassamento(D.S, D.T, D.R)) { D.passiRilassamento = D.R.n; D.R = null; D.S.n = 0; } }
  else avanti(D.S);
  D.passi++;
  return spostamenti(D);
}
/** Lo spostamento di ogni molecola mobile dalla sua casa (Å), per corpo. */
export function spostamenti(D) {
  const X = D.S.X, u = D.S.u, sp = new Map(); // (le mobili sono le prime: solo le loro posizioni, come posizioni() le darebbe)
  D.mobili.forEach((q, m) => sp.set(q, [X[3 * m] * u - D.casa[3 * m], X[3 * m + 1] * u - D.casa[3 * m + 1], X[3 * m + 2] * u - D.casa[3 * m + 2]]));
  return sp;
}
/** Porta la cella verso il passo `obiettivo` della sua finestra, al più `massimo` passi: avanti, o indietro esattamente
 *  finché si è nella parte reversibile. Restituisce false se serve ricominciare la finestra (indietro nel rilassamento). */
export function portaA(D, obiettivo, massimo) {
  for (let k = 0; k < massimo && D.passi !== obiettivo; k++) {
    if (D.passi < obiettivo) passoCellaMW(D);
    else { if (D.R || D.passi <= D.passiRilassamento) return false; indietro(D.S); D.passi--; }
  }
  return true;
}
export const temperaturaCella = (D) => temperatura(D.S);
export const rilassata = (D) => !D.R;

/** GLI IDROGENI DALLA DINAMICA (mW è un sito solo): ogni molecola d'acqua mobile volge i suoi due O–H verso le due molecole
 *  d'acqua più vicine, i due legami a idrogeno che dona (nel liquido ogni molecola ne dona in media quasi due: la rete
 *  tetraedrica che mW riproduce, Molinero e Moore 2009). La geometria della molecola resta la sua (b, dal costruttore 3D):
 *  si ruota il riferimento (bisettrice, piano H–O–H) su quello delle due direzioni. Funzione pura delle posizioni, quindi
 *  del tempo. Restituisce, per corpo, la matrice 3×3 (per righe) da applicare a (b_atomo − b_O). */
export function orientamenti(D, corpi) {
  const S = D.S, P = posizioni(S), lista = S.liste, R = new Map();
  const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, croce = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const terna = (u, v) => { const e1 = norm([u[0] + v[0], u[1] + v[1], u[2] + v[2]]); let e2 = [u[0] - v[0], u[1] - v[1], u[2] - v[2]]; const p = e2[0] * e1[0] + e2[1] * e1[1] + e2[2] * e1[2]; e2 = norm([e2[0] - p * e1[0], e2[1] - p * e1[1], e2[2] - p * e1[2]]); return [e1, e2, croce(e1, e2)]; };
  D.mobili.forEach((q, m) => {
    if (S.tipo[m] !== 0 || !lista) return;
    let a = -1, b = -1, da = Infinity, db = Infinity;
    for (const j of lista[m]) { if (S.tipo[j] !== 0) continue; const d = (P[3 * j] - P[3 * m]) ** 2 + (P[3 * j + 1] - P[3 * m + 1]) ** 2 + (P[3 * j + 2] - P[3 * m + 2]) ** 2;
      if (d < da) { b = a; db = da; a = j; da = d; } else if (d < db) { b = j; db = d; } }
    if (b < 0) return;
    const c = corpi[q], o = [c.b[0], c.b[1], c.b[2]], h1 = [c.b[3] - o[0], c.b[4] - o[1], c.b[5] - o[2]], h2 = [c.b[6] - o[0], c.b[7] - o[1], c.b[8] - o[2]];
    const E = terna(h1, h2), F = terna([P[3 * a] - P[3 * m], P[3 * a + 1] - P[3 * m + 1], P[3 * a + 2] - P[3 * m + 2]], [P[3 * b] - P[3 * m], P[3 * b + 1] - P[3 * m + 1], P[3 * b + 2] - P[3 * m + 2]]);
    // R = Σ_k F_k ⊗ E_k (porta E_k su F_k)
    const M = [0, 0, 0, 0, 0, 0, 0, 0, 0]; for (let k = 0; k < 3; k++) for (let r = 0; r < 3; r++) for (let s = 0; s < 3; s++) M[3 * r + s] += F[k][r] * E[k][s];
    R.set(q, M);
  });
  return R;
}
