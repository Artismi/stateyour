// polimeri_binari.js — IL MODELLO DEI POLIMERI BINARI di Hordijk e Steel 2004 (compito 6b; dossier research_notes/
// Ricerca e sviluppo/6_reazioni_raf_protocellule.md §b), per provare la rilevazione dei RAF di reazioni.js (maxRAF) sui
// numeri pubblicati di Hordijk, Kauffman e Steel 2011 (Int. J. Mol. Sci. 12, 3085 [letto, PMC3116177]):
//   molecole: stringhe di bit di lunghezza 1…n; cibo: quelle di lunghezza ≤ 2; reazioni: ogni legatura x + y → xy con
//   |x| + |y| ≤ n e la scissione inversa, come reazioni distinte; catalisi: ogni molecola catalizza ogni reazione con
//   probabilità p; f = p·|R| è il numero medio di reazioni catalizzate da una molecola.
// Accoppiamento monotono: a ogni coppia (molecola, reazione) un tiro u uniforme, catalisi se u < p. Così l'esistenza di un
// RAF cresce con p per ogni istanza, e la soglia f_c di un'istanza si trova per bisezione; la mediana delle f_c su molte
// istanze è la f alla quale P(RAF) = ½ (il punto di transizione dell'articolo).
import { maxRAF } from '../camera/reazioni.js';
import { mulberry32 } from './granelli.js';

/** Le molecole (stringhe '0'/'1') e le reazioni { re, pr } del modello fino a lunghezza n. */
export function rete(n) {
  const mol = []; for (let L = 1; L <= n; L++) for (let i = 0; i < 2 ** L; i++) mol.push(i.toString(2).padStart(L, '0'));
  const reazioni = [];
  for (const z of mol) for (let t = 1; t < z.length; t++) { const x = z.slice(0, t), y = z.slice(t);
    reazioni.push({ re: [x, y], pr: [z] }, { re: [z], pr: [x, y] }); }
  return { mol, reazioni, cibo: mol.filter((m) => m.length <= 2) };
}

/** Un'istanza: per ogni reazione i catalizzatori con u < pMax, ciascuno col suo u (crescente). */
export function istanza(R, fMax, seme) {
  const caso = mulberry32(seme), nX = R.mol.length, nR = R.reazioni.length, pMax = fMax / nR;
  // numero di catalizzatori per reazione ~ Binomiale(nX, pMax): per inversione della CDF (pMax·nX ≤ qualche unità)
  const binom = () => { const u = caso(); let k = 0, q = (1 - pMax) ** nX, c = q; while (u > c && k < nX) { q *= ((nX - k) / (k + 1)) * (pMax / (1 - pMax)); k++; c += q; } return k; };
  return R.reazioni.map(() => { const k = binom(), cat = []; for (let i = 0; i < k; i++) cat.push([R.mol[Math.floor(caso() * nX)], caso() * pMax]); return cat.sort((a, b) => a[1] - b[1]); });
}

/** C'è un RAF con catalisi p? */
export function haRAF(R, I, p) {
  const reaz = R.reazioni.map((x, j) => ({ re: x.re, pr: x.pr, cat: I[j].filter(([, u]) => u < p).map(([m]) => m) }));
  return maxRAF(reaz, R.cibo).reazioni.length > 0;
}

/** La soglia f_c dell'istanza (bisezione in f su 2⁻¹² di fMax); Infinity se non c'è RAF nemmeno a fMax. */
export function soglia(R, I, fMax) {
  const nR = R.reazioni.length;
  if (!haRAF(R, I, fMax / nR)) return Infinity;
  let lo = 0, hi = fMax;
  for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (haRAF(R, I, m / nR)) hi = m; else lo = m; }
  return (lo + hi) / 2;
}
