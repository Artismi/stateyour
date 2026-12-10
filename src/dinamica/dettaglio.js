// IL DETTAGLIO SOTTO LA GRIGLIA: la simulazione dà la quota media di ogni cella grossa; qui si aggiunge il rilievo più
// fine con la statistica misurata dei terreni veri (spettro di potenza P(k) ∝ k^(−β): fonti nel dossier 16), senza
// cambiare ciò che la simulazione ha deciso:
//   1. interpolazione bilineare della griglia grossa sulla fine (r celle fini per lato di cella grossa);
//   2. rumore con spettro k^(−β) SOLO sopra il numero d'onda di Nyquist della griglia grossa (le scale più grandi sono
//      già della simulazione), con l'ampiezza che CONTINUA lo spettro della griglia grossa nella sua ottava più alta
//      (nessuna ampiezza a mano);
//   3. correzione per blocchi: ogni blocco r×r torna ad avere esattamente la media della sua cella grossa (la quota
//      simulata si conserva: prova D1).
// Deterministico: il rumore viene da un generatore con seme (xorshift32 + Box–Muller).
import { fft } from './flessione.js';

function generatore(seme) {
  let s = seme >>> 0 || 1;
  const u = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return (s + 0.5) / 4294967296; };
  return () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
}

// potenza media radiale di un campo nx·nx (passo dx) nell'intervallo di numeri d'onda [k0, k1): ritorna { k, P } medi
export function potenzaRadiale(z, n, dx, k0, k1) {
  const re = Float64Array.from(z), im = new Float64Array(n * n);
  let m = 0; for (let c = 0; c < re.length; c++) m += re[c]; m /= re.length; for (let c = 0; c < re.length; c++) re[c] -= m;
  for (let j = 0; j < n; j++) fft(re, im, n, j * n, 1, false);
  for (let i = 0; i < n; i++) fft(re, im, n, i, n, false);
  const dk = (2 * Math.PI) / (n * dx); let sk = 0, sP = 0, c = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const kx = (i <= n / 2 ? i : i - n) * dk, ky = (j <= n / 2 ? j : j - n) * dk, k = Math.hypot(kx, ky);
    if (k >= k0 && k < k1) { const q = j * n + i; sk += Math.log(k); sP += Math.log((re[q] * re[q] + im[q] * im[q]) / (n * n * n * n)); c++; }
  }
  return c ? { k: Math.exp(sk / c), P: Math.exp(sP / c), n: c } : null;
}

// Z: griglia grossa nc·nc (m), dx: suo passo (m), r: fattore di raffinamento (potenza di 2), beta: esponente 2D dello
// spettro, seme. Ritorna la griglia fine (nc·r)², passo dx/r. nc potenza di 2.
function interpola(Z, nc, r, F) {
  const n = nc * r, at = (i, j) => Z[Math.min(nc - 1, Math.max(0, j)) * nc + Math.min(nc - 1, Math.max(0, i))];
  const w = (t) => [((-t + 2) * t - 1) * t / 2, ((3 * t - 5) * t * t + 2) / 2, ((-3 * t + 4) * t + 1) * t / 2, ((t - 1) * t * t) / 2];
  for (let J = 0; J < n; J++) {
    const y = (J + 0.5) / r - 0.5, j = Math.floor(y), wy = w(y - j);
    for (let I = 0; I < n; I++) {
      const x = (I + 0.5) / r - 0.5, i = Math.floor(x), wx = w(x - i); let v = 0;
      for (let b = 0; b < 4; b++) { const rj = j - 1 + b; v += wy[b] * (wx[0] * at(i - 1, rj) + wx[1] * at(i, rj) + wx[2] * at(i + 1, rj) + wx[3] * at(i + 2, rj)); }
      F[J * n + I] = v;
    }
  }
  return F;
}

export function dettaglia(Z, nc, dx, r, beta, seme = 1) {
  const n = nc * r, h = dx / r, F = new Float64Array(n * n);
  // 1. Catmull–Rom bicubica (centri di cella; ai bordi si tiene il valore del bordo): C¹, niente spigoli lungo le righe
  // della griglia grossa (la bilineare li lasciava: la luce li mostrava come sfaccettature, dossier 17 §10.1)
  interpola(Z, nc, r, F);
  // 2. ampiezza: P(k) della griglia grossa nell'ottava [kN/2, kN) → C = P·k^β, poi rumore sopra kN
  const kN = Math.PI / dx, ott = potenzaRadiale(Z, nc, dx, kN / 2, kN);
  if (ott && r > 1) {
    // P (|Ẑ|²/N², N le celle) dipende solo dal dominio, non dalla risoluzione: la stessa C vale sulla griglia fine.
    // Rumore bianco reale di varianza 1 (E|Ŵ|² = N) filtrato da √(N·C·k^(−β)) sopra kN: E|Ẑ|²/N² = C·k^(−β); il filtro è
    // radiale e reale, quindi il campo resta reale.
    const C = ott.P * Math.pow(ott.k, beta), g = generatore(seme), N = n * n, re = new Float64Array(N), im = new Float64Array(N);
    for (let q = 0; q < N; q++) re[q] = g();
    for (let j = 0; j < n; j++) fft(re, im, n, j * n, 1, false);
    for (let i = 0; i < n; i++) fft(re, im, n, i, n, false);
    const dk = (2 * Math.PI) / (n * h);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const kx = (i <= n / 2 ? i : i - n) * dk, ky = (j <= n / 2 ? j : j - n) * dk, k = Math.hypot(kx, ky), q = j * n + i;
      const f = k > kN ? Math.sqrt(N * C * Math.pow(k, -beta)) : 0; re[q] *= f; im[q] *= f;
    }
    for (let i = 0; i < n; i++) fft(re, im, n, i, n, true);
    for (let j = 0; j < n; j++) fft(re, im, n, j * n, 1, true);
    for (let q = 0; q < N; q++) F[q] += re[q] / N;
  }
  // 3. medie dei blocchi esatte, con una correzione liscia: il residuo di ogni blocco si interpola (Catmull–Rom) e si
  // aggiunge, finché il residuo massimo è sotto 1e-12 della scala (al più 200 giri). Prima la correzione era una costante
  // per blocco: gradini di un lato di cella grossa, visibili in resa (correzione dichiarata nel dossier 17 §10.1).
  const R = new Float64Array(nc * nc), G = new Float64Array(n * n);
  let scala = 0; for (const v of Z) scala = Math.max(scala, Math.abs(v)); scala = Math.max(scala, 1e-300);
  for (let giro = 0; giro < 200; giro++) {
    let mx = 0;
    for (let j = 0; j < nc; j++) for (let i = 0; i < nc; i++) {
      let m = 0; for (let b = 0; b < r; b++) for (let a = 0; a < r; a++) m += F[(j * r + b) * n + i * r + a];
      R[j * nc + i] = Z[j * nc + i] - m / (r * r); mx = Math.max(mx, Math.abs(R[j * nc + i]));
    }
    if (mx < 1e-12 * scala) break;
    if (giro > 150) { // non converge (modi a scacchiera lenti): chiude con la costante per blocco, esatta
      for (let j = 0; j < nc; j++) for (let i = 0; i < nc; i++) for (let b = 0; b < r; b++) for (let a = 0; a < r; a++) F[(j * r + b) * n + i * r + a] += R[j * nc + i];
      break;
    }
    interpola(R, nc, r, G); for (let q = 0; q < n * n; q++) F[q] += G[q];
  }
  return F;
}
