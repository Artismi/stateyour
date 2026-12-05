// raf.js — GLI INSIEMI RAF (Reflexively Autocatalytic and Food-generated) di Hordijk e Steel, e chi catalizza che cosa
// nella chimica del luogo. Dossier: research_notes/Vita/1_rete_raf_gillespie.md.
//
// DEFINIZIONE (Hordijk e Steel 2004, J. Theor. Biol. 227, 451). Un sistema di reazioni catalizzate è (X, R, C, F): le
// specie X, le reazioni R (dirette: reagenti → prodotti), la catalisi C ⊆ X × R, il cibo F ⊆ X. Un sottoinsieme R′ ⊆ R è
// una RAF se non è vuoto e per ogni r ∈ R′
//   (RA) almeno un catalizzatore di r sta in F ∪ prodotti(R′),
//   (F)  tutti i reagenti di r stanno nella chiusura cl_R′(F): ciò che si fa a partire dal cibo con le sole reazioni di R′.
// L'unione di due RAF è una RAF, quindi ne esiste una massima (maxRAF). ALGORITMO (lo stesso articolo; Hordijk e Steel
// 2016, arXiv:1605.03919 §2: «a simple pruning rule that iteratively removes reaction nodes … that cannot be part of a
// RAF set»): R′ = R; ripeti { calcola cl_R′(F); togli le r con un reagente fuori dalla chiusura o senza catalizzatore
// nella chiusura } finché nulla cambia. Polinomiale: al più |R| giri, ciascuno lineare nella taglia della rete.
// Una reazione reversibile entra come due reazioni dirette con gli stessi catalizzatori (catalizzare un verso è
// catalizzare l'altro: stessa barriera, Hordijk e Steel 2016 §2).
//
// DETERMINISMO: nessun numero casuale qui, tranne nel modello del polimero binario, che usa serie(indirizzo, 'vita/…').
// Gli insiemi si scorrono in ordine d'indice: lo stesso ingresso dà lo stesso risultato su ogni motore.
import { serie } from '../camera/eredita.js';
import { catalisi } from '../camera/molecole_reazioni.js';
import { sitiAcidoBase } from '../camera/molecole_energia.js';

// ---------- il nucleo: chiusura e maxRAF su una rete astratta
// rete = { cibo: [specie], reazioni: [{ reagenti: [specie], prodotti: [specie], catalizzatori: [specie] }] }
// (le specie sono stringhe qualsiasi; le reazioni dirette)

/** Chiusura del cibo sotto le reazioni attive (indici): ogni specie producibile dal cibo con quelle reazioni. */
export function chiusura(cibo, reazioni, attive = null) {
  const idx = attive ?? reazioni.map((_, i) => i), dentro = new Set(cibo), mancano = new Map(), chi = new Map(), coda = [...dentro];
  for (const i of idx) { const r = reazioni[i], fuori = new Set(r.reagenti.filter((x) => !dentro.has(x))); mancano.set(i, fuori.size);
    for (const x of fuori) { if (!chi.has(x)) chi.set(x, []); chi.get(x).push(i); }
    if (fuori.size === 0) for (const p of r.prodotti) if (!dentro.has(p)) { dentro.add(p); coda.push(p); } }
  // (le reazioni scattate subito hanno già messo i prodotti in coda: si propaga)
  for (let q = 0; q < coda.length; q++) for (const i of chi.get(coda[q]) || []) {
    const m = mancano.get(i) - 1; mancano.set(i, m);
    if (m === 0) for (const p of reazioni[i].prodotti) if (!dentro.has(p)) { dentro.add(p); coda.push(p); } }
  return dentro;
}

/** maxRAF: { reazioni: indici in ordine, specie: Set della chiusura }; reazioni vuote se non c'è RAF. */
export function maxRAF({ cibo, reazioni }, attive = null) {
  let R_ = attive ? [...attive] : reazioni.map((_, i) => i);
  for (;;) {
    const cl = chiusura(cibo, reazioni, R_);
    const tenute = R_.filter((i) => { const r = reazioni[i]; return r.reagenti.every((x) => cl.has(x)) && r.catalizzatori.some((x) => cl.has(x)); });
    if (tenute.length === R_.length) return { reazioni: R_, specie: cl };
    R_ = tenute;
  }
}

/** La definizione, controllata alla lettera su un sottoinsieme (per le prove: nessuna scorciatoia). */
export function eRAF({ cibo, reazioni }, sotto) {
  if (!sotto.length) return false;
  const cl = chiusura(cibo, reazioni, sotto), fatti = new Set(cibo); for (const i of sotto) for (const p of reazioni[i].prodotti) fatti.add(p);
  return sotto.every((i) => reazioni[i].reagenti.every((x) => cl.has(x)) && reazioni[i].catalizzatori.some((x) => fatti.has(x)));
}

// ---------- il modello del polimero binario (Kauffman 1986; Hordijk e Steel 2004, 2016), per la validazione
// X = stringhe di 0 e 1 lunghe da 1 a n; F = quelle lunghe ≤ t; R = tutte le legature a + b → ab con |ab| ≤ n e le loro
// scissioni (una reazione reversibile per coppia: |R| = Σ_{L=2..n} 2^L·(L − 1), 196 per n = 5 come in Hordijk e Steel
// 2016, Fig. 2); ogni coppia (x, r) è in C con probabilità p, indipendentemente. Il livello di catalisi è f = p·|R|.
// Le coppie sono |X|·|R| (3,4·10⁷ per n = 10): si visitano solo quelle estratte, saltando a distanze geometriche
// (k-esimo salto = ⌊ln u / ln(1 − p)⌋, u dalla serie: gli stessi bit ovunque perché il logaritmo è logEsatto).
import { logEsatto } from '../camera/eventi.js';
export function polimeroBinario(n, t, p, indirizzo) {
  const X = []; for (let L = 1; L <= n; L++) for (let v = 0; v < 1 << L; v++) X.push(v.toString(2).padStart(L, '0'));
  const coppie = []; for (const ab of X) for (let k = 1; k < ab.length; k++) coppie.push([ab.slice(0, k), ab.slice(k), ab]);
  const cat = coppie.map(() => []), u = serie(indirizzo, 'vita/polimero binario/catalisi'), lq = logEsatto(1 - p), N = X.length * coppie.length;
  if (p > 0) for (let j = 0, pos = -1; ; j++) { pos += 1 + Math.floor(logEsatto(1 - u(j)) / lq); if (pos >= N) break; cat[pos % coppie.length].push(X[Math.floor(pos / coppie.length)]); }
  const reazioni = []; coppie.forEach(([a, b, ab], i) => { reazioni.push({ reagenti: [a, b], prodotti: [ab], catalizzatori: cat[i] }, { reagenti: [ab], prodotti: [a, b], catalizzatori: cat[i] }); });
  return { cibo: X.filter((x) => x.length <= t), reazioni, specie: X, reversibili: coppie.length };
}

// ---------- chi catalizza che cosa nella chimica del luogo
// LEGGE (catalisi acido–base generale; Brønsted e Pedersen 1924; Jencks 1969, Catalysis in Chemistry and Enzymology, cap. 3):
// la costante di velocità di una base B (o di un acido HA) segue log k_B = log G_B + β·pK_BH (log k_HA = log G_A − α·pK_HA).
// Le due rette si ancorano ai punti che molecole_reazioni.js usa già per la catalisi specifica, con la stessa pendenza
// (BRONSTED = 0,6, ivi): l'ossidrile (pK 15,7) vale 10^8,4 per mol/L, lo ione idronio (pK −1,74) 10^7,6 per mol/L,
// sulla scala in cui l'acqua solvente vale 1. Così una specie x di concentrazione c, con un sito basico di pK p e la
// frazione φ_b nella forma senza protone, dà g_x = c·φ_b·10^(8,4 − 0,6·(15,7 − p)); con un sito acido,
// g_x = c·φ_a·10^(7,6 − 0,6·(p + 1,74)).
// CRITERIO: x catalizza r se il suo contributo g_x è almeno quello di tutto il resto del luogo (acqua, H⁺, OH⁻, ioni,
// superfici: catalisi(r).fattore di molecole_reazioni.js). È il confine in cui x raddoppia la velocità: non un numero
// scelto, ma «x conta quanto il fondo». INCERTEZZA: la retta di Brønsted ha uno scarto tipico di un fattore 10 attorno
// ai punti misurati (Jencks 1969; H₃O⁺ e OH⁻ stanno spesso fuori retta): ogni g si porta a ÷10 e ×10, e la RAF è
// «robusta» se esiste anche con g/10.
// Gli ioni metallici: il contributo di ciascuno è la differenza di catalisi() con e senza quello ione; catalizza r se
// raddoppia la velocità, con lo stesso criterio. I minerali (superficie ×30, PARAMETRO LIBERO in molecole_reazioni.js)
// entrano come catalizzatori del cibo solo se opzioni.minerali è vero.
const BRONSTED = 0.6, LOG_OH = 8.4, PK_OH = 15.7, LOG_H = 7.6, PK_H = -1.74;
const CATALIZZABILI = new Set(['addizione', 'addizione C', 'addizione coniugata', 'addizione enolica', 'eliminazione', 'tautomeria', 'sostituzione', 'riarrangiamento']);
const contributoAcidoBase = (k, c, pH) => {
  let s; try { s = sitiAcidoBase(k).siti; } catch { return 0; } let g = 0;
  for (const x of s || []) { const fb = 1 / (1 + Math.pow(10, x.pKa - pH)), fa = 1 - fb; // frazione senza / con il protone del sito
    g += c * fb * Math.pow(10, LOG_OH - BRONSTED * (PK_OH - x.pKa)) + c * fa * Math.pow(10, LOG_H - BRONSTED * (x.pKa - PK_H)); }
  return g;
};

/**
 * La rete catalizzata del luogo, da una rete di molecole_rete.js (rete() o reteDelLuogo()).
 * opzioni: { concentrazioni: { specie: mol/L } (di suo r.concentrazioni, poi r.partenza), fattore: 1 (×10 o ÷10 per la banda),
 *            minerali: false, cibo: (di suo le specie di partenza, l'acqua e gli ioni) }
 * → { cibo, reazioni: [{ reagenti, prodotti, catalizzatori, g: { x: contributo }, fondo, origine }], specie }
 */
export function reteCatalizzata(r, { concentrazioni = null, fattore = 1, minerali = false, cibo = null } = {}) {
  const cond = r.condizioni || {}, pH = cond.pH ?? 7, conc = concentrazioni || r.concentrazioni || r.partenza || {};
  const ioni = Object.keys(cond.ioni || {}), cibo_ = cibo ? [...cibo] : [...new Set([...Object.keys(r.partenza || {}), 'O', ...ioni, ...(minerali ? cond.minerali || [] : [])])];
  const gAB = new Map(); for (const k of r.specie.keys()) { const c = conc instanceof Map ? conc.get(k) : conc[k]; if (k !== 'O' && c > 0) gAB.set(k, contributoAcidoBase(k, c, pH)); }
  const reazioni = [];
  for (const x of r.reazioni) {
    if (!CATALIZZABILI.has(x.tipo)) continue;
    const fondo = catalisi(x, { ...cond, solvente: 'acqua', ioni: {}, minerali: minerali ? cond.minerali : [] }).fattore, g = {};
    for (const [k, v] of gAB) if (!x.reagenti.includes(k) && !x.prodotti.includes(k) && v * fattore >= fondo) g[k] = v;
    for (const i of ioni) { const v = catalisi(x, { ...cond, solvente: 'acqua', ioni: { [i]: cond.ioni[i] }, minerali: [] }).fattore - catalisi(x, { ...cond, solvente: 'acqua', ioni: {}, minerali: [] }).fattore; if (v * fattore >= fondo) g[i] = v; }
    if (minerali && (cond.minerali || []).length) { const v = catalisi(x, { ...cond, solvente: 'acqua', ioni: {}, minerali: cond.minerali }).fattore - catalisi(x, { ...cond, solvente: 'acqua', ioni: {}, minerali: [] }).fattore; if (v * fattore >= fondo) for (const m of cond.minerali) g[m] = v; }
    const catalizzatori = Object.keys(g).sort();
    reazioni.push({ reagenti: x.reagenti, prodotti: x.prodotti, catalizzatori, g, fondo, origine: x }, { reagenti: x.prodotti, prodotti: x.reagenti, catalizzatori, g, fondo, origine: x });
  }
  return { cibo: cibo_, reazioni, specie: [...r.specie.keys()] };
}

/** La RAF del luogo con la sua banda: { centrale, robusta (g ÷ 10), larga (g × 10) }, ciascuna un maxRAF su reteCatalizzata. */
export function rafDelLuogo(r, opzioni = {}) {
  // autocatalitica: almeno una reazione della RAF è catalizzata da una specie che la RAF stessa produce (non dal cibo);
  // senza, la RAF è «catalizzata dal cibo» (Hordijk e Steel la contano come RAF, ma non si riproduce da sé)
  const una = (fattore) => { const rc = reteCatalizzata(r, { ...opzioni, fattore }), m = maxRAF(rc), cibo = new Set(rc.cibo), reazioni = m.reazioni.map((i) => rc.reazioni[i]);
    return { rete: rc, reazioni, specie: m.specie, esiste: reazioni.length > 0, autocatalitica: reazioni.some((x) => x.catalizzatori.some((c) => !cibo.has(c) && m.specie.has(c))) }; };
  return { centrale: una(1), robusta: una(0.1), larga: una(10) };
}
