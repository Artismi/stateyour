// rete.js — LA RETE DEL MARE: DAL BATTERIO ALLA CREATURA, E RITORNO. Dossier: research_notes/Vita/25_rete.md.
//
// Lega i due livelli che finora vivevano separati: il mondo microscopico (microbioma.js, campione.js) e la creatura evoluta
// (creatura.js, dossier 24). Stato stazionario di un metro cubo dello strato rimescolato; formule chiuse, nessun numero casuale.
//
// IN SALITA (dal piccolo al grande)
//  · La produzione primaria NPP si divide: essudato sciolto, mangiata dai protisti (microzooplancton), dai copepodi
//    (mesozooplancton), il resto muore (lisi dei virus o aggregati che affondano).
//  · I copepodi producono P_c = presa·(1 − spreco)·efficienza di crescita; sopra di loro ogni livello trofico è PPMR volte
//    più pesante e riceve TE della produzione: P(M) = P_c·TE^k, k = log(M/M_c)/log(PPMR). Biomassa = produzione / crescita
//    specifica, g(M,T) = g₀·(M/1 µg C)^b·e^{E/k·(1/T₀ − 1/T)} [R: Brown et al. 2004; g₀ dentro Hirst e Lampitt 1998].
//  · La creatura caccia con le leggi di creatura.js: volume esplorato vede·U (vede = ½π(rd·R₀)²), presa u²/(u² + Vp²),
//    preda di raggio rp·R₀. Il suo fabbisogno è la potenza che il dossier 24 le fa pagare. R* = fabbisogno / (assimilazione·Q).
//    Se le prede superano R*, la creatura vive, le porta a R* e il suo numero è quello che la crescita delle prede regge:
//    g_preda·R* = N·Q·R* ⇒ N = g_preda/Q (equilibrio preda–predatore di un chemostato).
//  · Dal pianeta: temperatura, ossigeno sciolto (Henry) e viscosità dell'acqua di mare entrano nella creatura.
// IN DISCESA (dal grande al piccolo)
//  · Carbonio sciolto ai batteri: essudato, perdite dei protisti, spreco dei copepodi che sbriciolano le prede, lisi.
//  · Ammonio: ciò che chi mangia assimila e non trattiene come crescita esce come NH₄⁺ e nutre i nitrificanti.
//  · Pellet fecali dei copepodi e boli della creatura affondano: pellet sospesi nello strato e flusso verso il fondo
//    (curva di Martin sotto lo strato) [R: Martin et al. 1987].
//  · Lo stomaco della creatura è un luogo: il suo contenuto, con la temperatura del mare, il transito e l'ossigeno che
//    entra dalla parete, dà la sua flora (microbiomaLuogo('intestino') con i numeri della creatura).
import { microbiomaLuogo, nucleoAnossico } from './microbioma.js';
import { ossigenoSciolto } from './ecosistemi.js';
import { KJ_PER_O2, D_O2 } from './profili.js';
import { VITA } from './creatura.js';

const ANNO = 3.156e7, GIORNO = 86400, kB = 8.617e-5;
export const RETE = Object.freeze({
  NPP: 150, strato: 50, // g C m⁻² a⁻¹ e m: oceano aperto temperato [R: Field et al. 1998], come LUOGHI.mare
  essudato: 0.13, // quota della NPP rilasciata sciolta [R: Baines e Pace 1991]
  micro: 0.67, meso: 0.12, // quota della NPP mangiata da protisti e copepodi [R: Calbet e Landry 2004; Calbet 2001]
  perditaMicro: 0.25, crescitaMicro: 0.4, // dei protisti: sciolto perso, efficienza di crescita [L dentro Nagata 2000 / Straile 1997]
  spreco: 0.16, assimila: 0.7, crescita: 0.3, // copepodi: sbriciolato, assimilato, efficienza lorda [R: Møller 2005; Conover 1966; Straile 1997]
  lisiFito: 0.8, // il fitoplancton non mangiato muore per lo più lisato; il resto si aggrega e affonda [L: cellule piccole non affondano, Logan et al. 1995]
  CN: 6.6, CNzoo: 5.5, // Redfield; zooplancton [R: Walve e Larsson 1999]
  TE: 0.1, PPMR: 1e3, Mcop: 1e-5, // [R: Pauly e Christensen 1995; Jennings et al. 2002]; g C di un copepode medio [R: 1–100 µg]
  g0: 0.2, b: -0.25, E: 0.65, T0: 288.15, // d⁻¹ a 1 µg C e 15 °C [R: Hirst e Lampitt 1998, 0,05–0,5]; [R: Brown et al. 2004]
  pellet: 1.6e-8, affonda: 100, martin: 0.858, // g C di un pellet (4·10⁵ µm³ a 0,04 pg/µm³ [R: González e Smetacek 1994]); m/d [R: Turner 2002]; [R: Martin et al. 1987]
});
// La creatura del dossier 24 (stirpi da 3 mm). Due modi di dire quanto le serve:
//  · dalla letteratura: il corpo spende, assimila il 70% [R: Conover 1966] di ciò che prende;
//  · dal suo modello (creatura.js): spesa = Rl·G (mol C/s) e resa = G/entra, la quota di ciò che entra in bocca che il corpo assorbe.
// Con `da` = il risultato di creatura() (o il suo riassunto in esperimenti/rete), la rete usa la spesa e la resa del modello: allora R* è lo stesso R del modello.
export const CREATURA_24 = Object.freeze({ R0: 3e-3, potenza: 3.2e-4, U: 0.16, scatto: 0.18, assimila: 0.7, stomaco: 0.05, transito: 4 / 24 });
// stomaco: volume del lume rispetto al corpo [L]; transito: giorni [R: larve di pesce, ore, Govoni et al. 1986]

/** Viscosità dell'acqua di mare (Pa·s): acqua pura di Vogel [R] per 1,08 di sale a 35 g/kg [R: Sharqawy et al. 2010]. */
export const viscositaMare = (T) => 1.08 * 2.414e-5 * 10 ** (247.8 / (T - 140));
/** Che cosa il mare del pianeta dà alla creatura: opzioni di creatura(): T, O₂ in parti di VITA.O0, viscosità. */
export function condizioniCreatura({ T, pO2 }) {
  return { T, O2: ossigenoSciolto(pO2, T) / VITA.O0, vita: { mu: viscositaMare(T) } };
}
const crescitaSpecifica = (M, T, P = RETE) => (P.g0 * (M / 1e-6) ** P.b * Math.exp((P.E / kB) * (1 / P.T0 - 1 / T))) / GIORNO; // 1/s

/**
 * La rete di un metro cubo di mare. o: { T (K), pO2 (bar), eucarioti, animali (rami aperti), NPP, strato, fondo (m), creatura }.
 * → { dalPlancton, copepodi, creatura, versoIlMare, microbioma }
 */
export function reteDelMare(o) {
  const P = { ...RETE, ...(o.rete ?? {}) }, T = o.T, NPP = o.NPP ?? P.NPP, strato = o.strato ?? P.strato, fondo = o.fondo ?? 4000;
  const euc = !!o.eucarioti && o.pO2 > 0.01, ani = euc && !!o.animali; // gli eucarioti respirano ossigeno [R: Mills et al. 2014]
  const n = NPP / strato / ANNO / 12.011; // mol C m⁻³ s⁻¹ di produzione primaria
  const micro = euc ? P.micro : 0, meso = ani ? P.meso : 0, morto = 1 - P.essudato - micro - meso;
  // copepodi: presa, ingerito, crescita, escreto
  const ingM = meso * (1 - P.spreco) * n, Pc = ingM * P.crescita, egM = ingM * (1 - P.assimila);
  const Mc = P.Mcop, gc = crescitaSpecifica(Mc, T, P), Bc = ani ? Pc / gc : 0;
  // la creatura
  const C = { ...CREATURA_24, ...(o.creatura ?? {}) }, Vc = (4 / 3) * Math.PI * C.R0 ** 3;
  const Mp = (4 / 3) * Math.PI * (VITA.rp * C.R0) ** 3 * VITA.carbonio * 12.011; // g C di una preda
  const k = Math.log(Mp / Mc) / Math.log(P.PPMR), Pp = Pc * P.TE ** k, gp = crescitaSpecifica(Mp, T, P), Bp = ani ? Pp / gp : 0; // mol C m⁻³
  const da = C.da, U = da ? da.U + VITA.U0 : C.U, presa = da ? da.presa : C.scatto ** 2 / (C.scatto ** 2 + VITA.Vp ** 2), assim = da ? da.resa : C.assimila;
  const bisogno = da ? da.spesa : C.potenza / (KJ_PER_O2 * 1e3), ing = bisogno / assim; // mol C/s: ciò che il corpo spende; ciò che deve prendere
  const Q = 0.5 * Math.PI * (VITA.rd * C.R0) ** 2 * U * presa; // m³/s
  const Rstar = ing / Q, vive = ani && Bp > Rstar, N = vive ? gp / Q : 0;
  const ingC = N * ing, egC = ingC - N * bisogno, nh4C = (N * bisogno) / P.CNzoo; // ciò che non assorbe (anche le prede che le scivolano via) torna al mare come particelle // a R* nulla resta come crescita
  // lo stomaco: contenuto non assimilato, transito, ossigeno dalla parete
  const Vs = C.stomaco * Vc, Js = ((1 - C.assimila) * bisogno) / C.assimila / 6 / (Vs * 1e3); // nello stomaco: la parte non assimilata di ciò che inghiotte davvero // mol di glucosio equivalente L⁻¹ s⁻¹
  const Cs = ossigenoSciolto(o.pO2, T), Ms = Js * 6 * 1e3, rs = Math.cbrt((3 * Vs) / (4 * Math.PI)), anS = (nucleoAnossico(rs, Ms, Cs, D_O2) / rs) ** 3;
  const mbS = vive ? microbiomaLuogo('intestino', { T, Jlab: Js, anoss: anS, O2: o.pO2, ricambio: C.transito, lavaggio: 1 / (C.transito * GIORNO) }) : null;
  const stomaco = { volume: Vs, anossico: anS, perGrammo: mbS?.cellule ?? 0, cellule: (mbS?.cellule ?? 0) * Vs * 1e6, dominante: mbS?.dominante ?? null, virus: (mbS?.virus ?? 0) * Vs * 1e6 };
  // verso il mare: sciolto, ammonio, particelle
  const doc = n * (P.essudato + micro * P.perditaMicro + meso * P.spreco + morto * P.lisiFito); // mol C m⁻³ s⁻¹
  const ingMi = micro * n, nh4 = (ingMi * (1 - P.perditaMicro)) / P.CN - (ingMi * P.crescitaMicro) / P.CNzoo + (ingM * P.assimila) / P.CN - Pc / P.CNzoo + nh4C; // mol N m⁻³ s⁻¹
  const particelle = egM + egC + n * morto * (1 - P.lisiFito), esporta = particelle * strato * ANNO * 12.011; // g C m⁻² a⁻¹ sotto lo strato
  const alFondo = esporta * (fondo > strato ? (fondo / strato) ** -P.martin : 1);
  const pelletPerLitro = (((egM * 12.011) / P.pellet) * ((strato / P.affonda) * GIORNO)) / 1e3;
  const microbioma = microbiomaLuogo('mare', { T, O2: o.pO2, Jlab: doc / 6 / 1e3, ammonio: Math.max(0, nh4) / 1e3 });
  return {
    condizioni: { T, pO2: o.pO2, eucarioti: euc, animali: ani, NPP, strato, fondo },
    dalPlancton: { quotaDOC: doc / n, mangiataProtisti: micro, mangiataCopepodi: meso, morta: morto },
    copepodi: { massa: Mc, produzione: Pc * 12.011 * GIORNO, biomassa: Bc * 12.011, crescita: gc * GIORNO }, // g C m⁻³ d⁻¹; g C/m³; 1/d
    creatura: { vive, prede: Bp * 12.011, Rstar: Rstar * 12.011, margine: Bp / Rstar, densita: N, massaPreda: Mp, fonte: da ? 'modello' : 'letteratura', assimila: assim, livello: 2 + k, esplora: Q, bisogno, stomaco, condizioni: condizioniCreatura({ T, pO2: o.pO2 }) }, // g C/m³
    versoIlMare: { doc, ammonio: nh4, pelletPerLitro, esporta, alFondo, dallaCreatura: { egesto: egC, ammonio: nh4C } },
    microbioma,
  };
}

// LA PRODUZIONE DEL MARE DAL PIANETA. Il fitoplancton cresce quanto l'azoto che gli arriva (produzione «nuova», Dugdale e
// Goering 1967 [R]) e la luce permettono, come le piante di campione.js (Liebig: il fattore più scarso).
//  · azoto: risalita w > 0 × nitrato del termoclino; diffusione Kz·N_profondo/termoclino; fissazione dove l'acqua è calda;
//    fiumi e acque della terra vicina (apportoN). La produzione totale è la nuova divisa per f, la quota nuova.
//  · luce: ε·PAR, con PAR = 0,45 della luce assorbita.
//  · ghiaccio: sotto il ghiaccio la produzione cade in proporzione alla copertura.
// LIMITE dichiarato: niente rimescolamento d'inverno (le stagioni del mare non entrano), niente ferro.
export const MARE_NPP = Object.freeze({
  Nterm: 0.01, Nprof: 0.03, // mol/m³ di nitrato: alla base del termoclino e in profondità [R: Garcia et al. 2010, 5–20 e 20–40 µM]
  Kz: 1e-5, // m²/s attraverso il termoclino [R: Ledwell et al. 1993]
  fissa: 0.05 / ANNO, Tfissa: 293.15, // mol N m⁻² s⁻¹ fissati dai diazotrofi, sopra 20 °C [R: Karl et al. 1997; Breitbarth et al. 2007]
  f: 0.25, // quota nuova della produzione [L dentro Eppley e Peterson 1979, 0,1–0,5]
  eps: 0.5, PAR: 0.45, // g C per MJ di PAR [L: il mare più produttivo fa 1–2 kg C m⁻² a⁻¹, Behrenfeld e Falkowski 1997]; quota PAR [R]
});
export function nppMare({ w = 0, termoclino = 100, T = 288, I = 200, ghiaccio = 0, apportoN = 0 }, M = MARE_NPP) {
  const fiss = T > M.Tfissa ? M.fissa : 0, N = Math.max(0, w) * M.Nterm + (M.Kz * M.Nprof) / termoclino + fiss + apportoN; // mol N m⁻² s⁻¹
  const nuova = N * RETE.CN * 12.011 * ANNO, perAzoto = nuova / M.f, perLuce = (M.eps * M.PAR * I * ANNO) / 1e6;
  return { NPP: Math.min(perAzoto, perLuce) * (1 - ghiaccio), limite: perAzoto < perLuce ? 'azoto' : 'luce', nuova, azoto: N, perAzoto, perLuce };
}
