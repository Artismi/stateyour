// evoluzione_anatomia.js — EVOLUZIONE DEGLI ANIMALI ANATOMICI (prototipo 20c). Dossier: research_notes/Vita/20_anatomia.md.
//
// Stesso schema a due scale di evoluzione.js (generazioniDi), con il genoma di anatomia.js + locomozione.js:
//  1. FINESTRA FISICA: il corpo costruito dal genoma vive `finestra` secondi in acqua (locomozione.vivi): velocità orizzontale
//     del baricentro v, lavoro muscolare (lavoro/η + costo isometrico, da corpi.js) → potenza P, raggio R sul piano.
//  2. VITA IN FORMA CHIUSA (identica a evoluzione.js): incontri col cibo sul fondo n·2R·v (Gerritsen e Strickler 1977) più il
//     cibo che cade sull'impronta π R²; guadagno = assimilazione·cibo − mantenimento (P5) − P/478 kJ per C-mol;
//     prole attesa λ = max(0, guadagno·T)/costo del corpo figlio; Poisson. Densità del cibo dal bilancio apporto = consumo.
//  3. CARBONIO DAL CORPO: massa umida esatta dell'anatomia × FRAZ_C / 12,011 g/mol; costo di costruzione × (1 + D/478)
//     con D = dissipazione(6, 4) come evoluzione.js. Corpi grandi costano di più e mangiano di più: la taglia la decide il bilancio.
// Nessuna fitness scritta: la selezione è il bilancio di carbonio. Controllo senza selezione: o.selezione === false (ogni
// individuo riceve la prole media della generazione, come in evoluzione.js).
// LIMITI DICHIARATI: niente predazione (questi corpi non hanno ancora bocche); una finestra breve (di norma 1 s).
import { serie } from '../camera/eredita.js';
import { mantenimento, dissipazione } from './organismi.js';
import { poisson } from './gillespie.js';
import { FRAZ_C } from './evoluzione.js';
import { anatomia, primitive } from './anatomia.js';
import { vivi, NGEN_MOTO } from './locomozione.js';
import { LEGGI } from './corpi.js';

/** IMPRONTA: area vera della proiezione orizzontale (xy, z verticale) del corpo, rasterizzando i tubi dell'anatomia (capsule
 *  coniche). Prima la cattura usava il disco πR² con R = punto più lontano dal baricentro: un corpo minuscolo con due fruste
 *  lunghe e sottili raccoglieva il cibo di tutto il disco (sfruttamento trovato dalla selezione, generazione 11, dossier 20c).
 *  Cella = metà del raggio più sottile, al più 400×400 celle (tetto di calcolo dichiarato). → m² */
export function impronta(an) {
  const P = primitive(an); let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, rmin = Infinity;
  for (const p of P) { for (const [x, y, r] of [[p[0], p[1], p[3]], [p[4], p[5], p[7]]]) { x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r); rmin = Math.min(rmin, r); } }
  const h = Math.max(rmin / 2, (x1 - x0) / 400, (y1 - y0) / 400), nx = Math.ceil((x1 - x0) / h), ny = Math.ceil((y1 - y0) / h), pieno = new Uint8Array(nx * ny);
  for (const p of P) {
    const ax = p[0], ay = p[1], bx = p[4], by = p[5], ra = p[3], rb = p[7], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, rm = Math.max(ra, rb);
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - rm - x0) / h)), i1 = Math.min(nx - 1, Math.ceil((Math.max(ax, bx) + rm - x0) / h));
    const j0 = Math.max(0, Math.floor((Math.min(ay, by) - rm - y0) / h)), j1 = Math.min(ny - 1, Math.ceil((Math.max(ay, by) + rm - y0) / h));
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      if (pieno[i * ny + j]) continue; const px = x0 + (i + 0.5) * h, py = y0 + (j + 0.5) * h;
      const s = l2 > 0 ? Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
      if (Math.hypot(px - ax - s * dx, py - ay - s * dy) <= ra + s * (rb - ra)) pieno[i * ny + j] = 1;
    }
  }
  let k = 0; for (const v of pieno) k += v; return k * h * h;
}

const D_COSTR = dissipazione(6, 4);
const gauss = (u, k) => Math.sqrt(-2 * Math.log(1 - u(2 * k))) * Math.cos(2 * Math.PI * u(2 * k + 1));
export const carbonio = (massa) => (massa * FRAZ_C) / 12.011e-3; // C-mol

/** Finestra fisica di un genoma. → { v, P, R, massa, N, arti, ... } oppure null (non vitale: instabile o potenza impossibile). */
export function prestazioneAnatomica(gen, { finestra = 1, dt = 5e-5 } = {}) {
  const an = anatomia(gen), r = vivi(gen, an, { T: finestra, dt, ogniFrame: finestra / 20 });
  if (!r.finito || !Number.isFinite(r.v)) return null;
  const F = r.frames.at(-1), n = r.n; let cx = 0, cy = 0; for (let i = 0; i < n; i++) { cx += F[3 * i] / n; cy += F[3 * i + 1] / n; }
  let R = 0; for (let i = 0; i < n; i++) R = Math.max(R, Math.hypot(F[3 * i] - cx, F[3 * i + 1] - cy));
  // velocità massima di un punto fra due fotogrammi: oltre 10 m/s è instabilità numerica (stessa guardia di prestazione())
  let vmaxEl = 0; for (let f = 1; f < r.frames.length; f++) for (let i = 0; i < n; i++) vmaxEl = Math.max(vmaxEl, Math.hypot(r.frames[f][3 * i] - r.frames[f - 1][3 * i], r.frames[f][3 * i + 1] - r.frames[f - 1][3 * i + 1], r.frames[f][3 * i + 2] - r.frames[f - 1][3 * i + 2]) / (finestra / 20));
  const P = r.lavoro / finestra;
  // GUARDIA FISICA di prestazione(): potenza meccanica media oltre 500 W per kg di corpo è un'instabilità, non un animale
  if (vmaxEl > 10 || (P * LEGGI.rendimentoMuscolo) / an.massa > 500) return null;
  // raggio equivalente: il disco con la stessa impronta (vale per la caduta e per l'incontro; R resta come ingombro)
  const Ri = Math.sqrt(impronta(an) / Math.PI);
  return { v: r.v, P, R, Ri, massa: an.massa, N: an.N, arti: an.arti.length, osso: an.perTessuto.osso / an.massa, muscolo: an.perTessuto.muscolo / an.massa, L: an.L, f: r.f };
}

/** Evoluzione. o: { indirizzo, flussoArea, areaHabitat?, kDecadimento?, T?, sigma?, selezione? }. → storia per generazione. */
export async function evolviAnatomia(o, { generazioni = 10, popolazione0 = 12, Tgen = 86400, assimilazione = 0.8, finestra = 1, worker = 0, cb = null, popMax = 64 } = {}) {
  const u = serie(o.indirizzo, 'vita/anatomia/evoluzione/fondatori'), um = serie(o.indirizzo, 'vita/anatomia/evoluzione/mutazioni');
  let k = 0, km = 0, pop = Array.from({ length: popolazione0 }, () => Float64Array.from({ length: NGEN_MOTO }, () => gauss(u, k++)));
  let areaEq = null; const sigma = o.sigma ?? 0.1, Tm = o.T ?? 298.15, storia = [], valuta = await valutatore(worker, finestra);
  try {
    for (let gnr = 0; gnr < generazioni && pop.length; gnr++) {
      const pr = await valuta(pop), vivi_ = pr.map((p, i) => ({ p, g: pop[i] })).filter((x) => x.p);
      const C = (p) => carbonio(p.massa), costoCorpo = (p) => C(p) * (1 + D_COSTR / 478), mant = (p) => (mantenimento(Tm) * C(p)) / (478 * 3600);
      const Rc = (p) => (o.impronta === false ? p.R : p.Ri), tasso = (p) => 2 * Rc(p) * p.v, caduta = (p) => o.flussoArea * Math.PI * Rc(p) ** 2;
      // HABITAT ALLA CAPACITÀ PORTANTE (o.areaHabitat === 'equilibrio'): alla generazione 0 l'area si fissa perché l'apporto di
      // cibo eguagli il consumo dei fondatori (mantenimento + moto): A = Σ(mant + P/478 kJ)/flussoArea. Poi resta fissa e decide
      // la dipendenza dalla densità. (Un'area fissa di 1 m², tarata sui corpi da mg di P11, non regge corpi da grammi.)
      if (o.areaHabitat === 'equilibrio' && areaEq === null) areaEq = vivi_.reduce((s, x) => s + mant(x.p) + x.p.P / 478e3, 0) / o.flussoArea;
      const A = areaEq ?? o.areaHabitat ?? 1, kdec = o.kDecadimento ?? 1 / 86400, apporto = o.flussoArea * A;
      const cad = vivi_.reduce((s, x) => s + caduta(x.p), 0), tas = vivi_.reduce((s, x) => s + tasso(x.p), 0);
      const n = Math.max(0, (apporto - cad) / (tas + kdec * A)), scala = cad > apporto ? apporto / cad : 1;
      const guad = (p) => assimilazione * (n * tasso(p) + caduta(p)) * scala - mant(p) - p.P / 478e3;
      const lams = vivi_.map((x) => Math.max(0, guad(x.p) * Tgen) / costoCorpo(x.p)), lamMedio = lams.length ? lams.reduce((a, b) => a + b, 0) / lams.length : 0;
      let figli = [];
      vivi_.forEach((x, i) => {
        const lam = o.selezione === false ? lamMedio : lams[i], nf = Math.min(20, poisson(lam, o.indirizzo, `vita/anatomia/evoluzione/figli/${gnr}/${i}`));
        x.lam = lam; for (let f = 0; f < nf; f++) { const g = x.g.slice(); for (let q = 0; q < g.length; q++) g[q] += sigma * gauss(um, km++); figli.push(g); }
      });
      // TETTO DI CALCOLO (non di biologia, dichiarato): oltre popMax si tiene un campione uniforme dalla serie, che non guarda il corpo
      if (figli.length > popMax) { const us = serie(o.indirizzo, `vita/anatomia/evoluzione/campione/${gnr}`); figli = figli.map((g, i) => ({ g, k: us(i) })).sort((a, b) => a.k - b.k).slice(0, popMax).map((x) => x.g); }
      const media = (f) => (vivi_.length ? vivi_.reduce((s, x) => s + f(x), 0) / vivi_.length : 0);
      const migliore = vivi_.reduce((a, x) => (x.lam > (a?.lam ?? -1) ? x : a), null);
      const riga = { generazione: gnr, popolazione: pop.length, vitali: vivi_.length, figli: figli.length, v: media((x) => x.p.v), vMax: Math.max(0, ...vivi_.map((x) => x.p.v)),
        massa: media((x) => x.p.massa), segmenti: media((x) => x.p.N), arti: media((x) => x.p.arti), osso: media((x) => x.p.osso), muscolo: media((x) => x.p.muscolo), lam: media((x) => x.lam), n, cibo: media((x) => assimilazione * (n * tasso(x.p) + caduta(x.p)) * scala), mant: media((x) => mant(x.p)), moto: media((x) => x.p.P / 478e3), positivi: lams.filter((l) => l > 0).length, area: A,
        migliore: migliore ? { gen: Array.from(migliore.g), p: migliore.p, lam: migliore.lam } : null };
      storia.push(riga); cb?.(riga);
      pop = figli;
    }
  } finally { await valuta.chiudi?.(); }
  return storia;
}

/** Valuta una popolazione in serie o con un pool di worker (prestazione_anatomia.worker.js). */
async function valutatore(worker, finestra) {
  if (!worker) { const f = async (pop) => pop.map((g) => prestazioneAnatomica(g, { finestra })); return f; }
  const { Worker } = await import('node:worker_threads'), os = await import('node:os');
  const quanti = worker === true ? Math.max(1, (os.availableParallelism?.() ?? os.cpus().length) - 1) : worker;
  const pool = Array.from({ length: quanti }, () => new Worker(new URL('./prestazione_anatomia.worker.js', import.meta.url)));
  const f = (pop) => new Promise((ok, ko) => {
    const esiti = new Array(pop.length); let prossimo = 0, fatti = 0; if (!pop.length) return ok(esiti);
    const dai = (w) => { if (prossimo < pop.length) { const i = prossimo++; w.postMessage({ i, gen: pop[i], finestra }); } };
    for (const w of pool) { w.removeAllListeners('message'); w.removeAllListeners('error');
      w.on('message', (m) => { if (m.errore) return ko(new Error(m.errore)); esiti[m.i] = m.p; if (++fatti === pop.length) ok(esiti); else dai(w); }); w.on('error', ko); dai(w); }
  });
  f.chiudi = () => Promise.all(pool.map((w) => w.terminate()));
  return f;
}
