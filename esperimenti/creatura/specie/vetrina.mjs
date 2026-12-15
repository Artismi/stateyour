// vetrina.mjs — da un corpo calcolato (creatura.js) alla voce della vasca 3D (vasca.js). Usato da pianeta.mjs, seleziona.mjs e raduna.mjs.
const SC = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_', c = (A) => Array.from(A, (x) => SC[Math.max(0, Math.min(63, Math.round(x * 0.63)))]).join('').replace(/0{6,}/g, (m) => '~' + m.length + '~');
const TIPI = ['T', 'Z', 'M', 'S', 'B'], NOMI = { T: 'assorbe', Z: 'digerisce', M: 'contrae', S: 'sostiene', B: 'trasporta' };
export const nm = (x) => +(+x).toPrecision(3);
/** r: risultato di creatura (o misura.corpo); L: voce del lavoro (pianeta.mjs); extra: righe in più */
export function voce(r, L, extra = []) {
  const [X, Y, Z] = r.n, h = r.h, e = [X, 0, Y, 0, Z, 0]; r.d.forEach((q, w) => { if (q < 0.5) return; const a = w % X, j = ((w / X) | 0) % Y, k = (w / (X * Y)) | 0; e[0] = Math.min(e[0], a); e[1] = Math.max(e[1], a); e[2] = Math.min(e[2], j); e[3] = Math.max(e[3], j + 1); e[4] = Math.min(e[4], k); e[5] = Math.max(e[5], k); });
  const mm = (q) => +(q * h * 1e3).toFixed(2), tot = TIPI.map((k) => r.P[k].reduce((a, x) => a + x, 0)), tt = tot.reduce((a, x) => a + x) || 1, intero = !!r.intero;
  return { nome: L.cibo, modo: L.modo, intero, s: 1, n: r.n, h, sc: [1, 1, 1], d: c(Array.from(r.d, (q) => 100 * q)), P: TIPI.map((k) => c(Array.from(r.P[k], (q) => 100 * q))), onda: r.onda ?? L.onda ?? null, U: r.U * 1e3, fuga: (r.fuga?.U ?? 0) * 1e3, Hz: r.f, R: r.R,
    quote: tot.map((x) => +(x / tt).toFixed(3)), quanti: 1, pronto: true, mm: [mm(e[1] - e[0] + 1), mm(intero ? e[3] - e[2] : 2 * e[3]), mm(e[5] - e[4] + 1)], etichetta: `specie ${L.j}`, mare: L.mare, righe: [...L.righe, ...extra] };
}
