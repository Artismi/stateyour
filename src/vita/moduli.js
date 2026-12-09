// moduli.js — LO ZOOM DELLA VITA: modulo → cellule → molecole (prototipo 14). Dossier: research_notes/Vita/14_moduli_chimica.md.
//
// L'unità simulata in forme.js (opzione `modulo`) è una «cella» di scala di n cellule. Qui la si apre senza perdere nulla:
//  · apriModulo: n cellule dentro la sfera del modulo; stati = stato del modulo + correzione a media nulla e varianza fissata
//    (esatte), limitata dalla distanza dalla saturazione di tanh (così ogni stato resta in (−1, 1));
//  · chimicaModulo: lo stato g_i è l'espressione del gene i = una specie catalizzatrice della RAF (cellula.js); concentrazione
//    c_i = c_rif,i·(1 + g_i) (lineare: la media sulle cellule è il modulo); molecole intere del modulo ripartite fra le cellule
//    con i resti più grandi (somma esatta); reazioni della RAF attive se catalizzatore e reagenti ci sono; velocità null
//    (costanti non note: non si inventano). Senza RAF la chimica è null.
// Nessun Math.random: tutto da serie(indirizzo, 'vita/moduli/…').
import { serie } from '../camera/eredita.js';
import { FISICA } from './forme.js';

export const PHI = 0.64; // impacchettamento casuale di sfere (Scott e Kilgour 1969), come forme.js e tessuti.js
export const NA = 6.02214076e23;
export const SIGMA = 0.1; // scarto cellula-cellula dello stato dentro un modulo (dichiarato, come tessuti.js)

export const raggioModulo = (n, a) => (n === 1 ? a : a * Math.cbrt(n / PHI));
export const celluleGuscio = (n, a) => (n === 1 ? 1 : Math.min(n, Math.max(1, n * (1 - (1 - (2 * a) / raggioModulo(n, a)) ** 3))));
/** Assorbimento limitato dalla diffusione di una sfera di raggio A (Berg e Purcell 1977): mol/s. */
export const assorbimentoDiffusivo = (A, C, D = FISICA.D) => 4 * Math.PI * D * A * C;
export const volumeCellula = (a) => (4 / 3) * Math.PI * a ** 3; // m³

/** Apre un modulo { indirizzo, n, a, centro, stato } → { A, varianza, cellule: [{ indirizzo, p, stato }] }. */
export function apriModulo({ indirizzo, n, a, centro, stato, sigma = SIGMA }) {
  const A = raggioModulo(n, a), G = stato.length, u = serie(indirizzo, 'vita/moduli/cellule'); let k = 0;
  const g = () => Math.sqrt(-2 * Math.log(1 - u(k++))) * Math.cos(2 * Math.PI * u(k++));
  const z = Array.from({ length: n }, () => Float64Array.from({ length: G }, g)), varianza = new Float64Array(G);
  for (let r = 0; r < G && n > 1; r++) {
    const m = z.reduce((s, d) => s + d[r], 0) / n; for (const d of z) d[r] -= m;
    const v = z.reduce((s, d) => s + d[r] ** 2, 0) / n, zmax = Math.max(...z.map((d) => Math.abs(d[r] / Math.sqrt(v))));
    const s = Math.min(sigma, (0.999 * (1 - Math.abs(stato[r]))) / zmax); // dentro (−1, 1)
    for (const d of z) d[r] *= s / Math.sqrt(v);
    varianza[r] = z.reduce((q, d) => q + d[r] ** 2, 0) / n;
  }
  if (n === 1) z[0].fill(0);
  const cellule = z.map((d, i) => {
    const dir = [g(), g(), g()], nd = Math.hypot(...dir) || 1, rr = (A - a) * Math.cbrt(u(k++));
    return { indirizzo: `${indirizzo}/${i}`, p: centro.map((c, q) => c + (rr * dir[q]) / nd), stato: Float64Array.from(d, (x, r) => stato[r] + x) };
  });
  return { A, varianza, cellule };
}

/** Interi ≥ 0 proporzionali ai pesi, che sommano esattamente a N (resti più grandi, ordine fisso). */
function ripartisci(N, pesi) {
  const W = pesi.reduce((s, x) => s + x, 0); if (!(W > 0)) return pesi.map((_, i) => (i === 0 ? N : 0));
  const q = pesi.map((x) => (N * x) / W), b = q.map(Math.floor); let manca = N - b.reduce((s, x) => s + x, 0);
  const ord = q.map((x, i) => [x - b[i], i]).sort((x, y) => y[0] - x[0] || x[1] - y[1]);
  for (let j = 0; manca > 0; j++, manca--) b[ord[j % ord.length][1]]++;
  return b;
}

/**
 * La chimica di un modulo aperto. ap: risultato di apriModulo; stato: stato del modulo; a: raggio della cellula;
 * chimica: { geni (nomi, da genomaDallaRAF), cRif ({ specie: mol/L }), raf ({ cibo, reazioni }) } oppure null.
 * → null senza RAF; altrimenti { modulo: { specie: { c, molecole } }, cellule: [{ specie: { c, molecole }, reazioni }] }.
 */
export function chimicaModulo(ap, stato, a, chimica) {
  if (!chimica?.geni?.length || !chimica.cRif) return null;
  const n = ap.cellule.length, V = volumeCellula(a) * 1000, modulo = {}, per = ap.cellule.map(() => ({}));
  chimica.geni.forEach((nome, i) => {
    const cr = chimica.cRif[nome]; if (!(cr >= 0) || i >= stato.length) { modulo[nome] = { c: null, molecole: null }; per.forEach((p) => (p[nome] = { c: null, molecole: null })); return; }
    const c = cr * (1 + stato[i]), M = Math.round(c * n * V * NA), parti = ripartisci(M, ap.cellule.map((x) => 1 + x.stato[i]));
    modulo[nome] = { c, molecole: M };
    ap.cellule.forEach((x, j) => (per[j][nome] = { c: cr * (1 + x.stato[i]), molecole: parti[j] }));
  });
  const cibo = new Set(chimica.raf?.cibo ?? []);
  const cellule = per.map((specie) => ({ specie, reazioni: (chimica.raf?.reazioni ?? []).map((r) => {
    // una specie che non è cibo né gene non è seguita dentro la cellula: la reazione che la richiede ha «attiva» null (non nota)
    const nota = (x) => cibo.has(x) || specie[x]?.molecole != null, c = (x) => cibo.has(x) || specie[x].molecole > 0;
    const attiva = r.catalizzatori.some((x) => nota(x) && c(x)) ? (r.reagenti.every(nota) ? r.reagenti.every(c) : null) : r.catalizzatori.every(nota) ? false : null;
    return { reagenti: r.reagenti, prodotti: r.prodotti, catalizzatori: r.catalizzatori, attiva, velocita: null };
  }) }));
  return { modulo, cellule };
}
