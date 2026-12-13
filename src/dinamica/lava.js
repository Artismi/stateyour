// LA LAVA SUL TERRENO: corrente viscosa a gravità in strato sottile (lubrificazione; Huppert 1982, J. Fluid Mech. 121;
// fonti nel dossier 15 §6). Lo spessore h scorre sulla quota del terreno b:
//     ∂h/∂t = ∇·(c·h³·∇(h + b)) + sorgenti,      c = g/(3ν)   (ν viscosità cinematica, m²/s).
// Schema: volumi finiti per facce, h sulla faccia = media delle due celle, esplicito; passo stabile di von Neumann
// dt ≤ dx²/(2·d·c·h_max³) (d le dimensioni). Il volume si conserva esatto (flussi antisimmetrici).
// La soglia di Bingham e la viscosità dalla composizione vengono da magma.js; manca il raffreddamento (dossier 15 §9).

import { fattoreBingham } from './magma.js';

export function passoStabileLava(h, c, dx, dim = 2) {
  let m = 0; for (let k = 0; k < h.length; k++) if (h[k] > m) m = h[k];
  return m > 0 ? (dx * dx) / (2 * dim * c * m * m * m) : Infinity;
}

// h, b: Float64Array nx·ny; sorgenti: [{ cella, Q (m³/s) }]; ritorna h aggiornato in sito.
// bingham (facoltativo): { tau0 (Pa, numero o array per cella: media sulla faccia), rho, g } — il flusso è moltiplicato per
// il fattore di Jeffreys 1 − (3/2)r + (1/2)r³, r = τ0/τ_b, τ_b = ρ·g·h·|∇s| sulla faccia (magma.js, Chevrel e altri 2018
// eq. 7; lastra larga, n = 3, la stessa c = g/3ν): una lava con τ_b ≤ τ0 si ferma.
export function passoLava(h, b, nx, ny, dx, dt, c, sorgenti = [], bingham = null) {
  const n = nx * ny, d = new Float64Array(n);
  const faccia = (a, e) => {
    const hm = 0.5 * (h[a] + h[e]); if (hm <= 0) return;
    const S = ((h[a] + b[a]) - (h[e] + b[e])) / dx; // da a verso e
    let f = c * hm * hm * hm * S;
    if (bingham) {
      const t0 = typeof bingham.tau0 === 'number' ? bingham.tau0 : 0.5 * (bingham.tau0[a] + bingham.tau0[e]);
      const tb = bingham.rho * bingham.g * hm * Math.abs(S); f *= tb > 0 ? fattoreBingham(t0 / tb) : 0;
    }
    d[a] -= f; d[e] += f;
  };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i;
    if (i + 1 < nx) faccia(k, k + 1);
    if (j + 1 < ny) faccia(k, k + nx);
  }
  for (const s of sorgenti) d[s.cella] += s.Q / dx;
  for (let k = 0; k < n; k++) h[k] = Math.max(0, h[k] + (dt * d[k]) / dx);
  return h;
}

// LA SOLUZIONE DI SIMILITUDINE (Huppert 1982, portata costante Q, simmetria assiale), derivata qui senza costanti a memoria:
// h = (Q/c)^¼·f(η), η = r/((cQ³)^⅛·t^½); f risolve (η f³ f′)′ = −(η²/2)·f′ con il fronte f(η_N) = 0, il flusso
// −2π·η f³ f′ → 1 per η → 0 e il volume 2π∫η f dη = 1. Si tira dal fronte verso l'origine (f ≈ (3η_N(η_N − η)/2)^⅓)
// e si cerca η_N per bisezione. Ritorna η_N e il raggio di girazione adimensionale √(∫η³f / ∫ηf).
export function huppertAssiale() {
  const tira = (eN) => {
    const m = 20000, e0 = eN * 1e-4, del = eN * 1e-6;
    let eta = eN - del, f = Math.cbrt(1.5 * eN * del), g = eta * f * f * f * (-eN / (2 * f * f)); // g = η f³ f′
    let M1 = 0, M3 = 0; const h = -(eta - e0) / m;
    const der = (e, F, G) => { const fp = G / (e * F * F * F); return [fp, -(e * e / 2) * fp]; };
    for (let k = 0; k < m; k++) { // RK4
      const [a1, b1] = der(eta, f, g), [a2, b2] = der(eta + h / 2, f + (h / 2) * a1, g + (h / 2) * b1);
      const [a3, b3] = der(eta + h / 2, f + (h / 2) * a2, g + (h / 2) * b2), [a4, b4] = der(eta + h, f + h * a3, g + h * b3);
      const fn = f + (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4), gn = g + (h / 6) * (b1 + 2 * b2 + 2 * b3 + b4);
      M1 += -h * 0.5 * (eta * f + (eta + h) * fn); M3 += -h * 0.5 * (eta ** 3 * f + (eta + h) ** 3 * fn);
      eta += h; f = fn; g = gn;
    }
    return { flusso: -2 * Math.PI * g, M1, M3 };
  };
  let lo = 0.1, hi = 3;
  for (let it = 0; it < 80; it++) { const m = (lo + hi) / 2; if (tira(m).flusso < 1) lo = m; else hi = m; }
  const eN = (lo + hi) / 2, r = tira(eN);
  return { etaN: eN, volume: 2 * Math.PI * r.M1, girazione: Math.sqrt(r.M3 / r.M1) };
}
