// sviluppo.js — LA GRAMMATICA DELLO SVILUPPO (21, passo 1: generatore). Dossier: research_notes/Vita/21_perche.md.
//
// Nessun piano del corpo scritto. Il corpo è un ALBERO DI GEMME. Ogni gemma è un tubo che nasce dalla superficie del
// genitore e può:
//  - crescere verso FUORI (evaginare: arti, tentacoli, colli, proboscidi, branchie esterne) o verso DENTRO (invaginare:
//    intestino, sacchi, polmoni, ghiandole, narici; il lume è una cavità aperta sul mezzo esterno);
//  - allungarsi, rastremarsi, appiattirsi (lamina: pinne, ali, timpano), curvarsi;
//  - INDURIRSI con un materiale: dentro (endoscheletro) o fuori (esoscheletro, guscio, carapace, unghia, dente);
//  - dividersi in segmenti (dove un pezzo duro incontra un pezzo duro nasce un giunto);
//  - portare altre gemme lungo di sé (ramificare).
// Tutto lo decide UNA rete posizionale (come la Hox di anatomia.js). Gli ingressi dicono dove si trova la gemma: posizione
// lungo il genitore, angolo attorno a esso, profondità, verso del genitore. La simmetria NON è un operatore: la rete vede
// cos θ, |sin θ| e sin θ, e la simmetria bilaterale emerge se ignora il segno di sin θ (scelta del modello, dichiarata).
// La simmetria assiale emerge se ignora θ.
// Tetti di calcolo (dichiarati, non biologia): profondità ≤ PROFONDITA, gemme ≤ MAX_GEMME, siti per tubo ≤ SITI × ANGOLI.
import { serie } from '../camera/eredita.js';
import { LEGGI } from './corpi.js';

// MATERIALI DURI. Densità con fonte e stato: [R] = ricordato, da verificare; [Va] = letto. Il modulo serve alla fisica (passo 3).
export const MATERIALI = Object.freeze({
  osso: { rho: LEGGI.rhoOsso, E: LEGGI.Eosso }, // Currey 2002
  cartilagine: { rho: 1100, E: 0.8e6 }, // ρ [R]; E 0,45–1,2 MPa, Mow et al. 1980 [R]
  chitina: { rho: 1200, E: 5e9 }, // cuticola d'insetto: ρ ~1,2 g/cm³, E 1–10 GPa (Vincent e Wegst 2004) [R]
  cheratina: { rho: 1300, E: 2e9 }, // α-cheratina: ρ ~1,3 g/cm³, E 0,4–3 GPa (McKittrick et al. 2012) [R]
  carbonato: { rho: 2710, E: 70e9 }, // calcite 2,71 g/cm³ (mineralogia) [R]; madreperla E ~70 GPa (Jackson et al. 1988) [R]
});
const DURI = Object.keys(MATERIALI);
export const RHO_SVILUPPO = Object.freeze({ muscolo: LEGGI.rhoMuscolo, grasso: 900.7, molle: LEGGI.rhoMolle });

export const BANDE_SVILUPPO = Object.freeze({
  lunghezza: [0.005, 0.5], // m, asse principale (log-uniforme, scelta del modello: due decenni attorno al centimetro)
  PROFONDITA: 3, MAX_GEMME: 120, MAX_SEGMENTI: 40, SITI: 5, ANGOLI: 6, SEGMENTI: [1, 8], // tetti di calcolo
});

const NI = 9, NH = 12, NO = 21;
export const NGEN_SVILUPPO = NH * NI + NO * NH + 2; // pesi + 2 geni globali (lunghezza dell'asse, raggio dell'asse)
const sig = (x) => 1 / (1 + Math.exp(-x)), pos = (x) => Math.max(0, x);
const gauss = (u, k) => Math.sqrt(-2 * Math.log(1 - u(2 * k))) * Math.cos(2 * Math.PI * u(2 * k + 1));

export function genomaSviluppo(indirizzo, nome = 'fondatore', lunghezza = NGEN_SVILUPPO) {
  const u = serie(indirizzo, `vita/sviluppo/${nome}`);
  return Float64Array.from({ length: lunghezza }, (_, k) => gauss(u, k));
}

/** Rete posizionale. x = [q, θcos, |θsin|, θsin, profondità, verso del genitore, duro del genitore, q·profondità, 1]. */
function rete(gen, x) {
  const h = new Float64Array(NH), y = new Float64Array(NO), o = NH * NI;
  for (let j = 0; j < NH; j++) { let t = 0; for (let i = 0; i < NI; i++) t += gen[j * NI + i] * x[i]; h[j] = Math.tanh(t); }
  for (let r = 0; r < NO; r++) { let t = 0; for (let j = 0; j < NH; j++) t += gen[o + r * NH + j] * h[j]; y[r] = Math.tanh(t); }
  return y;
}
/** Lo strato nascosto della rete in un punto del corpo: è l'«indirizzo» che ogni altro tessuto (occhi, udito…) può leggere per decidere dove nascere. */
export function strato(gen, x) { const h = new Float64Array(NH); for (let j = 0; j < NH; j++) { let t = 0; for (let i = 0; i < NI; i++) t += gen[j * NI + i] * x[i]; h[j] = Math.tanh(t); } return h; }
// Uscite: 0 presenza  1 verso (>0 fuori, <0 dentro)  2 lunghezza  3 raggio  4 rastremazione  5 appiattimento  6 elevazione
// 7 curvatura  8 quantità di duro  9–13 scelta del materiale (osso, cartilagine, chitina, cheratina, carbonato: il massimo)
// 14 duro dentro (<0) o fuori (>0)  15 muscolo  16 grasso  17 segmenti  18 siti di gemme lungo di sé  19 torsione  20 punta

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const l = Math.hypot(...a) || 1; return sc(a, 1 / l); };
const ruota = (v, k, th) => { const c = Math.cos(th), s = Math.sin(th), kv = crs(k, v), kd = dot(k, v); return [0, 1, 2].map((m) => v[m] * c + kv[m] * s + k[m] * kd * (1 - c)); };
// «su» di una gemma: la verticale proiettata ortogonalmente alla sua direzione (o l'asse x se è quasi verticale). Le due
// direzioni di riferimento stanno nel piano x–z, quindi la scelta è equivariante per lo specchio y → −y (dichiarato).
const suDi = (d) => { const r = Math.abs(d[2]) < 0.99 ? [0, 0, 1] : [1, 0, 0]; return nrm(sub(r, sc(d, dot(r, d)))); };

/** Volume esatto di un tronco di cono a sezione ellittica (stazioni consecutive, come anatomia.volumeTubo). */
const volTratto = (A, B) => (Math.PI * Math.hypot(...sub(B.c, A.c)) / 6) * (2 * A.a * A.b + A.a * B.b + B.a * A.b + 2 * B.a * B.b);

/**
 * Sviluppa un genoma. → { gemme: [{ id, padre, livello, verso, st: [{ c, a, b, u }], d, segmenti, duro: { mat, frac, fuori },
 *   muscolo, grasso, punta }], massa, volume, perStrato, cavita }
 * Asse principale lungo −x (testa verso +x), z in alto. Ogni gemma ha strati concentrici: duro interno (frazione del raggio),
 * muscolo, grasso fino all'involucro; duro esterno come guscio oltre l'involucro. Una gemma verso dentro è un LUME: cavità
 * piena del mezzo esterno, con parete di tessuto molle; il suo volume si toglie dal genitore.
 */
export function sviluppa(gen) {
  const nG = NH * NI + NO * NH, B = BANDE_SVILUPPO;
  const L0 = Math.exp(Math.log(B.lunghezza[0]) + Math.log(B.lunghezza[1] / B.lunghezza[0]) * sig(gen[nG]));
  const gemme = [];
  // la gemma radice: l'asse principale, nato da un punto con direzione −x (convenzione di riferimento, non di forma)
  const coda = [{ padre: null, livello: 0, base: [0, 0, 0], d: [-1, 0, 0], su: [0, 0, 1], r0: L0 * 0.08 * Math.exp(0.8 * Math.tanh(gen[nG + 1])), lung: L0, x: [0, 1, 0, 0, 0, 1, 0, 0, 1], verso: 1, chir: 1, tau: 0, forza: 1, interna: false }];
  // CHIRALITÀ: lo specchio di una gemma ha chiralità opposta. Il riferimento angolare (u2) e la torsione la portano, così che
  // un genoma che ignora il segno di sin θ dia un corpo esattamente speculare. Il tetto di calcolo non spezza mai una coppia speculare. La torsione è chirale: una
  // gemma sul piano mediano (e la sua discendenza sul piano) non ne ha (tau = 0); un genoma senza segno non fa eliche.
  // TETTO PER FORZA (sostituisce il taglio a livelli interi, che toglieva tutti gli arti insieme): in ogni livello crescono
  // prima le gemme con la presenza più forte; gemme di forza pari (gli speculari) entrano tutte o nessuna. Il tetto conta i
  // segmenti che la fisica simula: il corpo sviluppato è ESATTAMENTE quello simulato, niente arti che raccolgono cibo gratis.
  let livello = coda, nSeg = 0;
  const segmentiDi = (g) => Math.round(B.SEGMENTI[0] + (B.SEGMENTI[1] - B.SEGMENTI[0]) * sig(2 * rete(gen, g.x)[17]));
  const ammetti = (lista) => { const ord = lista.map((g, i) => ({ g, i })).sort((a, b) => (Math.abs(a.g.forza - b.g.forza) < 1e-9 ? a.i - b.i : b.g.forza - a.g.forza)), ok = []; let ng = gemme.length;
    for (let i = 0; i < ord.length;) { let j = i; while (j < ord.length && Math.abs(ord[j].g.forza - ord[i].g.forza) < 1e-9) j++;
      const gr = ord.slice(i, j), s = gr.reduce((t, o) => t + (o.g.verso > 0 && !o.g.interna ? segmentiDi(o.g) : 0), 0);
      if (ng + gr.length <= B.MAX_GEMME && nSeg + s <= B.MAX_SEGMENTI) { ok.push(...gr); ng += gr.length; nSeg += s; } i = j; }
    return ok.sort((a, b) => a.i - b.i).map((o) => o.g); };
  while ((livello = ammetti(livello)).length) { const prossimo = []; for (const g of livello) {
    const y = rete(gen, g.x), id = gemme.length;
    const lung = g.livello === 0 ? g.lung : Math.min(g.lmax ?? Infinity, g.lung * (0.5 + 4 * sig(2 * y[2]))), r0 = g.livello === 0 ? g.r0 : g.r0 * (0.15 + 0.85 * sig(2 * y[3]));
    const rast = sig(2 * y[4]), pl = Math.exp(1.6 * pos(y[5])), curv = 0.8 * y[7], tors = 0.8 * y[19];
    const m = Math.round(B.SEGMENTI[0] + (B.SEGMENTI[1] - B.SEGMENTI[0]) * sig(2 * y[17]));
    // linea d'asse: m tratti, curvatura nel piano (d, su), torsione attorno a d
    const st = []; let c = g.base, d = g.d, su = g.su;
    for (let k = 0; k <= m; k++) {
      const q = k / m, r = Math.max(1e-6, r0 * (1 - 0.9 * rast * q) * (k === m ? 1 - 0.8 * pos(y[20]) : 1));
      st.push({ c, a: r * pl, b: r, u: su });
      if (k < m) { const lato = nrm(crs(d, su)); d = nrm(ruota(d, lato, curv / m)); su = nrm(ruota(su, lato, curv / m)); su = nrm(ruota(su, d, (g.tau * tors) / m)); c = add(c, sc(d, lung / m)); }
    }
    const scelta = DURI[[9, 10, 11, 12, 13].reduce((b, i) => (y[i] > y[b] ? i : b), 9) - 9];
    const gemma = { id, forza: g.forza, chir: g.chir, padre: g.padre, interna: g.interna, tau: g.tau, livello: g.livello, verso: g.verso, st, d: g.d, segmenti: m, punta: pos(y[20]),
      duro: y[8] > 0 ? { mat: scelta, frac: 0.6 * sig(3 * y[8]), fuori: y[14] > 0 } : null,
      muscolo: g.verso > 0 ? 0.1 + 0.6 * sig(2 * y[15]) : 0, grasso: g.verso > 0 ? 0.3 * pos(y[16]) : 0 };
    gemme.push(gemma);
    if (g.livello >= B.PROFONDITA) continue; const coda = prossimo;
    // siti di gemme lungo il tubo: quanti lo dice la rete, posizioni fisse a passo regolare (nessun caso: la forma è dal genoma)
    const ns = Math.round(B.SITI * sig(2 * y[18]));
    for (let s = 0; s < ns; s++) {
      const q = (s + 0.5) / ns, k = Math.min(m - 1, Math.floor(q * m)), t = q * m - k, A = st[k], Bq = st[k + 1];
      const cc = add(A.c, sc(sub(Bq.c, A.c), t)), dd = nrm(sub(Bq.c, A.c)), u1 = nrm(sub(A.u, sc(dd, dot(A.u, dd)))), u2 = sc(crs(dd, u1), g.chir);
      const ra = A.a + (Bq.a - A.a) * t, rb = A.b + (Bq.b - A.b) * t;
      for (let j = 0; j < B.ANGOLI; j++) {
        const th = (2 * Math.PI * j) / B.ANGOLI, ct = Math.cos(th), sn = Math.sin(th);
        const x = [q, ct, Math.abs(sn), sn, (g.livello + 1) / B.PROFONDITA, g.verso, gemma.duro ? 1 : 0, (q * (g.livello + 1)) / B.PROFONDITA, 1];
        const yg = rete(gen, x); if (!(yg[0] > 0)) continue;
        const normale = nrm(add(sc(u1, ct), sc(u2, sn))), verso = yg[1] >= 0 ? 1 : -1;
        const el = 1.2 * yg[6], dir = nrm(add(sc(normale, verso * Math.cos(el)), sc(dd, Math.sin(el))));
        const base = add(cc, add(sc(u1, ct * ra), sc(u2, sn * rb))); // sulla superficie dell'involucro (u = direzione del semiasse a)
        // una gemma verso dentro resta dentro il genitore: non più lunga del suo diametro minore (dichiarato)
        coda.push({ forza: yg[0], interna: g.interna || g.verso < 0, padre: id, livello: g.livello + 1, base, d: dir, su: suDi(dir), r0: Math.min(ra, rb), lung: Math.min(ra, rb) * 2, lmax: verso < 0 ? 1.8 * Math.min(ra, rb) : Infinity, x, verso, ...((piano) => { const chir = piano ? g.chir : sn > 0 ? g.chir : -g.chir; return { chir, tau: piano && g.tau === 0 ? 0 : chir }; })(j === 0 || 2 * j === B.ANGOLI) });
      }
    }
    // SITO DI PUNTA: la gemma può continuare dalla punta, verso fuori (prolungamento, testa, coda) o verso dentro, lungo l'asse
    // all'indietro (bocca → intestino, sifone, cloaca). Ingressi: q = 1 e angolo nullo (cos = sin = 0, mai usato dai siti laterali).
    { const x = [1, 0, 0, 0, (g.livello + 1) / B.PROFONDITA, g.verso, gemma.duro ? 1 : 0, (g.livello + 1) / B.PROFONDITA, 1], yg = rete(gen, x);
      if (yg[0] > 0) { const Z = st[m], dd = nrm(sub(Z.c, st[m - 1].c)), verso = yg[1] >= 0 ? 1 : -1, r = Math.min(Z.a, Z.b);
        coda.push({ forza: yg[0], interna: g.interna || g.verso < 0, padre: id, livello: g.livello + 1, base: Z.c, d: sc(dd, verso), su: Z.u, r0: r, lung: verso > 0 ? lung : lung * 0.5, lmax: verso < 0 ? 0.95 * lung : Infinity, x, verso, chir: g.chir, tau: g.tau }); } }
  } livello = prossimo; }
  return { gemme, ...massaSviluppo(gemme) };
}

/** Masse per strato. Involucro = volume del tubo; duro interno = frac² del volume (raggio frac·r); muscolo
 *  la sua frazione del resto; grasso e molle il resto. Duro esterno: guscio di spessore frac·0,2·r oltre l'involucro. Un lume
 *  (verso dentro) è cavità: il volume del mezzo esterno, tolto dal tessuto del genitore, con una parete molle di 0,1·r
 *  (spessori del guscio 0,2·frac·r e della parete 0,1·r: scelte del modello, dichiarate; diventeranno geni o leggi). */
export function massaSviluppo(gemme) {
  const per = { muscolo: 0, grasso: 0, molle: 0 }; for (const k of DURI) per[k] = 0;
  let M = 0, V = 0, cavita = 0; const toltoDa = new Map();
  for (const g of gemme) {
    let Vt = 0; for (let i = 1; i < g.st.length; i++) Vt += volTratto(g.st[i - 1], g.st[i]);
    if (g.verso < 0) { const parete = Vt * (1 - 0.81); cavita += Vt - parete; per.molle += parete * RHO_SVILUPPO.molle; M += parete * RHO_SVILUPPO.molle; V += parete;
      g.massa = parete * RHO_SVILUPPO.molle; toltoDa.set(g.padre, (toltoDa.get(g.padre) ?? 0) + Vt); continue; }
    g.Vt = Vt;
  }
  for (const g of gemme) {
    if (g.verso < 0) continue;
    const Vt = Math.max(0, g.Vt - (toltoDa.get(g.id) ?? 0)); let resto = Vt; const M0 = M;
    if (g.duro && !g.duro.fuori) { const v = Vt * g.duro.frac ** 2; per[g.duro.mat] += v * MATERIALI[g.duro.mat].rho; M += v * MATERIALI[g.duro.mat].rho; resto -= v; }
    if (g.duro && g.duro.fuori) { const e = 1 + 0.2 * g.duro.frac, v = Vt * (e * e - 1); per[g.duro.mat] += v * MATERIALI[g.duro.mat].rho; M += v * MATERIALI[g.duro.mat].rho; V += v; }
    const vm = resto * g.muscolo, vg = resto * g.grasso * (1 - g.muscolo), vs = resto - vm - vg;
    per.muscolo += vm * RHO_SVILUPPO.muscolo; per.grasso += vg * RHO_SVILUPPO.grasso; per.molle += vs * RHO_SVILUPPO.molle;
    M += vm * RHO_SVILUPPO.muscolo + vg * RHO_SVILUPPO.grasso + vs * RHO_SVILUPPO.molle; V += Vt; g.massa = M - M0; g.Vnetto = Vt;
  }
  return { massa: M, volume: V, densita: M / V, perStrato: per, cavita };
}

/** Primitive per la vista: [ax, ay, az, ra, bx, by, bz, rb, strato, livello], strato 0 duro 1 muscolo 2 grasso 3 lume. */
export function primitiveSviluppo(sv) {
  const out = [];
  for (const g of sv.gemme) for (let i = 1; i < g.st.length; i++) {
    if (g.interna && g.verso > 0) continue; // pieghe dentro un lume: non si vedono e non fanno impronta
    const A = g.st[i - 1], B = g.st[i], asp = Math.max(A.a / A.b, B.a / B.b), n = Math.min(5, Math.max(1, Math.round(asp)));
    const s = g.verso < 0 ? 3 : g.duro?.fuori ? 0 : g.muscolo > 0.4 ? 1 : 2;
    for (let j = 0; j < n; j++) { const f = n === 1 ? 0 : (2 * j) / (n - 1) - 1;
      out.push([...add(A.c, sc(A.u, f * (A.a - A.b))), A.b, ...add(B.c, sc(B.u, f * (B.a - B.b))), B.b, s, g.livello]); }
  }
  return out;
}
