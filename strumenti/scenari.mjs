// scenari.mjs — gli ingressi condivisi degli scenari del dossier 17 (non leggi): sollevamento e strati dell'altopiano.
export function sollevamentoAltopiano(n, dx) {
  const U = new Float64Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, bordo = i === 0 || j === 0 || i === n - 1 || j === n - 1;
    const x = (i - n * 0.55) / (n * 0.42), y = (j - n * 0.5) / (n * 0.38), r = Math.hypot(x, y), sf = 1200 / (n * dx * 0.4);
    U[k] = bordo ? 0 : 1.5e-3 * Math.min(1, Math.max(0, (1 - r) / sf));
  }
  return U;
}
// calcare a banchi di 10 m (giunti ogni 13 m: Narr e Suppe 1991 [a memoria]) e marna omogenea; direzione dei giunti 0,35 rad
export const STRATI_ALTOPIANO = { spessori: [100, 60], K: [0.2, 3], Sc: [2.75, 0.6], immersione: (2 * Math.PI) / 180, tipo: ['blocchi', 'omogeneo'], banco: [10, 0], direzione: 0.35 };
