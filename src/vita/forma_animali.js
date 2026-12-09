// forma_animali.js — LA FORMA DI UN ANIMALE DATA LA MASSA, IL PIANO E LA GRAVITÀ (dossier 17, passo 2).
// Leggi di scala misurate, nessun corpo simulato: servono a dare la forma degli individui indirizzabili (17) e i parametri
// dello sviluppo (12–14).
//
// FONTI (lette: Biewener 2005, J. Exp. Biol. 208, 1665, testo e fig. 3; Kokshenev e Christiansen 2009, arXiv:0909.1516):
//   · VANTAGGIO MECCANICO DEGLI ARTI (EMA = r/R = G/Fm): EMA = 0,27·M^0,24 (anteriori, ±0,12) e 0,27·M^0,26 (posteriori,
//     ±0,07), media ∝ M^0,25 (Biewener 2005, fig. 3A,B; M in kg). La postura più eretta dei grandi compensa la crescita
//     degli sforzi: sforzi d'osso e muscolo «fairly constant across a size range 0,04–300 kg. Above this size, extremely
//     large mammals exhibit more pronounced skeletal allometry and reduced locomotor ability» (ivi, riassunto).
//   · OSSA: l ∝ d^0,89 nella maggior parte dei gruppi, vicino alla similitudine geometrica (l ∝ d^1), lontano da quella
//     elastica (d^0,67) e da quella di sforzo (d^0,5) (ivi). A postura fissa lo sforzo di picco crescerebbe ∝ W^0,28 (ivi).
//     Nei proboscidati: Elephas maximus λ = 0,839 (Kokshenev e Christiansen 2009, testo), Loxodonta più vicina a ½
//     (ossa adattate alla compressione della gravità) e nessuna fase aerea nella corsa (ivi, riassunto).
//   · ANDATURE: somiglianza dinamica al pari numero di Froude Fr = v²/(g·h) (Alexander e Jayes 1983, J. Zool. 201, 135 [R]):
//     passo–trotto a Fr ≈ 0,5, trotto–galoppo a Fr ≈ 2–3 [R, da leggere].
// REGOLA (dalla frase di Biewener): sotto la massa di saturazione M_s = 300 kg la postura (EMA) cresce come M^0,25 e tiene
// costante lo sforzo; sopra, l'EMA non cresce più (arti già colonnari: dichiarato) e lo sforzo a forma geometrica crescerebbe
// come (M/M_s)^0,28. Lo tiene costante solo un'allometria più forte delle ossa: d/l ∝ (M/M_s)^(0,28/2) a parità di sforzo
// (σ ∝ F/d², F ∝ M a pari EMA). Oppure si rinuncia alla fase aerea (sforzi più bassi). Con la gravità g lo sforzo scala come g.
export const EMA0 = 0.27, ESP_EMA = [0.24, 0.26], M_SAT = 300, ESP_SFORZO = 0.28, LAMBDA_MAMMIFERI = 0.89;
export const FROUDE = { passoTrotto: 0.5, trottoGaloppo: [2, 3] }; // [R]

/** Vantaggio meccanico efficace degli arti (media fra le bande), saturato oltre M_SAT. */
export const ema = (M) => EMA0 * Math.pow(Math.min(M, M_SAT), (ESP_EMA[0] + ESP_EMA[1]) / 2);

/**
 * Sforzo di picco nell'osso relativo a un animale di riferimento a pari andatura (Froude) sulla Terra, con forma geometrica:
 * σ/σ_rif = (g/g_rif)·(M/M_rif)^0,28 / (EMA(M)/EMA(M_rif)). Sotto M_SAT è ~costante (il fattore di sicurezza si conserva).
 */
export function sforzoRelativo(M, { g = 9.81, Mrif = 1, grif = 9.81 } = {}) {
  return (g / grif) * Math.pow(M / Mrif, ESP_SFORZO) / (ema(M) / ema(Mrif));
}

/**
 * La forma di un quadrupede terrestre di massa M (kg) con gravità g. Restituisce:
 *   ema; robustezza = d/l relativa all'animale di 300 kg sulla Terra, che tiene lo sforzo al valore dei piccoli (allometria
 *   delle ossa oltre la saturazione e con g); lambda: esponente di snellezza efficace; faseAerea: possibile senza ossa più
 *   tozze (sforzo ≤ quello dei piccoli); arti: 'flessi' | 'eretti' | 'colonnari'.
 */
export function forma(M, { g = 9.81 } = {}) {
  const s = sforzoRelativo(M, { g, Mrif: M_SAT }) / sforzoRelativo(M_SAT); // sforzo rispetto a quello costante dei piccoli
  const robustezza = Math.sqrt(Math.max(1, s)); // d/l in più per riportare σ ∝ F/d² al valore dei piccoli
  const arti = M < 1 ? 'flessi' : M < M_SAT ? 'eretti' : 'colonnari';
  return { M, g, ema: ema(M), sforzo: s, robustezza, faseAerea: s <= 1 + 1e-12, arti };
}

/** Velocità (m/s) ai cambi d'andatura per un'altezza d'anca h (m) e gravità g, al pari numero di Froude. */
export const velocitaAndatura = (h, g = 9.81) => ({ passoTrotto: Math.sqrt(FROUDE.passoTrotto * g * h), trottoGaloppo: FROUDE.trottoGaloppo.map((f) => Math.sqrt(f * g * h)) });
