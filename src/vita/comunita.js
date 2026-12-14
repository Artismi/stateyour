// comunita.js — LA COMUNITÀ INTERA DI UN MARE, SENZA GILDE. Dossier: research_notes/Vita/24_creatura.md.
//
// Nessun elenco di modi di vivere: ogni organismo possibile è un punto nello spazio dei tratti, e il mare tiene chi ci sta.
//   TAGLIA  da una cellula di 1 µm a un animale di 1 m (18 decadi di massa, 3 per decade);
//   COMPOSIZIONE  quale parte del corpo è macchina per la luce (φL) e quale apparato per mangiare altri corpi (φF), ciascuna 0, 0,3 o
//          0,6, insieme al più 0,9: il resto porta i trasportatori di ciò che è sciolto. Nessuno è «alga», «batterio» o «predatore»:
//          lo diventa chi, con quella composizione, resta.
// Le leggi, tutte fisiche e con la taglia dentro, nessuna scritta per una «gilda»:
//   · ciò che è sciolto arriva per diffusione verso una sfera: 4πDr·C (Fick; Berg e Purcell 1977 [R]) — vince chi è piccolo;
//   · la luce: sezione πr² per l'assorbimento del corpo, 1 − e^(−a·φL·2r), con a = a*·(Chl:C)·ρC: 0,02 m²/mg Chl (Bricaud e altri
//     1995 [R]) × 0,02 g Chl/g C al massimo (Geider e altri 1997 [R]) × 1,2·10⁵ g C/m³; 0,1 mol C per mol di fotoni (resa quantica
//     massima 0,125, Falkowski e Raven 2007 [R]) — conviene di più ai piccoli, il corpo grande si fa ombra da solo;
//   · mangiare: un corpo che mangia pulisce ~10⁶ volte il suo volume d'acqua al giorno (Kiørboe 2011, Biol. Rev. 86, 311 [R]), e
//     sceglie bocconi ~1000 volte più leggeri di lui, cioè 10 volte più corti (Hansen, Bjørnsen e Hansen 1994 [R]), con larghezza
//     ±1,65 in logaritmo della massa (un fattore 3 in lunghezza per parte); ne assimila il 70% (Kiørboe 2008 [R]), il resto è detrito;
//   · crescere al più μmax = 1/giorno a 20 °C per 10⁻¹² mol C, che cala come massa^(−1/4) (Kiørboe e Hirst 2014, Am. Nat. 183, E118;
//     West, Brown ed Enquist 1997 [R]); mantenersi costa il 10% di μmax [R ordine di grandezza]; tutto ×Arrhenius come mantenimento();
//   · il fosforo: ogni corpo ha 106 C per P (Redfield 1958 [R]); ciò che manca limita (Liebig): il carbonio in più si respira, il
//     fosforo in più torna nell'acqua; chi respira rende il suo fosforo; il detrito si scioglie a 0,03/giorno (come ecosistema.js).
//   · TUTTO È DAPPERTUTTO (Baas Becking 1934 [R]): ogni punto dei tratti entra di continuo con un filo di biomassa (10⁻¹⁴ mol C/m³/g).
// La colonna d'acqua è 1 m³ ben mescolato, con la luce del pianeta e tutto il fosforo del suo mare: il fosforo totale si conserva.
// Ciò che resta all'equilibrio sono le nicchie: chi le occupa, a che taglia, con che composizione, chi mangia chi.
//
// PREVISIONI (scritte prima di calcolare, test_vita_comunita):
//  C1. Il fosforo totale si conserva (scarto relativo < 1e-9).
//  C2. Al buio nessuno che vive di luce resta, e la biomassa totale scende sotto lo 0,1% di quella con la luce.
//  C3. Con luce e fosforo i vivi coprono almeno 4 decadi di taglia, e ci sono almeno tre livelli: chi fa con la luce, chi mangia
//      chi fa con la luce, chi mangia quelli.
//  C4. Il più piccolo dei vivi vive di sciolto o di luce (non mangia altri), il più grande mangia.
//  C5. Più fosforo → più biomassa e un corpo più grande in cima.
import { mantenimento } from './organismi.js';

export const COMUNITA = Object.freeze({
  rhoC: 1e4, Dp: 7e-10, Dd: 6e-10, // mol C/m³ di corpo; m²/s: fosfato (Li e Gregory 1974 [R]) e piccole molecole organiche (glucosio 6,7·10⁻¹⁰ [R]) a 25 °C
  aChl: 0.02 * 0.02 * 1.2e5 * 1e3, resa: 0.1, // 1/m al pigmento massimo (sopra); mol C per mol di fotoni
  pulisce: 1e6, rapporto: Math.log(1000), larga: 1.65, assimila: 0.7, // volumi al giorno; boccone più leggero di e^…; σ in ln massa; parte assimilata
  mu0: 1, m0: 1e-12, esp: -0.25, costo: 0.1, // 1/giorno a 20 °C per 10⁻¹² mol C; esponente; mantenimento/μmax
  redfield: 106, kD: 0.03, entra: 1e-14, // C per P; 1/giorno, il detrito che si scioglie; mol C/m³/giorno di ogni punto dei tratti
  decadi: [-14.3, 3.7], perDecade: 3, quote: [0, 0.3, 0.6], // le parti del corpo per la luce (φL) e per mangiare (φF), φL + φF ≤ 0,9 // massa in mol C: da 1 µm (5·10⁻¹⁵) a 1 m (5·10³)
});

/** luogo: { I (µmol fotoni m⁻² s⁻¹ medi), T (K), Ptot (mol P/m³) } → la comunità all'equilibrio */
export function comunita({ I, T, Ptot }, o = {}) {
  const C = { ...COMUNITA, ...o.parametri }, giorni = o.giorni ?? 3000, dt = o.dt ?? 0.01, S = 86400, fT = mantenimento(T) / mantenimento(293.15);
  const nb = Math.round((C.decadi[1] - C.decadi[0]) * C.perDecade) + 1, lnm = Array.from({ length: nb }, (_, k) => Math.log(10) * (C.decadi[0] + k / C.perDecade));
  const tipi = []; for (let k = 0; k < nb; k++) for (const phiL of C.quote) for (const phiF of C.quote) if (phiL + phiF <= 0.9 + 1e-9) tipi.push({ k, m: Math.exp(lnm[k]), phiL, phiF, mangia: phiF > 0 ? 1 : 0 });
  const n = tipi.length, Iph = (I * 1e-6) * S; // mol fotoni m⁻² al giorno
  for (const t of tipi) {
    const r = Math.cbrt((3 * t.m) / (4 * Math.PI * C.rhoC)), resto = 1 - t.phiL - t.phiF; t.r = r; // ciò che resta del corpo porta i trasportatori di ciò che è sciolto
    t.aL = t.phiL > 0 ? (C.resa * Iph * Math.PI * r * r * -Math.expm1(-C.aChl * t.phiL * 2 * r)) / t.m : 0; // 1/giorno
    t.aN = (4 * Math.PI * C.Dp * (T / 298.15) * r * S * resto) / t.m; // m³/(mol C·giorno): × N (mol P/m³) × 106 → C
    t.aD = (4 * Math.PI * C.Dd * (T / 298.15) * r * S * resto) / t.m; // carbonio sciolto: gli stessi trasportatori
    t.aF = (C.pulisce * (t.phiF / C.quote.at(-1))) / C.rhoC; // m³/(mol C·giorno): pieno quando l'apparato per mangiare ha la parte più grande
    t.mu = C.mu0 * fT * (t.m / C.m0) ** C.esp; t.resp = C.costo * t.mu;
    // IL CORPO CALCOLATO: sopra Reynolds 1 chi mangia ha il corpo di creatura.js (o.corpi, da biosfera.js); il corpo dice quanta acqua
    // pulisce per carbonio (spesa / (R*·carbonio)) e quanto spende (spesa / carbonio): prendono il posto della legge della taglia, e la
    // crescita massima segue la spesa con lo stesso rapporto (mantenimento = costo × μmax)
    if (t.phiF > 0 && o.corpi) { const c = o.corpi(t); if (c) { t.aF = c.aF * (t.phiF / C.quote.at(-1)); t.resp = c.resp; t.mu = c.resp / C.costo; t.corpo = c.nome; } }
  }
  const pref = Array.from({ length: nb }, (_, i) => Float64Array.from({ length: nb }, (_, j) => Math.exp(-((lnm[i] - lnm[j] - C.rapporto) ** 2) / (2 * C.larga ** 2))));
  // stato: biomasse (mol C/m³), fosfato N (mol P/m³), carbonio sciolto D (mol C/m³), detrito F (mol C/m³, con il suo P)
  const B = new Float64Array(n).fill(o.B0 ?? 1e-10); let D = 0, F = 0;
  let N = Ptot - B.reduce((a, b) => a + b, 0) / C.redfield; if (N < 0) throw new Error('fosforo insufficiente per i semi');
  const preda = new Float64Array(nb), cibo = new Float64Array(nb), G = new Float64Array(nb), pressione = new Float64Array(nb), f = new Float64Array(n), mangiato = new Float64Array(n), storia = [];
  // Il passo conserva per costruzione: ogni scambio è esponenziale esatto su chi cede (non può cedere più di ciò che ha) e diviso tra
  // chi riceve in proporzione alla sua richiesta. Così il fosforo totale resta quello del mare, e nessuna biomassa va sotto zero.
  const cN = new Float64Array(n), cD = new Float64Array(n), cibi = new Float64Array(n), perso = new Float64Array(nb), quota = new Float64Array(nb);
  for (let passo = 0, t = 0; t < giorni; passo++, t += dt) {
    preda.fill(0); for (let s = 0; s < n; s++) preda[tipi[s].k] += B[s];
    for (let i = 0; i < nb; i++) { let x = 0; for (let j = 0; j < nb; j++) x += pref[i][j] * preda[j]; cibo[i] = x; }
    G.fill(0); let sN = 0, sD = 0;
    for (let s = 0; s < n; s++) { // la risposta funzionale: k è la parte del potenziale che il corpo usa davvero (Holling, μmax)
      const q = tipi[s], JC = q.aL + q.aD * D + C.assimila * q.aF * cibo[q.k], JN = q.aN * N * C.redfield + C.assimila * q.aF * cibo[q.k], Jl = Math.min(JC, JN);
      const k = Jl > 0 ? q.mu / (q.mu + Jl) : 0; f[s] = k; G[q.k] += q.aF * k * B[s]; cN[s] = q.aN * k * B[s]; cD[s] = q.aD * k * B[s]; sN += cN[s]; sD += cD[s];
    }
    for (let j = 0; j < nb; j++) { let x = 0; for (let i = 0; i < nb; i++) x += pref[i][j] * G[i]; pressione[j] = x; perso[j] = -Math.expm1(-dt * pressione[j]); }
    for (let i = 0; i < nb; i++) { let x = 0; if (G[i] > 0) for (let j = 0; j < nb; j++) if (pressione[j] > 0) x += (pref[i][j] * G[i] / pressione[j]) * perso[j] * preda[j]; quota[i] = G[i] > 0 ? x / G[i] : 0; }
    const UN = sN > 0 ? N * -Math.expm1(-dt * sN) : 0, UD = sD > 0 ? D * -Math.expm1(-dt * sD) : 0; // fosfato e carbonio sciolto presi in questo passo
    let dN = -UN, dD = -UD, dF = 0;
    for (let s = 0; s < n; s++) {
      const q = tipi[s], mangia = q.aF * f[s] * B[s] * quota[q.k], Cin = dt * q.aL * f[s] * B[s] + (sD > 0 ? (UD * cD[s]) / sD : 0) + C.assimila * mangia, Nin = (sN > 0 ? (UN * cN[s]) / sN : 0) * C.redfield + C.assimila * mangia;
      const cresce = Math.min(Cin, Nin); /* il carbonio in più si respira (respirazione di troppo pieno: del Giorgio e Cole 1998 [R]) */ dN += (Nin - cresce) / C.redfield; dF += (1 - C.assimila) * mangia; cibi[s] = cresce / dt;
      const b = B[s] * (1 - perso[q.k]) + cresce, dopo = b / (1 + dt * q.resp); dN += (b - dopo) / C.redfield; B[s] = dopo; // chi respira rende il fosforo
    }
    const idro = F * -Math.expm1(-dt * C.kD); F += dF - idro; D += dD + idro; N += dN + idro / C.redfield;
    const semi = Math.min(n * C.entra * dt, 0.5 * N * C.redfield); N -= semi / C.redfield; for (let s = 0; s < n; s++) B[s] += semi / n; // tutto è dappertutto, col fosforo dell'acqua
    for (let s = 0; s < n; s++) tipi[s].cresce = cibi[s] / Math.max(B[s], 1e-300);
    if (passo % Math.round(5 / dt) === 0) storia.push({ t, N, D, F, tot: B.reduce((a, b) => a + b, 0) });
  }
  const P = N + (B.reduce((a, b) => a + b, 0) + F) / C.redfield;
  const vivi = tipi.map((q, s) => ({ massa: q.m, raggio: q.r, phiL: q.phiL, phiF: q.phiF, mangia: !!q.mangia, corpo: q.corpo ?? null, B: B[s], cresce: q.cresce, k: q.k, s }))
    .filter((v) => v.B > (o.soglia ?? 1e-8)).sort((a, b) => a.massa - b.massa || a.phiL - b.phiL);
  // il livello trofico di ogni taglia, da ciò che mangia davvero: 1 per chi fa da sé (luce, sciolto); chi mangia: la sua parte di
  // carbonio da altri corpi × (1 + il livello medio delle prede, pesato come le mangia)
  const livello = new Float64Array(nb).fill(1), daCibo = new Float64Array(nb), sb = new Float64Array(nb);
  for (let s = 0; s < n; s++) { const q = tipi[s], fuori = q.aL + q.aD * D + q.aN * N * C.redfield, dentro = C.assimila * q.aF * cibo[q.k]; daCibo[q.k] += B[s] * (dentro / Math.max(fuori + dentro, 1e-300)); sb[q.k] += B[s]; }
  for (let giro = 0; giro < 50; giro++) for (let i = 0; i < nb; i++) { let w = 0, x = 0; for (let j = 0; j < nb; j++) { const a = pref[i][j] * preda[j]; w += a; x += a * livello[j]; } const p = sb[i] > 0 ? daCibo[i] / sb[i] : 0; livello[i] = 1 + (w > 0 ? p * (x / w) : 0); }
  for (const v of vivi) v.livello = livello[v.k];
  return { tipi, B, N, D, F, P, Ptot, vivi, storia, lnm, pref, fT, livello };
}
