// biosfera.js — IL SISTEMA INTERO DI UN LUOGO: DALLE NECESSITÀ ALL'ALBERO DELLA VITA. Dossier: research_notes/Vita/24_creatura.md.
//
// Ogni forma di vita è una posizione nell'albero della vita di quel pianeta, in quel tempo, in quel punto: non si fa girare
// l'evoluzione, si calcola l'indirizzo. Il percorso, ogni passo con il suo perché:
//   1. NECESSITÀ. Un corpo vive se prende più carbonio ed energia di quanti ne spende. Il luogo dice quali fonti ci sono e
//      quanto danno: luce, alghe sospese, cibo sciolto, detrito sul fondo, prede. Una fonte che il luogo non ha non fa nascere nessuno.
//   2. MODI. Per ogni fonte ci sono due modi di prenderla: stare fermi attaccati al fondo o nuotare. Il corpo di ogni modo è
//      calcolato da creatura.js (forma dalla fisica, non scelta) e porta R*: il cibo sotto cui non si mantiene.
//   3. CHI RESTA. ecosistema.js mette tutti i corpi nello stesso mare: su ogni fonte resta chi ha R* più basso (Tilman 1982 [R]).
//      Ogni sopravvissuto è una GILDA: un modo di vivere che il luogo permette.
//   4. QUANTE SPECIE. Una specie esiste se ha abbastanza individui da non sparire: la popolazione minima vitale, mediana 4169
//      individui (Traill, Bradshaw e Brook 2007, Biol. Conserv. 139, 159 [R]). Gli individui di una gilda sull'area del luogo,
//      divisi per quella, danno quante specie la gilda regge (almeno una, se la gilda c'è).
//   5. L'ALBERO. Prima l'albero delle gilde (quando ogni modo di vivere si è separato), poi dentro ogni gilda le sue specie: foglie (albero_vita.js: coalescente di Lambert e
//      Stadler, radice non più antica dell'acqua liquida). Le specie di una gilda stanno in fila una accanto all'altra:
//      chi vive allo stesso modo è parente stretto (conservatorismo di nicchia, Wiens e Graham 2005 [R]). L'albero dice da
//      quanto tempo due specie si sono separate.
//   6. LA SPECIE. La specie j ha il corpo della sua gilda più una correzione a media nulla (regola 1: il figlio è il padre più
//      una correzione): la massa varia di un fattore lognormale. La correzione viene da serie(luogo, 'vita/specie j').
//      Gli individui della gilda si dividono tra le specie con lo stesso tiro (bastone spezzato di MacArthur 1957 [R]).
// SCELTE DICHIARATE [L]: l'area del luogo (1 km² se non data); la larghezza della correzione di massa, σ = 0,5 in ln (un fattore
// ~1,6 tra specie sorelle, ordine delle differenze tra congeneri [ordine di grandezza]).
// CHE COSA NON C'È ANCORA: le specie sorelle hanno lo stesso corpo scalato, non una forma ricalcolata; il mare è
// quello di ecosistema.js (una colonna), non ancora letto dal pianeta.
import { ecosistema, MARE } from './ecosistema.js';
import { alberoVita, TASSI } from '../camera/albero_vita.js';
import { serie } from '../camera/eredita.js';
import { DATI as MARE_PIANETA } from '../camera/mare.js';
import { GENI, quantiGeni, ondeDellaStirpe } from './corpo_specie.js';

// L'ALBERO DI UN INSIEME DI NICCHIE: prima quando ogni nicchia si è separata dalle altre (una specie per nicchia è una parte ρ di
// tutte: stesso processo con nascita ρ·λ, Lambert e Stadler 2013), poi dentro ogni nicchia il suo albero, non più antico. g.specie, g.nome
export function alberaGilde(luogo, gilde, T) {
  let da = 0; for (const g of gilde) { g.da = da; da += g.specie; g.a = da - 1; }
  const r = TASSI.nascita - TASSI.morte, rho = gilde.length / da, tronco = alberoVita(`${luogo}/vita`, { T, foglie: gilde.length, tassi: { nascita: rho * TASSI.nascita, morte: rho * TASSI.nascita - r } });
  for (const [k, g] of gilde.entries()) {
    g.separata = Math.min(k > 0 ? tronco.antenato(k - 1, k) : T, k < gilde.length - 1 ? tronco.antenato(k, k + 1) : T);
    g.albero = alberoVita(`${luogo}/vita/${g.chiave ?? g.cibo + ' ' + g.modo}`, { T: g.separata, foglie: g.specie });
    g.corona = g.specie > 1 ? g.albero.antenato(0, g.specie - 1) : 0; // l'antenato comune delle specie della nicchia
  }
  const gi = (j) => gilde.findIndex((g) => j >= g.da && j <= g.a);
  const parenti = (i, j) => { const a = gi(i), c = gi(j); if (a < 0 || c < 0) throw new Error(`le specie vanno da 0 a ${da - 1}`); return a === c ? gilde[a].albero.antenato(i - gilde[a].da, j - gilde[a].da) : tronco.antenato(a, c); };
  return { da, tronco, gi, parenti };
}

export const BIOSFERA = Object.freeze({ mvp: 4169, area: 1e6, sigma: 0.5, finestra: Math.log(3), passi: 6,
  // DAL LUOGO AL PIANETA: in un luogo (area, 1 km²) una nicchia regge individui·area/mvp specie; il mare intero non è un luogo solo
  // ma tanti, con specie in parte diverse: le specie crescono con l'area come A^z, z = 0,26 dalla lognormale canonica (Preston 1962,
  // Ecology 43, 185 e 410 [R]; misurato 0,15–0,35 dentro le province, Rosenzweig 1995 [R]). tetto: oltre 2^48 specie in una nicchia
  // i numeri delle foglie non sono più interi esatti (succede ai microbi, a cui la popolazione minima vitale non si applica).
  z: 0.26, tetto: 2 ** 48 });
// finestra: chi mangia prede o particelle prende bocconi in una banda di grandezze larga circa un fattore 3 attorno al suo rapporto
// preferito (Hansen, Bjørnsen e Hansen 1994, Limnol. Oceanogr. 39, 395 [R]); lo spettro del cibo ha la stessa biomassa per ogni banda
// uguale in logaritmo (Sheldon, Prakash e Sutcliffe 1972 [R]). passi: quante bande si cercano per parte attorno al corpo trovato [L].
const TAGLIATO = new Set(['acqua', 'preda', 'fondo']); // cibi fatti di pezzi con una grandezza; sciolto e luce no

// 1. le fonti che il luogo offre, con il loro perché
export function necessita(mare = {}) {
  const M = { ...MARE, ...mare }, luce = Math.exp(-M.Kd * M.prof), alghe = M.K * (1 - M.cade / M.mu);
  return [
    { cibo: 'luce', c: 1, perche: `la luce arriva in superficie; sul fondo ne resta ${(100 * luce).toFixed(0)}%` },
    { cibo: 'acqua', c: alghe > 0 ? alghe : 0, perche: alghe > 0 ? `le alghe crescono più in fretta di quanto affondano: ${alghe.toPrecision(2)} mol C/m³ sospese` : 'le alghe affondano più in fretta di quanto crescono: niente da filtrare' },
    { cibo: 'sciolto', c: M.D0, perche: `il mare aperto porta ${M.D0} mol C/m³ di carbonio sciolto` },
    { cibo: 'fondo', c: alghe > 0 ? 1 : 0, perche: alghe > 0 ? 'le alghe che affondano fanno detrito sul fondo' : 'senza alghe non cade detrito' },
    { cibo: 'preda', c: M.Z0 > 0 || alghe > 0 ? 1 : 0, perche: 'i copepodi mangiano le alghe e arrivano dal mare aperto: sono prede' },
  ].filter((f) => f.c > 0);
}

/** catalogo: i corpi calcolati [{ nome, cibo, modo, R, tot, Cb, impronta }] (specie.mjs); luogo: l'indirizzo; T: età della radice (Ma). */
export function biosfera(luogo, catalogo, { mare = {}, T, area = BIOSFERA.area, mvp = BIOSFERA.mvp, sigma = BIOSFERA.sigma, giorni = 1500, corpo = null, finestra = BIOSFERA.finestra, passi = BIOSFERA.passi } = {}) {
  // corpo(voce, { raggio }): rivaluta il corpo della gilda a un'altra taglia (misura_corpo.js); senza, la specie ha il corpo della gilda scalato
  if (!(T > 0)) throw new Error("serve l'età della radice T (milioni di anni)");
  const fonti = necessita(mare), ci = new Set(fonti.map((f) => f.cibo));
  const eco = ecosistema(catalogo.filter((s) => ci.has(s.cibo)), { mare, giorni });
  // una gilda è un modo di vivere (cibo e modo), non un corpo: i corpi vivi dello stesso modo sono la stessa gilda (la regola di Tilman
  // li separa solo col tempo); la rappresenta il corpo con R* più basso, e gli individui sono di tutti
  const per = new Map(); for (const s of eco.specie.filter((s) => s.vive)) { const k = s.cibo + ' ' + s.modo, g = per.get(k); if (!g) per.set(k, { voce: s, N: s.N, biomassa: s.biomassa }); else { g.N += s.N; g.biomassa += s.biomassa; if (s.R < g.voce.R) g.voce = s; } }
  const gilde = [...per.values()].sort((a, b) => b.biomassa - a.biomassa).map(({ voce: s, N, biomassa }) => ({
    voce: s, nome: s.nome, cibo: s.cibo, modo: s.modo, R: s.R, Cb: s.Cb, individui: N, biomassa,
    specie: Math.max(1, Math.floor((N * area) / mvp)),
    perche: `vive di ${s.cibo} ${s.modo === 'fermo' ? 'stando fermo' : 'nuotando'}: sul suo cibo ha il R* più basso (${s.R.toPrecision(3)})`,
  }));
  if (!gilde.length) return { luogo, fonti, gilde, eco, tronco: null, quante: 0, perche: 'nessun corpo prende più di quanto spende: il luogo non regge vita animale' };
  // l'albero delle gilde: quando un modo di vivere si è separato dagli altri; poi dentro ogni gilda il suo albero, che non può
  // essere più antico della sua separazione (così ogni gilda è un clade e i tempi restano ultrametrici)
  // una specie per gilda è una parte ρ di tutte: l'albero dei campionati è lo stesso processo con nascita ρ·λ e lo stesso ritmo
  // netto r (Lambert e Stadler 2013, sezione sul campionamento [R])
  // LE NICCHIE DI TAGLIA (prima le necessità, poi le specie). Per un cibo fatto di pezzi, ogni banda di grandezze è un cibo a sé: lo
  // spettro dà a ogni banda la stessa parte (F0/n, con F0 il cibo che c'è senza questa gilda). Una taglia vive nella sua banda se il suo
  // corpo, rivalutato a quella taglia, ha R* sotto quella parte. Il numero di bande n è il più grande per cui almeno n taglie vicine ci
  // stanno. Le specie della gilda sono le bande (al più quante la popolazione minima permette), ognuna alla sua taglia.
  for (const g of gilde) {
    g.nicchie = 1; g.raggi = null;
    if (!corpo || !TAGLIATO.has(g.cibo)) { if (corpo) { g.specie = 1; g.F0 = g.voce.cibo_che_c_e; g.raggi = [g.voce.raggio ?? 3e-3]; g.nicchia = `il cibo ${g.cibo} non ha grandezze: una sola taglia, quella che vince, si mantiene`; } continue; }
    const senza = ecosistema(catalogo.filter((v) => ci.has(v.cibo) && !(v.cibo === g.cibo && v.modo === g.modo)), { mare, giorni });
    const F0 = g.cibo === 'acqua' ? senza.P : g.cibo === 'preda' ? senza.Z : senza.F, r0 = g.voce.raggio ?? 3e-3, Rm = new Map();
    const Rr = (k) => { if (!Rm.has(k)) Rm.set(k, corpo(g.voce, { raggio: r0 * Math.exp(finestra * k) }).R); return Rm.get(k); };
    const dentro = (n) => { const q = F0 / n, ks = []; if (!(Rr(0) <= q)) return ks; ks.push(0); for (const d of [1, -1]) for (let k = d; Math.abs(k) <= passi && Rr(k) <= q; k += d) ks.push(k); return ks; };
    let n = 1; while (n < 2 * passi + 1 && dentro(n + 1).length >= n + 1) n++;
    const ks = dentro(n).sort((a, b) => Math.abs(a) - Math.abs(b) || a - b).slice(0, n);
    g.nicchie = n; g.F0 = F0; g.raggi = ks.length ? ks.map((k) => r0 * Math.exp(finestra * k)) : null; g.specie = Math.max(1, Math.min(g.specie, ks.length || 1));
    g.nicchia = `senza questa gilda il cibo sarebbe ${F0.toPrecision(3)}; diviso in ${n} bande di grandezza, ogni banda regge una taglia: ${ks.map((k) => (r0 * Math.exp(finestra * k) * 1e3).toFixed(1)).sort((a, b) => a - b).join(', ')} mm`;
  }
  const { da, tronco, gi, parenti } = alberaGilde(luogo, gilde, T);
  const gildaDi = (j) => gilde[gi(j)];
  const memoria = new Map();
  const specie = (j) => {
    if (memoria.has(j)) return memoria.get(j);
    if (!(Number.isInteger(j) && j >= 0 && j < da)) throw new Error(`le specie vanno da 0 a ${da - 1}`);
    const g = gildaDi(j), u = serie(luogo, `vita/specie ${j}`), z = Math.sqrt(-2 * Math.log(u(0) || 1e-300)) * Math.cos(2 * Math.PI * u(1));
    // bastone spezzato: la quota della specie è l'intervallo che le tocca tra n − 1 tagli uniformi; qui la quota attesa (1/n)
    // per una correzione esponenziale a media 1 (la stessa legge dei pezzi del bastone)
    const quota = -Math.log(u(2) || 1e-300) / g.specie;
    // la taglia: il corpo della gilda più una correzione a media nulla della massa; la sua forma alla nuova taglia si rivaluta
    // (la fisica dice quanto le costa: R*, spesa e carbonio sono del corpo di quella taglia, non quelli della gilda moltiplicati)
    // con le nicchie la taglia è quella della sua banda
    const fm = Math.exp(sigma * z - sigma ** 2 / 2), raggio = g.raggi ? g.raggi[j - g.da] : (g.voce.raggio ?? 3e-3) * Math.cbrt(fm), c = corpo ? corpo(g.voce, { raggio }) : null;
    const out = {
      j, indirizzo: `${luogo}/vita/specie ${j}`, gilda: g.nome, cibo: g.cibo, modo: g.modo, raggio,
      massa: c ? c.Cb * 12 : g.Cb * 12 * fm, // g C, in media quello della gilda
      ...(c ? { R: c.R, spesa: c.tot, U: c.U, regge: g.raggi ? c.R <= g.F0 / g.nicchie : c.R <= g.voce.cibo_che_c_e /* nella sua banda o sul cibo che il mare lascia */ } : {}),
      individui: g.individui * quota, // per m²
      sorella: g.specie > 1 ? Math.min(j > g.da ? parenti(j - 1, j) : Infinity, j < g.a ? parenti(j, j + 1) : Infinity) : null, // da quando è separata dalla specie più vicina
      perche: g.perche,
    };
    memoria.set(j, out); return out;
  };
  return { luogo, T, fonti, gilde, specie, quante: da, tronco, eco, parenti };
}

// ---------- IL MARE LETTO DAL PIANETA. Ciò che il pianeta sa già (cosmo.js: clima, atmosfera, stella) dà al mare luce, calore e
// ossigeno; il suo mare (mare.js, elementi.js: il fosforo che le rocce danno e che l'apatite lascia sciolto) dà le alghe possibili:
// tutto il fosforo in alghe, 106 atomi di carbonio per uno di fosforo (Redfield 1958 [R]), è il limite di un mare che risale.
// Un pianeta senza la sua chimica (un pianeta finto) usa K di ecosistema.js, e lo dice.
import { alberoDelPianeta } from '../camera/albero_vita.js';
import { ossigenoDelPianeta, NOMINALI } from './atmosfera.js';
import { ossigenoSciolto, pO2DaInventario } from './ecosistemi.js';
import { VITA } from './creatura.js';
import { superficieDi } from '../camera/mappa.js';
import { densita } from '../camera/mare.js';

// il fosforo sciolto nel mare del pianeta (mol/kg): lo stesso mare che l'app mostra (mappa.js superficieDi: superficie, clima, erosione,
// mare con la chiave del pianeta). v: { cosmo, galassia, stella, pianeta }
export function fosforoDelPianeta(P, v) {
  const M = superficieDi(v)?.mare; if (!M?.esiste) return { mol: 0, limite: M?.motivo ?? 'nessun mare', pH: NaN, rho: 1000 };
  const p = M.tracce?.P; return { mol: p?.mol ?? 0, limite: p?.limite ?? null, pH: M.pH, rho: densita(P.clima.T, M.salinitaMedia ?? 0) };
}
export const REDFIELD = 106;
// la Terra con la stessa regola: fosforo dell'oceano 2·10⁻⁶ mol/kg (il valore vero di test_elementi [R]), 106 C per P, 1025 kg/m³
export const K_TERRA = 2e-6 * REDFIELD * 1025;
// il fuoco: sopra circa il 35% di ossigeno la materia organica brucia anche bagnata e il carbonio sepolto cala (Watson, Lovelock e
// Margulis 1978; Lenton 2001 [R]): atmosfera.js non lo ha, qui è un tetto dichiarato alla pressione d'ossigeno dell'aria
export const FUOCO = 0.35; // frazione dell'aria

const h_ = 6.62607015e-34, c_ = 2.99792458e8, k_ = 1.380649e-23, NA = 6.02214076e23, SIGMA = 5.670374419e-8;
// mol di fotoni tra 400 e 700 nm per joule di luce di una stella a temperatura Ts (corpo nero; la fotosintesi usa quella banda, McCree 1972 [R])
export function fotoniPAR(Ts) { let s = 0; const n = 300; for (let q = 0; q < n; q++) { const l = (400 + (300 * (q + 0.5)) / n) * 1e-9, B = (2 * h_ * c_ * c_) / l ** 5 / Math.expm1((h_ * c_) / (l * k_ * Ts)); s += ((B * l) / (h_ * c_)) * (300e-9 / n); } return (Math.PI * s) / (SIGMA * Ts ** 4) / NA; }
// la luce media in superficie (µmol fotoni m⁻² s⁻¹): un quarto della costante solare, meno quanto il pianeta rimanda (albedo)
export const luceSuperficie = (arriva, albedo, Ts) => arriva * (1 - albedo) * fotoniPAR(Ts) * 1e6;
// la Terra, con la stessa formula: 1361/4 W/m², albedo 0,306, Sole 5772 K (Kopp e Lean 2011; Stephens 2015; IAU 2015 [R]); i corpi del catalogo
// sono calcolati con luce 1 = questa
export const LUCE_TERRA = luceSuperficie(1361 / 4, 0.306, 5772);
export const MARE_LETTO = Object.freeze({ Ik: 100, q10: 1.066, T0: 293.15 }); // µmol m⁻² s⁻¹: luce a cui le alghe si saturano, 20–200 (MacIntyre e altri 2002, J. Phycol. 38, 17 [R]); crescita delle alghe ×1,066 per grado (Eppley 1972 [R]) attorno a 20 °C

/** P, stella: da sistema() di cosmo.js; luogo: «cosmo 1/galassia 0/stella 0/pianeta 0»; rami: { evento: esito } → il mare e l'aria che i corpi trovano */
export function mareDelPianeta(P, stella, luogo, { rami = {}, K = null, chiave = null } = {}) {
  const fo = K == null && chiave && P.composizione ? fosforoDelPianeta(P, chiave) : null /* chiave: { cosmo, galassia, stella, pianeta } */; K = K ?? (fo ? fo.mol * REDFIELD * fo.rho : MARE.K);
  const cl = P.clima ?? {}, T = cl.T, Ts = P.Tstella ?? stella?.T, I = luceSuperficie(cl.bilancio?.arriva ?? 0, cl.albedo ?? 0, Ts);
  const sat = (x) => -Math.expm1(-x / MARE_LETTO.Ik), mu = MARE.mu * MARE_LETTO.q10 ** (T - MARE_LETTO.T0) * (sat(I) / sat(LUCE_TERRA));
  // l'ossigeno: quello che l'aria del pianeta ha; se c'è il ramo della fotosintesi che lo libera, il livello stazionario (atmosfera.js)
  // ciò che le alghe fanno scala con quante alghe il pianeta permette (pianeta finto: come la Terra): il mare aperto dello stesso
  // pianeta porta copepodi e carbonio sciolto in proporzione, e il carbonio sepolto che libera ossigeno (F_B di atmosfera.js) pure
  const vivo = fo ? K / K_TERRA : 1;
  const evOss = `${luogo}/vita/fotosintesi_ossigenica`, oss = (rami[evOss] ?? 0) | 0, aria = ossigenoDelPianeta(luogo, { ...NOMINALI, FB: NOMINALI.FB * vivo }, rami);
  const tetto = FUOCO * (cl.pressione ?? 1e5) / 1e5, dalRamo = oss && aria.ossico ? Math.min(pO2DaInventario(aria.Ostar), tetto) : 0, pO2 = Math.max(P.atmosfera?.pO2 ?? 0, dalRamo), O2 = ossigenoSciolto(pO2, T) / VITA.O0;
  return {
    T, luce: I / LUCE_TERRA, I, pO2, O2, K, fosforo: fo, evOss, vivo, mare: { luce: I / LUCE_TERRA, mu, K, Z0: MARE.Z0 * vivo, D0: MARE.D0 * vivo },
    perche: [`acqua ${cl.acqua ?? 'assente'} a ${(T - 273.15).toFixed(0)} °C`, `luce in superficie ${I.toPrecision(3)} µmol/m²/s (${((100 * I) / LUCE_TERRA).toFixed(0)}% della Terra) da una stella di ${Ts.toFixed(0)} K`,
      `le alghe crescono ${mu.toPrecision(2)} al giorno (calore e luce)`, fo ? `fosforo sciolto ${fo.mol.toPrecision(2)} mol/kg${fo.limite ? ` (lo limita: ${fo.limite}, pH ${fo.pH.toFixed(1)})` : ''}: alghe al più ${K.toPrecision(2)} mol C/m³` : `alghe al più ${K} mol C/m³ (scelto: questo pianeta non ha la sua chimica)`, `ossigeno nell'aria ${pO2.toPrecision(2)} bar, sciolto ${(O2 * 100).toPrecision(2)}% di quello con cui sono calcolati i corpi${oss ? ` (ramo: la fotosintesi lo libera; con le alghe che il fosforo permette il carbonio sepolto è ${(100 * vivo).toPrecision(2)}% della Terra, K_oxy ${aria.Koxy.toPrecision(2)}${oss && aria.ossico && pO2DaInventario(aria.Ostar) > tetto ? `; il fuoco lo ferma al ${100 * FUOCO}% dell'aria` : ''})` : ''}`],
  };
}

// I corpi sono una funzione pura di (cibo, modo, stirpe, T, O2): il catalogo è la loro memoria. Un corpo calcolato a un'altra
// temperatura o con un altro ossigeno si RIVALUTA qui (misura_corpo.js, teorema dell'inviluppo); senza chi rivaluta, lo si dice.
const TOLL = { T: 0.5, lnO2: 0.05 }; // K; in ln: quanto due condizioni possono differire per usare lo stesso corpo [L]
// rivaluta(voce, { T, O2, raggio }) → la voce misurata in quelle condizioni (misura_corpo.js): con questa i corpi del catalogo valgono
// su ogni pianeta, rivalutati in secondi invece che ricercati in ore
export function biosferaDelPianeta(P, stella, luogo, catalogo, { rami = {}, K, chiave = null, area, mvp, sigma, giorni, rivaluta = null } = {}) {
  const albero = alberoDelPianeta(P, stella, luogo), m = mareDelPianeta(P, stella, luogo, { rami, K, chiave }), perche = [...m.perche];
  const fine = (motivo) => ({ luogo, mare: m, gilde: [], quante: 0, mancano: [], perche: [...perche, motivo] });
  if (!albero.esiste) return fine(albero.perche);
  const evVita = `${luogo}/vita/abiogenesi`; if (!((rami[evVita] ?? 0) | 0)) return { ...fine(`la vita qui è un ramo (${evVita}, peso ignoto): in questo mondo non è nata`), evento: evVita };
  if (!(m.O2 > 1e-6)) return { ...fine(`senza ossigeno sciolto nessun corpo che respira: la vita resta di microbi (il ramo ${m.evOss} libererebbe ossigeno)`), evento: m.evOss };
  if (rivaluta) catalogo = catalogo.map((v) => ({ ...v, ...rivaluta(v, { T: m.T, O2: m.O2 }) }));
  const qui = catalogo.filter((s) => Math.abs((s.T ?? 298.15) - m.T) < TOLL.T && Math.abs(Math.log((s.O2 ?? 1) / m.O2)) < TOLL.lnO2);
  const mancano = [...new Set(catalogo.map((s) => `${s.cibo} ${s.modo}`))].filter((k) => !qui.some((s) => `${s.cibo} ${s.modo}` === k)).map((k) => {
    const [cibo, modo] = k.split(' '); return { cibo, modo, comando: `node cre.mjs ${cibo} 1 ${modo} '${JSON.stringify({ T: +m.T.toFixed(2), O2: +m.O2.toPrecision(4) })}'` };
  });
  if (!qui.length) return { ...fine(`i corpi vanno calcolati per ${(m.T - 273.15).toFixed(1)} °C e ossigeno ${m.O2.toPrecision(3)}: nessuno in memoria`), mancano };
  const b = biosfera(luogo, qui, { mare: m.mare, T: albero.T, area, mvp, sigma, giorni, corpo: rivaluta ? (v, o) => rivaluta(v, { T: m.T, O2: m.O2, ...o }) : null });
  return { ...b, mare: m, mancano, perche: [...perche, `l'albero può avere al più ${albero.T.toFixed(0)} milioni di anni: ${albero.perche}`] };
}

// ---------- LA BIOSFERA INTERA DI UN PIANETA, SENZA GILDE (comunita.js). Dal pianeta: luce, calore, fosforo del mare, ossigeno.
// L'ossigeno limita la taglia di chi lo prende per diffusione (raggioMassimo, ecosistemi.js): senza ossigeno questa comunità non c'è
// (la vita resta nei tappeti di microbi, tappeti.js). Le nicchie sono le taglie che restano, con la composizione che vi domina; ogni
// nicchia ha tante specie quante la popolazione minima vitale permette sull'area, e l'albero è quello di alberaGilde.
import { comunita } from './comunita.js';
import { raggioMassimo } from './ecosistemi.js';
// LA FORMA DI OGNI NICCHIA. Sotto Reynolds 1 (Purcell 1977, Am. J. Phys. 45, 3 [R]) l'inerzia non conta: la forma idrodinamica non
// serve e il corpo di creatura.js (nuoto inerziale di Lighthill) non vale: è una cellula. Sopra, la nicchia prende il corpo di
// creatura.js che vive del suo cibo e spende meno alla sua taglia, rivalutato (misura_corpo.js): il cibo viene dalla dieta (chi
// mangia corpi che si fanno da sé filtra particelle, chi mangia corpi che mangiano caccia; luce e sciolto restano quelli), il modo
// (fermo o nuotante) è quello che a quella taglia ha R* più basso. Reynolds con la velocità di 10 lunghezze al secondo [R ordine:
// cellule e piccoli animali nuotano 1–20 lunghezze/s, Kiørboe 2011] e la viscosità dell'acqua alla sua temperatura (mare.js).
import { viscosita } from '../camera/mare.js';
// IL CORPO PIÙ VICINO. Un corpo si rivaluta bene solo vicino a dove è stato calcolato (teorema dell'inviluppo, misura_corpo.js): per
// ogni modo (fermo, nuota) si prende il corpo calcolato più vicino in taglia e condizioni (distanza in logaritmo di raggio, ossigeno e
// temperatura), e a parità di distanza (entro un fattore 1,2) quello col cibo minimo più basso. da: dove il corpo è stato trovato.
export function piuVicini(voci, raggio, { T, O2 }) {
  const dist = (v) => { const d = v.da ?? {}; return Math.abs(Math.log((d.raggio ?? v.raggio ?? 3e-3) / raggio)) + Math.abs(Math.log((d.O2 ?? v.O2 ?? 1) / (O2 ?? 1))) + Math.abs((d.T ?? v.T ?? 298.15) - (T ?? 298.15)) / 10; };
  const per = new Map(); for (const v of voci) { const g = per.get(v.modo), dv = dist(v); if (!g || dv < g.d - Math.log(1.2) || (Math.abs(dv - g.d) <= Math.log(1.2) && v.R < g.v.R)) per.set(v.modo, { v, d: dv }); }
  return [...per.values()].map((x) => x.v);
}
export function formaDellaNicchia(n, { c, T, O2, catalogo, rivaluta }) {
  const nu = viscosita(T, 35) / 1025, Re = (2 * n.raggio * 10 * 2 * n.raggio) / nu;
  if (Re < 1) return { tipo: 'cellula', Re, perche: `Reynolds ${Re.toPrecision(2)}: a questa taglia l'acqua è come miele, il corpo è una cellula` };
  const nb = c.lnm.length, preda = new Float64Array(nb); c.tipi.forEach((q, s) => { preda[q.k] += c.B[s]; });
  let w = 0, x = 0; for (let j = 0; j < nb; j++) { const a = c.pref[n.k][j] * preda[j]; w += a; x += a * c.livello[j]; }
  const livPrede = w > 0 ? x / w : 1, cibo = n.phiF > 0 ? (livPrede > 1.5 ? 'preda' : 'acqua') : n.phiL > 0 ? 'luce' : 'sciolto';
  const prove = piuVicini(catalogo.filter((v) => v.cibo === cibo), n.raggio, { T, O2 }).map((v) => ({ v, m: rivaluta(v, { T, O2, raggio: n.raggio }) })).sort((a, b) => a.m.R - b.m.R);
  if (!prove.length) return { tipo: 'nessun corpo in memoria', Re, cibo };
  const { v, m } = prove[0];
  return { tipo: 'corpo', Re, cibo, modo: m.modo, da: v.nome, R: m.R, U: m.U, ...m.forma, confronto: prove.map((p) => `${p.m.modo} R* ${p.m.R.toPrecision(3)}`).join(', '),
    perche: `Reynolds ${Re.toPrecision(2)}; mangia prede di livello ${livPrede.toFixed(1)}: ${cibo}; ${m.modo === 'fermo' ? 'sta fermo' : 'nuota'}, che a questa taglia spende meno` };
}
// IL CORPO DI OGNI SPECIE, DAI SUOI CARATTERI (tratti.js): taglia, composizione, proporzioni, tessuti e modo evolvono lungo l'albero
// della nicchia, tirati verso l'ottimo che la fisica ha dato alla nicchia. deriva e memoria sono i parametri adattabili.
import { trattiSullAlbero, scegliConPosto } from './tratti.js';
export const CARATTERI = Object.freeze({
  nomi: ['ln raggio', 'luce', 'bocca', 'ln lungo/largo', 'ln alto/largo', 'assorbe', 'digerisce', 'contrae', 'sostiene', 'trasporta', 'nuota'],
  deriva: [0.3, 0.5, 0.5, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 1], // scarti tipici dall'ottimo (ln o logit) [L: parametro adattabile]
  memoria: 10, // Ma per dimezzare uno scarto [L: parametro adattabile]
  // I SALTI DI NICCHIA: una linea entra in un'altra nicchia che il luogo tiene in vita (tratti.js, salti). ritmo: salti per Ma lungo una
  // linea [L, ordine di grandezza: le analisi a regimi trovano decine di cambi d'ottimo su alberi di centinaia di specie e ~100 Ma, cioè
  // ~10⁻² per Ma per linea, Uyeda e Harmon 2014 R]; passo: quante decadi di massa un salto attraversa tipicamente, e quota: quanto
  // cambia la composizione (luce, bocca) [L]. Sono parametri adattabili come deriva e memoria.
  ritmo: 0.01, passo: 1, quota: 0.3,
  // GLI INFINITI OTTIMI DI UNA NICCHIA. La fisica fissa quanto la nicchia rende (R*), non una forma sola: molte forme rendono uguale (una
  // cresta, non un picco: «many-to-one», Wainwright e altri 2005, Integr. Comp. Biol. 45, 256; Alfaro e altri 2005 [R]). Ogni linea ha
  // il suo ottimo, che si muove lento lungo la cresta (l'ottimo che si muove: Hansen, Pienaar e Orzack 2008, Evolution 62, 1965 [R]):
  // un secondo processo sull'albero, largo (ampiezza, in unità del carattere) e lento (memoria della cresta, Ma). La taglia e la
  // composizione (luce, bocca) fanno la nicchia: lì la cresta è stretta (0). Proporzioni, tessuti e modo vagano [L: ampiezze e memoria
  // dichiarate, da sostituire con le direzioni piatte di R* quando i corpi sono rivalutati in ogni direzione].
  cresta: [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 2], memoriaCresta: 300,
});
const logit = (p) => Math.log(p / (1 - p)), sig = (x) => 1 / (1 + Math.exp(-x)), chiuso = (p) => Math.min(0.98, Math.max(0.02, p));
export function ottimoDellaNicchia(n) {
  const fo = n.forma?.tipo === 'corpo' ? n.forma : null, t = fo?.tessuti ?? { assorbe: 0.2, digerisce: 0.2, contrae: 0.2, sostiene: 0.2, trasporta: 0.2 };
  const lt = ['assorbe', 'digerisce', 'contrae', 'sostiene', 'trasporta'].map((k) => Math.log(Math.max(t[k] ?? 0, 1e-3))), mt = lt.reduce((a, b) => a + b) / 5;
  return [Math.log(n.raggio), logit(chiuso(n.phiL / 0.9)), logit(chiuso(n.phiF / 0.9)), fo ? Math.log(fo.lungo / fo.largo) : 0, fo ? Math.log(fo.alto / fo.largo) : 0, ...lt.map((x) => x - mt), fo ? (fo.modo === 'nuota' ? 2 : -2) : 0];
}
export function corpoDaiCaratteri(x, T) {
  const r = Math.exp(x[0]), a = 2 * r * Math.exp(-(x[3] + x[4]) / 3), e = x.slice(5, 10).map(Math.exp), se = e.reduce((p, q) => p + q);
  const nu = viscosita(T, 35) / 1025, Re = (4 * r * r * 10) / nu, mm = (v) => +(v * 1e3).toPrecision(3);
  return { raggio: r, Re, cellula: Re < 1, lungo: mm(a * Math.exp(x[3])), largo: mm(a), alto: mm(a * Math.exp(x[4])), luce: +(0.9 * sig(x[1])).toFixed(3), bocca: +(0.9 * sig(x[2])).toFixed(3),
    tessuti: Object.fromEntries(['assorbe', 'digerisce', 'contrae', 'sostiene', 'trasporta'].map((k, i) => [k, +(e[i] / se).toFixed(3)])), modo: Re < 1 ? 'cellula' : x[10] > 0 ? 'nuota' : 'sta fermo' };
}
export function biosferaIntera(P, stella, luogo, { rami = {}, chiave = null, area = null, mvp = BIOSFERA.mvp, prof = MARE_PIANETA.strato, opz = {}, catalogo = null, rivaluta = null, geni = GENI, deriva = CARATTERI.deriva, memoria = CARATTERI.memoria, ritmo = CARATTERI.ritmo, passo = CARATTERI.passo, quota = CARATTERI.quota, cresta = CARATTERI.cresta, memoriaCresta = CARATTERI.memoriaCresta, giri = 0 } = {}) {
  const albero = alberoDelPianeta(P, stella, luogo), m = mareDelPianeta(P, stella, luogo, { rami, chiave }), perche = [...m.perche];
  const fine = (motivo, extra = {}) => ({ luogo, mare: m, nicchie: [], quante: 0, perche: [...perche, motivo], ...extra });
  if (!albero.esiste) return fine(albero.perche);
  const evVita = `${luogo}/vita/abiogenesi`; if (!((rami[evVita] ?? 0) | 0)) return fine(`la vita qui è un ramo (${evVita}, peso ignoto): in questo mondo non è nata`, { evento: evVita });
  const rMax = m.pO2 > 0 ? raggioMassimo({ pO2: m.pO2, T: m.T }) : 0;
  if (!(rMax > 1e-6)) return fine(`senza ossigeno nessun corpo più grande di un microbo: la vita resta nei tappeti (il ramo ${m.evOss} libererebbe ossigeno)`, { evento: m.evOss });
  const Ptot = m.fosforo ? m.fosforo.mol * m.fosforo.rho : m.mare.K / REDFIELD;
  // i corpi entrano nella comunità: per ogni taglia sopra Reynolds 1, il corpo che mangia (filtra o caccia, fermo o nuotante) con R* più
  // basso a quella taglia; R* è in mol C/m³ di cibo per tutti, quindi si confrontano. Valgono entro un fattore 10 dalla taglia a cui sono
  // stati trovati [L: la rivalutazione è del secondo ordine solo vicino]; fuori resta la legge della taglia.
  let corpi = null;
  if (catalogo && rivaluta) {
    const nu = viscosita(m.T, 35) / 1025, memo = new Map();
    corpi = (t) => {
      if ((4 * t.r * t.r * 10) / nu < 1 || t.r < 3e-4 || t.r > 3e-2) return null;
      if (!memo.has(t.k)) { const cand = []; for (const ci of ['acqua', 'preda']) cand.push(...piuVicini(catalogo.filter((v) => v.cibo === ci), t.r, m)); const p = cand.map((v) => ({ v, x: rivaluta(v, { T: m.T, O2: m.O2, raggio: t.r }) })).filter((p) => p.x.R > 0 && isFinite(p.x.R)).sort((a, b) => a.x.R - b.x.R)[0];
        // giri > 0: il migliore a quella taglia non è solo rivalutato ma riadattato (la ricerca di creatura.js riparte da lui per quei
        // giri): la comunità usa il corpo che a quella taglia, temperatura e ossigeno spende meno, non quello trovato altrove
        if (p && giri > 0) { const y = rivaluta(p.v, { T: m.T, O2: m.O2, raggio: t.r, giri }); if (y.R > 0 && y.R < p.x.R) { p.prima = p.x.R; p.x = y; } }
        memo.set(t.k, p ? { aF: (p.x.tot / (p.x.R * p.x.Cb)) * 86400, resp: (p.x.tot / p.x.Cb) * 86400, nome: `${p.x.cibo} ${p.x.modo}` } : null); }
      return memo.get(t.k);
    };
  }
  // LE NICCHIE: ogni punto dei tratti (taglia e composizione) che la comunità tiene in vita con abbastanza individui per almeno una
  // popolazione minima vitale sull'area: dove meno, nessuna specie ci si mantiene.
  const c = comunita({ I: m.I, T: m.T, Ptot }, { ...opz, corpi });
  // l'area del mare del pianeta (la parte della sfera sotto l'acqua) e lo strato che il vento rimescola (mare.js): lì vive chi galleggia
  const Aloc = BIOSFERA.area, Amare = area ?? (P.clima?.mare ?? 0) * 4 * Math.PI * (P.raggioM ?? 0) ** 2, scala = Amare > Aloc ? (Amare / Aloc) ** BIOSFERA.z : Amare / Aloc;
  const nicchie = c.vivi.map((v) => { const individui = (v.B * prof) / v.massa; return { k: v.k, chiave: `taglia ${v.k} luce ${v.phiL} bocca ${v.phiF}`, nome: `${(v.raggio * 1e6).toPrecision(2)} µm luce ${v.phiL} bocca ${v.phiF}`, raggio: v.raggio, massa: v.massa, phiL: v.phiL, phiF: v.phiF, livello: v.livello, biomassa: v.B, individui,
    specie: Math.min(BIOSFERA.tetto, Math.floor(((individui * Aloc) / mvp) * scala)), grandePerOssigeno: v.raggio > rMax }; }).filter((n) => n.specie >= 1).sort((a, b) => a.massa - b.massa || a.phiL - b.phiL || a.phiF - b.phiF);
  if (!nicchie.length) return fine('nessuna composizione si mantiene con questa luce e questo fosforo');
  const { da, tronco, gi, parenti } = alberaGilde(luogo, nicchie, albero.T), rami_ = new Map();
  // I SALTI tra le nicchie: vicino(a, b) = exp(−|Δ decadi di massa|/passo − (|Δluce| + |Δbocca|)/quota), i passi piccoli i più facili
  // (Simpson 1944 [R]); si entra dove c'è posto (scegliConPosto: all'equilibrio ogni nicchia ha tante specie quante ne regge).
  const formaN = (z) => { const Z = nicchie[z]; if (Z.forma === undefined) Z.forma = catalogo && rivaluta ? formaDellaNicchia(Z, { c, T: m.T, O2: m.O2, catalogo, rivaluta }) : null; return Z; };
  const vicino = nicchie.map((a) => nicchie.map((b) => (a === b ? 0 : Math.exp(-Math.abs(Math.log10(b.massa / a.massa)) / passo - (Math.abs(b.phiL - a.phiL) + Math.abs(b.phiF - a.phiF)) / quota))));
  const scegli = scegliConPosto(vicino, nicchie.map((n) => n.specie)), creste = new Map(), stirpi = new Map();
  const specie = (j) => {
    const g = gi(j); if (g < 0) throw new Error(`le specie vanno da 0 a ${da - 1}`); const n = nicchie[g], i = j - n.da;
    if (!rami_.has(g)) {
      rami_.set(g, trattiSullAlbero(n.albero, `${luogo}/vita/${n.chiave}`, { theta: ottimoDellaNicchia(formaN(g)), deriva, memoria, salti: ritmo > 0 ? { ritmo, zona0: g, scegli, theta: (z) => ottimoDellaNicchia(formaN(z)) } : null }));
      creste.set(g, cresta.some((a) => a > 0) ? trattiSullAlbero(n.albero, `${luogo}/vita/${n.chiave}/cresta`, { theta: cresta.map(() => 0), deriva: cresta.map((a) => Math.max(a, 1e-12)), memoria: memoriaCresta }) : null);
    }
    // il corpo della specie: le onde della sua stirpe e le loro ampiezze, caratteri sull'albero della nicchia d'origine (corpo_specie.js)
    if (!stirpi.has(g)) { const ind = `${luogo}/vita/${n.chiave}/corpo`, G = quantiGeni(geni); stirpi.set(g, { onde: ondeDellaStirpe(ind, geni), t: trattiSullAlbero(n.albero, ind, { theta: new Array(G).fill(0), deriva: new Array(G).fill(geni.ampiezza), memoria: geni.memoria }) }); }
    const r = rami_.get(g).specie(i), dc = creste.get(g)?.tratto(i), x = dc ? r.x.map((v, q) => v + dc[q]) : r.x, Z = formaN(r.zona ?? g);
    return { j, indirizzo: `${luogo}/vita/specie ${j}`, nicchia: n.nome, oggi: Z.nome, zona: r.zona ?? g, livello: Z.livello, forma: Z.forma ?? null, salti: r.salti,
      caratteri: Object.fromEntries(CARATTERI.nomi.map((k, q) => [k, +x[q].toFixed(3)])), corpo: corpoDaiCaratteri(x, m.T),
      geni: { onde: stirpi.get(g).onde, a: stirpi.get(g).t.tratto(i) }, sorella: n.specie > 1 ? Math.min(i > 0 ? n.albero.antenato(i - 1, i) : Infinity, i < n.specie - 1 ? n.albero.antenato(i, i + 1) : Infinity) : null };
  };
  return { luogo, mare: m, comunita: c, nicchie, quante: da, area: Amare, prof, scala, tronco, parenti, specie, rMax, perche: [...perche, `l'ossigeno sciolto basta, per diffusione, a corpi fino a ${(rMax * 1e3).toPrecision(2)} mm di raggio (chi è più grande deve portarlo dentro col sangue)`] };
}
