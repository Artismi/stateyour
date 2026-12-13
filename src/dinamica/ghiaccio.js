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

// PASSO SEMI-IMPLICITO (ADI di Peaceman–Rachford, diffusività congelata al passo): l'esplicito vuole dt ~ 10⁻³ anni su
// celle da 50 m (5 minuti per 300 anni su 128²); qui la parte diffusiva è implicita per direzioni, due mezzi passi
// tridiagonali, e dt si sceglie per l'accuratezza (prova I5). D sulle facce come nel passo esplicito (deformazione +
// scivolamento). Lo spessore resta ≥ 0 (taglio dichiarato: la massa tolta al margine è quella che lo schema farebbe
// negativa).
function tridiag(a, b, c, d, n) {
  for (let i = 1; i < n; i++) { const m = a[i] / b[i - 1]; b[i] -= m * c[i - 1]; d[i] -= m * d[i - 1]; }
  d[n - 1] /= b[n - 1]; for (let i = n - 2; i >= 0; i--) d[i] = (d[i] - c[i] * d[i + 1]) / b[i];
  return d;
}
// smax (dossier 23): pendenza massima usata in D. La SIA vale per pendenze piccole; su una parete vista a griglia grossa
// (S fino a 6) D esplode e il passo adattivo va a zero. Default: nessun limite (le prove I restano quelle).
export function passoGhiaccioImplicito(H, b, nx, ny, dx, dt, { A, n = 3, rho = 910, g = 9.81, M = 0, Cw = 0, fisso = null, smax = Infinity }) {
  const G = (2 * A * Math.pow(rho * g, n)) / (n + 2), N = nx * ny, rg2 = rho * g * rho * g;
  const s = (k) => b[k] + H[k], Mk = (k) => (typeof M === 'number' ? M : M[k]);
  const at = (i, j) => s(Math.min(ny - 1, Math.max(0, j)) * nx + Math.min(nx - 1, Math.max(0, i)));
  const Dx = new Float64Array(N), Dy = new Float64Array(N); // Dx[k]: faccia (i,j)|(i+1,j); Dy[k]: (i,j)|(i,j+1)
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i;
    if (i + 1 < nx) { const sx = (s(k + 1) - s(k)) / dx, sy = (at(i, j + 1) - at(i, j - 1) + at(i + 1, j + 1) - at(i + 1, j - 1)) / (4 * dx), h = Math.min(0.5 * (H[k] + H[k + 1]), sx < 0 ? H[k] : H[k + 1]), m2 = Math.min(sx * sx + sy * sy, smax * smax); // spessore di faccia limitato da quello a monte (§3)
      Dx[k] = h > 0 ? G * Math.pow(h, n + 2) * Math.pow(m2, (n - 1) / 2) + Cw * rg2 * h * h * h * Math.sqrt(m2) : 0; }
    if (j + 1 < ny) { const sy = (s(k + nx) - s(k)) / dx, sx = (at(i + 1, j) - at(i - 1, j) + at(i + 1, j + 1) - at(i - 1, j + 1)) / (4 * dx), h = Math.min(0.5 * (H[k] + H[k + nx]), sy < 0 ? H[k] : H[k + nx]), m2 = Math.min(sx * sx + sy * sy, smax * smax);
      Dy[k] = h > 0 ? G * Math.pow(h, n + 2) * Math.pow(m2, (n - 1) / 2) + Cw * rg2 * h * h * h * Math.sqrt(m2) : 0; }
  }
  const r = dt / (2 * dx * dx), m = Math.max(nx, ny), a = new Float64Array(m), bb = new Float64Array(m), c = new Float64Array(m), d = new Float64Array(m);
  // operatore lungo una direzione applicato esplicitamente: Lx(s) in k
  const Lx = (k, i) => (i + 1 < nx ? Dx[k] * (s(k + 1) - s(k)) : 0) - (i > 0 ? Dx[k - 1] * (s(k) - s(k - 1)) : 0);
  const Ly = (k, j) => (j + 1 < ny ? Dy[k] * (s(k + nx) - s(k)) : 0) - (j > 0 ? Dy[k - nx] * (s(k) - s(k - nx)) : 0);
  const Hs = new Float64Array(N);
  // mezzo passo 1: implicito in x, esplicito in y
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i, dl = i > 0 ? Dx[k - 1] : 0, dr = i + 1 < nx ? Dx[k] : 0;
      if (fisso && fisso[k]) { a[i] = 0; c[i] = 0; bb[i] = 1; d[i] = H[k]; continue; }
      a[i] = -r * dl; c[i] = -r * dr; bb[i] = 1 + r * (dl + dr);
      // la parte del letto (b) va a destra: −r·[dr(b_{i+1} − b_i) − dl(b_i − b_{i−1})] con segno +
      const lb = (i + 1 < nx ? dr * (b[k + 1] - b[k]) : 0) - (i > 0 ? dl * (b[k] - b[k - 1]) : 0);
      d[i] = H[k] + r * Ly(k, j) + r * lb + 0.5 * dt * Mk(k);
    }
    tridiag(a, bb, c, d, nx); for (let i = 0; i < nx; i++) Hs[j * nx + i] = Math.max(0, d[i]);
  }
  const H0 = Float64Array.from(H); H.set(Hs);
  // mezzo passo 2: implicito in y, esplicito in x (con H*)
  const out = new Float64Array(N);
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      const k = j * nx + i, dl = j > 0 ? Dy[k - nx] : 0, dr = j + 1 < ny ? Dy[k] : 0;
      if (fisso && fisso[k]) { a[j] = 0; c[j] = 0; bb[j] = 1; d[j] = H0[k]; continue; }
      a[j] = -r * dl; c[j] = -r * dr; bb[j] = 1 + r * (dl + dr);
      const lb = (j + 1 < ny ? dr * (b[k + nx] - b[k]) : 0) - (j > 0 ? dl * (b[k] - b[k - nx]) : 0);
      d[j] = Hs[k] + r * Lx(k, i) + r * lb + 0.5 * dt * Mk(k);
    }
    tridiag(a, bb, c, d, ny); for (let j = 0; j < ny; j++) out[j * nx + i] = Math.max(0, d[j]);
  }
  H.set(out);
  return { dt };
}

// Passo adattivo (dossier 17 §3): il passo semi-implicito congela D = D(H) per tutto il passo, ma D ∝ H³…H⁵; dove il ghiaccio
// cresce in fretta (un letto ripido che scivola: D ~ 10⁴ m²/anno) il congelamento non regge e lo schema esplode. Qui il
// passo si spezza in sotto-passi con dt·D_max/dx² ≤ rMax, ricalcolando D a ogni sotto-passo. rMax è un parametro numerico,
// non fisico: si sceglie con la prova I6 (convergenza al dimezzare di rMax).
export const PASSI_TAGLIATI = { n: 0 };
export function passoGhiaccioAdattivo(H, b, nx, ny, dx, dt, opz, rMax = 1) {
  const { A, n = 3, rho = 910, g = 9.81, Cw = 0, smax = Infinity } = opz, G = (2 * A * Math.pow(rho * g, n)) / (n + 2), rg2 = rho * g * rho * g;
  let t = 0, passi = 0;
  while (t < dt) {
    let Dm = 0;
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const k = j * nx + i; if (H[k] <= 0) continue;
      const sx = (b[k + 1] + H[k + 1] - b[k] - H[k]) / dx, sy = (b[k + nx] + H[k + nx] - b[k] - H[k]) / dx, m2 = Math.min(sx * sx + sy * sy, smax * smax), h = H[k];
      Dm = Math.max(Dm, G * Math.pow(h, n + 2) * Math.pow(m2, (n - 1) / 2) + Cw * rg2 * h * h * h * Math.sqrt(m2));
    }
    const h = Math.min(dt - t, Dm > 0 ? (rMax * dx * dx) / Dm : dt);
    passoGhiaccioImplicito(H, b, nx, ny, dx, h, opz); t += h; passi++;
    if (opz.maxPassi && passi >= opz.maxPassi) { PASSI_TAGLIATI.n++; break; } // tetto (dossier 23): il resto del passo è saltato, dichiarato
  }
  return passi;
}
