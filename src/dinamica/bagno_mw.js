// bagno_mw.js — LA DINAMICA VERA DELL'ACQUA LIQUIDA nelle celle del mezzo pieno (molecole_pdb/bagno_pieno.js), al posto
// dell'agitazione attorno alla casa (bagno_pieno.worker.js) per le molecole d'acqua delle celle vicine al punto guardato.
//   · le MOBILI sono le molecole d'acqua (H₂O) della fase liquida della cella: un sito mW sull'ossigeno;
//   · il CONTORNO sono le molecole d'acqua delle 26 celle vicine entro 2·rc dalla cella (ferme nella loro casa: esercitano
//     forze, non si muovono). Le celle non si parlano fra loro: lo stato di una cella dopo k passi è una funzione pura di
//     (luogo, cella, k), chiunque la chieda e in qualunque ordine;
//   · il RILASSAMENTO all'equilibrio a T (mw_reversibile.js): le molecole impacchettate non sono nella struttura
//     dell'acqua, e senza di esso la cella si scalderebbe a ~1700 K. Si fa nei primi passi, uno per fotogramma (si vede
//     l'acqua che si assesta), finché l'energia smette di scendere; poi la dinamica reversibile senza termostato;
//   · le velocità iniziali sono di Maxwell–Boltzmann alla T del luogo, da serie(indirizzo, «dinamica/cella i,j,k»).
//   · gli IONI Na⁺ e Cl⁻ entrano nella dinamica con i parametri di DeMille e Molinero 2009 (mw_legge.js), nella cella e nel
//     contorno.
// LIMITI (dichiarati): le altre specie del liquido (bicarbonato, altri ioni, gas sciolti) non entrano nella dinamica (restano
// col moto di prima e l'acqua non le sente); l'orientamento delle molecole d'acqua resta quello di prima (mW è un sito solo,
// senza idrogeni); il bordo fra due celle è il contorno fermo dell'altra.
import { creaStato, avanti, nuovoRilassamento, passoRilassamento, posizioni, temperatura } from './mw_reversibile.js';
import { RC_SW } from './mw_legge.js';
import { serie } from '../camera/eredita.js';

const RC = RC_SW;
const eAcqua = (c, b) => b.n === 3 && c.el[b.primo] === 'O' && c.el[b.primo + 1] === 'H' && c.el[b.primo + 2] === 'H';
// il tipo di mw_legge.js (0 acqua, 1 Na⁺, 2 Cl⁻) o −1 se il corpo non entra nella dinamica
const tipoDi = (c, b) => (eAcqua(c, b) ? 0 : b.n === 1 && c.el[b.primo] === 'NA' ? 1 : b.n === 1 && c.el[b.primo] === 'CL' ? 2 : -1);
const liquido = (M, b) => M.fasi[b.fase]?.stato === 'liquido';

/** Prepara la dinamica di una cella. cellaDi(i,j,k) dà la cella finita (bagno_pieno.js, cella). null se non c'è acqua liquida. */
export function preparaCellaMW(M, c, cellaDi) {
  const mobili = [], posM = [], tipi = [];
  c.corpi.forEach((b, q) => { const t = tipoDi(c, b); if (t >= 0 && liquido(M, b)) { mobili.push(q); tipi.push(t); posM.push(c.pos[3 * b.primo], c.pos[3 * b.primo + 1], c.pos[3 * b.primo + 2]); } });
  if (!tipi.some((t) => t === 0) || mobili.length < 2) return null;
  const L = M.L, lo = [c.i * L - 2 * RC, c.j * L - 2 * RC, c.k * L - 2 * RC], hi = [(c.i + 1) * L + 2 * RC, (c.j + 1) * L + 2 * RC, (c.k + 1) * L + 2 * RC], posF = [];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let d = -1; d <= 1; d++) { if (!a && !b && !d) continue;
    const V = cellaDi(c.i + a, c.j + b, c.k + d);
    for (const x of V.corpi) { const t = tipoDi(V, x); if (t < 0 || !liquido(M, x)) continue; const p = [V.pos[3 * x.primo], V.pos[3 * x.primo + 1], V.pos[3 * x.primo + 2]];
      if (p.every((v, e) => v > lo[e] && v < hi[e])) { posF.push(...p); tipi.push(t); } } }
  const n = mobili.length, mob = new Uint8Array(n + posF.length / 3); mob.fill(1, 0, n);
  const s = serie(M.indirizzo, `dinamica/cella ${c.ch}`); let q = 0; const r = () => Math.min(1 - 1e-12, Math.max(1e-12, s(q++)));
  const S = creaStato(Float64Array.from([...posM, ...posF]), 0, M.T, r, { mobili: mob, tipi: Uint8Array.from(tipi) });
  return { S, T: M.T, mobili, casa: Float64Array.from(posM), R: nuovoRilassamento(), passiRilassamento: null };
}

/** Un passo (10 fs) della cella; restituisce lo spostamento di ogni molecola mobile dalla sua casa (Å), per corpo. */
export function passoCellaMW(D) {
  if (D.R) { if (passoRilassamento(D.S, D.T, D.R)) { D.passiRilassamento = D.R.n; D.R = null; D.S.n = 0; } }
  else avanti(D.S);
  const P = posizioni(D.S), sp = new Map();
  D.mobili.forEach((q, m) => sp.set(q, [P[3 * m] - D.casa[3 * m], P[3 * m + 1] - D.casa[3 * m + 1], P[3 * m + 2] - D.casa[3 * m + 2]]));
  return sp;
}
export const temperaturaCella = (D) => temperatura(D.S);
export const rilassata = (D) => !D.R;
