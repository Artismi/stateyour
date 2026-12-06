// ciclo.js — I MATTONI IN UNA POZZA CHE SI ASCIUGA E SI RIEMPIE: bilancio sorgente–pozzo in regime B (stazionario) e in
// regime A (ciclo periodico in forma chiusa). Dossier: research_notes/Vita/2_pozzi_cicli.md.
//
// MODELLO (la forma della pozza di Pearce, Pudritz, Semenov e Henning 2017, PNAS 114, 11327: una colonna d'acqua che
// riceve, distrugge e perde i soluti, con le fasi umida e secca). Per unità di area, la quantità n (mol/m²) di una specie:
//     dn/dt = Φ(t) − k(t)·n,        c = n / (1000·h)  (mol/L, h in m)
// con Φ la sorgente (mol/m²/s: pioggia di meteoriti, sintesi nella colonna, apporto del fiume) e k la somma dei pozzi
// del primo ordine: in fase UMIDA k_u = k_idrolisi(T_u, pH) [+ fotolisi in acqua] + v/h (filtrazione nel suolo, v in m/s);
// in fase SECCA k_s = k_secco (fotolisi del residuo esposto; l'idrolisi si ferma perché manca l'acqua).
// I pozzi sono quelli del codice (molecole.js pozzi(): vite misurate per classe di legame, regole generali, fotolisi):
// qui non c'è nessuna vita nuova. Le reazioni bimolecolari (k₂·c·c′) NON sono qui: rendono il sistema non lineare e
// passano al regime C (gillespie.js).
//
// REGIME B. Con Φ e k costanti: n* = Φ/k, c* = Φ/(1000·h·k) (la formula della mappa, c* = F/(h·k_tot)).
// REGIME A. Il ciclo di periodo P ha una fase umida di durata τ_u = (1 − s)·P e una secca τ_s = s·P (s = frazione secca),
// ciascuna con Φ e k costanti. In una fase, n(τ) = n₀·e^(−kτ) + (Φ/k)(1 − e^(−kτ)) (esatto). Il ciclo intero è la mappa
// affine n ↦ M·n + b (la mappa di Floquet di un'equazione lineare a coefficienti periodici: M = e^(−∫k dt) sul periodo),
// con lo stato periodico n_p = b/(1 − M); dopo m cicli n_m = n_p + M^m·(n₀ − n_p). Così n(t) a QUALSIASI istante t si
// calcola senza integrare: m = ⌊t/P⌋ cicli interi, poi la fase in cui cade t. È il «salto a un istante» del tempo-coordinata.
//
// EVAPORA/CONGELA. L'acqua cambia (h ↦ h′; il ghiaccio che si forma toglie acqua liquida come l'evaporazione); i soluti
// restano: le concentrazioni scalano di h/h′, i cationi uno per uno. Se un sale supera il suo prodotto di solubilità
// precipita la quantità p esatta (radice del secondo grado per un sale 1:1); quando l'acqua torna si ridiscioglie. La
// massa si conserva per costruzione: disciolto + precipitato = totale. Attività dell'acqua: legge di Raoult ideale,
// a_w = n_acqua/(n_acqua + Σ ν·n_soluti) [APPROSSIMAZIONE dichiarata: le soluzioni concentrate vere scendono sotto, Pitzer].
//
// DETERMINISMO: solo funzioni chiuse; e^x è expEsatto di gillespie.js (solo operazioni esatte di IEEE 754).
import { expEsatto } from './gillespie.js';
import { pozzi } from '../camera/molecole.js';

// (1 − e^(−x))/x anche per x → 0 senza perdere cifre (serie fino a x⁸ sotto 10⁻³)
const em1x = (x) => (Math.abs(x) < 1e-3 ? 1 - x / 2 + x * x / 6 - x * x * x / 24 + x ** 4 / 120 : (1 - expEsatto(-x)) / x);

/** Una fase a Φ e k costanti per una durata τ: n(τ) esatto. */
export const fase = (n0, { phi, k }, tau) => n0 * expEsatto(-k * tau) + phi * tau * em1x(k * tau);

/** La mappa di Floquet del ciclo: { M, b, np (stato periodico) }. ciclo = { P (s), s (frazione secca), umida: {phi, k}, secca: {phi, k} } */
export function floquet({ P, s, umida, secca }) {
  const tu = (1 - s) * P, ts = s * P, Mu = expEsatto(-umida.k * tu), Ms = expEsatto(-secca.k * ts);
  const bu = umida.phi * tu * em1x(umida.k * tu), bs = secca.phi * ts * em1x(secca.k * ts);
  const M = Mu * Ms, b = bu * Ms + bs, K = umida.k * tu + secca.k * ts;
  return { M, b, np: b / (K * em1x(K)) }; // (1 − M = K·em1x(K): esatto anche per M → 1)
}

/** n all'istante t (s) da n0 a t = 0, in forma chiusa: cicli interi con la mappa, poi la fase in cui cade t. */
export function nAl(t, n0, ciclo) {
  const { P, s, umida, secca } = ciclo, { M, np } = floquet(ciclo), m = Math.floor(t / P), r = t - m * P, tu = (1 - s) * P;
  const nm = np + M ** m * (n0 - np); // (M^m: potenza intera, esatta quanto i prodotti)
  return r <= tu ? fase(nm, umida, r) : fase(fase(nm, umida, tu), secca, r - tu);
}

/** Media sul ciclo dello stato periodico (mol/m²): ∫n dt / P, chiusa. */
export function mediaPeriodica(ciclo) {
  const { P, s, umida, secca } = ciclo, { np } = floquet(ciclo), tu = (1 - s) * P, ts = s * P;
  const integ = (n0, { phi, k }, tau) => (k > 0 ? (phi / k) * tau + (n0 - phi / k) * tau * em1x(k * tau) : n0 * tau + phi * tau * tau / 2); // ∫₀^τ n dt
  const n1 = fase(np, umida, tu);
  return (integ(np, umida, tu) + (ts > 0 ? integ(n1, secca, ts) : 0)) / P;
}

/** Regime B: lo stazionario a Φ e k costanti. → { n: mol/m², c: mol/L } */
export const stazionario = ({ phi, k }, h) => ({ n: phi / k, c: phi / k / (1000 * h) });

/**
 * I pozzi di una specie nel luogo, dalle leggi del codice: k_umido (idrolisi e regole generali a T_u, pH, più v/h) e
 * k_secco (fotolisi del residuo, per la frazione esposta f_esposta: PARAMETRO LIBERO in [0, 1], da dare come banda).
 * luogo = { T_u, T_s?, pH, h (m), v (m/s, filtrazione: dal suolo), luce? (lo spettro di fotolisi di molecole_reazioni.js) }
 */
export function pozziDelLuogo(smiles, { T_u, T_s = T_u, pH = 7, h, v = 0, luce = null, fEsposta = 1 }) {
  const umido = pozzi(smiles, { T: T_u, pH }), secco = luce ? pozzi(smiles, { T: T_s, pH, luce }) : null;
  const fotolisi = secco ? secco.voci.filter((x) => x.classe === 'fotolisi').reduce((a, x) => a + x.k, 0) : 0;
  return { kUmido: umido.k + v / h, kSecco: fEsposta * fotolisi, voci: umido.voci, fuoriIntervallo: umido.fuoriIntervallo };
}

// ---------- evapora / congela: l'acqua cambia, i soluti restano
// stato = { h (m), soluti: { nome: mol/m² }, precipitati: { sale: mol/m² } }, sali = [{ nome, ioni: [catione, anione], Ksp: (mol/L)² }]
// (sale 1:1; Ksp ideale senza coefficienti d'attività, dichiarato). → nuovo stato con h′, gli ioni disciolti e i precipitati.
export function cambiaAcqua(stato, hNuova, sali = []) {
  const sol = { ...stato.soluti }, pre = { ...(stato.precipitati || {}) }, L = 1000 * hNuova; // litri per m²
  for (const s of sali) {
    const [a, b] = s.ioni, p0 = pre[s.nome] || 0, A = (sol[a] || 0) + p0, B = (sol[b] || 0) + p0; // tutto ridisciolto, poi il nuovo equilibrio
    // (A − p)(B − p) = Ksp·L² con 0 ≤ p ≤ min(A, B); se A·B ≤ Ksp·L² non precipita nulla
    const q = s.Ksp * L * L; let p = 0;
    if (A * B > q) { const S = A + B, D = (A - B) * (A - B) + 4 * q; p = (2 * (A * B - q)) / (S + Math.sqrt(D)); } // radice piccola, forma stabile
    sol[a] = A - p; sol[b] = B - p; pre[s.nome] = p;
  }
  return { h: hNuova, soluti: sol, precipitati: pre };
}

/** Concentrazioni (mol/L) e attività dell'acqua di Raoult (ideale): ν = 1 per ione o molecola disciolta. */
export function concentrazioni(stato, { acquaMolare = 55.345 } = {}) { // mol/L d'acqua pura a 25 °C (ρ 0,99705 kg/L, M 18,0153 g/mol)
  const L = 1000 * stato.h, c = {}; let tot = 0;
  for (const [k, n] of Object.entries(stato.soluti)) { c[k] = n / L; tot += n; }
  return { c, aw: (acquaMolare * L) / (acquaMolare * L + tot) };
}
