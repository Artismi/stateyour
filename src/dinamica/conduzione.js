// IL CALORE NELLA CROSTA: conduzione 1D in profondità con calore radiogenico e avvezione (Turcotte e Schubert, Geodynamics,
// cap. 4; fonti nel dossier 15):
//     ρc·(∂T/∂t + v·∂T/∂z) = ∂/∂z(k·∂T/∂z) + ρH(z),       z verso il basso, v > 0 se la roccia scende (seppellimento),
// v < 0 se sale (erosione, esumazione). Schema implicito (Eulero all'indietro, sempre stabile; avvezione sopravvento).
// Bordi: T fissa in superficie; in fondo T fissa oppure flusso q_m imposto (dal mantello).
// Serve a: (1) la geoterma stazionaria con il calore delle rocce, chiusa:
//     T(z) = T_s + (q_m/k)·z + (ρH₀·h_r²/k)·(1 − e^(−z/h_r)),       H = H₀·e^(−z/h_r);
// (2) il raffreddamento di un semispazio (litosfera oceanica): T = T_s + (T_m − T_s)·erf(z/(2√(κt)));
// (3) i percorsi pressione–temperatura–tempo di una roccia che sprofonda o risale (il metamorfismo).

// tridiagonale (Thomas): a sotto, b diagonale, c sopra, d termine noto; risultato in d
function thomas(a, b, c, d, n) {
  for (let i = 1; i < n; i++) { const m = a[i] / b[i - 1]; b[i] -= m * c[i - 1]; d[i] -= m * d[i - 1]; }
  d[n - 1] /= b[n - 1];
  for (let i = n - 2; i >= 0; i--) d[i] = (d[i] - c[i] * d[i + 1]) / b[i];
  return d;
}

// T: Float64Array dei nodi z_i = i·dz (i = 0..n−1); un passo dt (s). par: { k, rho, c, H (W/m³, numero o array), v (m/s),
// Ts, fondo: { T } oppure { q } }
export function passoCalore(T, dz, dt, { k, rho, c, H = 0, v = 0, Ts, fondo }) {
  const n = T.length, kap = k / (rho * c), r = (kap * dt) / (dz * dz), s = (Math.abs(v) * dt) / dz;
  const a = new Float64Array(n), b = new Float64Array(n), cc = new Float64Array(n), d = new Float64Array(n);
  b[0] = 1; d[0] = Ts;
  for (let i = 1; i < n - 1; i++) {
    a[i] = -r; cc[i] = -r; b[i] = 1 + 2 * r; d[i] = T[i] + (dt * (typeof H === 'number' ? H : H[i])) / (rho * c);
    if (v > 0) { a[i] -= s; b[i] += s; } else if (v < 0) { cc[i] -= s; b[i] += s; } // sopravvento
  }
  const i = n - 1;
  if (fondo.T !== undefined) { b[i] = 1; d[i] = fondo.T; }
  else { // flusso q entrante dal basso: nodo fantasma T[n] = T[n−2] + 2·dz·q/k
    a[i] = -2 * r; b[i] = 1 + 2 * r; d[i] = T[i] + (2 * r * dz * fondo.q) / k + (dt * (typeof H === 'number' ? H : H[i])) / (rho * c);
    if (v > 0) { a[i] -= s; b[i] += s; }
  }
  return thomas(a, b, cc, d, n);
}

export const geotermaStazionaria = (z, { Ts, qm, k, rhoH0 = 0, hr = 1 }) => Ts + (qm / k) * z + ((rhoH0 * hr * hr) / k) * (1 - Math.exp(-z / hr));

// erf (Abramowitz e Stegun 7.1.26 non basta: serie e frazione continua, a precisione di macchina)
export function erf(x) {
  const s = Math.sign(x), a = Math.abs(x);
  if (a < 2.5) { let t = a, somma = a, n = 0; do { n++; t *= (-a * a) / n; const u = t / (2 * n + 1); somma += u; if (Math.abs(u) < 1e-17 * Math.abs(somma)) break; } while (n < 200); return (s * 2 * somma) / Math.sqrt(Math.PI); }
  // erfc con frazione continua di Lentz
  let f = a, C = a, D = 0;
  for (let n = 1; n < 300; n++) { const an = n / 2; D = a + an * D; D = 1 / D; C = a + an / C; const del = C * D; f *= del; if (Math.abs(del - 1) < 1e-16) break; }
  return s * (1 - Math.exp(-a * a) / (f * Math.sqrt(Math.PI)));
}
export const semispazio = (z, t, { Ts, Tm, kap }) => Ts + (Tm - Ts) * erf(z / (2 * Math.sqrt(kap * t)));

// profondità di un'isoterma Tiso in un semispazio che si raffredda da t secondi (inversa di erf per bisezione)
export function profonditaIsoterma(Tiso, t, par) {
  let lo = 0, hi = 20 * Math.sqrt(par.kap * t);
  for (let it = 0; it < 200; it++) { const m = (lo + hi) / 2; if (semispazio(m, t, par) < Tiso) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

// COSTANTI LETTE (Turcotte e Schubert, Geodynamics 2ª ed., cap. 4): litosfera oceanica T1 − T0 = 1300 K, κ = 1 mm²/s,
// k = 3,3 W/m/K, ρm = 3300, αv = 3e-5 K⁻¹ (eq. 4.125–4.127, 4.209); spessore termico y_L = 2,32·√(κt) (eq. 4.126, 116 km a
// 80 Ma). Geoterma continentale tipica (fig. 4-12, eq. 4.31): T0 = 10 °C, q0 = 56,5 mW/m², qm = 30 mW/m², hr = 10 km,
// k = 3,35 W/m/K (dunque ρH0 = (q0 − qm)/hr = 2,65 µW/m³).
export const OCEANO = { dT: 1300, kap: 1e-6, k: 3.3, rhoM: 3300, alfa: 3e-5 };
export const CONTINENTE = { T0: 283.15, q0: 0.0565, qm: 0.03, hr: 10e3, k: 3.35 };
