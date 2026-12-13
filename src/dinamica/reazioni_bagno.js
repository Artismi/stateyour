// reazioni_bagno.js — LE REAZIONI DI reazioni.js DENTRO IL BAGNO CHE SI MUOVE (compito 6a; dossier research_notes/
// Ricerca e sviluppo/6_reazioni_raf_protocellule.md). reazioni.js fa la chimica «ben mescolata» (Gillespie 1977): ogni
// coppia può reagire con la stessa probabilità ovunque sia. Nel bagno le molecole si muovono per diffusione, e due
// molecole reagiscono solo se si incontrano. Qui: il modello di Doi (1976) [a memoria] — A e B reagiscono con frequenza λ
// quando distano meno di ϱ — su particelle browniane in una scatola periodica, con
//   · k₁ macroscopica da λ, ϱ, D = D_A + D_B (Erban e Chapman 2009, Phys. Biol. 6, 046001, eq. 31 [letto, riassunto]):
//       k₁ = 4πD (ϱ − √(D/λ) tanh(ϱ √(λ/D)));  λ → ∞ dà Smoluchowski 4πDϱ (il limite di diffusione);
//   · la reazione inversa C → A + B con la coppia messa a caso uniforme nella sfera di raggio ϱ. Bilancio dettagliato del
//     passo discreto [derivato, §0]: con p₊ = 1 − e^(−λΔt) per coppia nella sfera e p₋ per C, l'equilibrio è
//     [C]/([A][B]) = V_ϱ p₊ / p₋ esattamente (i moti browniani lasciano uniforme la distribuzione di ogni particella
//     libera); si sceglie p₋ = V_ϱ p₊ / K con K = k₊/k₋ di reazioni.js, così la costante d'equilibrio è quella della tabella
//     delle energie (k₊/k₋ = e^(−Δg)), qualunque sia λ;
//   · D dalla legge di Stokes–Einstein con la viscosità di mW misurata nel compito 4, riportata al tempo vero col fattore
//     s del bagno (η_vera = s·η_mW, perché mW corre s volte più in fretta).
// Aggancio (dichiarato, non fatto): per una reazione bimolecolare di reazioni.js, parametriDoi({ kp: x.kp1, km: x.km1,
// rA, rB }) dà λ, ϱ, p₋, o dice che k₊ supera il limite di diffusione (allora nel bagno la reazione va alla velocità
// dell'incontro, e la chimica ben mescolata la sopravvaluta).
import { TRASPORTO_MW_298, FATTORE_TEMPO_MW } from './trasporto_mw.js';
import { mulberry32 } from './granelli.js';

export const KB = 1.380649e-23, NA = 6.02214076e23;
/** m³/s per molecola da M⁻¹s⁻¹. */
export const daMolare = (k) => k / (1000 * NA);

/** Coefficiente di diffusione (m²/s) di una sfera di raggio r (m) a T (K): Stokes–Einstein con aderenza, η = s·η_mW. */
export function diffusioneStokesEinstein(r, T = 298.15) {
  const eta = TRASPORTO_MW_298.eta.valore * FATTORE_TEMPO_MW.s;
  return (KB * T) / (6 * Math.PI * eta * r);
}

/** k₁ del modello di Doi (m³/s): Erban e Chapman 2009 eq. 31. */
export function kDoi(lambda, rho, D) {
  if (!isFinite(lambda)) return 4 * Math.PI * D * rho;
  const q = Math.sqrt(lambda / D);
  return 4 * Math.PI * D * (rho - Math.tanh(rho * q) / q);
}

/** λ tale che kDoi(λ) = k (bisezione in scala logaritmica, 200 dimezzamenti); Infinity se k ≥ 4πDϱ. */
export function lambdaDaK(k, rho, D) {
  if (k >= 4 * Math.PI * D * rho) return Infinity;
  let lo = 0, hi = 1;
  while (kDoi(hi, rho, D) < k) hi *= 2;
  for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (kDoi(m, rho, D) < k) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

/** I parametri del passo discreto da k₊ (M⁻¹s⁻¹), k₋ (s⁻¹), i raggi (m) e Δt (s). */
export function parametriDoi({ kp, km, rA, rB, DA = null, DB = null, dt, T = 298.15 }) {
  const Da = DA ?? diffusioneStokesEinstein(rA, T), Db = DB ?? diffusioneStokesEinstein(rB, T), D = Da + Db, rho = rA + rB;
  const k1 = daMolare(kp), limite = 4 * Math.PI * D * rho, limitata = k1 >= limite;
  const lambda = lambdaDaK(Math.min(k1, limite), rho, D);
  const pPiu = isFinite(lambda) ? -Math.expm1(-lambda * dt) : 1;
  const K = k1 / km, Vrho = (4 / 3) * Math.PI * rho ** 3, pMeno = (Vrho * pPiu) / K;
  return { DA: Da, DB: Db, D, rho, lambda, pPiu, pMeno, K, Vrho, limite, limitata, kEfficace: Math.min(k1, limite), s: Math.sqrt(2 * D * dt) };
}

/** Correzione di taglia finita della scatola periodica per un pozzo diffusivo (Hasimoto 1959 [a memoria]; la stessa
 *  somma di Ewald di Yeh e Hummer 2004): k_L = k (1 − ξ k/(4πD L)), ξ = 2,837297, al primo ordine. */
export const XI = 2.837297;
export const kScatola = (k, D, L) => k * (1 - (XI * k) / (4 * Math.PI * D * L));

/** Dinamica browniana con le reazioni A + B ⇌ C di Doi. Unità coerenti a scelta (qui nm e ns nei test).
 *  o: { nA, nB, nC, L, DA, DB, DC, rho, pPiu, pMeno, dt, passi, seme, reinserisci (true: A+B → di nuovo A e B a caso
 *  uniforme, per la velocità stazionaria), ogni (campiona i numeri ogni tanti passi) } → { eventi, inversi, serie } */
export function simulaDoi(o) {
  const { L, rho, pPiu, pMeno = 0, dt, passi, seme = 1, reinserisci = false, ogni = 100 } = o;
  const caso = mulberry32(seme);
  let gauss2 = null;
  const gauss = () => { if (gauss2 !== null) { const g = gauss2; gauss2 = null; return g; } const u = 1 - caso(), v = caso(), r = Math.sqrt(-2 * Math.log(u)); gauss2 = r * Math.sin(2 * Math.PI * v); return r * Math.cos(2 * Math.PI * v); };
  // tipo 0 = A, 1 = B, 2 = C; posizioni in [0, L)
  const tipo = [], x = [];
  const metti = (t, p) => { tipo.push(t); x.push(p ?? [caso() * L, caso() * L, caso() * L]); };
  for (let i = 0; i < o.nA; i++) metti(0); for (let i = 0; i < o.nB; i++) metti(1); for (let i = 0; i < (o.nC || 0); i++) metti(2);
  const sig = [Math.sqrt(2 * o.DA * dt), Math.sqrt(2 * o.DB * dt), Math.sqrt(2 * (o.DC ?? 0) * dt)];
  const avvolgi = (v) => v - L * Math.floor(v / L), mi = (d) => d - L * Math.round(d / L);
  if (L < 3 * rho) throw new Error('scatola troppo piccola: serve L ≥ 3ϱ');
  const nc = Math.floor(L / rho), lc = L / nc, rho2 = rho * rho;
  let eventi = 0, inversi = 0; const serie = [];
  for (let n = 0; n < passi; n++) {
    // 1. moto browniano
    for (let i = 0; i < x.length; i++) { const s = sig[tipo[i]]; if (s) for (let d = 0; d < 3; d++) x[i][d] = avvolgi(x[i][d] + s * gauss()); }
    // 2. dissociazioni C → A + B (prima delle associazioni: una C nata in questo passo non si scioglie subito). Le due
    //    particelle nate qui NON reagiscono nello stesso passo: ogni candidato fa al più una mossa per passo, come nello schema
    //    reversibile di Fröhner & Noé 2018 (J Phys Chem B 122:11240) [a memoria]; senza questo, a p₊ = 1 la coppia appena
    //    sciolta (è dentro ϱ per costruzione) si riuniva subito e il bilancio dettagliato saltava (dossier 6 §a.2).
    const nati = new Set();
    if (pMeno > 0) for (let i = x.length - 1; i >= 0; i--) if (tipo[i] === 2 && caso() < pMeno) {
      let u; do { u = [2 * caso() - 1, 2 * caso() - 1, 2 * caso() - 1]; } while (u[0] ** 2 + u[1] ** 2 + u[2] ** 2 > 1);
      const c = x[i]; tipo[i] = 0; x[i] = c.map((v, d) => avvolgi(v + (u[d] * rho) / 2)); metti(1, c.map((v, d) => avvolgi(v - (u[d] * rho) / 2))); nati.add(i); nati.add(x.length - 1); inversi++;
    }
    // 3. associazioni A + B → C: griglia di celle ≥ ϱ; ogni A prende il primo B libero nella sfera (ordine fisso)
    const celle = new Map(), chiave = (p) => { const a = Math.floor(p[0] / lc) % nc, b = Math.floor(p[1] / lc) % nc, c = Math.floor(p[2] / lc) % nc; return (a * nc + b) * nc + c; };
    for (let i = 0; i < x.length; i++) if (tipo[i] === 1 && !nati.has(i)) { const k = chiave(x[i]); if (!celle.has(k)) celle.set(k, []); celle.get(k).push(i); }
    const via = new Set(); const nuovi = [];
    for (let i = 0; i < x.length; i++) if (tipo[i] === 0 && !nati.has(i)) {
      const a = Math.floor(x[i][0] / lc), b = Math.floor(x[i][1] / lc), c = Math.floor(x[i][2] / lc);
      let preso = -1;
      for (let da = -1; da <= 1 && preso < 0; da++) for (let db = -1; db <= 1 && preso < 0; db++) for (let dc = -1; dc <= 1 && preso < 0; dc++) {
        const k = ((((a + da + nc) % nc) * nc + ((b + db + nc) % nc)) * nc + ((c + dc + nc) % nc)), lista = celle.get(k); if (!lista) continue;
        for (const j of lista) { if (via.has(j)) continue; const dx = mi(x[j][0] - x[i][0]), dy = mi(x[j][1] - x[i][1]), dz = mi(x[j][2] - x[i][2]);
          if (dx * dx + dy * dy + dz * dz < rho2 && caso() < pPiu) { preso = j; nuovi.push([i, j, [avvolgi(x[i][0] + dx / 2), avvolgi(x[i][1] + dy / 2), avvolgi(x[i][2] + dz / 2)]]); break; } }
      }
      if (preso >= 0) { via.add(i); via.add(preso); eventi++; }
    }
    if (nuovi.length) {
      if (reinserisci) for (const [i, j] of nuovi) { x[i] = [caso() * L, caso() * L, caso() * L]; x[j] = [caso() * L, caso() * L, caso() * L]; }
      else { const togli = new Set(); for (const [i, j, c] of nuovi) { tipo[i] = 2; x[i] = c; togli.add(j); }
        for (let i = x.length - 1; i >= 0; i--) if (togli.has(i)) { tipo.splice(i, 1); x.splice(i, 1); } }
    }
    if (n % ogni === 0) { let c = 0; for (const t of tipo) if (t === 2) c++; serie.push(c); }
  }
  return { eventi, inversi, serie };
}
