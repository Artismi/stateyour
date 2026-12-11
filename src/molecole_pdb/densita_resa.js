// densita_resa.js — LA DENSITÀ ELETTRONICA PER LA RESA: la stessa densità della scala quantistica (camera/quanti.js
// densitaAtomo: i gruppi di Slater, la cui superficie a 0,001 u.a. dà già i raggi degli ioni sciolti), per elemento, in
// due forme che escono dalla stessa funzione ρ(r):
//   · la TABELLA RADIALE di log₁₀ρ su log₂r (256 punti da 0,005 a 8 Å): la densità vera degli atomi da vicino, che lo
//     shader di vista_pieno.js somma atomo per atomo (la «promolecola», Hirshfeld 1977) sotto ~300 pm di schermo;
//   · il FATTORE DI FORMA f(k) = ∫ 4πr²·ρ(r)·sin(kr)/(kr) dr (elettroni; k in rad/Å), per trasformata di Fourier–Bessel
//     numerica della stessa ρ: il ruolo delle tabelle di Waasmaier e Kirfel 1995 (Acta Cryst. A51:416), ma dalla densità di
//     quanti.js, così la scala dei cristalli e quella dei quanti mostrano la stessa cosa. (NON una somma di gaussiane: un
//     fit introdurrebbe un errore suo, e la densità di Slater ha già una forma chiusa da tabulare; PROVATO E NON TENUTO: il
//     fit a minimi quadrati non negativi su 28 gaussiane non converge sull'errore relativo, la base è troppo collineare.)
//   · la densità di un cristallo come somma di Fourier sul reticolo reciproco: ρ(x) = Σ_g F_g·e^{i g·x},
//     F_g = (1/V)·Σⱼ fⱼ(|g|)·e^{−i g·rⱼ} (mineralogia_materia_condensata.md §4), da cui le frange (vista_pieno.js).
import { densitaAtomo, AU } from '../camera/quanti.js';
import { atomo } from '../camera/molecole_atomi.js';

const A0 = AU.a0 * 1e10; // Å
export const ISO = 0.001 / A0 ** 3; // e/Å³: la superficie a 0,001 u.a.
// la densità dell'atomo (o dello ione) in e/Å³ con r in Å, il numero di elettroni e il raggio a 0,001 u.a. (Å)
const fatte = new Map();
export function densitaElemento(Z, carica = 0) {
  const ch = `${Z}|${carica}`; if (fatte.has(ch)) return fatte.get(ch);
  const d = densitaAtomo(Z, carica), rho = (r) => d.rho(r / A0) / A0 ** 3;
  // f(k) su una griglia di k (0–40 rad/Å, passo 0,05), integrando su r in scala logaritmica (1200 punti da 10⁻⁴ a 20 Å)
  const nr = 1200, rr = new Float64Array(nr), w = new Float64Array(nr); for (let i = 0; i < nr; i++) { rr[i] = 1e-4 * (2e5) ** (i / (nr - 1)); }
  const dl = Math.log(2e5) / (nr - 1); for (let i = 0; i < nr; i++) w[i] = 4 * Math.PI * rr[i] ** 3 * rho(rr[i]) * dl * (i === 0 || i === nr - 1 ? 0.5 : 1); // (dr = r·d ln r)
  const dk = 0.05, nk = 801, fk = new Float64Array(nk);
  for (let j = 0; j < nk; j++) { const k = j * dk; let s = 0; for (let i = 0; i < nr; i++) { const x = k * rr[i]; s += w[i] * (x < 1e-6 ? 1 - (x * x) / 6 : Math.sin(x) / x); } fk[j] = s; }
  const f = (k) => { const x = k / dk; if (x >= nk - 1) return 0; const i = Math.floor(x), t = x - i; return fk[i] * (1 - t) + fk[i + 1] * t; };
  let lo = 0.05, hi = 10; for (let i = 0; i < 60; i++) { const m = 0.5 * (lo + hi); if (rho(m) > ISO) lo = m; else hi = m; }
  const out = { Z, carica, rho, f, N: fk[0], rIso: 0.5 * (lo + hi) }; fatte.set(ch, out); return out;
}
export const fattoreForma = (dens, k) => dens.f(k);
// LA TABELLA per lo shader: log₁₀ρ (e/Å³) a log₂r da log₂0,005 a log₂8, 256 punti; sotto 0,005 Å si tiene il valore lì
export const TABELLA = { n: 256, l0: Math.log2(0.005), l1: Math.log2(8) };
export function tabellaRadiale(dens) {
  const T = new Float32Array(TABELLA.n); for (let i = 0; i < TABELLA.n; i++) { const r = 2 ** (TABELLA.l0 + ((TABELLA.l1 - TABELLA.l0) * i) / (TABELLA.n - 1)); T[i] = Math.log10(Math.max(1e-30, dens.rho(r))); } return T;
}
// il raggio covalente (Cordero e altri 2008, molecole_atomi.js), Å: per i legami a bastoncino
const NUM = { H: 1, HE: 2, LI: 3, BE: 4, B: 5, C: 6, N: 7, O: 8, F: 9, NE: 10, NA: 11, MG: 12, AL: 13, SI: 14, P: 15, S: 16, CL: 17, AR: 18, K: 19, CA: 20, TI: 22, CR: 24, MN: 25, FE: 26, NI: 28, CU: 29, ZN: 30, BR: 35, KR: 36, I: 53, XE: 54 };
export const numeroAtomico = (E) => NUM[E] ?? 0;
export const raggioCovalente = (E) => { try { return atomo(NUM[E]).raggioCovalente; } catch { return 1.2; } };

// ---------- LA SOMMA DI FOURIER DI UN CRISTALLO
// I campi di ogni elemento e: Pₑ(x) = ρₑ(x)/⟨ρₑ⟩ (media 1), con i coefficienti Qₑ(g) = Wₑ·Fₑ(g)/Fₑ(0); Wₑ è il peso
// dell'elemento nel colore (la sua sezione disegnata nₑ·π rₑ², la stessa di tavolozzaOttica, normalizzata a somma 1).
// I vettori g = 2π·(A⁻¹)ᵀh nel sistema della cella (Å⁻¹); se ne tengono `quanti` (una metà di Friedel: il campo è reale e
// g, −g fanno 2·Re), scelti per importanza Σₑ|Qₑ(g)|·exp(−g²σ₀²/2) con σ₀ = 0,2 Å (A MANO: preferire i bassi ordini, che
// sono quelli che il filtro del pixel lascia passare per primi). Il resto è l'errore di troncamento: la risoluzione d_min.
// atomi: [{ e, f: [frazionarie] }], A (righe: componenti cartesiane delle colonne a, b, c), V, raggi: { E: Å }
// → { g: Float32Array(3·n), re: Float32Array(4·n), im: Float32Array(4·n), elementi: [E…≤4], W: [4], n, dMin }
export function fourierCristallo(atomi, A, V, raggi, { quanti = 160, gMax = 2 * Math.PI / 0.7, sigma0 = 0.2 } = {}) {
  const conta = {}; for (const a of atomi) conta[a.e] = (conta[a.e] || 0) + 1;
  let el = Object.keys(conta).map((E) => ({ E, n: conta[E] / V, s: Math.PI * (raggi[E] ?? 1.2) ** 2 })); el.forEach((x) => { x.w = x.n * x.s; });
  el.sort((u, v) => v.w - u.w); el = el.slice(0, 4); const Wt = el.reduce((s, x) => s + x.w, 0); el.forEach((x) => { x.W = x.w / Wt; x.G = densitaElemento(numeroAtomico(x.E)); });
  // il reticolo reciproco: righe di (A⁻¹)ᵀ·2π
  const [[a, b, c], [d, e, f], [g, h, i]] = A, D = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
  const Ai = [[(e * i - f * h) / D, (c * h - b * i) / D, (b * f - c * e) / D], [(f * g - d * i) / D, (a * i - c * g) / D, (c * d - a * f) / D], [(d * h - e * g) / D, (b * g - a * h) / D, (a * e - b * d) / D]];
  const gDi = (hh) => [0, 1, 2].map((r) => 2 * Math.PI * (Ai[0][r] * hh[0] + Ai[1][r] * hh[1] + Ai[2][r] * hh[2]));
  const lim = [0, 1, 2].map((q) => Math.ceil((gMax / (2 * Math.PI)) * Math.hypot(...A.map((row) => row[q])) + 1));
  const cand = [];
  for (let h0 = 0; h0 <= lim[0]; h0++) for (let h1 = -lim[1]; h1 <= lim[1]; h1++) for (let h2 = -lim[2]; h2 <= lim[2]; h2++) {
    if (h0 === 0 && (h1 < 0 || (h1 === 0 && h2 <= 0))) continue; // (metà di Friedel, senza g = 0)
    const hh = [h0, h1, h2], gv = gDi(hh), gg = Math.hypot(...gv); if (gg > gMax) continue;
    const re = [0, 0, 0, 0], im = [0, 0, 0, 0];
    el.forEach((x, q) => { const f0 = fattoreForma(x.G, 0), fk = fattoreForma(x.G, gg) / f0 / conta[x.E]; for (const at of atomi) { if (at.e !== x.E) continue; const ph = -2 * Math.PI * (hh[0] * at.f[0] + hh[1] * at.f[1] + hh[2] * at.f[2]); re[q] += x.W * fk * Math.cos(ph); im[q] += x.W * fk * Math.sin(ph); } });
    const imp = re.reduce((s, r, q) => s + Math.hypot(r, im[q]), 0) * Math.exp(-0.5 * gg * gg * sigma0 * sigma0);
    if (imp > 1e-5) cand.push({ gv, gg, re, im, imp });
  }
  cand.sort((u, v) => v.imp - u.imp); const scelti = cand.slice(0, quanti), n = scelti.length;
  const out = { g: new Float32Array(3 * n), re: new Float32Array(4 * n), im: new Float32Array(4 * n), elementi: el.map((x) => x.E), W: [0, 1, 2, 3].map((q) => el[q]?.W ?? 0), n, dMin: n ? (2 * Math.PI) / Math.max(...scelti.map((s) => s.gg)) : Infinity, candidati: cand.length };
  scelti.forEach((s, k) => { out.g.set(s.gv, 3 * k); out.re.set(s.re, 4 * k); out.im.set(s.im, 4 * k); });
  return out;
}
// il campo nel punto x (coordinate della cella, Å), filtrato: ogni termine per exp(−|g⊥|²σ²/2)/(1 − i g∥ ℓ) (vista dalla
// direzione d, nel sistema della cella). È la stessa formula dello shader di vista_pieno.js: qui per le prove.
// → { P: [Pₑ (media 1)], D: Σ Wₑ Pₑ }
export function campoCristallo(Fc, x, { sigma = 0, ell = 0, d = [0, 0, 1] } = {}) {
  const P = [0, 1, 2, 3].map((q) => (Fc.W[q] > 0 ? Fc.W[q] : 0));
  for (let k = 0; k < Fc.n; k++) { const g = [Fc.g[3 * k], Fc.g[3 * k + 1], Fc.g[3 * k + 2]], gp = g[0] * d[0] + g[1] * d[1] + g[2] * d[2], g2 = g[0] ** 2 + g[1] ** 2 + g[2] ** 2;
    const att = Math.exp(-0.5 * (g2 - gp * gp) * sigma * sigma), den = 1 + (gp * ell) ** 2, kr = att / den, ki = (att * gp * ell) / den; // 1/(1 − iγ) = (1 + iγ)/(1 + γ²)
    const ph = g[0] * x[0] + g[1] * x[1] + g[2] * x[2], c = Math.cos(ph), s = Math.sin(ph);
    for (let q = 0; q < 4; q++) { const ar = Fc.re[4 * k + q] * kr - Fc.im[4 * k + q] * ki, ai = Fc.re[4 * k + q] * ki + Fc.im[4 * k + q] * kr; P[q] += 2 * (ar * c - ai * s); } }
  return { P: P.map((v, q) => (Fc.W[q] > 0 ? v / Fc.W[q] : 0)), D: P.reduce((s, v) => s + v, 0) };
}
