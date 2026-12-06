// test_idrologia.mjs — PRIORITY-FLOOD E D∞ (soglie nel dossier research_notes/Ricerca e sviluppo/9_priority_flood_dinf.md,
// fissate prima): PF1 = Planchon–Darboux bit per bit; PF2/PF3 proprietà; D1 piani; D2 conservazione; D3 cono; D4 impronta.
import { riempi, riempiPlanchon, angoloDinf, areaDinf, areaD8 } from '../src/dinamica/idrologia.js';
import { mulberry32 } from '../src/dinamica/granelli.js';
let ok = true; const prova = (n, c, i = '') => { console.log(`${c ? 'ok ' : 'NO '} ${n} ${i}`); if (!c) ok = false; };
const EPS = 2 ** -52, V = [[0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0], [1, 1]];
const fnv = (h, x) => { const f = new Float64Array([x]), b = new Uint8Array(f.buffer); for (const y of b) { h ^= y; h = Math.imul(h, 0x01000193) >>> 0; } return h; };

function giro() {
  const n = 64, caso = mulberry32(1997); let pf1 = 0, pf2 = 0, pf3 = 0, d2 = 0, imp = 0x811c9dc5, peggD2 = 0;
  for (let t = 0; t < 50; t++) {
    const Z = Float64Array.from({ length: n * n }, () => caso());
    const W = riempi(Z, n, n), P = riempiPlanchon(Z, n, n), E = riempi(Z, n, n, true);
    if (W.some((w, c) => !Object.is(w, P[c]))) pf1++;
    for (let i = 1; i < n - 1; i++) for (let j = 1; j < n - 1; j++) {
      const c = i * n + j;
      if (W[c] < Z[c] || !V.some(([a, b]) => W[(i + a) * n + j + b] <= W[c])) pf2++;
      if (E[c] < W[c] || !V.some(([a, b]) => E[(i + a) * n + j + b] < E[c])) pf3++;
    }
    const A = areaDinf(E, n, n); let uscita = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i === 0 || j === 0 || i === n - 1 || j === n - 1) uscita += A[i * n + j];
    const err = Math.abs(uscita - n * n), tol = n * n * EPS * n * n; peggD2 = Math.max(peggD2, err / tol); if (err > tol) d2++;
    for (const a of A) imp = fnv(imp, a);
  }
  return { pf1, pf2, pf3, d2, peggD2, imp: imp.toString(16).padStart(8, '0') };
}
const g = giro();
prova('PF1 Priority-Flood = Planchon–Darboux bit per bit (50 rilievi)', g.pf1 === 0, `${50 - g.pf1}/50`);
prova('PF2 Z′ ≥ Z e un vicino non più alto', g.pf2 === 0, `eccezioni ${g.pf2}`);
prova('PF3 +ε: un vicino strettamente più basso', g.pf3 === 0, `eccezioni ${g.pf3}`);
prova('D2 conservazione dell\'area', g.d2 === 0, `peggior errore/tolleranza ${g.peggD2.toExponential(2)}`);

{ // D1 piani
  const n = 5, tol = 16 * EPS * 2 * Math.PI; let peggio = 0;
  for (let k = 0; k < 64; k++) {
    const th = (2 * Math.PI * k) / 64, W = new Float64Array(n * n);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) W[i * n + j] = -(Math.cos(th) * j + Math.sin(th) * -i);
    const a = angoloDinf(W, n, 2 * n + 2); let d = Math.abs(a - th); d = Math.min(d, 2 * Math.PI - d); peggio = Math.max(peggio, d);
  }
  prova('D1 piani: angolo D∞ = θ entro 16 ulp di 2π', peggio <= tol, `scarto massimo ${peggio.toExponential(2)} (soglia ${tol.toExponential(2)})`);
}
{ // D3 cono divergente
  const err = {};
  for (const n of [64, 128]) {
    const h = 2 / n, c0 = (n - 1) / 2, W = new Float64Array(n * n), r = new Float64Array(n * n);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const c = i * n + j; r[c] = h * Math.hypot(i - c0, j - c0); W[c] = -r[c]; }
    for (const [nome, f] of [['Dinf', areaDinf], ['D8', areaD8]]) {
      const A = f(W, n, n, h); let s = 0, m = 0;
      for (let c = 0; c < n * n; c++) if (r[c] >= 0.25 && r[c] <= 0.5) { s += Math.abs(A[c] / h - r[c] / 2) / (r[c] / 2); m++; }
      err[nome + n] = s / m;
    }
  }
  console.log('    errori medi relativi:', Object.entries(err).map(([k, v]) => `${k} ${v.toFixed(4)}`).join(', '));
  prova('D3(i) cono: D∞ meglio di D8 a 64 e 128', err.Dinf64 < err.D864 && err.Dinf128 < err.D8128);
  prova('D3(ii) cono: D∞ migliora da 64 a 128', err.Dinf128 < err.Dinf64);
}
const g2 = giro();
prova('D4 impronta stabile', g.imp === g2.imp, g.imp);
process.exit(ok ? 0 : 1);
