// IL PAESAGGIO CHE SI FA DA SÉ: sollevamento U, fiumi che incidono (legge di potenza del flusso, E = K·A^m·S^n con n = 1,
// passo implicito di Braun e Willett 2013) e versanti che scivolano (versanti.js, Roering 1999). Fonti nel dossier 16.
// Il mare è il livello di base: sotto quota 0 non si erode e non si deposita (il delta non c'è ancora); il sollevamento
// vale ovunque. I laghi: la quota riempita (idrologia.riempi, con ε: Barnes 2014) dà i ricevitori D8; una cella in
// una conca non scava sotto il suo ricevitore.
import { riempi } from './idrologia.js';
import { passoVersanti, passoStabile } from './versanti.js';

const VIC = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

// ricevitori D8 sulla superficie riempita, ordine dal basso verso l'alto, area drenata (m²)
export function drenaggio(h, nx, ny, dx) {
  const N = nx * ny, W = Float64Array.from(h);
  for (let k = 0; k < N; k++) if (W[k] < 0) W[k] = 0; // il mare è piatto al suo livello
  const R = riempi(W, nx, ny, true);
  const ric = new Int32Array(N).fill(-1), dist = new Float64Array(N);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i; if (h[k] < 0 || i === 0 || j === 0 || i === nx - 1 || j === ny - 1) continue;
    let best = 0, r = -1, d = 0;
    for (const [a, b] of VIC) { const q = (j + b) * nx + i + a, l = Math.hypot(a, b) * dx, s = (R[k] - R[q]) / l; if (s > best) { best = s; r = q; d = l; } }
    ric[k] = r; dist[k] = d;
  }
  const ordine = Array.from({ length: N }, (_, k) => k).sort((a, b) => R[a] - R[b] || a - b);
  const A = new Float64Array(N).fill(dx * dx);
  for (let t = N - 1; t >= 0; t--) { const k = ordine[t]; if (ric[k] >= 0) A[ric[k]] += A[k]; }
  return { ric, dist, ordine, A, riempita: R };
}

// un passo dt (anni). par: { K (anno⁻¹·m^(1−2m)), m, U (m/anno, numero o array), versanti: { K, Sc } o null }
export function passoPaesaggio(h, nx, ny, dx, dt, { K, m = 0.5, U = 0, versanti = null }) {
  const N = nx * ny, uu = (k) => (typeof U === 'number' ? U : U[k]);
  for (let k = 0; k < N; k++) h[k] += uu(k) * dt; // il sollevamento alza anche il fondale: le terre emergono
  const { ric, dist, ordine, A } = drenaggio(h, nx, ny, dx);
  for (const k of ordine) {
    const r = ric[k]; if (r < 0 || h[k] < 0) continue;
    const F = (K * dt * Math.pow(A[k], m)) / dist[k], hr = Math.max(h[r], 0), nuovo = (h[k] + F * hr) / (1 + F);
    if (h[k] > hr) h[k] = Math.max(nuovo, hr);
  }
  if (versanti) {
    const fisso = new Uint8Array(N); for (let k = 0; k < N; k++) if (h[k] < 0) fisso[k] = 1;
    let t = 0; while (t < dt) { const d = Math.min(dt - t, passoStabile(h, nx, ny, dx, versanti)); passoVersanti(h, nx, ny, dx, d, { ...versanti, fisso }); t += d; }
  }
  return h;
}
