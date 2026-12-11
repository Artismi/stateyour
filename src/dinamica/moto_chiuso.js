// moto_chiuso.js — IL MOTO TERMICO IN FORMA CHIUSA (PROGETTO_DINAMICA.md, regime A): spostamenti che sono funzioni pure del
// tempo τ (fs), senza storia, quindi uguali avanti e indietro, in pausa e da qualunque strada ci si arrivi.
//   · L'AGITAZIONE NELLA GABBIA (molecole fuori dalla dinamica vera): il processo stazionario gaussiano dell'oscillatore di
//     Langevin (frequenza propria ω₀, attrito γ), il cui spettro è S(ω) ∝ 1/((ω₀² − ω²)² + γ²ω²) (Uhlenbeck e Ornstein 1930;
//     Chandrasekhar 1943), scritto con il METODO SPETTRALE di Rice (1944): x(τ) = Σₖ aₖ cos ωₖτ + bₖ sin ωₖτ con ωₖ tratte
//     dallo spettro e aₖ, bₖ gaussiane di varianza σ²/K. È gaussiano e stazionario per ogni K, con la varianza σ² esatta; K
//     dice quanto lo spettro è ben campionato (K = 4: A MANO, dichiarato, è solo calcolo).
//   · LA ROTAZIONE LIBERA (gas): il vettore di rotazione cresce come ω·τ, ω di Maxwell–Boltzmann per asse.
//   · GLI ATOMI DEI SOLIDI: oscillatori di Einstein, a cos ωτ + b sin ωτ con a, b gaussiane di varianza ⟨u²⟩ per asse.
// Il caso viene da serie(indirizzo, nome): la stessa cella ha sempre lo stesso moto.
import { esp, ln, sen, cosen } from './mate.js'; // (le trascendenti del progetto: gli stessi bit su ogni motore)
export const K_SPETTRO = 4;

const tabelle = new Map();
// la funzione di ripartizione dello spettro in x = ω/ω₀, per q = γ/ω₀ (griglia logaritmica, trapezi)
function tabella(q) {
  const ch = q.toPrecision(4); let t = tabelle.get(ch); if (t) return t;
  const n = 2048, x = new Float64Array(n), F = new Float64Array(n), S = (v) => 1 / ((1 - v * v) * (1 - v * v) + q * q * v * v);
  for (let i = 0; i < n; i++) x[i] = esp(ln(1e-3) + (i / (n - 1)) * (ln(1e3) - ln(1e-3)));
  for (let i = 1; i < n; i++) F[i] = F[i - 1] + 0.5 * (S(x[i]) + S(x[i - 1])) * (x[i] - x[i - 1]);
  for (let i = 0; i < n; i++) F[i] /= F[n - 1];
  t = { x, F }; if (tabelle.size > 200) tabelle.clear(); tabelle.set(ch, t); return t;
}
function inversa(t, u) { let lo = 0, hi = t.F.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (t.F[m] < u) lo = m; else hi = m; }
  const f = (u - t.F[lo]) / Math.max(1e-300, t.F[hi] - t.F[lo]); return t.x[lo] + f * (t.x[hi] - t.x[lo]); }

/** Un generatore di numeri da una serie: uniformi in (0,1) e gaussiane (Box–Muller), in ordine. */
export function caso(s, base) { let i = base; const u = () => Math.min(1 - 1e-12, Math.max(1e-12, s(i++))); return { u, g: () => Math.sqrt(-2 * ln(u())) * cosen(2 * Math.PI * u()) }; }

/** L'agitazione nella gabbia: tre assi, varianza σ² per asse, ω₀ e γ in 1/fs. */
export function gabbia(r, sigma, omega0, gamma) {
  const t = tabella(gamma / omega0), om = new Float64Array(3 * K_SPETTRO), a = new Float64Array(3 * K_SPETTRO), b = new Float64Array(3 * K_SPETTRO), s = sigma / Math.sqrt(K_SPETTRO);
  for (let k = 0; k < 3 * K_SPETTRO; k++) { om[k] = omega0 * inversa(t, r.u()); a[k] = s * r.g(); b[k] = s * r.g(); }
  return { om, a, b };
}
/** La rotazione libera: ω per asse (rad/fs). */
export const rotore = (r, sw) => ({ w: [sw * r.g(), sw * r.g(), sw * r.g()] });
/** L'oscillatore di Einstein: ⟨u²⟩ per asse = su², ω in 1/fs. */
export const einstein = (r, su, om) => ({ om, a: [su * r.g(), su * r.g(), su * r.g()], b: [su * r.g(), su * r.g(), su * r.g()] });

/** Il valore al tempo τ (fs) in out[0..2]. */
export function valore(P, tau, out = [0, 0, 0]) {
  if (P.w) { for (let e = 0; e < 3; e++) out[e] = P.w[e] * tau; return out; }
  if (typeof P.om === 'number') { const c = cosen(P.om * tau), s = sen(P.om * tau); for (let e = 0; e < 3; e++) out[e] = P.a[e] * c + P.b[e] * s; return out; }
  for (let e = 0; e < 3; e++) { let v = 0; for (let k = 0; k < K_SPETTRO; k++) { const j = e * K_SPETTRO + k; v += P.a[j] * cosen(P.om[j] * tau) + P.b[j] * sen(P.om[j] * tau); } out[e] = v; }
  return out;
}
