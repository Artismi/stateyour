// istante.js — L'ISTANTE DEL MONDO, ESATTO A OGNI SCALA (compito 1 di ricerca e sviluppo; dossier in research_notes/Ricerca e
// sviluppo/1_tempo_coordinata.md). Il tempo è una coordinata come lo spazio: la vista è f(indirizzo, zoom, istante, ramo).
//   · UN ISTANTE è la coppia { s, fs }: s i SECONDI INTERI DA OGGI (BigInt; oggi = l'età dell'universo di leggi.js, la stessa
//     epoca di spazio3d.js, dove t = 0 è il mondo di cosmo.js), fs i FEMTOSECONDI dentro quel secondo, intero in [0, 10¹⁵).
//     Perché due numeri: l'età del cosmo è 4,4·10¹⁷ s, oltre 2⁵³ ≈ 9·10¹⁵ (gli interi esatti di un double), e un double a
//     10¹⁷ s ha un passo di 16 s; con s in BigInt e fs in [0, 10¹⁵) (esatto: 10¹⁵ < 2⁵³) ogni istante dal Big Bang a oggi e
//     oltre ha la risoluzione di 1 fs, e somme e differenze sono esatte.
//   · LE CONVERSIONI verso le due forme già nel progetto: t (secondi da oggi, Number: spazio3d.js, N.tempo.t) e gli anni
//     dall'inizio del cosmo (intreccio.js, bolle.js, bordo.js: ANNI_OGGI + t/ANNO). Andata e ritorno con un Number sono
//     esatte entro la risoluzione del Number (1 ulp di t).
import { ANNO } from '../camera/leggi.js';

export const FS_S = 1000000000000000n, FS = 1e15; // femtosecondi per secondo
const norm = (s, fs) => { // fs intero qualunque (Number, |fs| < 2⁵³) → { s, fs ∈ [0, 10¹⁵) }
  const q = Math.floor(fs / FS); return Object.freeze({ s: s + BigInt(q), fs: fs - q * FS });
};
/** L'istante da secondi interi (BigInt o intero) e femtosecondi (interi). */
export const istante = (s = 0n, fs = 0) => norm(BigInt(s), Math.round(fs));
export const OGGI = istante(0n, 0);
/** Da t in secondi da oggi (Number, la forma di spazio3d.js e N.tempo.t). */
export function daSecondi(t) {
  if (!Number.isFinite(t)) throw new RangeError('istante: t non finito');
  const s = Math.floor(t); return norm(BigInt(s), Math.round((t - s) * FS));
}
/** In secondi da oggi (Number: arrotondato al double più vicino). */
export const inSecondi = (I) => Number(I.s) + I.fs / FS;
/** Dagli anni dall'inizio del cosmo (la forma di intreccio.js), con anniOggi l'età del cosmo di questo universo. */
export const daAnni = (anni, anniOggi) => daSecondi((anni - anniOggi) * ANNO);
export const inAnni = (I, anniOggi) => anniOggi + inSecondi(I) / ANNO;
/** I + d, con d in femtosecondi (Number intero) o in secondi (BigInt) e femtosecondi. */
export const piuFs = (I, dfs) => norm(I.s, I.fs + Math.round(dfs));
export const piu = (I, ds = 0n, dfs = 0) => norm(I.s + BigInt(ds), I.fs + Math.round(dfs));
/** I + Δt con Δt in secondi (Number): la parte intera esatta in s, il resto in fs. */
export function piuSecondi(I, dt) { const k = Math.trunc(dt); return norm(I.s + BigInt(k), I.fs + Math.round((dt - k) * FS)); }
/** B − A in femtosecondi, esatto (BigInt). */
export const differenzaFs = (A, B) => (B.s - A.s) * FS_S + BigInt(B.fs - A.fs);
/** −1, 0, 1. */
export const confronta = (A, B) => (A.s < B.s ? -1 : A.s > B.s ? 1 : A.fs < B.fs ? -1 : A.fs > B.fs ? 1 : 0);
/** La forma scritta, unica e leggibile all'indietro: «s:fs». */
export const scrivi = (I) => `${I.s}:${I.fs}`;
export function leggi(testo) { const [a, b] = String(testo).split(':'); return istante(BigInt(a), Number(b || 0)); }
/** Il nome della finestra lunga W fs che contiene I (per serie(indirizzo, nome)): stesso nome per ogni istante della finestra,
 *  esatto a ogni età (k = ⌊(s·10¹⁵ + fs)/W⌋ in BigInt). */
export const finestraDi = (I, W) => { const t = I.s * FS_S + BigInt(I.fs), w = BigInt(W); return t >= 0n ? t / w : -((-t + w - 1n) / w); };
