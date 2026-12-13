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

export const BIOSFERA = Object.freeze({ mvp: 4169, area: 1e6, sigma: 0.5 });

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
export function biosfera(luogo, catalogo, { mare = {}, T, area = BIOSFERA.area, mvp = BIOSFERA.mvp, sigma = BIOSFERA.sigma, giorni = 1500 } = {}) {
  if (!(T > 0)) throw new Error("serve l'età della radice T (milioni di anni)");
  const fonti = necessita(mare), ci = new Set(fonti.map((f) => f.cibo));
  const eco = ecosistema(catalogo.filter((s) => ci.has(s.cibo)), { mare, giorni });
  const gilde = eco.specie.filter((s) => s.vive).sort((a, b) => b.biomassa - a.biomassa).map((s) => ({
    nome: s.nome, cibo: s.cibo, modo: s.modo, R: s.R, Cb: s.Cb, individui: s.N, biomassa: s.biomassa,
    specie: Math.max(1, Math.floor((s.N * area) / mvp)),
    perche: `vive di ${s.cibo} ${s.modo === 'fermo' ? 'stando fermo' : 'nuotando'}: sul suo cibo ha il R* più basso (${s.R.toPrecision(3)})`,
  }));
  if (!gilde.length) return { luogo, fonti, gilde, eco, tronco: null, quante: 0, perche: 'nessun corpo prende più di quanto spende: il luogo non regge vita animale' };
  // l'albero delle gilde: quando un modo di vivere si è separato dagli altri; poi dentro ogni gilda il suo albero, che non può
  // essere più antico della sua separazione (così ogni gilda è un clade e i tempi restano ultrametrici)
  // una specie per gilda è una parte ρ di tutte: l'albero dei campionati è lo stesso processo con nascita ρ·λ e lo stesso ritmo
  // netto r (Lambert e Stadler 2013, sezione sul campionamento [R])
  let da = 0; for (const g of gilde) { g.da = da; da += g.specie; g.a = da - 1; }
  const r = TASSI.nascita - TASSI.morte, rho = gilde.length / da, tronco = alberoVita(`${luogo}/vita`, { T, foglie: gilde.length, tassi: { nascita: rho * TASSI.nascita, morte: rho * TASSI.nascita - r } });
  for (const [k, g] of gilde.entries()) {
    g.separata = Math.min(k > 0 ? tronco.antenato(k - 1, k) : T, k < gilde.length - 1 ? tronco.antenato(k, k + 1) : T);
    g.albero = alberoVita(`${luogo}/vita/${g.cibo} ${g.modo}`, { T: g.separata, foglie: g.specie });
    g.corona = g.specie > 1 ? g.albero.antenato(0, g.specie - 1) : 0; // l'antenato comune delle specie della gilda
  }
  const gi = (j) => gilde.findIndex((g) => j >= g.da && j <= g.a);
  const parenti = (i, j) => { const a = gi(i), c = gi(j); if (a < 0 || c < 0) throw new Error(`le specie vanno da 0 a ${da - 1}`); return a === c ? gilde[a].albero.antenato(i - gilde[a].da, j - gilde[a].da) : tronco.antenato(a, c); };
  const gildaDi = (j) => gilde[gi(j)];
  const specie = (j) => {
    if (!(Number.isInteger(j) && j >= 0 && j < da)) throw new Error(`le specie vanno da 0 a ${da - 1}`);
    const g = gildaDi(j), u = serie(luogo, `vita/specie ${j}`), z = Math.sqrt(-2 * Math.log(u(0) || 1e-300)) * Math.cos(2 * Math.PI * u(1));
    // bastone spezzato: la quota della specie è l'intervallo che le tocca tra n − 1 tagli uniformi; qui la quota attesa (1/n)
    // per una correzione esponenziale a media 1 (la stessa legge dei pezzi del bastone)
    const quota = -Math.log(u(2) || 1e-300) / g.specie;
    return {
      j, indirizzo: `${luogo}/vita/specie ${j}`, gilda: g.nome, cibo: g.cibo, modo: g.modo,
      massa: g.Cb * 12 * Math.exp(sigma * z - sigma ** 2 / 2), // g C, media uguale al corpo della gilda
      individui: g.individui * quota, // per m²
      sorella: g.specie > 1 ? Math.min(j > g.da ? parenti(j - 1, j) : Infinity, j < g.a ? parenti(j, j + 1) : Infinity) : null, // da quando è separata dalla specie più vicina
      perche: g.perche,
    };
  };
  return { luogo, T, fonti, gilde, specie, quante: da, tronco, eco, parenti };
}
