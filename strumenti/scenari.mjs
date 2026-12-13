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

// DOLOMITI (dossier 17 §14): una piattaforma di dolomia (scogliera fossile) dentro rocce tenere di bacino alla stessa quota
// (eteropia di facies: Bosellini 1984 [a memoria]). Pila ripetuta ogni 1000 m: 300 m teneri, 1000 m di dolomia a banchi di
// 10 m (lo Sciliar supera i 700 m [a memoria]; con 400 m, §14.1, 1 Ma di erosione la attraversava tutta) (dentro l'impronta della piattaforma; fuori, bacino tenero), 300 m teneri. La superficie iniziale sta a 1280 m della
// pila (20 m sotto il tetto della dolomia): scarto. cx, cy, ax, ay: centro e semiassi dell'impronta (m).
export function stratiDolomiti(cx, cy, ax, ay) {
  const fase = [0.7, 2.1, 4.0, 5.3], amp = [0.12, 0.08, 0.05, 0.04];
  return {
    spessori: [300, 1000, 300], K: [3, 0.2, 3, 3], Sc: [0.6, 10, 0.6, 0.6], tipo: ['omogeneo', 'blocchi', 'omogeneo', 'omogeneo'], banco: [0, 10, 0, 0],
    immersione: (2 * Math.PI) / 180, direzione: 0.35, scarto: 1280,
    facies: (u, x, y) => {
      if (u !== 1) return u;
      const px = (x - cx) / ax, py = (y - cy) / ay, th = Math.atan2(py, px); let rb = 1;
      for (let q = 0; q < 4; q++) rb += amp[q] * Math.sin((q + 2) * th + fase[q]);
      return Math.hypot(px, py) < rb ? 1 : 3;
    },
  };
}
