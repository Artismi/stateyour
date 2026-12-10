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

// riflettanza [650, 550, 450] nm e densità (g/cm³ [a memoria]); USGS: campioni usati nel dossier 19 §1
export const MINERALI = Object.freeze({
  calcite: { R: [0.904, 0.883, 0.850], rho: 2.71 },
  dolomite: { R: [0.774, 0.752, 0.712], rho: 2.84 },
  quarzo: { R: [0.633, 0.641, 0.697], rho: 2.65 },
  microclino: { R: [0.745, 0.680, 0.611], rho: 2.56 },
  albite: { R: [0.855, 0.842, 0.809], rho: 2.62 },
  labradorite: { R: [0.243, 0.222, 0.220], rho: 2.69 },
  ematite: { R: [0.196, 0.032, 0.020], rho: 5.26 },      // GDS27, la più rossa (pigmento)
  goethite: { R: [0.211, 0.119, 0.040], rho: 4.27 },
  caolinite: { R: [0.814, 0.766, 0.666], rho: 2.62 },
  illite: { R: [0.343, 0.375, 0.272], rho: 2.75 },
  montmorillonite: { R: [0.716, 0.681, 0.555], rho: 2.35 },
  muscovite: { R: [0.623, 0.606, 0.501], rho: 2.82 },
  biotite: { R: [0.123, 0.117, 0.089], rho: 3.09 },
  orneblenda: { R: [0.084, 0.089, 0.081], rho: 3.2 },
  augite: { R: [0.278, 0.252, 0.200], rho: 3.4 },
  olivina: { R: [0.425, 0.446, 0.303], rho: 3.32 },
  clorite: { R: [0.248, 0.284, 0.220], rho: 2.75 },
  magnetite: { R: [0.053, 0.052, 0.052], rho: 5.18 },
  ilmenite: { R: [0.056, 0.054, 0.054], rho: 4.72 },
  pirite: { R: [0.061, 0.059, 0.049], rho: 5.01 },
  almandino: { R: [0.514, 0.411, 0.352], rho: 4.19 },
  gesso: { R: [0.902, 0.886, 0.861], rho: 2.31 },
  carbonio: { R: [0.015, 0.016, 0.016], rho: 1.8 },      // Carbon Black GDS68: la materia organica fine
});

// diametro (µm) dei minerali che stanno come pigmento o argilla, indipendente dalla grana della roccia [a memoria, DEBOLE]
export const FINI = Object.freeze({ ematite: 1, goethite: 1, carbonio: 1, caolinite: 2, illite: 2, montmorillonite: 2 });

const aW = (R) => { const g = (1 - R) / (1 + R); return 1 - g * g; };
const aR = (w) => { const g = Math.sqrt(1 - w); return (1 - g) / (1 + g); };

// modi: { minerale: frazione di massa } (normalizzati qui); grana: diametro dei grani (µm) dei minerali non fini
export function coloreRoccia(modi, grana) {
  const out = [0, 0, 0]; let tot = 0; for (const f of Object.values(modi)) tot += f;
  for (let b = 0; b < 3; b++) {
    let sw = 0, sp = 0;
    for (const [m, f] of Object.entries(modi)) {
      const M = MINERALI[m]; if (!M) throw new Error('minerale ignoto: ' + m);
      const p = f / tot / (M.rho * (FINI[m] ?? grana)); sw += p * aW(M.R[b]); sp += p;
    }
    out[b] = aR(sw / sp);
  }
  return out;
}
