// protocellule.js — LA SINCRONIZZAZIONE DELLE PROTOCELLULE (compito 6c; dossier research_notes/Ricerca e sviluppo/
// 6_reazioni_raf_protocellule.md §c). Il modello a reazioni di superficie di Carletti, Serra, Poli, Villani e Filisetti
// 2008 (J. Theor. Biol. 254, 741, eq. 2.3 [letto]): dX/dt = C^(β−1) M X, dC/dt = C^(β−1) α·X; a C = θ la protocellula si
// divide in due uguali (dimezzamento perfetto). Restituisce, generazione per generazione, X all'inizio e la durata.
// Aggancio (dichiarato): M e α possono venire da una rete di reazioni.js (la parte lineare attorno a un RAF); qui sono
// dati, come nell'articolo.

/** Autovalori e autovettori (colonne) di una 2×2 reale con autovalori reali distinti; 1×1 banale. */
function diagonalizza(M) {
  if (M.length === 1) return { l: [M[0][0]], V: [[1]], Vi: [[1]] };
  const [[a, b], [c, d]] = M, tr = a + d, det = a * d - b * c, disc = tr * tr - 4 * det;
  if (!(disc > 0)) throw new Error('autovalori non reali distinti');
  const r = Math.sqrt(disc), l1 = (tr + r) / 2, l2 = (tr - r) / 2;
  const v = (l) => (Math.abs(b) > Math.abs(c) ? [b, l - a] : [l - d, c]);
  const v1 = v(l1), v2 = v(l2), V = [[v1[0], v2[0]], [v1[1], v2[1]]], D = V[0][0] * V[1][1] - V[0][1] * V[1][0];
  return { l: [l1, l2], V, Vi: [[V[1][1] / D, -V[0][1] / D], [-V[1][0] / D, V[0][0] / D]] };
}
const mv = (A, x) => A.map((r) => r.reduce((s, a, j) => s + a * x[j], 0));
const inversa = (M) => M.length === 1 ? [[1 / M[0][0]]] : (() => { const [[a, b], [c, d]] = M, D = a * d - b * c; return [[d / D, -b / D], [-c / D, a / D]]; })();

/** β = 1, esatto: X(t) = V e^(Λt) V⁻¹ X₀; la divisione è la radice di α·M⁻¹(X(t) − Xₖ) = θ/2 (bisezione fino a ε). */
export function generazioniEsatte({ M, alfa, theta, X0, generazioni }) {
  const { l, V, Vi } = diagonalizza(M), Mi = inversa(M), w = mv([alfa], [0]).length && alfa.map((_, j) => alfa.reduce((s, a, i) => s + a * Mi[i][j], 0));
  const out = []; let X = X0.slice();
  for (let k = 0; k < generazioni; k++) {
    const y = mv(Vi, X), Xt = (t) => mv(V, y.map((yi, i) => yi * Math.exp(l[i] * t)));
    const g = (t) => { const x = Xt(t); return w.reduce((s, wi, i) => s + wi * (x[i] - X[i]), 0) - theta / 2; };
    let lo = 0, hi = 1; while (g(hi) < 0) { hi *= 2; if (hi > 1e6) throw new Error('il contenitore non cresce'); }
    for (let i = 0; i < 1100 && hi - lo > 0; i++) { const m = (lo + hi) / 2; if (m === lo || m === hi) break; if (g(m) < 0) lo = m; else hi = m; }
    const dT = (lo + hi) / 2, Xf = Xt(dT);
    out.push({ X: X.slice(), dT }); X = Xf.map((x) => x / 2);
  }
  out.push({ X: X.slice(), dT: NaN });
  return out;
}

/** β qualsiasi, N = 1: RK4 a passo h; la divisione per interpolazione cubica di Hermite di C fra due passi. */
export function generazioniRK4({ eta, alfa, theta, beta, X0, generazioni, h }) {
  const f = (X, C) => { const s = C ** (beta - 1); return [s * eta * X, s * alfa * X]; };
  const out = []; let X = X0, C = theta / 2;
  for (let k = 0; k < generazioni; k++) {
    let t = 0; const Xinizio = X;
    for (;;) {
      const [a1, b1] = f(X, C), [a2, b2] = f(X + (h / 2) * a1, C + (h / 2) * b1), [a3, b3] = f(X + (h / 2) * a2, C + (h / 2) * b2), [a4, b4] = f(X + h * a3, C + h * b3);
      const Xn = X + (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4), Cn = C + (h / 6) * (b1 + 2 * b2 + 2 * b3 + b4);
      if (Cn >= theta) {
        // Hermite su [0, h] per C e per X con le derivate agli estremi; la radice di C(s) = θ per bisezione
        const [dX0, dC0] = f(X, C), [dX1, dC1] = f(Xn, Cn);
        const her = (p0, p1, m0, m1, s) => { const u = s / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * h * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * h * m1; };
        let lo = 0, hi = h; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (m === lo || m === hi) break; if (her(C, Cn, dC0, dC1, m) < theta) lo = m; else hi = m; }
        const s = (lo + hi) / 2, Xd = her(X, Xn, dX0, dX1, s);
        out.push({ X: [Xinizio], dT: t + s }); X = Xd / 2; C = theta / 2; break;
      }
      X = Xn; C = Cn; t += h;
    }
  }
  out.push({ X: [X], dT: NaN });
  return out;
}
