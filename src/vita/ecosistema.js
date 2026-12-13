// ecosistema.js — TUTTI I CORPI CALCOLATI IN UNO STESSO MARE. Dossier: research_notes/Vita/24_creatura.md (passo 8).
//
// Ogni specie è un corpo calcolato da creatura.js e porta con sé tre numeri misurati, non scelti: R* (il cibo sotto cui non si mantiene),
// la spesa al secondo e il carbonio del corpo; chi sta fermo anche l'impronta sul fondo. Il cibo assorbito cresce in proporzione al cibo
// che c'è (i trasporti in creatura.js sono lineari), quindi un individuo assorbe spesa · F/R* e cresce di spesa · (F/R* − 1) / carbonio.
// Il mare: una colonna d'acqua di 1 m² e 1 m di fondale [L]. Dentro: alghe che fanno il plancton, copepodi che le mangiano, cibo sciolto,
// detrito sul fondo, luce. Ogni cibo dei corpi è uno di questi, consumato da chi lo mangia: nessun cibo arriva da fuori, tranne la luce
// e il cibo sciolto del mare aperto.
// PREVISIONI (scritte prima di calcolare):
//  E1. Su ogni cibo resta al più una specie, quella con R* più basso (Tilman 1982 [R]); il cibo scende fino al suo R*.
//  E2. Chi vive di cibo sciolto si estingue: R* ≥ 0,85 mol C/m³, il mare ne ha ~0,07 (Hansell 2009 [R]).
//  E3. Chi vive di luce si estingue: le sue alghe producono meno di quanto il corpo spende (R* > 1 in piena luce).
//  E4. Nel mare povero (K = 0,005) nessun filtratore: R* ≥ 0,055 > K. Nel mare ricco vince il filtratore fermo.
//  E5. I cacciatori restano dove i copepodi superano 0,0004–0,0006 mol C/m³.
export const MARE = Object.freeze({
  prof: 1, Kd: 0.2, // m di fondale [L]; 1/m: la luce si spegne, acque costiere limpide 0,1–0,3 (Kirk 2011 [R])
  mu: 0.69, K: 0.05, cade: 0.3, essuda: 0.13, // 1/giorno: alghe, un raddoppio al giorno a 20 °C (Eppley 1972 [R]); mol C/m³ di alghe che i nutrienti permettono [L]; m/giorno: le alghe affondano, 0,1–10 (Smayda 1970 [R]); quota della produzione che esce sciolta (Baines e Pace 1991 [R])
  g: 1, Kp: 0.02, eff: 0.3, sporco: 0.3, mz: 0.05, // copepodi: mangiano al più il loro carbonio al giorno [R, ordine di grandezza]; mezza saturazione [L, ordine di Frost 1972]; crescita su mangiato (Straile 1997 [R]); quota che torna detrito; morte al giorno [L]
  D0: 0.07, Z0: 8e-4, mescola: 0.1, kD: 0.03, // mol C/m³ di cibo sciolto nel mare aperto (Hansell 2009 [R]); copepodi nel mare aperto, ~10 mg C/m³, dentro 1–50 dei mari costieri [R, ordine di grandezza]; 1/giorno: scambio col mare aperto [L]; 1/giorno: i batteri consumano il detrito [L]
  estinto: 1e-3, // individui per m²: sotto questa soglia la specie è persa per sempre (chi è estinto non torna)
});
const GIORNO = 86400;

/** specie: [{ nome, cibo, modo, R, tot [mol C/s], Cb [mol C], impronta [m²] }]. Restituisce la storia e lo stato finale. */
export function ecosistema(specie, o = {}) {
  const M = { ...MARE, ...o.mare }, dt = o.dt ?? 0.02, giorni = o.giorni ?? 1500, luce = M.luce ?? 1, luceFondo = luce * Math.exp(-M.Kd * M.prof); // luce: in superficie, rispetto a quella con cui sono calcolati i corpi (1 se non data)
  let P = o.P ?? M.K / 10, Z = o.Z ?? 1e-3, D = o.D ?? M.D0, F = o.F ?? 0.01; // alghe, copepodi, sciolto [mol C/m³]; detrito [mol C/m²]
  const lnN = specie.map((s) => Math.log(o.N0 ?? 1) /* ogni specie parte da un individuo per m² */), storia = [];
  const cibo = (s) => (s.cibo === 'acqua' ? P : s.cibo === 'preda' ? Z : s.cibo === 'sciolto' ? D : s.cibo === 'fondo' ? F : s.modo === 'fermo' ? luceFondo : luce);
  for (let t = 0, passo = 0; t <= giorni + 1e-9; t += dt, passo++) {
    const N = lnN.map(Math.exp), libero = Math.max(0, 1 - specie.reduce((a, s, i) => a + (s.modo === 'fermo' ? N[i] * s.impronta : 0), 0));
    // consumo dei corpi: per ogni cibo, il tasso (1/giorno, per unità di cibo) con cui viene tolto
    const tolto = { acqua: 0, preda: 0, sciolto: 0, fondo: 0 }; specie.forEach((s, i) => { if (s.cibo in tolto) tolto[s.cibo] += (N[i] * s.tot * GIORNO) / s.R / (s.cibo === 'fondo' ? 1 : M.prof); });
    // crescita di ogni specie, poi le risorse (semi-implicito: ciò che si consuma in proporzione al cibo sta a denominatore)
    specie.forEach((s, i) => { let r = ((s.tot * GIORNO) / s.Cb) * (cibo(s) / s.R - 1); if (s.modo === 'fermo' && r > 0) r *= libero; lnN[i] += dt * r; if (lnN[i] < Math.log(M.estinto)) lnN[i] = -Infinity; });
    const pasto = (M.g * Z) / (P + M.Kp), prod = M.mu * P * (1 - P / M.K), cadute = (M.cade / M.prof) * P;
    const Pn = (P + dt * prod) / (1 + dt * (pasto + tolto.acqua + M.cade / M.prof)), mangiato = pasto * P;
    const Zn = (Z + dt * (M.eff * mangiato + M.mescola * M.Z0)) / (1 + dt * (M.mz + M.mescola + tolto.preda));
    const Dn = (D + dt * (M.essuda * Math.max(0, prod) + M.mescola * M.D0)) / (1 + dt * (M.mescola + tolto.sciolto));
    const Fn = (F + dt * M.prof * (cadute + M.mz * Z + M.sporco * mangiato)) / (1 + dt * (M.kD + tolto.fondo));
    P = Pn; Z = Zn; D = Dn; F = Fn;
    if (passo % Math.round(1 / dt) === 0) storia.push({ t: Math.round(t), P, Z, D, F, N: lnN.map(Math.exp) });
  }
  const N = lnN.map(Math.exp);
  return { storia, P, Z, D, F, luceFondo, mare: M, specie: specie.map((s, i) => ({ ...s, N: N[i], biomassa: N[i] * s.Cb, vive: N[i] > M.estinto, cibo_che_c_e: cibo(s) })) };
}
