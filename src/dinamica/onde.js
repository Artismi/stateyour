// LE ONDE DEL MARE: superficie sintetizzata dallo spettro di mare completamente sviluppato (Pierson e Moskowitz 1964)
// con la sintesi di Fourier di Tessendorf 2001 (fonti nel dossier 16 §5; costanti [a memoria] finché non lette):
//   S(ω) = α·g²·ω⁻⁵·exp(−β·(ω0/ω)⁴), α = 8,1·10⁻³, β = 0,74, ω0 = g/U (U vento a 19,5 m);
//   dispersione in acque profonde ω² = g·k; spettro in k: S(k) = S(ω)·dω/dk = S(ω)·g/(2ω);
//   spreading direzionale D(θ) = (2/π)·cos²(θ − θ_vento) per |θ − θ_vento| < π/2 (le onde vanno col vento);
//   spettro 2D F(kx, ky) = S(k)·D(θ)/k.
// Derivato qui: m0 = ∫S dω = α·U⁴/(4β·g²), altezza significativa Hs = 4√m0 = 2√(α/β)·U²/g ≈ 0,209·U²/g.
// Sintesi: ampiezza di ogni modo fissata (|ĥ| = √(F·Δk²)), fase casuale con seme: la varianza della superficie è
// esattamente Σ F·Δk² (nessuno scarto statistico); il campo è reale perché ĥ(−k) = conj(ĥ(k)).
// Evoluzione: ogni modo ruota con ω(k), così la superficie si muove nel tempo come il mare vero.
import { fft } from './flessione.js';

export const PM = { alfa: 8.1e-3, beta: 0.74 };
export const altezzaSignificativa = (U, g = 9.81, c = PM) => 2 * Math.sqrt(c.alfa / c.beta) * (U * U) / g;

export function spettro2D(kx, ky, U, dirVento, g = 9.81, c = PM) {
  const k = Math.hypot(kx, ky); if (k === 0) return 0;
  const w = Math.sqrt(g * k), w0 = g / U, S = c.alfa * g * g * Math.pow(w, -5) * Math.exp(-c.beta * Math.pow(w0 / w, 4)), Sk = (S * g) / (2 * w);
  let d = Math.atan2(ky, kx) - dirVento; d = Math.atan2(Math.sin(d), Math.cos(d));
  const D = Math.abs(d) < Math.PI / 2 ? (2 / Math.PI) * Math.cos(d) ** 2 : 0;
  return (Sk * D) / k;
}

function generatore(seme) { let s = seme >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return (s + 0.5) / 4294967296; }; }

// M×M modi su un riquadro di lato L (m, periodico). Ritorna { quota(t), pendenze(t), varianzaAttesa }:
// quota e pendenze (∂η/∂x, ∂η/∂y) su M² punti, Float64Array.
export function mare({ M, L, U, dirVento = 0, seme = 1, g = 9.81 }) {
  const dk = (2 * Math.PI) / L, A = new Float64Array(M * M), F = new Float64Array(M * M), kxA = new Float64Array(M * M), kyA = new Float64Array(M * M);
  const caso = generatore(seme); let varianza = 0;
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
    const q = j * M + i, kx = (i <= M / 2 ? i : i - M) * dk, ky = (j <= M / 2 ? j : j - M) * dk; kxA[q] = kx; kyA[q] = ky;
    // ogni modo è un'onda a·cos(k·x − ωt + φ) che corre lungo k: varianza a²/2 = F(k)·Δk², dunque a = √(2F·Δk²);
    // i modi al Nyquist si lasciano a zero (non hanno coppia)
    if (i === M / 2 || j === M / 2) continue;
    A[q] = Math.sqrt(2 * spettro2D(kx, ky, U, dirVento, g) * dk * dk);
    F[q] = 2 * Math.PI * caso();
  }
  for (let q = 0; q < M * M; q++) varianza += (A[q] * A[q]) / 2; // = Σ F·Δk²: varianza esatta della superficie
  const campo = (t, comp) => {
    const re = new Float64Array(M * M), im = new Float64Array(M * M);
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
      const q = j * M + i; if (!A[q]) continue;
      // coppia hermitiana: il modo q ha fase φ_q + ω t sul verso del vento; il suo opposto si costruisce coniugato
      const ii = (M - i) % M, jj = (M - j) % M, qo = jj * M + ii;
      const k = Math.hypot(kxA[q], kyA[q]), w = Math.sqrt(g * k);
      // ognuna delle due metà porta a/2 con fase ±: η = a·cos(k·x − ωt + φ)
      const ph = F[q] - w * t , c = Math.cos(ph) * (A[q] / 2), s = Math.sin(ph) * (A[q] / 2);
      // componente: 0 quota, 1 ∂/∂x (moltiplica per i·kx), 2 ∂/∂y (i·ky)
      const kk = comp === 1 ? kxA[q] : comp === 2 ? kyA[q] : 0;
      let r1 = c, i1 = s; if (comp) { r1 = -s * kk; i1 = c * kk; }
      re[q] += r1; im[q] += i1; re[qo] += r1; im[qo] -= i1;
    }
    for (let j = 0; j < M; j++) fft(re, im, M, j * M, 1, true);
    for (let i = 0; i < M; i++) fft(re, im, M, i, M, true);
    return re; // somma inversa non normalizzata = Σ ĥ e^{ikx}: già la superficie
  };
  return { quota: (t = 0) => campo(t, 0), pendenze: (t = 0) => [campo(t, 1), campo(t, 2)], varianzaAttesa: varianza, M, L };
}
