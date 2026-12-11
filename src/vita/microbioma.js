// microbioma.js — IL MICROBIOMA DI UN LUOGO DELLA TERRA: dall'energia e dalla chimica del suolo alle gilde, alle cellule,
// ai funghi, ai protisti, ai nematodi e alle radici. Dossier: research_notes/Vita/23_microbioma.md.
//
// Niente elenco di «quanti batteri ci sono»: il luogo dà il carbonio che entra (NPP sotto terra), l'aria, l'acqua, la
// tessitura e la chimica dell'acqua dei pori; ogni gilda vive di una reazione (ΔG dalle tavole NBS, organismi.js) e
// regge la biomassa che quella potenza paga (bilancio di Heijnen, organismi.biomassa). Le cellule sono biomassa diviso
// carbonio per cellula (dal volume della forma, Norland et al. 1987).
//  1. OSSIGENO NEGLI AGGREGATI: sfera con consumo M, ossigeno C_s al bordo; il nucleo è anossico se R > r_c = √(6·D·C_s/M);
//     oltre, il raggio del nucleo r₀ risolve C_s = M/(6D)·(R² − r₀²) − M·r₀³/(3D)·(1/r₀ − 1/R). La frazione anossica è la
//     media sui raggi degli aggregati (lognormale) del volume r₀³/R³. Il consumo è concentrato nei frammenti di sostanza
//     organica (punti caldi): M = (frazione della respirazione nei punti caldi)/(loro frazione di volume)·M medio.
//  2. LA SCALA REDOX: nel volume ossico gli aerobi ossidano lo zucchero; nell'anossico lo zucchero fermenta (acetato e H₂)
//     e l'acetato va ai respiratori in ordine di energia: nitrato (quanto ne arriva dalla nitrificazione), ferro (quanto
//     Fe(III) reattivo si rinnova), solfato (quanto ne arriva), il resto ai metanogeni. I nitrificanti vivono dell'azoto
//     minerale (C entrato / C:N della lettiera), i metanotrofi del metano dell'aria che il suolo assorbe.
//  3. I FUNGHI hanno la lignocellulosa (solo loro la degradano [R]); i protisti e i nematodi la mortalità dei batteri
//     (catena di predazione); le radici la metà sotterranea dell'NPP e le loro essudazioni fanno la rizosfera: la sua
//     larghezza è la lunghezza di diffusione-consumo degli zuccheri √(D_s/k).
import { energiaLibera, biomassa } from './organismi.js';
import { ossigenoSciolto } from './ecosistemi.js';
import { D_O2 } from './profili.js';

const ANNO = 3.156e7, GIORNO = 86400;
/** Un suolo di prato temperato, franco, primi 20 cm. Ogni numero è del luogo: [R] da rileggere, [L] libero. */
export const SUOLO_PRATO = Object.freeze({
  T: 283.15, // K, media annua [R: suoli temperati 8–12 °C]
  pH: 6.5,
  ingressoC: 400, // g C m⁻² anno⁻¹ che entra nel suolo (lettiera + radici) [R: prati 200–600]
  frazioneRadici: 0.5, // dell'ingresso, prodotta sotto terra [R: prati 0,4–0,7]
  strato: 0.2, // m
  densitaApparente: 1.3, // g/cm³ [R]
  porosita: 0.5, acqua: 0.3, // volumi per volume [R: capacità di campo di un franco ≈ 0,3]
  potenzialeMatrico: -10e3, // Pa [R: capacità di campo −10…−33 kPa]
  tessitura: { sabbia: 0.4, limo: 0.4, argilla: 0.2 }, // frazioni di massa [R: franco]
  lignocellulosa: 0.5, // frazione del carbonio della lettiera [R: 0,4–0,7]
  CNlettiera: 25, // [R: prati 20–40]
  aggregati: { r50: 1e-3, sigma: 0.8 }, // m, lognormale [R: Six et al. 2004, macroaggregati 0,25–2 mm]
  puntiCaldi: { volume: 0.02, respirazione: 0.5 }, // frazione del volume (frammenti organici) e della respirazione [R / L]
  diffusioneAggregato: 0.2, // D nell'aggregato bagnato / D nell'acqua [R: tortuosità e porosità, 0,1–0,3]
  aria: { O2: 0.2, CO2: 0.01, CH4: 1.9e-6, N2: 0.78 }, // bar nell'aria del suolo [R]
  pori: { glucosio: 1e-6, acetato: 1e-5, NO3: 2e-4, NH4: 2e-5, NO2: 1e-6, SO4: 1e-4, Fe2: 1e-6, HS: 1e-7, H2: 1e-8 }, // mol/L [R]
  ferroReattivo: 0.05, rinnovoFerro: 1, // mol/L di Fe(III) poco cristallino, rinnovi per anno [R / L]
  zolfoIngresso: 10, // kg S ha⁻¹ anno⁻¹ (deposizione) [R]
  metanoAssorbito: 2, // kg CH₄ ha⁻¹ anno⁻¹ assorbito dall'aria [R: suoli ossici 1–5]
  ricambio: { batteri: 20, funghi: 130, protisti: 10, nematodi: 30 }, // giorni [R: Rousk e Bååth 2011; Adl 2003]
  predazione: { protisti: 0.6, nematodi: 0.1 }, // frazione della mortalità dei batteri mangiata [L; il resto: virus, lisi]
  radice: { diametro: 3e-4, densitaTessuto: 0.2, carbonio: 0.45, vita: 1, essudati: 0.1 }, // m, g/cm³ secchi, g C/g, anni, frazione [R]
  zuccheri: { D: 6.7e-10, tortuosita: 0.1, emivita: 2 }, // m²/s, –, ore [R: glucosio nel suolo, emivita 1–4 h]
});

// forma delle cellule di ogni gilda: [lunghezza, diametro] in µm [R: generi tipici del suolo]
export const GILDE = [
  { nome: 'aerobi eterotrofi', genere: 'Pseudomonas, Bacillus, Streptomyces', forma: [1.2, 0.5], ambito: 'ossico' },
  { nome: 'nitrosanti (AOB, AOA)', genere: 'Nitrosospira, Nitrososphaera', forma: [0.9, 0.7], ambito: 'ossico' },
  { nome: 'nitratanti (NOB)', genere: 'Nitrobacter, Nitrospira', forma: [1.4, 0.5], ambito: 'ossico' },
  { nome: 'metanotrofi', genere: 'Methylocystis', forma: [1.5, 0.8], ambito: 'ossico' },
  { nome: 'fermentatori', genere: 'Clostridium', forma: [2.5, 0.6], ambito: 'anossico' },
  { nome: 'denitrificanti', genere: 'Pseudomonas, Paracoccus', forma: [1.5, 0.6], ambito: 'anossico' },
  { nome: 'ferro-riduttori', genere: 'Geobacter', forma: [1.6, 0.5], ambito: 'anossico' },
  { nome: 'solfato-riduttori', genere: 'Desulfovibrio', forma: [2.0, 0.6], ambito: 'anossico' },
  { nome: 'metanogeni (archei)', genere: 'Methanosarcina', forma: [1.2, 1.2], ambito: 'anossico' },
];
// reazioni per mole di donatore
const R = {
  aerobi: { 'C6H12O6(aq)': -1, 'O2(aq)': -6, 'HCO3-(aq)': 6, 'H+(aq)': 6 },
  nitrosanti: { 'NH4+(aq)': -1, 'O2(aq)': -1.5, 'NO2-(aq)': 1, 'H+(aq)': 2, 'H2O(l)': 1 },
  nitratanti: { 'NO2-(aq)': -1, 'O2(aq)': -0.5, 'NO3-(aq)': 1 },
  metanotrofi: { 'CH4(aq)': -1, 'O2(aq)': -2, 'HCO3-(aq)': 1, 'H+(aq)': 1, 'H2O(l)': 1 },
  fermentatori: { 'C6H12O6(aq)': -1, 'H2O(l)': -4, 'CH3COO-(aq)': 2, 'HCO3-(aq)': 2, 'H+(aq)': 4, 'H2(aq)': 4 },
  denitrificanti: { 'CH3COO-(aq)': -1, 'NO3-(aq)': -1.6, 'H+(aq)': -0.6, 'HCO3-(aq)': 2, 'N2(g)': 0.8, 'H2O(l)': 0.8 },
  ferro: { 'CH3COO-(aq)': -1, 'Fe(OH)3(s)': -8, 'H+(aq)': -15, 'HCO3-(aq)': 2, 'Fe2+(aq)': 8, 'H2O(l)': 20 },
  solfato: { 'CH3COO-(aq)': -1, 'SO4(2-)(aq)': -1, 'HCO3-(aq)': 2, 'HS-(aq)': 1 },
  metanogeni: { 'CH3COO-(aq)': -1, 'H2O(l)': -1, 'CH4(aq)': 1, 'HCO3-(aq)': 1 },
};
const KH = { O2: 1.3e-3, CH4: 1.4e-3, CO2: 3.4e-2, H2: 7.8e-4 }; // mol L⁻¹ bar⁻¹ a 25 °C (Sander 2015) [R]
/** Carbonio per cellula (g) dal volume (µm³): C = 0,12·V^0,72 pg (Norland, Heldal e Tumyr 1987) [R]. */
export const carbonioDaVolume = (V) => 0.12e-12 * Math.pow(V, 0.72);
/** Funzione di Bessel modificata K_n(x) = ∫₀^∞ e^(−x·cosh t)·cosh(n·t) dt (quadratura). */
export const K = (n, x) => { let s = 0; const h = 0.01; for (let t = h / 2; t < 20; t += h) { const v = Math.exp(-x * Math.cosh(t)) * Math.cosh(n * t); s += v * h; if (v < 1e-300) break; } return s; };
const volumeBastoncello = ([L, d]) => Math.PI * (d / 2) ** 2 * Math.max(L - d, 0) + (4 / 3) * Math.PI * (d / 2) ** 3;

/** Raggio del nucleo anossico di una sfera (R, m) con consumo M (mol m⁻³ s⁻¹), bordo a Cs (mol/m³), diffusione D. */
export function nucleoAnossico(Rg, M, Cs, D) {
  if (Rg * Rg <= (6 * D * Cs) / M) return 0;
  const f = (r0) => (M / (6 * D)) * (Rg * Rg - r0 * r0) - ((M * r0 ** 3) / (3 * D)) * (1 / r0 - 1 / Rg) - Cs;
  let a = 1e-12 * Rg, b = Rg; for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (f(m) > 0) a = m; else b = m; } // f decresce con r₀
  return (a + b) / 2;
}
/** Frazione di volume anossica: media sulla lognormale dei raggi degli aggregati, pesata sul volume. */
export function frazioneAnossica({ r50, sigma }, M, Cs, D) {
  let num = 0, den = 0; for (let i = -40; i <= 40; i++) { const z = i / 10, r = r50 * Math.exp(sigma * z), w = Math.exp(-z * z / 2); /* r50 e σ sono della massa (setacciatura) */ num += w * (nucleoAnossico(r, M, Cs, D) / r) ** 3; den += w; }
  return num / den;
}

/** Il microbioma del luogo. → { substrati, ossigeno, gilde, eucarioti, radici, rizosfera, totali } (per litro di suolo e per grammo secco). */
export function microbioma(luogo = SUOLO_PRATO) {
  const L = { ...SUOLO_PRATO, ...luogo }, T = L.T, H = 10 ** -L.pH, gPerL = L.densitaApparente * 1000, Lstrato = L.strato * 1000; // L di suolo per m²
  const flusso = (gm2anno, massaMolare) => gm2anno / massaMolare / Lstrato / ANNO; // mol L⁻¹ s⁻¹
  const att = { 'H+(aq)': H, 'O2(aq)': KH.O2 * L.aria.O2, 'CH4(aq)': KH.CH4 * L.aria.CH4, 'N2(g)': L.aria.N2, 'H2(aq)': L.pori.H2,
    'HCO3-(aq)': (10 ** -6.35 * KH.CO2 * L.aria.CO2) / H, 'C6H12O6(aq)': L.pori.glucosio, 'CH3COO-(aq)': L.pori.acetato, 'NO3-(aq)': L.pori.NO3,
    'NH4+(aq)': L.pori.NH4, 'NO2-(aq)': L.pori.NO2, 'SO4(2-)(aq)': L.pori.SO4, 'Fe2+(aq)': L.pori.Fe2, 'HS-(aq)': L.pori.HS, 'Fe(OH)3(s)': 1 };
  const attAnossico = { ...att, 'O2(aq)': 1e-12 };
  // carbonio che entra: zucchero equivalente (6 C)
  const JC = flusso(L.ingressoC, 12.011), Jlab = (JC * (1 - L.lignocellulosa)) / 6, Jlig = (JC * L.lignocellulosa) / 6;
  // 1. ossigeno negli aggregati
  const Cs = ossigenoSciolto(L.aria.O2, T), D = D_O2 * L.diffusioneAggregato, Mmedio = JC * 1000; // mol O₂ m⁻³ s⁻¹ (≈ 1 O₂ per C)
  const Mcaldo = (Mmedio * L.puntiCaldi.respirazione) / L.puntiCaldi.volume;
  const fAn = L.puntiCaldi.volume * frazioneAnossica(L.aggregati, Mcaldo, Cs, D); // anossici solo i punti caldi
  const rc = Math.sqrt((6 * D * Cs) / Mcaldo);
  const ossigeno = { Cs, rCritico: rc, frazioneAnossica: fAn, anossicoDeiPuntiCaldi: fAn / L.puntiCaldi.volume };
  // 2. flussi delle gilde (mol di reazione L⁻¹ s⁻¹), lungo la scala redox
  const anoss = fAn / L.puntiCaldi.volume * L.puntiCaldi.respirazione; // frazione della respirazione che cade nell'anossico
  const Nmin = (JC / L.CNlettiera) * 1; // mol N L⁻¹ s⁻¹ mineralizzato (senza immobilizzazione netta, dichiarato)
  const Jferm = Jlab * anoss, Jac = 2 * Jferm;
  const Jden = Math.min(Jac, (Nmin * anoss) / 1.6), r1 = Jac - Jden;
  const Jfe = Math.min(r1, (L.ferroReattivo * L.rinnovoFerro * fAn) / ANNO / 8), r2 = r1 - Jfe;
  const Jso = Math.min(r2, flusso((L.zolfoIngresso * 1000) / 1e4, 32.06) * anoss), Jmet = r2 - Jso;
  const flussi = { aerobi: Jlab * (1 - anoss), nitrosanti: Nmin * (1 - anoss), nitratanti: Nmin * (1 - anoss), metanotrofi: flusso((L.metanoAssorbito * 1000) / 1e4, 16.04),
    fermentatori: Jferm, denitrificanti: Jden, ferro: Jfe, solfato: Jso, metanogeni: Jmet };
  const fonte = { aerobi: [6, 4], fermentatori: [6, 4], denitrificanti: [2, 4], ferro: [2, 4], solfato: [2, 4], metanogeni: [2, 4] }; // [c, γ]; gli altri da CO₂
  const dB = 1 / (L.ricambio.batteri * GIORNO);
  const chiavi = ['aerobi', 'nitrosanti', 'nitratanti', 'metanotrofi', 'fermentatori', 'denitrificanti', 'ferro', 'solfato', 'metanogeni'];
  const gilde = chiavi.map((k, i) => {
    const g = GILDE[i], dG = energiaLibera(R[k], T, g.ambito === 'anossico' ? attAnossico : att), [c, gamma] = fonte[k] ?? [1, 0];
    const b = biomassa({ J: flussi[k], dG, T, ricambio: dB, c, gamma }), V = volumeBastoncello(g.forma), Ccell = carbonioDaVolume(V);
    const perGrammo = (b.X * 12.011) / gPerL / Ccell;
    return { ...g, reazione: R[k], dG, J: flussi[k], stato: b.stato, X: b.X, volume: V, carbonioCellula: Ccell, perGrammo, perLitro: perGrammo * gPerL };
  });
  const Xbatteri = gilde.reduce((s, g) => s + g.X, 0), batteriPerGrammo = gilde.reduce((s, g) => s + g.perGrammo, 0);
  // 3. eucarioti: funghi sulla lignocellulosa (aerobi), protisti e nematodi sulla mortalità dei batteri
  const fun = biomassa({ J: Jlig * (1 - fAn), dG: energiaLibera(R.aerobi, T, att), T, ricambio: 1 / (L.ricambio.funghi * GIORNO), c: 6, gamma: 4 });
  const Cife = carbonioDaVolume(Math.PI * 1.5 ** 2 * 1) * 1; // g C per µm di ifa (Ø 3 µm) [R: 2–5 µm]
  const ifeMetriPerGrammo = (fun.X * 12.011) / gPerL / Cife * 1e-6;
  const morti = Xbatteri * dB, dGbio = -1.05 * 478; // C-mol L⁻¹ s⁻¹; ossidare una C-mole di biomassa (γ 4,2) ≈ 1,05 O₂ [R]
  const pro = biomassa({ J: morti * L.predazione.protisti, dG: dGbio, T, ricambio: 1 / (L.ricambio.protisti * GIORNO), c: 6, gamma: 4.2 });
  const nem = biomassa({ J: morti * L.predazione.nematodi, dG: dGbio, T, ricambio: 1 / (L.ricambio.nematodi * GIORNO), c: 6, gamma: 4.2 });
  const TIPI_PROTISTI = [{ nome: 'flagellati', d: 5, q: 0.6 }, { nome: 'amebe nude', d: 15, q: 0.35 }, { nome: 'ciliati', d: 40, q: 0.05 }]; // Ø µm e quota di biomassa [R: Ekelund e Rønn 1994]
  const protisti = TIPI_PROTISTI.map((t) => { const Cc = 0.11e-12 * (Math.PI / 6) * t.d ** 3; return { ...t, carbonioCellula: Cc, perGrammo: (pro.X * t.q * 12.011) / gPerL / Cc }; }); // 0,11 pg C/µm³ [R]
  const Cnem = 0.1 * 1e-6 * 0.1 * 1.0; // g C: 0,1 µg di massa fresca, 10% carbonio [R: bacterivori, 0,05–0,5 µg]
  const eucarioti = {
    funghi: { X: fun.X, ifeMetriPerGrammo, stato: fun.stato }, protisti, protistiPerGrammo: protisti.reduce((s, t) => s + t.perGrammo, 0),
    nematodi: { X: nem.X, perGrammo: (nem.X * 12.011) / gPerL / Cnem },
  };
  // 4. radici e rizosfera
  const rd = L.radice, Clun = Math.PI * (rd.diametro * 50) ** 2 * rd.densitaTessuto * rd.carbonio; // g C per cm di radice
  const RLD = ((L.ingressoC * L.frazioneRadici * rd.vita) / Clun) / (L.strato * 1e6); // cm di radice per cm³
  const Lriz = Math.sqrt((L.zuccheri.D * L.zuccheri.tortuosita) / (Math.LN2 / (L.zuccheri.emivita * 3600))); // m
  const rr = rd.diametro / 2, Vriz = Math.PI * ((rr + Lriz) ** 2 - rr * rr) * RLD * 1e4, fRiz = Math.min(1, Vriz); // frazione di volume del suolo in rizosfera (m² × cm/cm³ → per cm³)
  const Jess = (flusso(L.ingressoC * L.frazioneRadici * rd.essudati, 12.011)) / 6 / fRiz; // zucchero per litro di rizosfera
  // sulla superficie della radice: profilo a regime attorno a un cilindro che emette, c ∝ K₀(r/L); il consumo locale k·c(a)
  // per unità di volume è q·K₀(a/L)/(2π·a·L·K₁(a/L)), con q l'emissione per metro di radice
  const q = (flusso(L.ingressoC * L.frazioneRadici * rd.essudati, 12.011) / 6) * 1000 / (RLD * 1e4); // mol s⁻¹ per m di radice (RLD·10⁴ = m di radice per m³)
  const Jsup = ((q * K(0, rr / Lriz)) / (2 * Math.PI * rr * Lriz * K(1, rr / Lriz))) / 1000; // mol L⁻¹ s⁻¹ sul rizoplano
  const riz = biomassa({ J: Jsup, dG: energiaLibera(R.aerobi, T, att), T, ricambio: dB, c: 6, gamma: 4 });
  const gA = gilde[0], rizosferaPerGrammo = (riz.X * 12.011) / gPerL / gA.carbonioCellula + batteriPerGrammo;
  const distanzaRadice = 1 / Math.sqrt(Math.PI * RLD) * 1e-2; // m, distanza media dal punto alla radice più vicina (rete di Poisson)
  return {
    luogo: L, ossigeno, flussi, gilde, batteriPerGrammo,
    biomassaMicrobica: ((Xbatteri + fun.X + pro.X) * 12.011 * 1e6) / gPerL, // µg C per g
    eucarioti,
    radici: { densitaLunghezza: RLD, carbonioPerCm: Clun, distanzaMedia: distanzaRadice },
    rizosfera: { larghezza: Lriz, frazioneVolume: fRiz, Jsuperficie: Jsup, Jmedio: Jess, batteriPerGrammo: rizosferaPerGrammo, rapporto: rizosferaPerGrammo / batteriPerGrammo },
    substrati: { attivita: att, ingressoC: JC, azotoMinerale: Nmin },
  };
}
