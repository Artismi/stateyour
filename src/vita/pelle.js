// pelle.js — LE NECESSITÀ DELLA SUPERFICIE, COME LEGGI LOCALI. Dossier: research_notes/Vita/29_pelle_isolamento.md.
//
// Regola dell'utente (11 dicembre 2026): «noi aggiungiamo le necessità e le differenziazioni emergono». Qui NON c'è scritto
// che cosa sia la pelle, né dove stiano grasso, pelo, piume, scaglie o artigli. Ci sono soltanto:
//   · i MATERIALI di cui una cella può essere fatta (tessuto vivo, grasso, pelo con aria intrappolata, cheratina, oppure
//     niente: il mezzo), ognuno con proprietà MISURATE e fonte;
//   · le LEGGI che li fanno costare o rendere: calore (Fourier attraverso le celle, Kleiber per chi lo produce, Churchill e
//     Bernstein al confine col mezzo), acqua (Fick per il vapore, strato limite di evoluzione.disidratazione), ossigeno
//     (Fick, come scambio.js), morso (flessione di una lastra dura sotto un carico concentrato), abrasione (Archard);
//   · un bilancio: un COSTO in watt, con il suo GRADIENTE ESATTO rispetto alla frazione di ogni materiale in ogni cella.
// Un ottimizzatore del corpo a celle (stile creatura.js) usa cella()/faccia() sulla sua griglia; qui la stessa fisica è
// montata su una colonna radiale di celle (bilancio()), e ottimizza() la usa per le prove: dove nascono grasso, pelo o uno
// strato cheratinizzato lo decide la discesa del gradiente, non il codice.
// Derivate esatte: differenziazione automatica all'indietro (nastro), cioè la derivata esatta della funzione calcolata.
// Riusa senza modificarli: fauna.js (scambio in aria, Kleiber, scope, temperatura del corpo, Meeh), scambio.js (metabolismo,
// barriera respiratoria misurata), evoluzione.js (disidratazione, R del vapore), ecosistemi.js (O₂ sciolto), profili.js.
// Marche: [Va] letto in questa sessione nella fonte; [R] ricordato, da verificare; [C] calcolato; [da leggere] ignoto, banda.
import { LEGGI, scambio } from './fauna.js';
import { metabolismo, ECTOTERMO, DELTA_PELLE } from './scambio.js';
import { disidratazione, R_VAPORE } from './evoluzione.js';
import { ossigenoSciolto } from './ecosistemi.js';
import { D_O2, KJ_PER_O2 } from './profili.js';
import { vaporeSaturo } from '../camera/leggi.js';

// ======================= MATERIALI (valore centrale e banda [basso, alto]) =======================
export const MATERIALI = Object.freeze({
  tessuto: { // tessuto vivo (derma, muscolo sotto la superficie)
    k: 0.5, kB: [0.37, 0.55], // W/m/K: muscolo 0,46–0,53, cute vasocostretta ~0,37 (Duck 1990, Physical Properties of Tissue [R])
    rho: 1060, // kg/m³ (Duck 1990 [R])
    sigma: 1e6, sigmaB: [1e5, 1e7], // Pa: resistenza del tessuto molle, come predazione.js ROTTURA.molle (banda del dossier 12)
    E: 7e6, EB: [5e6, 10e6], // J/kg: energia per rifare un kg di corpo umido (~7 kJ/g, mammiferi [R])
  },
  grasso: {
    k: 0.192, kB: [0.10, 0.28], // blubber dei focidi 0,192 ± 0,040 (Liwanag et al. 2012b, Biol J Linn Soc 107:774 [Va]); 0,1–0,21, fino a 0,28 (Dunkin et al. 2005, citato lì [Va])
    rho: 920, // [R] (Duck 1990)
    q: 0.218, qB: [0.15, 0.3], // W/kg: adiposo 4,5 kcal/kg/giorno (Elia 1992, in Energy Metabolism, Raven Press [R])
    sigma: 1e6, sigmaB: [1e5, 1e7], // Pa, come predazione.js ROTTURA.grasso
    E: 39.3e6, // J/kg: energia del grasso [R]
  },
  pelo: { // strato di peli con l'aria ferma fra i peli
    kAria: 0.048, kAriaB: [0.042, 0.054], // pelli di canidi 0,048 ± 0,006 (Liwanag et al. 2012a, Biol J Linn Soc 106:926, tab. 1, dai dati di Scholander et al. 1950 [Va])
    kAcqua: 0.58, kAcquaB: [0.56, 0.61], // l'acqua entra fino alla pelle (Scholander et al. 1950, Biol Bull 99:225, per foca e orso polare [Va]): resta acqua ferma, 0,56 (0 °C)–0,61 (25 °C) [R, tavole]
    phi: 0.02, phiB: [0.01, 0.05], // frazione di volume occupata dai peli [da leggere]
  },
  cheratina: { // cellule cornificate (strato corneo, e ciò che ne può nascere: scaglie, unghie… non scritti)
    k: 0.2, kB: [0.15, 0.3], // W/m/K [R]
    rho: 1300, // kg/m³ (McKittrick et al. 2012, JOM 64:449 [Va])
    // resistenza a frattura di una cheratina dura (unghia di struzzo) con l'umidità relativa: 0% → 90 MPa, 50% → 69, 100% → 14
    // (McKittrick et al. 2012, tab. II [Va]); modulo 2,7 / 2 / 0,1 GPa; strato corneo 8,9 GPa al 26% e 0,01 GPa al 100%;
    // zoccolo 14,6 GPa ambiente → 0,4 GPa al 100% (Bertram e Gosline 1987, citati lì [Va]); tenacità dello zoccolo fino a
    // 22,8 kJ/m² al 75% (stessa fonte [Va]). In acqua vale il 100%.
    sigmaU: [[0, 90e6], [0.5, 69e6], [1, 14e6]],
    E: 27e6, EB: [24e6, 35e6], // J/kg: proteina 23,6 kJ/g (Brody 1945 [R]) più la sintesi (~3–4 kJ/g [R])
    tau: 30 * 86400, tauB: [14 * 86400, 365 * 86400], // s: rinnovo dell'epidermide ~4 settimane (Hoath e Leahy 2003, J Invest Dermatol [R]); un anno per strutture che si rinnovano piano [da leggere]
    // barriera all'acqua: strato corneo umano 10–20 µm (McKittrick 2012 [Va]) con resistenza 377 s/cm (Lillywhite 2006,
    // J Exp Biol 209:202, tab. 2, da Withers 1998 [Va]) → diffusività equivalente nel vapore D = δ/R = 2,7–5,3·10⁻¹⁰ m²/s [C].
    // (La barriera vera sono i lipidi fra le cellule cornee: qui stanno nello stesso materiale.)
    Dv: 4e-10, DvB: [2.65e-10, 5.3e-10],
    DO2: 1e-11, DO2B: [1e-12, 1e-10], // m²/s: O₂ attraverso lo strato corneo [da leggere]
  },
});
export const TIPI = ['tessuto', 'grasso', 'pelo', 'cheratina', 'mezzo'];
export const NT = TIPI.length;
const [T_, G_, P_, C_, M_] = [0, 1, 2, 3, 4];

export const LEGGI_PELLE = Object.freeze({
  tauPelo: 0.75 * 3.15576e7, tauPeloB: [0.5 * 3.15576e7, 3.15576e7], // s: una o due mute all'anno [R]
  lambda: 2.45e6, // J/kg, calore latente del vapore a ~20 °C [tavole]
  // acqua: costo energetico di un kg d'acqua. Chi non beve la ricava dal grasso: 1,07 g d'acqua e 39,3 kJ per grammo
  // (Schmidt-Nielsen 1997, Animal Physiology [R]) → 3,7·10⁷ J/kg, estremo ALTO. Chi beve senza fatica: ~0. INGRESSO, banda.
  costoAcquaMetabolica: 39.3e6 / 1.07,
  // ventilazione: frazione dell'energia di un mol di O₂ spesa per prenderlo con branchie o polmoni (pesci ~10% del
  // metabolismo standard, Jones e Randall 1978 [R]; polmoni dei mammiferi 1–3% [R]) [banda]
  ventilazione: { acqua: 0.1, aria: 0.02 }, ventilazioneB: { acqua: [0.05, 0.2], aria: [0.01, 0.05] },
  // lastra dura sotto un carico concentrato, incastrata: σ_max = 3(1+ν)P/(2πt²)·ln(a/r₀) (Timoshenko e Woinowsky-Krieger
  // 1959 [R]) → P = C·σ·t², C = 2π/(3(1+ν)·ln(a/r₀)), con ν 0,3–0,4 e ln(a/r₀) 1–3: C 0,5–1,6
  lastra: 0.9, lastraB: [0.5, 1.6],
  P0: 101325, g: 9.81, rhoAcqua: 1000,
});

// MORSO DEI PREDATORI: forza al canino contro la massa, cinque specie della tab. 1 di Wroe, McHenry e Thomason (2005, Proc R Soc
// B 272:619) [Va]: gatto selvatico 2,8 kg 56 N, lince rossa 2,9 kg 98 N, volpe 8,1 kg 164 N, lupo 34,7 kg 593 N, leone 294,6 kg
// 1768 N. Retta ai minimi quadrati in ln–ln, calcolata qui: F = 37,7·M^0,70 N, scarto residuo 0,28 in ln [C]. FUORI DA 2,8–295 kg
// È UN'ESTRAPOLAZIONE (pesci, insetti: da leggere).
export const MORSI_WROE = Object.freeze([[2.8, 56], [2.9, 98], [8.1, 164], [34.7, 593], [294.6, 1768]]);
export const ALLOMETRIA_MORSO = (() => {
  const x = MORSI_WROE.map((p) => Math.log(p[0])), y = MORSI_WROE.map((p) => Math.log(p[1])), n = x.length;
  const mx = x.reduce((a, b) => a + b) / n, my = y.reduce((a, b) => a + b) / n; let sxx = 0, sxy = 0;
  for (let i = 0; i < n; i++) { sxx += (x[i] - mx) ** 2; sxy += (x[i] - mx) * (y[i] - my); }
  const b = sxy / sxx, a = my - b * mx; let r = 0; for (let i = 0; i < n; i++) r += (y[i] - a - b * x[i]) ** 2;
  return Object.freeze({ c: Math.exp(a), b, s: Math.sqrt(r / (n - 2)) });
})();
/** Morso di un predatore di massa M (kg): forza mediana (N) e scarto del suo logaritmo. */
export const morsoPredatore = (M) => ({ F: ALLOMETRIA_MORSO.c * Math.pow(M, ALLOMETRIA_MORSO.b), s: ALLOMETRIA_MORSO.s });

/** Resistenza della cheratina (Pa) all'umidità relativa U (0–1): interpolazione lineare fra i punti misurati. */
export function sigmaCheratina(U) {
  const p = MATERIALI.cheratina.sigmaU, u = Math.min(1, Math.max(0, U));
  for (let i = 1; i < p.length; i++) if (u <= p[i][0]) { const t = (u - p[i - 1][0]) / (p[i][0] - p[i - 1][0]); return p[i - 1][1] + t * (p[i][1] - p[i - 1][1]); }
  return p.at(-1)[1];
}

// ACQUA: proprietà a T (K) per Churchill e Bernstein [R, tavole]: k, ν, Pr a 0, 20, 40 °C.
const ACQUA = [[273.15, 0.561, 1.79e-6, 13.5], [293.15, 0.598, 1.0e-6, 7.0], [313.15, 0.631, 0.66e-6, 4.3]];
const tavola = (T, j) => { const t = Math.min(ACQUA.at(-1)[0], Math.max(ACQUA[0][0], T)); for (let i = 1; i < ACQUA.length; i++) if (t <= ACQUA[i][0]) { const u = (t - ACQUA[i - 1][0]) / (ACQUA[i][0] - ACQUA[i - 1][0]); return ACQUA[i - 1][j] + u * (ACQUA[i][j] - ACQUA[i - 1][j]); } return ACQUA.at(-1)[j]; };
export const kAcqua = (T) => tavola(T, 1);
/** Coefficiente di scambio (W/m²/K) di un cilindro di diametro d nell'acqua che scorre a v: Churchill e Bernstein 1977,
 *  stessa forma di fauna.scambio (che vale per l'aria); 0,1 m/s di minimo come lì (convezione naturale, ordine [R]). */
export function scambioAcqua(d, v = 0, T = 288.15) {
  const k = tavola(T, 1), nu = tavola(T, 2), Pr = tavola(T, 3), Re = (Math.max(v, 0.1) * d) / nu;
  const Nu = 0.3 + (0.62 * Math.sqrt(Re) * Math.cbrt(Pr)) / Math.pow(1 + Math.pow(0.4 / Pr, 2 / 3), 0.25) * Math.pow(1 + Math.pow(Re / 282000, 5 / 8), 4 / 5);
  return (Nu * k) / d;
}
/** Diffusività del vapore nell'aria (Massman 1998, Atmos Environ 32:1111, come evoluzione.disidratazione). */
const Dvapore = (T, p = 101325) => 2.178e-5 * Math.pow(T / 273.15, 1.81) * (101325 / p);

// ======================= L'AMBIENTE DELLA SUPERFICIE =======================
/**
 * Risolve le condizioni in numeri. o: { mezzo 'aria'|'acqua', T (K), massa (kg, il corpo dentro la colonna), termia
 * 'endotermo'|'ettotermo', geometria 'piana'|'sfera', v (m/s), umidita (0–1, aria), pO2 (bar), profondita (m, acqua),
 * ariaNelPelo (frazione d'aria che il pelo trattiene sott'acqua in superficie: 0 = si bagna fino alla pelle, Scholander),
 * predatore { massa (kg), tasso (attacchi/s) }, abrasione (m/s: quanto tessuto molle consuma lo sfregamento),
 * costoAcqua (J/kg), banda: { nome: 0 | 1 } per prendere l'estremo basso (0) o alto (1) di una costante }.
 */
export function ambiente(o = {}) {
  const b = o.banda ?? {}, sc = (v, B, nome) => (b[nome] === undefined ? v : B[b[nome]]);
  const acqua = o.mezzo === 'acqua', T = o.T ?? 288.15, M = o.massa ?? 1, termia = o.termia ?? 'endotermo', U = acqua ? 1 : (o.umidita ?? 0.5);
  const S = LEGGI.meeh * Math.pow(M, 2 / 3), rc = Math.sqrt(S / (4 * Math.PI)); // sfera di ugual superficie (Meeh) [C]
  const mt = MATERIALI, L2 = LEGGI_PELLE;
  const kp0 = sc(mt.pelo.kAria, mt.pelo.kAriaB, 'kPelo'), kpw = sc(mt.pelo.kAcqua, mt.pelo.kAcquaB, 'kPeloAcqua');
  // sott'acqua l'aria trattenuta si comprime (Boyle) con la profondità; il resto è acqua ferma: strati in serie (favorevole)
  const aria = acqua ? (o.ariaNelPelo ?? 0) * L2.P0 / (L2.P0 + L2.rhoAcqua * L2.g * (o.profondita ?? 0)) : 1;
  const kPelo = acqua ? 1 / (aria / kp0 + (1 - aria) / kpw) : kp0;
  const B = metabolismo(M, termia === 'endotermo' ? 'endotermo' : 'ectotermo'), rhoT = mt.tessuto.rho;
  const phi = sc(mt.pelo.phi, mt.pelo.phiB, 'phi'), Ek = sc(mt.cheratina.E, mt.cheratina.EB, 'Ecer'), sigK = sigmaCheratina(U);
  const k = [sc(mt.tessuto.k, mt.tessuto.kB, 'kTessuto'), sc(mt.grasso.k, mt.grasso.kB, 'kGrasso'), kPelo, sc(mt.cheratina.k, mt.cheratina.kB, 'kCer')];
  const qT = (B / M) * rhoT, qG = sc(mt.grasso.q, mt.grasso.qB, 'qGrasso') * mt.grasso.rho; // W/m³: il tessuto vivo al metabolismo medio del corpo [C]
  const costo = [qT, qG, (phi * mt.cheratina.rho * Ek) / sc(L2.tauPelo, L2.tauPeloB, 'tauPelo'), (mt.cheratina.rho * Ek) / sc(mt.cheratina.tau, mt.cheratina.tauB, 'tauCer')]; // W/m³
  const calore = [qT, qG, 0, 0]; // W/m³ prodotti (la cheratina e il pelo sono morti)
  // convezione e irraggiamento al confine (diametro del corpo; non cambia con lo spessore della colonna: dichiarato)
  const v = o.v ?? 0, hc = acqua ? scambioAcqua(2 * rc, v, T) : scambio(2 * rc, v, T);
  // vapore: strato limite da evoluzione.disidratazione (sfera di raggio rc), pelle alla temperatura del mezzo (dichiarato)
  let dc = 0, rbl = 0;
  if (!acqua) { dc = (vaporeSaturo(T) / (R_VAPORE * T)) * Math.max(0, 1 - U); const d = disidratazione({ s: rc, n: 1, v, T, umidita: U }); rbl = dc > 0 ? (4 * Math.PI * rc * rc * dc) / d.J : 1; }
  const Dv = [Infinity, Infinity, Dvapore(T), sc(mt.cheratina.Dv, mt.cheratina.DvB, 'Dcer')]; // il tessuto vivo evapora come acqua libera (Spotila e Berman 1976, in Lillywhite 2006 [Va])
  // ossigeno attraverso la superficie: barriera viva misurata (DELTA_PELLE) più gli strati morti
  const DO2t = D_O2 * 0.4, DO2 = [Infinity, Infinity, acqua ? D_O2 : 2e-5, sc(mt.cheratina.DO2, mt.cheratina.DO2B, 'DO2cer')];
  const pred = o.predatore ? { ...morsoPredatore(o.predatore.massa), tasso: o.predatore.tasso ?? 0 } : null;
  return {
    acqua, T, M, termia, U, S, rc, B, k, costo, calore, hc, dc, rbl, Dv, DO2, DO2t, delta0: o.delta0 ?? (DELTA_PELLE[0] + DELTA_PELLE[1]) / 2,
    dO2: ossigenoSciolto(o.pO2 ?? 0.21, T), domandaO2: B / (KJ_PER_O2 * 1e3), ventilazione: o.ventilazione ?? L2.ventilazione[acqua ? 'acqua' : 'aria'],
    // il pelo è cheratina porosa: sotto lo sfregamento regge come φ·σ (il carico va su meno fibre), e non fa da lastra
    sigma: [sc(mt.tessuto.sigma, mt.tessuto.sigmaB, 'sigmaTessuto'), sc(mt.grasso.sigma, mt.grasso.sigmaB, 'sigmaGrasso'), phi * sigK, sigK],
    rhoE: [rhoT * sc(mt.tessuto.E, mt.tessuto.EB, 'Etessuto'), mt.grasso.rho * mt.grasso.E, phi * mt.cheratina.rho * Ek, mt.cheratina.rho * Ek], // J/m³ per rifare il materiale consumato
    Ecorpo: sc(mt.tessuto.E, mt.tessuto.EB, 'Etessuto'), lastra: sc(L2.lastra, L2.lastraB, 'lastra'), pred, abrasione: o.abrasione ?? 0,
    // profondità a cui arriva l'abrasione: lo spessore di cheratina consumato in un rinnovo, ℓ = w₀·(σ_t/σ_k)·τ [C]
    profAbrasione: Math.max(1e-9, (o.abrasione ?? 0) * (mt.tessuto.sigma / sigK) * sc(mt.cheratina.tau, mt.cheratina.tauB, 'tauCer')),
    costoAcqua: o.costoAcqua ?? 0, lambda: L2.lambda, tCorpo: o.tCorpo ?? LEGGI.tCorpo, scope: LEGGI.scope, sfera: o.geometria === 'sfera', phi, aria,
  };
}

// ======================= LEGGI LOCALI DI UNA CELLA (per la griglia di un ottimizzatore) =======================
/**
 * Proprietà di una cella di frazioni f = [tessuto, grasso, pelo, cheratina, mezzo] (somma 1), con le derivate esatte
 * rispetto a f. I materiali di una cella stanno in serie nel verso del flusso (strati sottili: la scelta più isolante,
 * dichiarata); il mezzo è fuori dal corpo e non resiste (rimescolato).
 * → { r: resistenza termica per spessore (m·K/W), dr, q: calore prodotto (W/m³), dq, c: costo (W/m³), dc, rv: resistenza al
 *     vapore per spessore (s/m²), drv, ro: all'O₂ (s/m²), dro, s: Σ f√σ della parte dura (√Pa), ds }
 */
export function cella(f, A) {
  const out = { r: 0, q: 0, c: 0, rv: 0, ro: 0, s: 0, dr: new Float64Array(NT), dq: new Float64Array(NT), dc: new Float64Array(NT), drv: new Float64Array(NT), dro: new Float64Array(NT), ds: new Float64Array(NT) };
  for (let j = 0; j < 4; j++) {
    out.dr[j] = 1 / A.k[j]; out.r += f[j] / A.k[j]; out.dq[j] = A.calore[j]; out.q += f[j] * A.calore[j]; out.dc[j] = A.costo[j]; out.c += f[j] * A.costo[j];
    if (Number.isFinite(A.Dv[j])) { out.drv[j] = 1 / A.Dv[j]; out.rv += f[j] / A.Dv[j]; }
    if (Number.isFinite(A.DO2[j])) { out.dro[j] = 1 / A.DO2[j]; out.ro += f[j] / A.DO2[j]; }
  }
  out.ds[C_] = Math.sqrt(A.sigma[C_]); out.s = f[C_] * out.ds[C_]; // solo la parte dura fa da lastra (il molle non regge un dente: dossier)
  return out;
}
/** Conduttanza termica (W/K) della faccia fra due celle di lato h (area h²): mezze celle in serie, con le derivate. */
export function faccia(fa, fb, h, A) {
  const a = cella(fa, A), b = cella(fb, A), R = (h / 2) * (a.r + b.r) / (h * h), G = 1 / R;
  const da = Float64Array.from(a.dr, (x) => (-G * G * (h / 2) * x) / (h * h)), db = Float64Array.from(b.dr, (x) => (-G * G * (h / 2) * x) / (h * h));
  return { G, da, db };
}

// ======================= DIFFERENZIAZIONE AUTOMATICA (nastro all'indietro) =======================
function nastro() {
  const v = [], pa = [], ga = [], pb = [], gb = [];
  const n = (x, a = -1, da = 0, b = -1, db = 0) => { v.push(x); pa.push(a); ga.push(da); pb.push(b); gb.push(db); return v.length - 1; };
  const o = {
    v, K: (x) => n(x),
    add: (a, b) => n(v[a] + v[b], a, 1, b, 1), sub: (a, b) => n(v[a] - v[b], a, 1, b, -1),
    mul: (a, b) => n(v[a] * v[b], a, v[b], b, v[a]), div: (a, b) => { const q = v[a] / v[b]; return n(q, a, 1 / v[b], b, -q / v[b]); },
    sc: (a, c) => n(v[a] * c, a, c), ac: (a, c) => n(v[a] + c, a, 1),
    inv: (a) => { const q = 1 / v[a]; return n(q, a, -q * q); }, sqrt: (a) => { const s = Math.sqrt(v[a]); return n(s, a, 0.5 / s); },
    log: (a) => n(Math.log(v[a]), a, 1 / v[a]), exp: (a) => { const e = Math.exp(v[a]); return n(e, a, e); },
    min: (a, b) => (v[a] <= v[b] ? a : b),
    somma: (xs) => xs.reduce((s, x) => o.add(s, x)),
    indietro(y) { const g = new Float64Array(v.length); g[y] = 1; for (let i = v.length - 1; i >= 0; i--) { const gi = g[i]; if (!gi) continue; if (pa[i] >= 0) g[pa[i]] += gi * ga[i]; if (pb[i] >= 0) g[pb[i]] += gi * gb[i]; } return g; },
  };
  // coda della normale Q(z) = ½·erfc(z/√2), con erfc di Numerical Recipes (erfcc, errore relativo < 1,2·10⁻⁷) sul nastro
  o.coda = (z) => {
    const x = o.sc(z, Math.SQRT1_2), neg = v[x] < 0, ax = neg ? o.sc(x, -1) : x, t = o.inv(o.ac(o.sc(ax, 0.5), 1));
    const C = [-1.26551223, 1.00002368, 0.37409196, 0.09678418, -0.18628806, 0.27886807, -1.13520398, 1.48851587, -0.82215223, 0.17087277];
    let p = o.K(C[9]); for (let i = 8; i >= 1; i--) p = o.ac(o.mul(t, p), C[i]); p = o.ac(o.mul(t, p), C[0]);
    const e = o.mul(t, o.exp(o.sub(p, o.mul(ax, ax)))); // erfc(|x|)
    return neg ? o.sc(o.ac(o.sc(e, -1), 2), 0.5) : o.sc(e, 0.5);
  };
  return o;
}

// ======================= IL BILANCIO DI UNA COLONNA DI CELLE =======================
/**
 * Colonna radiale di N celle di spessore h, dal corpo (dentro, a T del corpo per un endotermo) al mezzo (fuori).
 * x: Float64Array di N·5 frazioni [tessuto, grasso, pelo, cheratina, mezzo] per cella, dall'interno. A = ambiente(o).
 * Il mezzo in una cella vuol dire che lì il corpo non c'è: le celle si compattano (la superficie è dove finisce il corpo).
 * COSTO (W, per il corpo intero: geometria piana con area di Meeh, o sferica di ugual superficie):
 *   calore   endotermo: Q_corpo − B se il corpo deve produrre più del basale (Kleiber); se ne produce di meno deve buttare il
 *            calore in più evaporando: (B − Q)·costoAcqua/λ. Q dal circuito in serie con sorgenti (Fourier, convezione al
 *            bordo, calore latente dell'acqua persa alla superficie).
 *   materiali Σ volume × costo per volume (mantenimento del vivo, rinnovo di pelo e cheratina).
 *   acqua    costoAcqua × J_w, J_w = A·Δc/(r_strato limite + Σ spessori/D) (Fick).
 *   morso    tasso × P(F > F_R) × M·E: F lognormale (Wroe 2005), F_R = C·(Σ t_cher·√σ)² (lastra).
 *   abrasione  w₀·σ_tessuto/σ_j del materiale ESPOSTO (quello che ha solo mezzo fuori di sé) × energia per rifarlo.
 *   ossigeno  − ventilazione × 478 kJ/mol × min(J_O₂ attraverso la superficie, domanda): ciò che la pelle prende non lo si ventila.
 * → { costo, grad (Float64Array N·5, esatto), parti, Q, B, fattibile, spessori: { tessuto, grasso, pelo, cheratina } (m) }
 */
export function bilancio(x, A, h) {
  const N = x.length / NT, o = nastro(), f = Array.from(x, (z) => o.K(z)), F = (i, j) => f[i * NT + j];
  const area = (r) => (A.sfera ? o.sc(o.mul(r, r), 4 * Math.PI) : o.K(A.S));
  // spessore di corpo di ogni cella e raggi compattati
  const b = [], r = []; let s = o.K(A.rc);
  for (let i = 0; i < N; i++) { b[i] = o.sc(o.sub(o.K(1), F(i, M_)), h); r[i] = o.add(s, o.sc(b[i], 0.5)); s = o.add(s, b[i]); }
  const Ao = area(s), Ai = r.map(area);
  // termica
  const R = [], P = [];
  for (let i = 0; i < N; i++) {
    let ri = o.K(0), qi = o.K(0); for (let j = 0; j < 4; j++) { ri = o.add(ri, o.sc(F(i, j), h / A.k[j])); if (A.calore[j]) qi = o.add(qi, o.sc(F(i, j), h * A.calore[j])); }
    R[i] = o.div(ri, Ai[i]); P[i] = o.mul(qi, Ai[i]);
  }
  const Rconv = o.inv(o.sc(Ao, A.hc));
  // acqua (solo all'aria)
  let Jw = o.K(0);
  if (!A.acqua && A.dc > 0) { let rv = o.K(A.rbl); for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) if (Number.isFinite(A.Dv[j])) rv = o.add(rv, o.sc(F(i, j), h / A.Dv[j])); Jw = o.div(o.sc(Ao, A.dc), rv); }
  const parti = {}; let tot = o.K(0), Q = null;
  if (A.termia === 'endotermo') {
    const Rtot = o.add(Rconv, o.somma(R)); let giu = Rconv, sor = o.K(0);
    for (let i = N - 1; i >= 0; i--) { sor = o.add(sor, o.mul(P[i], o.add(giu, o.sc(R[i], 0.5)))); giu = o.add(giu, R[i]); }
    Q = o.div(o.add(o.sub(o.K(A.tCorpo - A.T), sor), o.mul(o.sc(Jw, A.lambda), Rconv)), Rtot);
    const E = o.ac(Q, -A.B), th = o.v[E] >= 0 ? E : o.sc(E, -A.costoAcqua / A.lambda); parti.calore = th; tot = o.add(tot, th);
  }
  // materiali
  let mat = o.K(0); for (let i = 0; i < N; i++) { let ci = o.K(0); for (let j = 0; j < 4; j++) ci = o.add(ci, o.sc(F(i, j), h * A.costo[j])); mat = o.add(mat, o.mul(ci, Ai[i])); }
  parti.materiali = mat; tot = o.add(tot, mat);
  if (A.costoAcqua && !A.acqua) { parti.acqua = o.sc(Jw, A.costoAcqua); tot = o.add(tot, parti.acqua); }
  // morso
  let S = o.K(1e-30); for (let i = 0; i < N; i++) S = o.add(S, o.sc(F(i, C_), h * Math.sqrt(A.sigma[C_])));
  if (A.pred && A.pred.tasso > 0) {
    const z = o.sc(o.ac(o.log(o.sc(o.mul(S, S), A.lastra)), -Math.log(A.pred.F)), 1 / A.pred.s), Pm = o.coda(z);
    parti.morso = o.sc(Pm, A.pred.tasso * A.M * A.Ecorpo); parti.pMorso = Pm; tot = o.add(tot, parti.morso);
  }
  // abrasione: ciò che è esposto. Il materiale j alla profondità z (contata nel corpo compattato, dal fuori) pesa e^(−z/ℓ)/ℓ;
  // dentro una cella i materiali del corpo sono mescolati alle loro frazioni; sotto la colonna c'è il corpo (tessuto).
  if (A.abrasione > 0) {
    const l = A.profAbrasione; let Z = o.K(0), ab = o.K(0);
    for (let i = N - 1; i >= 0; i--) {
      const vivo = o.sub(o.K(1), F(i, M_)), sopra = o.exp(o.sc(Z, -1 / l));
      // (1 − e^(−b/ℓ))/(1 − m) con b = (1 − m)·h, scritto senza dividere per zero
      const fr = o.v[vivo] > 1e-9 ? o.div(o.sc(o.exp(o.sc(vivo, -h / l)), -1), vivo) : null, peso = fr === null ? o.K(h / l) : o.add(fr, o.inv(vivo));
      for (let j = 0; j < 4; j++) ab = o.add(ab, o.sc(o.mul(o.mul(F(i, j), peso), sopra), (A.rhoE[j] * A.sigma[T_]) / A.sigma[j]));
      Z = o.add(Z, b[i]);
    }
    ab = o.add(ab, o.sc(o.exp(o.sc(Z, -1 / l)), A.rhoE[T_]));
    parti.abrasione = o.mul(o.sc(ab, A.abrasione), Ao); tot = o.add(tot, parti.abrasione);
  }
  // ossigeno
  if (A.ventilazione > 0) {
    let ro = o.K(A.delta0 / A.DO2t); for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) if (Number.isFinite(A.DO2[j])) ro = o.add(ro, o.sc(F(i, j), h / A.DO2[j]));
    const J = o.min(o.div(o.sc(Ao, A.dO2), ro), o.K(A.domandaO2)); parti.ossigeno = o.sc(J, -A.ventilazione * KJ_PER_O2 * 1e3); tot = o.add(tot, parti.ossigeno);
  }
  const g = o.indietro(tot), grad = Float64Array.from(f, (k) => g[k]), val = {};
  for (const k in parti) val[k] = o.v[parti[k]];
  const spessori = { tessuto: 0, grasso: 0, pelo: 0, cheratina: 0 }; for (let i = 0; i < N; i++) TIPI.slice(0, 4).forEach((t, j) => { spessori[t] += x[i * NT + j] * h; });
  const Qv = Q === null ? null : o.v[Q];
  return { costo: o.v[tot], grad, parti: val, Q: Qv, B: A.B, fattibile: Qv === null || Qv <= A.scope * A.B, perditaAcqua: o.v[Jw], spessori, raggio: o.v[s] };
}

// ======================= OTTIMIZZATORE DI PROVA (deterministico) =======================
/**
 * Cerca le frazioni della colonna che minimizzano il costo: discesa con Adam sui logaritmi (softmax per cella, così le
 * frazioni restano positive e sommano a 1), passo che decresce geometricamente. Nessun numero casuale: si parte da tutte le
 * frazioni uguali e da ogni materiale dominante. o: le condizioni (ambiente), { N, L (m, profondità della colonna), giri, passo, partenze }.
 * → { x, h, ...bilancio(x) }
 */
export function ottimizza(o, { N = 30, L = 0.05, giri = 4000, passo = [0.2, 2e-3], partenze = [-1, 0, 1, 2, 3, 4] } = {}) {
  // più partenze deterministiche: tutte le frazioni uguali (−1) e ogni materiale dominante (logaritmo 3 sopra gli altri).
  // Serve perché la lastra contro il morso è «tutto o niente»: sotto lo spessore utile il gradiente è nullo.
  let migliore = null;
  for (const p of partenze) { const r = discesa(o, { N, L, giri, passo, p }); if (!migliore || r.costo < migliore.costo) migliore = r; }
  return migliore;
}
function discesa(o, { N, L, giri, passo, p }) {
  const A = ambiente(o), h = L / N, z = new Float64Array(N * NT), x = new Float64Array(N * NT), m = new Float64Array(N * NT), w = new Float64Array(N * NT);
  if (p >= 0) for (let i = 0; i < N; i++) z[i * NT + p] = 3;
  const softmax = () => { for (let i = 0; i < N; i++) { let mx = -Infinity; for (let j = 0; j < NT; j++) mx = Math.max(mx, z[i * NT + j]); let s = 0; for (let j = 0; j < NT; j++) { x[i * NT + j] = Math.exp(z[i * NT + j] - mx); s += x[i * NT + j]; } for (let j = 0; j < NT; j++) x[i * NT + j] /= s; } };
  let meglio = null;
  for (let t = 1; t <= giri; t++) {
    softmax(); const r = bilancio(x, A, h); if (!meglio || r.costo < meglio.costo) meglio = { ...r, x: Float64Array.from(x) };
    const lr = passo[0] * Math.pow(passo[1] / passo[0], (t - 1) / (giri - 1));
    for (let i = 0; i < N; i++) { let gx = 0; for (let j = 0; j < NT; j++) gx += x[i * NT + j] * r.grad[i * NT + j];
      for (let j = 0; j < NT; j++) { const k = i * NT + j, gz = x[k] * (r.grad[k] - gx); m[k] = 0.9 * m[k] + 0.1 * gz; w[k] = 0.999 * w[k] + 0.001 * gz * gz;
        z[k] -= (lr * (m[k] / (1 - 0.9 ** t))) / (Math.sqrt(w[k] / (1 - 0.999 ** t)) + 1e-300); } }
  }
  return { ...meglio, h, N, A, partenza: p };
}
