// I VERSANTI: trasporto del suolo per diffusione non lineare (Roering, Kirchner e Dietrich 1999; fonti e costanti nel
// dossier 15). Il flusso di suolo (m²/anno, volume per unità di larghezza) cresce con la pendenza S e diverge verso la
// pendenza critica Sc:
//     q = K·S / (1 − (S/Sc)²),      ∂h/∂t = U − ∇·q.
// Con S ≪ Sc è la diffusione lineare di Culling (q = K·S); vicino a Sc le frane portano via il di più. Qui la pendenza è
// quella di ogni faccia tra due celle (schema separato per direzioni, dichiarato nel dossier); una faccia che arriva a
// S ≥ Sc frana subito: si sposta il volume che la riporta esattamente a Sc (il volume si conserva).
// Il passo è esplicito: passoStabile dà il dt più lungo stabile per le pendenze di adesso (von Neumann: dt ≤ dx²/(2·d·D_lin),
// d le dimensioni, D_lin = dq/dS = K·(1 + r²)/(1 − r²)², r = S/Sc: la derivata del flusso, non il rapporto q/S, che
// vicino a Sc è quattro volte più piccolo e lasciava oscillare lo schema; correzione dichiarata nel dossier 15 §3).

// h: quote (m), nx·ny riga per riga; bordo: 'fisso' (le celle di bordo con fisso[c] = 1 non cambiano) oppure flusso nullo.
export function passoStabile(h, nx, ny, dx, { K, Sc }) {
  let m = 0;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const c = j * nx + i;
    if (i + 1 < nx) m = Math.max(m, Math.abs(h[c + 1] - h[c]) / dx);
    if (j + 1 < ny) m = Math.max(m, Math.abs(h[c + nx] - h[c]) / dx);
  }
  const r = Math.min(m / Sc, 1 - 1e-9); // (solo per non dividere per zero: le facce a Sc franano prima)
  const u = 1 - r * r;
  return (dx * dx * u * u) / (2 * (ny > 1 ? 2 : 1) * K * (1 + r * r));
}

function frane(h, nx, ny, dx, Sc, fisso) {
  // una passata: ogni faccia sopra Sc torna a Sc spostando metà dell'eccesso per parte (o tutto, se una delle due è fissa)
  let mosse = 0;
  const faccia = (a, b) => {
    const d = h[a] - h[b], lim = Sc * dx;
    if (Math.abs(d) <= lim) return;
    const ecc = Math.abs(d) - lim, s = Math.sign(d), [alto, basso] = s > 0 ? [a, b] : [b, a];
    if (fisso && fisso[alto]) { h[basso] += ecc; } else if (fisso && fisso[basso]) { h[alto] -= ecc; } else { h[alto] -= ecc / 2; h[basso] += ecc / 2; }
    mosse++;
  };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const c = j * nx + i;
    if (i + 1 < nx) faccia(c, c + 1);
    if (j + 1 < ny) faccia(c, c + nx);
  }
  return mosse;
}

// un passo dt (anni). U: sollevamento (m/anno), numero o Float64Array. fisso: Uint8Array (1 = quota imposta: un fiume, il mare).
// Ritorna il numero di facce franate.
export function passoVersanti(h, nx, ny, dx, dt, { K, Sc, U = 0, fisso = null }) {
  const n = nx * ny, div = new Float64Array(n);
  const q = (a, b) => { const S = (h[a] - h[b]) / dx, r = S / Sc; return r * r >= 1 ? 0 : (K * S) / (1 - r * r); };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const c = j * nx + i;
    if (i + 1 < nx) { const f = q(c, c + 1); div[c] += f; div[c + 1] -= f; }
    if (j + 1 < ny) { const f = q(c, c + nx); div[c] += f; div[c + nx] -= f; }
  }
  for (let c = 0; c < n; c++) if (!(fisso && fisso[c])) h[c] += dt * ((typeof U === 'number' ? U : U[c]) - div[c] / dx);
  return frane(h, nx, ny, dx, Sc, fisso);
}

// pendenza stazionaria a distanza x dallo spartiacque di un versante 1D con sollevamento U (q = U·x): la radice positiva
// di (c/Sc²)·S² + S − c = 0 con c = U·x/K
export function pendenzaStazionaria(x, U, K, Sc) {
  const c = (U * x) / K;
  if (c === 0) return 0;
  return ((Math.sqrt(1 + (4 * c * c) / (Sc * Sc)) - 1) * Sc * Sc) / (2 * c);
}

// COSTANTI LETTE (Roering, Kirchner e Dietrich 1999, eq. 8 e tab. 1, Oregon Coast Range): migliore stima del bacino MR1
// K = 0,0032 ± 0,0009 m²/anno, Sc = 1,25 ± 0,10; media dei cinque bacini K = 0,0036 ± 0,0016, Sc = 1,27 ± 0,16.
export const ROERING = { K: 0.0032, Sc: 1.25 };
