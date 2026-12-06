// I GHIACCIAI: approssimazione del ghiaccio sottile (SIA; Hutter 1983, Mahaffy 1976; fonti nel dossier 15 §8) con la legge
// di flusso di Glen (deformazione ∝ sforzo^n, n = 3):
//     ∂H/∂t = ∇·(D·∇s) + M,     D = Γ·H^(n+2)·|∇s|^(n−1),     Γ = 2A(ρg)^n/(n+2),     s = b + H,
// H spessore, b letto roccioso, M bilancio di massa (neve meno fusione, m/anno). Schema di Mahaffy: D sulle facce, con
// H medio e il gradiente della faccia (componente normale esatta, componente tangente dalla media delle quattro celle).
// Esplicito; passo stabile dt ≤ dx²/(2·d·n·D_max) (la linearizzazione di q = D∇s rispetto a ∇s vale n·D lungo il gradiente).
// Non c'è lo scivolamento sul fondo: il ghiacciaio è attaccato alla roccia (dossier 15 §8, «cosa resta»).

export function diffusivita(Ha, Hb, sx, sy2, G, n) {
  const H = 0.5 * (Ha + Hb); if (H <= 0) return 0;
  return G * Math.pow(H, n + 2) * Math.pow(sx * sx + sy2, (n - 1) / 2);
}

// H, b, M: Float64Array nx·ny (M anche numero); A in Pa⁻ⁿ·anno⁻¹; ritorna { dt usato }
export function passoGhiaccio(H, b, nx, ny, dx, dtMax, { A, n = 3, rho = 910, g = 9.81, M = 0 }) {
  const G = (2 * A * Math.pow(rho * g, n)) / (n + 2), N = nx * ny, s = new Float64Array(N);
  for (let k = 0; k < N; k++) s[k] = b[k] + H[k];
  const at = (i, j) => s[Math.min(ny - 1, Math.max(0, j)) * nx + Math.min(nx - 1, Math.max(0, i))];
  const fx = new Float64Array(N), fy = new Float64Array(N); let Dm = 0;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i;
    if (i + 1 < nx) { // faccia tra (i,j) e (i+1,j)
      const sx = (s[k + 1] - s[k]) / dx, sy = (at(i, j + 1) - at(i, j - 1) + at(i + 1, j + 1) - at(i + 1, j - 1)) / (4 * dx);
      const D = diffusivita(H[k], H[k + 1], sx, sy * sy, G, n); fx[k] = -D * sx; if (D > Dm) Dm = D;
    }
    if (j + 1 < ny) {
      const sy = (s[k + nx] - s[k]) / dx, sx = (at(i + 1, j) - at(i - 1, j) + at(i + 1, j + 1) - at(i - 1, j + 1)) / (4 * dx);
      const D = diffusivita(H[k], H[k + nx], sy, sx * sx, G, n); fy[k] = -D * sy; if (D > Dm) Dm = D;
    }
  }
  const dt = Math.min(dtMax, Dm > 0 ? (dx * dx) / (2 * 2 * n * Dm) : dtMax);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i;
    let div = 0;
    if (i + 1 < nx) div += fx[k]; if (i > 0) div -= fx[k - 1];
    if (j + 1 < ny) div += fy[k]; if (j > 0) div -= fy[k - nx];
    H[k] = Math.max(0, H[k] + dt * ((typeof M === 'number' ? M : M[k]) - div / dx));
  }
  return { dt };
}

// LA CUPOLA DI HALFAR (1981; forma di Bueler e altri 2005, J. Glaciol. 51 [a memoria, verificata qui sostituendola
// nell'equazione: prova I0]): letto piatto, M = 0, simmetria assiale,
//   H(r,t) = H0·(t0/t)^α·[1 − ((t0/t)^β·r/R0)^((n+1)/n)]^(n/(2n+1)),  α = 2/(5n+3), β = 1/(5n+3),
//   t0 = (β/Γ)·((2n+1)/(n+1))^n·R0^(n+1)/H0^(2n+1).
export function halfar(r, t, { H0, R0, A, n = 3, rho = 910, g = 9.81 }) {
  const G = (2 * A * Math.pow(rho * g, n)) / (n + 2), al = 2 / (5 * n + 3), be = 1 / (5 * n + 3);
  const t0 = (be / G) * Math.pow((2 * n + 1) / (n + 1), n) * Math.pow(R0, n + 1) / Math.pow(H0, 2 * n + 1);
  const x = Math.pow(t0 / t, be) * r / R0;
  return x >= 1 ? 0 : H0 * Math.pow(t0 / t, al) * Math.pow(1 - Math.pow(x, (n + 1) / n), n / (2 * n + 1));
}
export function tempoHalfar({ H0, R0, A, n = 3, rho = 910, g = 9.81 }) {
  const G = (2 * A * Math.pow(rho * g, n)) / (n + 2), be = 1 / (5 * n + 3);
  return (be / G) * Math.pow((2 * n + 1) / (n + 1), n) * Math.pow(R0, n + 1) / Math.pow(H0, 2 * n + 1);
}
