// controlli.js — CONTROLLI NULLI E SEMI MULTIPLI per i risultati evolutivi (dossier 12, «Controlli nulli»).
//
// Un risultato evolutivo («i denti tornano con la predazione», «meno osso in acqua») vale solo se:
//   1. si ripete su più semi, presi IN FILA (seme 0, 1, 2, …: nessuno scelto perché va bene);
//   2. non compare anche senza selezione (o.selezione = false in evolvi: stessa prole attesa per tutti, stesse mutazioni).
// Qui si fanno girare i due bracci su k semi e si confronta l'ultima generazione con la t di Welch (Welch 1947,
// Biometrika 34, 28). Il criterio |t| ≥ 2 è una soglia di DIAGNOSI dichiarata (circa il 5% bilaterale per ≥ 8 gradi di
// libertà), non una legge fisica; con 5 semi per braccio i gradi di libertà sono pochi e il verdetto va letto con prudenza.
import { evolvi } from './evoluzione.js';

/** Media e deviazione standard campionaria (n − 1) dei valori finiti. */
export function descrivi(xs) {
  const v = xs.filter(Number.isFinite), n = v.length;
  if (!n) return { n: 0, media: NaN, ds: NaN };
  const m = v.reduce((s, x) => s + x, 0) / n, ds = n > 1 ? Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / (n - 1)) : 0;
  return { n, media: m, ds };
}

/** t di Welch e gradi di libertà di Welch–Satterthwaite fra due campioni. */
export function welch(a, b) {
  const A = descrivi(a), B = descrivi(b);
  if (A.n < 2 || B.n < 2) return { t: NaN, gl: NaN, A, B };
  const va = (A.ds ** 2) / A.n, vb = (B.ds ** 2) / B.n, se = Math.sqrt(va + vb);
  const t = se > 0 ? (A.media - B.media) / se : (A.media === B.media ? 0 : Math.sign(A.media - B.media) * Infinity);
  const gl = se > 0 ? (va + vb) ** 2 / ((va ** 2) / (A.n - 1) + (vb ** 2) / (B.n - 1)) : NaN;
  return { t, gl, A, B };
}

export const METRICHE = ['popolazione', 'elementi', 'v', 'vMax', 'osso', 'bocche', 'denti', 'corazza', 'catture', 'R', 'lam'];

/**
 * Fa girare evolvi su `semi` semi in fila, con e senza selezione. o: il mondo (come per evolvi); opz: le opzioni di evolvi
 * (generazioni, popolazione0, finestra, worker…). Il seme k cambia solo l'indirizzo: `${o.indirizzo}/seme ${k}`.
 * → { metriche: { nome: { selezione, deriva, t, gl, verdetto } }, storie: { selezione: [...], deriva: [...] } }
 * verdetto: 'selezione' se |t| ≥ 2 e la differenza ha segno; 'non distinguibile' altrimenti; null se mancano dati.
 */
export async function confronta(o, opz = {}, { semi = 5, metriche = METRICHE, cb = null } = {}) {
  const storie = { selezione: [], deriva: [] };
  for (let k = 0; k < semi; k++) for (const braccio of ['selezione', 'deriva']) {
    const oo = { ...o, indirizzo: `${o.indirizzo}/seme ${k}`, selezione: braccio === 'selezione' };
    const s = await evolvi(oo, opz);
    storie[braccio].push(s); cb?.({ seme: k, braccio, generazioni: s.length, ultima: s.at(-1) ?? null });
  }
  // l'ultima generazione di ogni corsa; una corsa estinta conta come popolazione 0 e le altre metriche mancano
  const ultima = (s, m) => (s.length ? s.at(-1)[m] : m === 'popolazione' ? 0 : NaN);
  const out = {};
  for (const m of metriche) {
    const a = storie.selezione.map((s) => ultima(s, m)), b = storie.deriva.map((s) => ultima(s, m)), w = welch(a, b);
    out[m] = { selezione: w.A, deriva: w.B, t: w.t, gl: w.gl, verdetto: Number.isNaN(w.t) ? null : Math.abs(w.t) >= 2 ? 'selezione' : 'non distinguibile' };
  }
  return { metriche: out, storie };
}

/** Tabella di testo per il dossier. */
export function tabella(r) {
  const f = (x) => (Number.isFinite(x) ? (Math.abs(x) >= 1e3 || (Math.abs(x) < 1e-2 && x !== 0) ? x.toExponential(2) : x.toFixed(3)) : '—');
  const righe = ['| metrica | con selezione (media ± ds) | senza selezione (media ± ds) | t di Welch | verdetto |', '|---|---|---|---|---|'];
  for (const [m, x] of Object.entries(r.metriche)) righe.push(`| ${m} | ${f(x.selezione.media)} ± ${f(x.selezione.ds)} (n ${x.selezione.n}) | ${f(x.deriva.media)} ± ${f(x.deriva.ds)} (n ${x.deriva.n}) | ${f(x.t)} | ${x.verdetto ?? '—'} |`);
  return righe.join('\n');
}
