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
// Facoltativi: Cw (scivolamento di Weertman, m·Pa⁻²·anno⁻¹: aggiunge la diffusività D_s = C_w·(ρg)²·H³·|∇s|, perché
// q_s = H·u_s e u_s = C_w·τ_b², τ_b = ρgH|∇s|; nella stabilità conta 2·D_s, la sua derivata lungo il gradiente);
// erosione { KG, l } (abbassa il letto b di K_G·u_s^l·dt, u_s al centro della cella); fisso (Uint8Array: H imposto).
// Unità: A in Pa⁻ⁿ·anno⁻¹ e dt in anni (fattoreGlen dà s⁻¹: moltiplicare per i secondi dell'anno).
export function passoGhiaccio(H, b, nx, ny, dx, dtMax, { A, n = 3, rho = 910, g = 9.81, M = 0, Cw = 0, erosione = null, fisso = null }) {
  const G = (2 * A * Math.pow(rho * g, n)) / (n + 2), N = nx * ny, s = new Float64Array(N);
  for (let k = 0; k < N; k++) s[k] = b[k] + H[k];
  const at = (i, j) => s[Math.min(ny - 1, Math.max(0, j)) * nx + Math.min(nx - 1, Math.max(0, i))];
  const fx = new Float64Array(N), fy = new Float64Array(N); let Dm = 0;
  const rg2 = rho * g * rho * g, scivolo = (Ha, Hb, a, c2) => { if (!Cw) return 0; const h = 0.5 * (Ha + Hb); return Cw * rg2 * h * h * h * Math.sqrt(a * a + c2); };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i;
    if (i + 1 < nx) { // faccia tra (i,j) e (i+1,j)
      const sx = (s[k + 1] - s[k]) / dx, sy = (at(i, j + 1) - at(i, j - 1) + at(i + 1, j + 1) - at(i + 1, j - 1)) / (4 * dx);
      const D = diffusivita(H[k], H[k + 1], sx, sy * sy, G, n), Ds = scivolo(H[k], H[k + 1], sx, sy * sy);
      fx[k] = -(D + Ds) * sx; if (n * D + 2 * Ds > Dm) Dm = n * D + 2 * Ds;
    }
    if (j + 1 < ny) {
      const sy = (s[k + nx] - s[k]) / dx, sx = (at(i + 1, j) - at(i - 1, j) + at(i + 1, j + 1) - at(i - 1, j + 1)) / (4 * dx);
      const D = diffusivita(H[k], H[k + nx], sy, sx * sx, G, n), Ds = scivolo(H[k], H[k + nx], sy, sx * sx);
      fy[k] = -(D + Ds) * sy; if (n * D + 2 * Ds > Dm) Dm = n * D + 2 * Ds;
    }
  }
  const dt = Math.min(dtMax, Dm > 0 ? (dx * dx) / (2 * 2 * Dm) : dtMax); // Dm è già la diffusività linearizzata
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i;
    let div = 0;
    if (i + 1 < nx) div += fx[k]; if (i > 0) div -= fx[k - 1];
    if (j + 1 < ny) div += fy[k]; if (j > 0) div -= fy[k - nx];
    if (fisso && fisso[k]) continue;
    H[k] = Math.max(0, H[k] + dt * ((typeof M === 'number' ? M : M[k]) - div / dx));
  }
  if (erosione && Cw) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i; if (H[k] <= 0) continue;
    const gx = (at(i + 1, j) - at(i - 1, j)) / (2 * dx), gy = (at(i, j + 1) - at(i, j - 1)) / (2 * dx), tb = rho * g * H[k] * Math.hypot(gx, gy);
    b[k] -= dt * erosioneGlaciale(velocitaScivolamento(tb, Cw), erosione);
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

// COSTANTI LETTE (dossier 15 §8).
// A(T) di Glen, n = 3: tabella di Cuffey e Paterson 2010 p. 75 (letta come riportata nel codice di ISSM, cuffey.m),
// in Pa⁻³·s⁻¹; Q = 60 kJ/mol sotto −10 °C, 115 kJ/mol sopra (Cuffey e Paterson come citati in J. Glaciol. 60(220), 2014).
export const CUFFEY_T = [-50, -45, -40, -35, -30, -25, -20, -15, -10, -5, -2, 0];
export const CUFFEY_A = [2.6e-27, 5.2e-27, 1.0e-26, 2.0e-26, 3.7e-26, 6.8e-26, 1.2e-25, 2.1e-25, 3.5e-25, 9.3e-25, 1.7e-24, 2.4e-24];
export function fattoreGlen(Tc) {
  // tra due nodi: Arrhenius che passa per entrambi (log A lineare in 1/T), continuo ed esatto ai nodi; fuori tabella la Q
  // del lato (60 o 115 kJ/mol)
  const R = 8.314, K = (t) => t + 273.15, n = CUFFEY_T.length;
  if (Tc <= CUFFEY_T[0]) return CUFFEY_A[0] * Math.exp((-6e4 / R) * (1 / K(Tc) - 1 / K(CUFFEY_T[0])));
  if (Tc >= CUFFEY_T[n - 1]) return CUFFEY_A[n - 1] * Math.exp((-1.15e5 / R) * (1 / K(Tc) - 1 / K(CUFFEY_T[n - 1])));
  const i = CUFFEY_T.findIndex((t) => t >= Tc), t0 = CUFFEY_T[i - 1], t1 = CUFFEY_T[i];
  const w = (1 / K(Tc) - 1 / K(t0)) / (1 / K(t1) - 1 / K(t0));
  return Math.exp((1 - w) * Math.log(CUFFEY_A[i - 1]) + w * Math.log(CUFFEY_A[i]));
}
// Scivolamento sul fondo (Weertman, come in iSOSIA: Brædstrup e altri 2016, ESurf 4): u_s = C_w·τ_b², C_w = 2·10⁻⁹ m·Pa⁻²·anno⁻¹.
// Erosione glaciale: ė = K_G·u_s^l, l = 0,65 e K_G = 10⁻⁴ (u_s ed ė in m/anno), adattamento a 38 ghiacciai (Cook e altri
// 2020, Nat. Commun. 11:759); i singoli ghiacciai danno l da 1 a 2,6 (dossier 15 §8): la legge è la più incerta del modulo.
export const SCIVOLA = { Cw: 2e-9, KG: 1e-4, l: 0.65 };
export const velocitaScivolamento = (taub, Cw = SCIVOLA.Cw) => Cw * taub * taub;
export const erosioneGlaciale = (us, { KG, l } = SCIVOLA) => KG * Math.pow(Math.abs(us), l);
