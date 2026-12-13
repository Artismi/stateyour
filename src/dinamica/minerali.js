// minerali.js — IL COLORE DELLA ROCCIA DAI SUOI MINERALI (dossier 19). Il colore non si sceglie: viene dalla
// composizione (modi mineralogici, in frazioni di massa) e dalla grana, che a loro volta dovranno venire dalla storia
// del luogo (ambiente di deposizione, magma, metamorfismo: dossier 19 §3).
//  · RIFLETTANZE dei minerali puri a 650/550/450 nm: USGS Spectral Library v7 (Kokaly e altri 2017) [letto: file
//    ASCII splib07a, spettrometro Beckman, riflettanza assoluta]. Mediana dei campioni, media su ±25 nm attorno a ogni
//    banda. Sono polveri: una superficie di roccia è più scura (grani più grandi, ombre): bias dichiarato.
//  · MISCELA INTIMA di Hapke (Hapke 1981, 2012 [a memoria]): per diffusori isotropi la riflettanza bi-emisferica è
//    R = (1 − γ)/(1 + γ), γ = √(1 − w); si inverte R → w per ogni minerale, si media w con peso f_i/(ρ_i·d_i) (la
//    sezione geometrica per unità di massa: frazione di massa / (densità · diametro)) e si torna a R.
//    È per questo che il 2 % di ematite fine (d ~ 1 µm) fa rossa un'arenaria di quarzo da 200 µm.

// riflettanza [650, 550, 450] nm, densità (g/cm³) e indice di rifrazione medio n [a memoria; per gli opachi n è solo nominale]; USGS: campioni usati nel dossier 19 §1
export const MINERALI = Object.freeze({
  calcite: { R: [0.904, 0.883, 0.850], rho: 2.71, n: 1.6 },
  dolomite: { R: [0.774, 0.752, 0.712], rho: 2.84, n: 1.6 },
  quarzo: { R: [0.633, 0.641, 0.697], rho: 2.65, n: 1.55 },
  microclino: { R: [0.745, 0.680, 0.611], rho: 2.56, n: 1.53 },
  albite: { R: [0.855, 0.842, 0.809], rho: 2.62, n: 1.53 },
  labradorite: { R: [0.243, 0.222, 0.220], rho: 2.69, n: 1.56 },
  ematite: { R: [0.196, 0.032, 0.020], rho: 5.26, n: 2.9 },      // GDS27, la più rossa (pigmento)
  goethite: { R: [0.211, 0.119, 0.040], rho: 4.27, n: 2.3 },
  caolinite: { R: [0.814, 0.766, 0.666], rho: 2.62, n: 1.56 },
  illite: { R: [0.343, 0.375, 0.272], rho: 2.75, n: 1.57 },
  montmorillonite: { R: [0.716, 0.681, 0.555], rho: 2.35, n: 1.52 },
  muscovite: { R: [0.623, 0.606, 0.501], rho: 2.82, n: 1.59 },
  biotite: { R: [0.123, 0.117, 0.089], rho: 3.09, n: 1.62 },
  orneblenda: { R: [0.084, 0.089, 0.081], rho: 3.2, n: 1.65 },
  augite: { R: [0.278, 0.252, 0.200], rho: 3.4, n: 1.7 },
  olivina: { R: [0.425, 0.446, 0.303], rho: 3.32, n: 1.68 },
  clorite: { R: [0.248, 0.284, 0.220], rho: 2.75, n: 1.58 },
  magnetite: { R: [0.053, 0.052, 0.052], rho: 5.18, n: 2.4 },
  ilmenite: { R: [0.056, 0.054, 0.054], rho: 4.72, n: 2.4 },
  pirite: { R: [0.061, 0.059, 0.049], rho: 5.01, n: 2.4 },
  almandino: { R: [0.514, 0.411, 0.352], rho: 4.19, n: 1.8 },
  gesso: { R: [0.902, 0.886, 0.861], rho: 2.31, n: 1.52 },
  carbonio: { R: [0.015, 0.016, 0.016], rho: 1.8, n: 2.0 },      // Carbon Black GDS68: la materia organica fine
});

// diametro (µm) dei minerali che stanno come pigmento o argilla, indipendente dalla grana della roccia [a memoria, DEBOLE]
// diametro della polvere misurata (µm): i campioni USGS senza granulometria nel nome [a memoria, DEBOLE]
export const D_POLVERE = 100;
// argille e pigmenti sono misurati già alla loro grana naturale: la loro riflettanza si usa senza correzione
export const FINI = Object.freeze({ ematite: 1, goethite: 1, carbonio: 1, caolinite: 2, illite: 2, montmorillonite: 2 });

// LASTRA EQUIVALENTE di Hapke (Hapke 2012 [a memoria]): w = Se + (1 − Se)(1 − Si)Θ/(1 − Si·Θ), Θ = exp(−α·d) la
// trasmissione interna del grano; Se = ((n − 1)² / (n + 1)²) + 0,05, Si = 1 − 4/(n(n + 1)²). Da w della polvere (diametro
// dP) si ricava Θ, poi Θ' = Θ^(d/dP) alla grana della roccia. Prova M1 sulle serie granulometriche USGS (dossier 19 §2).
// ESPONENTE di grana: la lastra pura (Θ^(d/dP)) scurisce troppo (prova M1: −27/−37/−28 %, FALLISCE, dichiarato). Si
// usa Θ^((d/dP)^q) con q tarato su UNA serie (clorite SMR-13: q = 0,6455) e verificato sulle altre due (prova M1b).
export const Q_GRANA = 0.6455;
export function wGrana(w, n, dP, d, q = 1) {
  const Se = (n - 1) ** 2 / (n + 1) ** 2 + 0.05, Si = 1 - 4 / (n * (n + 1) ** 2), a = (1 - Se) * (1 - Si);
  if (w <= Se) return w; // opaco: la riflessione di superficie domina, la grana non cambia nulla nel modello
  const T = Math.min(1, (w - Se) / (a + Si * (w - Se))), T2 = Math.pow(T, Math.pow(d / dP, q));
  return Se + (a * T2) / (1 - Si * T2);
}
export const aW = (R) => { const g = (1 - R) / (1 + R); return 1 - g * g; };
export const aR = (w) => { const g = Math.sqrt(1 - w); return (1 - g) / (1 + g); };

// RIVESTIMENTO (dossier 19 §2.3): nelle rocce rosse l'ematite (e la goethite) non sta in grani separati ma VELA gli altri
// grani. Spessore del velo t = volume del pigmento / superficie dei grani (6/(ρd) per unità di massa); ogni grano ospite
// vede la sua w moltiplicata per la trasmissione del velo in due passaggi exp(−2αt), α = 4πk/λ. Parte immaginaria
// dell'indice k a 650/550/450 nm [a memoria: Querry 1985 per l'ematite; goethite stimata; DEBOLI].
export const K_VELO = Object.freeze({ ematite: [0.1, 0.5, 0.9], goethite: [0.05, 0.2, 0.4] });
const LAMBDA = [650e-9, 550e-9, 450e-9];

// modi: { minerale: frazione di massa } (normalizzati qui); grana: diametro dei grani (µm) dei minerali non fini;
// velo: { pigmento: frazione di massa } che riveste i grani invece di stare in grani propri
export function coloreRoccia(modi, grana, velo = {}) {
  const out = [0, 0, 0]; let tot = 0; for (const f of Object.values(modi)) tot += f; for (const f of Object.values(velo)) tot += f;
  let area = 0; for (const [m, f] of Object.entries(modi)) area += (f / tot) * 6 / (MINERALI[m].rho * 1000 * (FINI[m] ?? grana) * 1e-6); // m²/kg
  for (let b = 0; b < 3; b++) {
    let tv = 1;
    for (const [m, f] of Object.entries(velo)) { const t = (f / tot) / (MINERALI[m].rho * 1000) / area; tv *= Math.exp((-2 * 4 * Math.PI * K_VELO[m][b] / LAMBDA[b]) * t); }
    let sw = 0, sp = 0;
    for (const [m, f] of Object.entries(modi)) {
      const M = MINERALI[m]; if (!M) throw new Error('minerale ignoto: ' + m);
      const d = FINI[m] ?? grana, p = f / tot / (M.rho * d); sw += p * tv * (m in FINI ? aW(M.R[b]) : wGrana(aW(M.R[b]), M.n, D_POLVERE, d, Q_GRANA)); sp += p;
    }
    out[b] = aR(sw / sp);
  }
  return out;
}
