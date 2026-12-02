// anm.js — I MODI NORMALI DI UNA RETE ELASTICA (ANM: Atilgan et al. 2001, Biophys. J. 80:505; Bahar et al. 2010,
// Chem. Rev. 110:1463). Ogni nodo (un Cα, un P) è legato da una molla uguale a ogni altro nodo entro il raggio rc;
// la matrice hessiana 3N×3N di quel potenziale ha 6 autovalori nulli (tre traslazioni e tre rotazioni rigide) e poi i modi
// lenti, collettivi, che sono le oscillazioni grandi della proteina. Sono MOTI DALLA STRUTTURA, NON UNA SIMULAZIONE
// COMPLETA: niente solvente, niente cariche, ampiezze armoniche.
//
// Gli autovettori: tridiagonalizzazione di Householder e QL implicita (tred2 / tql2, come in EISPACK e JAMA, di pubblico
// dominio), su Float64Array. È O(n³): con 360 nodi (n = 1080) qualche secondo in un filo (anm.worker.js).

export function hessiana(pos, rc = 15, gamma = 1) {
  const N = pos.length / 3, n = 3 * N, H = new Float64Array(n * n), rc2 = rc * rc;
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
    const d = [pos[3 * j] - pos[3 * i], pos[3 * j + 1] - pos[3 * i + 1], pos[3 * j + 2] - pos[3 * i + 2]], r2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
    if (r2 > rc2 || r2 === 0) continue;
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
      const h = -gamma * d[a] * d[b] / r2;
      H[(3 * i + a) * n + 3 * j + b] = h; H[(3 * j + b) * n + 3 * i + a] = h;
      H[(3 * i + a) * n + 3 * i + b] -= h; H[(3 * j + a) * n + 3 * j + b] -= h;
    }
  }
  return { H, n };
}

// autovalori (crescenti) e autovettori (righe di V, V[c*n + r]: l'autovettore c) di una matrice simmetrica; A viene consumata
export function autosistema(A, n) {
  const V = A, d = new Float64Array(n), e = new Float64Array(n);
  // tred2 (scritta sulla trasposta, A = Aᵀ: i cicli interni corrono su memoria contigua, e V esce già trasposta)
  for (let j = 0; j < n; j++) d[j] = V[j * n + (n - 1)];
  for (let i = n - 1; i > 0; i--) {
    let scala = 0, h = 0;
    for (let k = 0; k < i; k++) scala += Math.abs(d[k]);
    if (scala === 0) { e[i] = d[i - 1]; for (let j = 0; j < i; j++) { d[j] = V[j * n + (i - 1)]; V[j * n + i] = 0; V[i * n + j] = 0; } }
    else {
      for (let k = 0; k < i; k++) { d[k] /= scala; h += d[k] * d[k]; }
      let f = d[i - 1], g = Math.sqrt(h); if (f > 0) g = -g;
      e[i] = scala * g; h -= f * g; d[i - 1] = f - g;
      for (let j = 0; j < i; j++) e[j] = 0;
      for (let j = 0; j < i; j++) {
        f = d[j]; V[i * n + j] = f; g = e[j] + V[j * n + j] * f;
        for (let k = j + 1; k <= i - 1; k++) { g += V[j * n + k] * d[k]; e[k] += V[j * n + k] * f; }
        e[j] = g;
      }
      f = 0; for (let j = 0; j < i; j++) { e[j] /= h; f += e[j] * d[j]; }
      const hh = f / (h + h); for (let j = 0; j < i; j++) e[j] -= hh * d[j];
      for (let j = 0; j < i; j++) { f = d[j]; g = e[j]; for (let k = j; k <= i - 1; k++) V[j * n + k] -= (f * e[k] + g * d[k]); d[j] = V[j * n + (i - 1)]; V[j * n + i] = 0; }
    }
    d[i] = h;
  }
  for (let i = 0; i < n - 1; i++) {
    V[i * n + (n - 1)] = V[i * n + i]; V[i * n + i] = 1; const h = d[i + 1];
    if (h !== 0) {
      for (let k = 0; k <= i; k++) d[k] = V[(i + 1) * n + k] / h;
      for (let j = 0; j <= i; j++) { let g = 0; for (let k = 0; k <= i; k++) g += V[(i + 1) * n + k] * V[j * n + k]; for (let k = 0; k <= i; k++) V[j * n + k] -= g * d[k]; }
    }
    for (let k = 0; k <= i; k++) V[(i + 1) * n + k] = 0;
  }
  for (let j = 0; j < n; j++) { d[j] = V[j * n + (n - 1)]; V[j * n + (n - 1)] = 0; }
  V[(n - 1) * n + (n - 1)] = 1; e[0] = 0;
  // tql2 (su V trasposta: le rotazioni toccano due righe contigue)
  for (let i = 1; i < n; i++) e[i - 1] = e[i];
  e[n - 1] = 0;
  let f = 0, tst1 = 0; const eps = 2 ** -52;
  for (let l = 0; l < n; l++) {
    tst1 = Math.max(tst1, Math.abs(d[l]) + Math.abs(e[l]));
    let m = l; while (m < n && Math.abs(e[m]) > eps * tst1) m++;
    if (m > l) {
      do {
        let g = d[l], p = (d[l + 1] - g) / (2 * e[l]), r = Math.hypot(p, 1); if (p < 0) r = -r;
        d[l] = e[l] / (p + r); d[l + 1] = e[l] * (p + r);
        const dl1 = d[l + 1]; let h = g - d[l];
        for (let i = l + 2; i < n; i++) d[i] -= h;
        f += h; p = d[m];
        let c = 1, c2 = c, c3 = c, s = 0, s2 = 0; const el1 = e[l + 1];
        for (let i = m - 1; i >= l; i--) {
          c3 = c2; c2 = c; s2 = s; g = c * e[i]; h = c * p; r = Math.hypot(p, e[i]);
          e[i + 1] = s * r; s = e[i] / r; c = p / r; p = c * d[i] - s * g; d[i + 1] = h + s * (c * g + s * d[i]);
          const a0 = i * n, a1 = a0 + n;
          for (let k = 0; k < n; k++) { h = V[a1 + k]; V[a1 + k] = s * V[a0 + k] + c * h; V[a0 + k] = c * V[a0 + k] - s * h; }
        }
        p = -s * s2 * c3 * el1 * e[l] / dl1; e[l] = s * p; d[l] = c * p;
      } while (Math.abs(e[l]) > eps * tst1);
    }
    d[l] += f; e[l] = 0;
  }
  // in ordine crescente
  const ord = [...d.keys()].sort((a, b) => d[a] - d[b]);
  return { valori: Float64Array.from(ord, (i) => d[i]), vettori: V, ordine: ord };
}

// i modi: { valori (tutti), modi: Float32Array [m × 3N] dei primi `quanti` modi non banali, normalizzati }
export function modiANM(pos, { rc = 15, quanti = 10 } = {}) {
  const { H, n } = hessiana(pos, rc), { valori, vettori, ordine } = autosistema(H, n);
  const q = Math.min(quanti, n - 6), modi = new Float32Array(q * n), lam = new Float64Array(q);
  for (let k = 0; k < q; k++) { const c = ordine[6 + k]; lam[k] = valori[6 + k]; for (let r = 0; r < n; r++) modi[k * n + r] = vettori[c * n + r]; }
  return { valori, lambda: lam, modi, n };
}
