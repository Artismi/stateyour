// idrologia.js — RIEMPIMENTO DELLE DEPRESSIONI E DIREZIONI DI FLUSSO D∞ (dossier research_notes/Ricerca e sviluppo/
// 9_priority_flood_dinf.md). Priority-Flood: Barnes, Lehman & Mulla 2014 (Comput Geosci 62:117), Alg. 1 esatto e Alg. 3
// +ε (successivo numero in virgola mobile). D∞: Tarboton 1997 (Water Resour Res 33:309), otto faccette, Tab. 1.
// Griglia per righe: indice = i·nx + j, i cresce verso sud, j verso est; 8 vicini; le celle di bordo sono uscite.
// Deterministico: la coda di priorità rompe le parità con l'indice; l'accumulo va per quota decrescente, poi indice.

const VICINI = [[0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0], [1, 1]]; // E, NE, N, NO, O, SO, S, SE (k·π/4)

/** Successivo double verso +∞ (per Alg. 3 +ε). */
const _f = new Float64Array(1), _b = new BigInt64Array(_f.buffer);
export function successivo(x) {
  if (x !== x || x === Infinity) return x;
  if (x === 0) return Number.MIN_VALUE;
  _f[0] = x; _b[0] += x > 0 ? 1n : -1n; return _f[0];
}

/** Coda di priorità minima su (quota, indice). */
function coda() {
  const z = [], k = [];
  const meno = (a, b) => z[a] < z[b] || (z[a] === z[b] && k[a] < k[b]);
  const scambia = (a, b) => { [z[a], z[b]] = [z[b], z[a]]; [k[a], k[b]] = [k[b], k[a]]; };
  return {
    get vuota() { return z.length === 0; },
    metti(q, i) { z.push(q); k.push(i); let c = z.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (!meno(c, p)) break; scambia(c, p); c = p; } },
    togli() { const i = k[0], n = z.length - 1; scambia(0, n); z.pop(); k.pop(); let c = 0;
      for (;;) { const l = 2 * c + 1, r = l + 1; let m = c; if (l < n && meno(l, m)) m = l; if (r < n && meno(r, m)) m = r; if (m === c) break; scambia(c, m); c = m; }
      return i; },
  };
}
const bordo = (i, j, nx, ny) => i === 0 || j === 0 || i === ny - 1 || j === nx - 1;

/** Priority-Flood (Barnes et al. 2014): epsilon = false → Alg. 1 (esatto); true → Alg. 3 (pendenza strettamente positiva). */
export function riempi(Z, nx, ny, epsilon = false, uscite = null) { // uscite: maschera degli sbocchi (default: il bordo)
  const W = Float64Array.from(Z), chiuso = new Uint8Array(nx * ny), q = coda();
  for (let i = 0; i < ny; i++) for (let j = 0; j < nx; j++) if (uscite ? uscite[i * nx + j] : bordo(i, j, nx, ny)) { const c = i * nx + j; chiuso[c] = 1; q.metti(W[c], c); }
  while (!q.vuota) {
    const c = q.togli(), ci = Math.floor(c / nx), cj = c - ci * nx;
    for (const [di, dj] of VICINI) {
      const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= ny || j >= nx) continue;
      const n = i * nx + j; if (chiuso[n]) continue; chiuso[n] = 1;
      if (epsilon) { if (W[n] <= W[c]) W[n] = successivo(W[c]); } else if (W[n] < W[c]) W[n] = W[c];
      q.metti(W[n], n);
    }
  }
  return W;
}

/** Planchon & Darboux 2001 a ε = 0: riferimento indipendente, iterativo. */
export function riempiPlanchon(Z, nx, ny) {
  const W = new Float64Array(nx * ny);
  for (let i = 0; i < ny; i++) for (let j = 0; j < nx; j++) { const c = i * nx + j; W[c] = bordo(i, j, nx, ny) ? Z[c] : Infinity; }
  for (let cambiato = true; cambiato;) {
    cambiato = false;
    for (let i = 1; i < ny - 1; i++) for (let j = 1; j < nx - 1; j++) {
      const c = i * nx + j; if (!(W[c] > Z[c])) continue;
      for (const [di, dj] of VICINI) { const n = (i + di) * nx + j + dj;
        if (Z[c] >= W[n]) { W[c] = Z[c]; cambiato = true; break; }
        if (W[c] > W[n]) { W[c] = W[n]; cambiato = true; } }
    }
  }
  return W;
}

// Tarboton 1997, Tab. 1: [e₁, e₂, a_c, a_f] per le otto faccette (e₁ cardinale, e₂ diagonale)
const FACCETTE = [[0, 1, 0, 1], [2, 1, 1, -1], [2, 3, 1, 1], [4, 3, 2, -1], [4, 5, 2, 1], [6, 5, 3, -1], [6, 7, 3, 1], [0, 7, 4, -1]];
const RMAX = Math.atan(1); // atan(d₂/d₁) con d₁ = d₂ = h

/** Angolo D∞ della cella interna c (radianti in [0, 2π), antiorario da est), o −1 se non c'è discesa. */
export function angoloDinf(W, nx, c, h = 1) {
  const ci = Math.floor(c / nx), cj = c - ci * nx, e0 = W[c], dd = Math.SQRT2 * h;
  let sMax = 0, ang = -1;
  for (const [k1, k2, ac, af] of FACCETTE) {
    const e1 = W[(ci + VICINI[k1][0]) * nx + cj + VICINI[k1][1]], e2 = W[(ci + VICINI[k2][0]) * nx + cj + VICINI[k2][1]];
    const s1 = (e0 - e1) / h, s2 = (e1 - e2) / h;
    let r = Math.atan2(s2, s1), s = Math.hypot(s1, s2);
    if (r < 0) { r = 0; s = s1; } else if (r > RMAX) { r = RMAX; s = (e0 - e2) / dd; }
    if (s > sMax) { sMax = s; ang = af * r + (ac * Math.PI) / 2; }
  }
  if (ang < 0) return -1;
  const t = 2 * Math.PI; return ang >= t ? ang - t : ang;
}

/** Ordine per quota decrescente, parità per indice. */
const ordine = (W) => Array.from(W.keys()).sort((a, b) => W[b] - W[a] || a - b);

/** Area contribuente D∞ (Tarboton 1997): ogni cella porta h², divisa linearmente fra i due vicini che chiudono l'angolo. */
export function areaDinf(W, nx, ny, h = 1) {
  const A = new Float64Array(nx * ny).fill(h * h), Q = Math.PI / 4;
  for (const c of ordine(W)) {
    const ci = Math.floor(c / nx), cj = c - ci * nx; if (bordo(ci, cj, nx, ny)) continue;
    const a = angoloDinf(W, nx, c, h); if (a < 0) continue;
    let k = Math.floor(a / Q); if (k > 7) k = 7; const f = (a - k * Q) / Q;
    const n1 = (ci + VICINI[k][0]) * nx + cj + VICINI[k][1], k2 = (k + 1) & 7, n2 = (ci + VICINI[k2][0]) * nx + cj + VICINI[k2][1];
    A[n1] += (1 - f) * A[c]; if (f > 0) A[n2] += f * A[c];
  }
  return A;
}

/** Area contribuente D8 (O'Callaghan & Mark 1984): tutto al vicino di massima pendenza. Solo per confronto. */
export function areaD8(W, nx, ny, h = 1) {
  const A = new Float64Array(nx * ny).fill(h * h);
  for (const c of ordine(W)) {
    const ci = Math.floor(c / nx), cj = c - ci * nx; if (bordo(ci, cj, nx, ny)) continue;
    let m = -1, sm = 0;
    for (const [di, dj] of VICINI) { const n = (ci + di) * nx + cj + dj, s = (W[c] - W[n]) / (h * Math.hypot(di, dj)); if (s > sm) { sm = s; m = n; } }
    if (m >= 0) A[m] += A[c];
  }
  return A;
}
