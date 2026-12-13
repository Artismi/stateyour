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

function frane(h, nx, ny, dx, Sc, fisso, diagonali = false) {
  // una passata: ogni faccia sopra Sc torna a Sc spostando metà dell'eccesso per parte (o tutto, se una delle due è fissa)
  let mosse = 0;
  const faccia = (a, b, l = 1) => {
    const d = h[a] - h[b], lim = (typeof Sc === 'number' ? Sc : Sc[d > 0 ? a : b]) * dx * l; // Sc per cella: quella della roccia più alta (è lei che cede)
    if (Math.abs(d) <= lim) return;
    const ecc = Math.abs(d) - lim, s = Math.sign(d), [alto, basso] = s > 0 ? [a, b] : [b, a];
    if (fisso && fisso[alto]) { h[basso] += ecc; } else if (fisso && fisso[basso]) { h[alto] -= ecc; } else { h[alto] -= ecc / 2; h[basso] += ecc / 2; }
    mosse++;
  };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const c = j * nx + i;
    if (i + 1 < nx) faccia(c, c + 1);
    if (j + 1 < ny) faccia(c, c + nx);
    if (diagonali && i + 1 < nx && j + 1 < ny) faccia(c, c + nx + 1, Math.SQRT2);
    if (diagonali && i > 0 && j + 1 < ny) faccia(c, c + nx - 1, Math.SQRT2);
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

// PASSO IMPLICITO (dossier 17 §1.2). Vicino a Sc la diffusività diverge e il passo esplicito va a zero. Qui il flusso di
// faccia F(g) = K·g/(1 − (g/Sc)²), g = Δh/dx, si linearizza alla Newton attorno allo stato del passo:
// F ≈ F'(g₀)·g + [F(g₀) − F'(g₀)·g₀], F' = K(1 + r²)/(1 − r²)², e si fa un passo di Eulero implicito:
// (I − dt·A)hⁿ⁺¹ = hⁿ + dt·f, f = U + divergenza dei resti. La matrice è simmetrica definita positiva (coefficienti F' > 0):
// gradiente coniugato con precondizionatore diagonale, fino a residuo 1e-10 relativo. Stabile per ogni dt e con lo stato
// stazionario esatto dell'operatore non lineare (prova V2).
// Correzioni dichiarate prima della prova definitiva: (1) congelare D = F/g (Picard) con dt grandi non convergeva;
// (2) Douglas–Rachford (ADI) esplodeva in 2D con coefficienti così variabili; (3) oltre r = 0,999 la retta di Newton passa
// per il punto tagliato g* = ±0,999·Sc (sopra, coefficienti ~10¹²): la parte oltre la riportano a Sc le frane.
// Sc può essere un numero o un array per cella (strati: dossier 17 §1.3); su una faccia vale quello della cella più alta.
// diagonali = true: frane anche sulle diagonali (√2·dx), la soglia non dipende dalla direzione della griglia.
// Oltre r = 0,95 il flusso si tiene al suo valore a r = 0,95 (10·K·S), esplicito e costante; oltre Sc franano.
// (Correzione dichiarata §14: fra 0,95 e 0,999 i coefficienti rendevano il gradiente coniugato lento a ogni parete.)
// Kv (facoltativo): moltiplicatore di K per cella (vale quello della cella più alta: è il suo materiale che si muove);
// 0 sulla roccia compatta, che non scorre come un suolo (dossier 17 §14). Facce oltre r = 0,999: nessun flusso diffusivo,
// le riportano a Sc le frane (correzione dichiarata §14: prima la retta di Newton al punto tagliato dava coefficienti
// ~10⁵ volte quelli tipici e il gradiente coniugato rallentava a ogni parete nuova).
export function passoVersantiImplicito(h, nx, ny, dx, dt, { K, Sc, U = 0, fisso = null, diagonali = false, Kv = null }) {
  const N = nx * ny, Cx = new Float64Array(N), Cy = new Float64Array(N), Ex = new Float64Array(N), Ey = new Float64Array(N), uu = (k) => (typeof U === 'number' ? U : U[k]);
  const faccia = (a, b, C, E, k) => { const g0 = (h[b] - h[a]) / dx, alto = g0 > 0 ? b : a, S = typeof Sc === 'number' ? Sc : Sc[alto], Kf = Kv ? K * Kv[alto] : K, r0 = Math.abs(g0) / S; if (Kf === 0) { C[k] = 0; E[k] = 0; return; } if (r0 >= 0.95) { C[k] = 0; E[k] = (Kf * Math.sign(g0) * 0.95 * S) / (1 - 0.95 * 0.95); return; } const r = r0, g = g0, u = 1 - r * r, F = (Kf * g) / u, Fp = (Kf * (1 + r * r)) / (u * u); C[k] = (Fp * dt) / (dx * dx); E[k] = F - Fp * g; };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (i + 1 < nx) faccia(k, k + 1, Cx, Ex, k); if (j + 1 < ny) faccia(k, k + nx, Cy, Ey, k); }
  const libero = (k) => !(fisso && fisso[k]);
  // M·x = x − dt·A·x sulle celle libere (le fisse restano: identità, e i loro valori vanno a destra)
  const Mx = (x, y) => {
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i; if (!libero(k)) { y[k] = x[k]; continue; }
      let v = x[k];
      if (i + 1 < nx) v += Cx[k] * (x[k] - (libero(k + 1) ? x[k + 1] : 0));
      if (i > 0) v += Cx[k - 1] * (x[k] - (libero(k - 1) ? x[k - 1] : 0));
      if (j + 1 < ny) v += Cy[k] * (x[k] - (libero(k + nx) ? x[k + nx] : 0));
      if (j > 0) v += Cy[k - nx] * (x[k] - (libero(k - nx) ? x[k - nx] : 0));
      y[k] = v;
    }
  };
  const rhs = new Float64Array(N), dg = new Float64Array(N);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i; if (!libero(k)) { rhs[k] = h[k]; dg[k] = 1; continue; }
    let v = h[k] + dt * (uu(k) + ((i + 1 < nx ? Ex[k] : 0) - (i > 0 ? Ex[k - 1] : 0) + (j + 1 < ny ? Ey[k] : 0) - (j > 0 ? Ey[k - nx] : 0)) / dx), d = 1;
    if (i + 1 < nx) { d += Cx[k]; if (!libero(k + 1)) v += Cx[k] * h[k + 1]; }
    if (i > 0) { d += Cx[k - 1]; if (!libero(k - 1)) v += Cx[k - 1] * h[k - 1]; }
    if (j + 1 < ny) { d += Cy[k]; if (!libero(k + nx)) v += Cy[k] * h[k + nx]; }
    if (j > 0) { d += Cy[k - nx]; if (!libero(k - nx)) v += Cy[k - nx] * h[k - nx]; }
    rhs[k] = v; dg[k] = d;
  }
  // gradiente coniugato precondizionato (Jacobi), partenza da hⁿ
  const x = Float64Array.from(h), r = new Float64Array(N), z = new Float64Array(N), p = new Float64Array(N), q = new Float64Array(N);
  Mx(x, q); let nb = 0; for (let k = 0; k < N; k++) { r[k] = rhs[k] - q[k]; z[k] = r[k] / dg[k]; p[k] = z[k]; nb += rhs[k] * rhs[k]; }
  nb = Math.sqrt(nb) || 1; let rz = 0; for (let k = 0; k < N; k++) rz += r[k] * z[k];
  for (let it = 0; it < 20000; it++) {
    Mx(p, q); let pq = 0; for (let k = 0; k < N; k++) pq += p[k] * q[k];
    if (!(pq > 0) || !(rz > 0)) break; // residuo nullo (niente flusso: tutta roccia a blocchi, §16): già risolto, niente 0/0
    const al = rz / pq; let rr = 0; for (let k = 0; k < N; k++) { x[k] += al * p[k]; r[k] -= al * q[k]; rr += r[k] * r[k]; }
    if (Math.sqrt(rr) < 1e-10 * nb) break;
    let rz2 = 0; for (let k = 0; k < N; k++) { z[k] = r[k] / dg[k]; rz2 += r[k] * z[k]; }
    const be = rz2 / rz; rz = rz2; for (let k = 0; k < N; k++) p[k] = z[k] + be * p[k];
  }
  // la diffusione non crea minimi locali: la retta di Newton vicino a Sc può scavalcare (misurato, dossier 23: buche di 17 m
  // sotto il bordo fisso in un passo a 10 m). Una cella libera che scende non va sotto il più basso dei suoi vicini.
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (!libero(k) || x[k] >= h[k]) continue;
    let mn = h[k]; if (i > 0) mn = Math.min(mn, h[k - 1]); if (i + 1 < nx) mn = Math.min(mn, h[k + 1]); if (j > 0) mn = Math.min(mn, h[k - nx]); if (j + 1 < ny) mn = Math.min(mn, h[k + nx]);
    if (x[k] < mn) x[k] = mn; } // principio del massimo sui valori del passo prima (non sui nuovi: scenderebbero insieme)
  h.set(x);
  return frane(h, nx, ny, dx, Sc, fisso, diagonali);
}
