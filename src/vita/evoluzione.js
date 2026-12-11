// evoluzione.js — CORPI DAL GENOMA DENTRO LE LEGGI FISICHE (prototipo 12). Dossier: research_notes/Vita/12_corpi_evolutivi.md.
//
// Un organismo è un corpo di elementi di tessuto (corpi.js: XPBD, fluido, gravità, suolo, contatti) costruito e guidato da una
// GRN in ogni elemento. Geni (posizione → effetto; convenzione del modello, dichiarata):
//   0 adesione della figlia (> 0 resta nel corpo, altrimenti è un nuovo organismo)   1 segnale d'asse (la crescita va dove cresce)
//   2 crescita verso l'alto o il basso   3 spinta tonica del neurone (nervi.js)   4 mineralizzazione alla nascita (osso)
//   5 bocca (mangia cibo e morde elementi di organismi più leggeri)   6 crescita permessa   7 τ_a del neurone (e punta)   8 τ_r   9 adattamento   10 accoppiamento   11 propriocezione
// Ingressi: il proprio stato, la MEDIA DEGLI STATI DEI VICINI LEGATI (comunicazione: la via del nervo), cibo vicino, contatto col
// suolo, velocità, deformazione dei legami, altezza, 1. Nessuna forma, andatura o fitness scritte: chi mangia cresce e si
// riproduce, chi non mangia muore e diventa cibo. Carbonio conservato fra cibo, corpi, riserve e CO₂ (più l'ingresso).
import { ambiente as fareAmbiente, passo as fisica, LEGGI, DIAG } from './corpi.js';
import { serie } from '../camera/eredita.js';
import { mantenimento, dissipazione } from './organismi.js';
import { poisson } from './gillespie.js';
import { vaporeSaturo } from '../camera/leggi.js';
import { fluido as fluidoDi } from './corpi.js';
import { passoNervi } from './nervi.js';

// DISIDRATAZIONE (seguito 3). Un tessuto senza cuticola evapora come una superficie d'acqua libera (Spotila e Berman 1976 per la
// pelle degli anfibi [R]). Per un elemento sferico di raggio s nell'aria: flusso J = 2π·s·Sh·D_v·Δc (Maxwell 1877 per Sh = 2),
// Sh = 2 + 0,6·Re^½·Sc^⅓ (Ranz e Marshall 1952, Chem. Eng. Prog. 48, 141 [R]), D_v = 2,178·10⁻⁵·(T/273,15)^1,81·(p₀/p) m²/s
// (Massman 1998, Atmos. Environ. 32, 1111 [R]), Δc = p_sat(T)/(R_v·T)·(1 − U), p_sat da leggi.js, U l'umidità relativa del
// luogo (INGRESSO: aggancio al meteo, non inventata). Acqua del tessuto 0,7 della massa umida [R, banda 0,65–0,8]; perdita
// letale 0,3–0,5 dell'acqua (Thorson 1955, Ecology 36, 100, per gli anfibi [R]): BANDA, si usa l'estremo favorevole (0,5).
// Il tempo di sopravvivenza all'asciutto è t_d = f·m_acqua/J; chi resta all'asciutto più a lungo (o.asciutto, s: la parte
// della generazione fuori dall'acqua, dal ciclo delle maree o del bagnato del luogo — aggancio) muore senza figli.
export const ACQUA_TESSUTO = 0.7, PERDITA_LETALE = [0.3, 0.5], R_VAPORE = 461.52;
export function disidratazione({ s, n, v = 0, T = 298.15, p = 101325, umidita }) {
  const F = fluidoDi('aria', T, p), D = 2.178e-5 * Math.pow(T / 273.15, 1.81) * (101325 / p), Re = (2 * s * v * F.rho) / F.mu, Sc = F.mu / (F.rho * D);
  const Sh = 2 + 0.6 * Math.sqrt(Re) * Math.cbrt(Sc), dc = (vaporeSaturo(T) / (R_VAPORE * T)) * Math.max(0, 1 - umidita), J = n * 2 * Math.PI * s * Sh * D * dc;
  const mAcqua = n * ACQUA_TESSUTO * LEGGI.rhoMolle * (4 * Math.PI * s ** 3) / 3;
  return { J, Sh, tempo: PERDITA_LETALE.map((f) => (J > 0 ? (f * mAcqua) / J : Infinity)) };
}

// MORSO: forza dei muscoli legati alla bocca; pressione di contatto di Hertz (1882; Johnson 1985) fra la bocca e l'elemento
// della preda; l'elemento si strappa se la pressione supera la resistenza del tessuto (molle 1 MPa, banda 0,1–10, dichiarata;
// osso 150 MPa, Currey 2002); interpolazione logaritmica con la mineralizzazione b, come la rigidità.
export const RESISTENZA = { molle: 1e6, osso: 150e6 }; // Pa
export const resistenza = (b) => RESISTENZA.molle * Math.pow(RESISTENZA.osso / RESISTENZA.molle, b);
export const rigidita = (b) => LEGGI.Emolle * Math.pow(LEGGI.Eosso / LEGGI.Emolle, b);
// AFFILATURA: una punta stretta si tiene solo con materiale duro; il raggio della punta di una bocca mineralizzata (b > 0,5)
// va dal raggio dell'elemento s a R_MIN = 1 µm (ordine dei bordi dello smalto, dichiarato) secondo il gene 7; molle: s.
export const R_MIN = 1e-6;
export const punta = (s, b, g7) => (b > 0.5 ? s * Math.pow(R_MIN / s, (g7 + 1) / 2) : s);
/** Pressione massima di Hertz fra una punta di raggio r1 e un elemento di raggio r2 premuti con F: p₀ = (6F·E*²/(π³R*²))^{1/3}. */
export function hertz(F, r1, r2, E1, E2, nu1 = 0.5, nu2 = 0.5) {
  const Es = 1 / ((1 - nu1 * nu1) / E1 + (1 - nu2 * nu2) / E2), Rs = (r1 * r2) / (r1 + r2);
  return Math.cbrt((6 * F * Es * Es) / (Math.PI ** 3 * Rs * Rs));
}
const nuDi = (b) => 0.5 - 0.2 * b; // Poisson: 0,5 molle (incomprimibile), 0,3 osso

export const NG = 12, NI = 2 * NG + 6, NGEN2 = NG * NI, NMAX = 24; // NMAX: tetto di calcolo
export const TE = 0.1, FRAZ_C = 0.1; // efficienza trofica (P8); carbonio sulla massa umida (banda 0,05–0,18, dichiarata)
// CHEMIOTASSI (opzione o.chemiotassi, spenta di norma; dossier 12, «Chemiotassi»): un ingresso in più alla GRN, il segnale
// temporale τ_c·d(ln C)/dt letto da ogni elemento (Berg e Brown 1972: il batterio confronta la concentrazione nel tempo, non
// nello spazio; in ln, legge di Weber). τ_c = 1 s, la memoria del confronto: banda 1–4 s (Block, Segall e Berg 1982), DICHIARATA.
// Il campo è quello stazionario di una sorgente puntiforme sul fondo impermeabile, C = Q/(2πD·r) (Berg 1993, Random Walks in
// Biology, cap. 2): in ln C, Q e D si elidono e resta −d(ln r)/dt. Nessun numero del cibo entra nel segnale.
export const TAU_CHEMIO = 1;
export const niDi = (o) => (o.chemiotassi ? NI + 1 : NI); // ingressi della GRN; spenta, i genomi restano di NGEN2
const gauss = (u, k) => Math.sqrt(-2 * Math.log(1 - u(2 * k))) * Math.cos(2 * Math.PI * u(2 * k + 1));
const D_COSTR = dissipazione(6, 4); // kJ/C-mol (P5)

/** Il mondo: o = { indirizzo, fluido, T, g, lato (m), alto (m), s (raggio dell'elemento), cibo0, flussoCibo (C-mol/s), qCibo, fondatori, sigma, genoma? } */
export function mondo(o) {
  const W = { ...o, A: fareAmbiente({ fluido: o.fluido ?? 'acqua', T: o.T ?? 298.15, g: o.g ?? 9.81, suolo: true }), org: [], cibo: [], CO2: 0, ingresso: 0, t: 0, k: 0, id: 0 };
  W.u = serie(o.indirizzo, 'vita/evoluzione/mutazioni'); W.km = 0; W.uc = serie(o.indirizzo, 'vita/evoluzione/cibo'); W.kc = 0;
  const uf = serie(o.indirizzo, 'vita/evoluzione/fondatori'); let kf = 0;
  for (let i = 0; i < (o.cibo0 ?? 0); i++) aggiungiCibo(W);
  for (let f = 0; f < (o.fondatori ?? 6); f++) {
    const gen = o.genoma ? Float64Array.from(o.genoma) : Float64Array.from({ length: NG * niDi(o) }, () => gauss(uf, kf++));
    const p = [uf(2 * kf++) * W.lato, uf(2 * kf++) * W.lato, W.s];
    W.org.push(nuovo(W, gen, p, 3 * costo(W, 0)));
  }
  return W;
}
const massa = (W, b) => ((LEGGI.rhoMolle + (LEGGI.rhoOsso - LEGGI.rhoMolle) * b) * 4 * Math.PI * W.s ** 3) / 3;
const carb = (W, b) => (massa(W, b) * FRAZ_C) / 12.011e-3; // C-mol
const costo = (W, b) => carb(W, b) * (1 + D_COSTR / 478);
function aggiungiCibo(W) { const u = W.uc; W.cibo.push({ x: [u(W.kc++) * W.lato, u(W.kc++) * W.lato, W.s], C: W.qCibo }); }

function nuovo(W, gen, p, S) {
  const B = { id: W.id++, gen, n: 0, x: new Float64Array(0), v: new Float64Array(0), m: new Float64Array(0), s: new Float64Array(0), b: [], g: [], legami: [], facce: [], lavoro: 0, S, nato: W.t };
  aggiungi(W, B, p, 0); return B;
}
/** Aggiunge un elemento (b dal gene 4 del genitore, o 0) e i legami con gli elementi a contatto; le facce dai triangoli legati. */
function aggiungi(W, B, p, b, gInit = null) {
  const n = B.n, cp = (A, k) => { const N = new Float64Array(A.length + k); N.set(A); return N; };
  B.x = cp(B.x, 3); B.v = cp(B.v, 3); B.m = cp(B.m, 1); B.s = cp(B.s, 1); B.x.set(p, 3 * n); B.m[n] = massa(W, b); B.s[n] = W.s; B.b.push(b); B.g.push(gInit ? Float64Array.from(gInit) : new Float64Array(NG)); B.n++;
  const vic = [];
  for (let j = 0; j < n; j++) { const r = Math.hypot(B.x[3 * j] - p[0], B.x[3 * j + 1] - p[1], B.x[3 * j + 2] - p[2]); if (r < 2.4 * W.s) { vic.push(j); B.legami.push({ i: j, j: n, L0: Math.max(r, 2 * W.s), // mai più corto del contatto fra due sfere solide
         E: LEGGI.Emolle * Math.pow(LEGGI.Eosso / LEGGI.Emolle, Math.min(b, B.b[j])), muscolo: b < 0.5 || B.b[j] < 0.5, att: 0, lam: 0 }); } } // muscolo: basta un capo molle (si inserisce sull'osso: mascelle, leve)
  const legato = (a, c) => B.legami.some((l) => (l.i === a && l.j === c) || (l.i === c && l.j === a));
  for (let a = 0; a < vic.length; a++) for (let c = a + 1; c < vic.length; c++) if (legato(vic[a], vic[c])) B.facce.push([vic[a], vic[c], n]);
}
/** Toglie l'elemento q (morso): legami e facce che lo toccano spariscono, gli indici si rinumerano. */
function togli(B, q) {
  const tieni = (A, k) => { const N = new Float64Array(A.length - k); N.set(A.subarray(0, q * k)); N.set(A.subarray((q + 1) * k), q * k); return N; };
  B.x = tieni(B.x, 3); B.v = tieni(B.v, 3); B.m = tieni(B.m, 1); B.s = tieni(B.s, 1); B.b.splice(q, 1); B.g.splice(q, 1); if (B.nx) { B.nx = tieni(B.nx, 1); B.nv = tieni(B.nv, 1); } B.n--;
  const r = (i) => (i > q ? i - 1 : i);
  B.legami = B.legami.filter((l) => l.i !== q && l.j !== q).map((l) => ({ ...l, i: r(l.i), j: r(l.j) }));
  B.facce = B.facce.filter((f) => !f.includes(q)).map((f) => f.map(r));
}
const carbonioCorpo = (W, B) => B.b.reduce((s, b) => s + carb(W, b), 0);

/** Un passo di fisica dt; ogni `ogni` passi il controllo (GRN), il metabolismo, la crescita, il cibo, i morsi, le morti. */
export function passo(W, dt, ogni = 10) {
  for (const B of W.org) passoNervi(B, dt, { contrazione: LEGGI.contrazione }); // nervi → calcio → attivazione (nervi.js), a ogni passo
  fisica(W.A, W.org, dt);
  for (const B of W.org) { // periodico in x e y: si sposta il corpo intero quando il primo elemento esce; tetto in z
    for (const d of [0, 1]) { const c = B.x[d]; if (c < 0 || c >= W.lato) { const sh = -Math.floor(c / W.lato) * W.lato; for (let k = 0; k < B.n; k++) B.x[3 * k + d] += sh; } }
    if (W.alto) for (let i = 0; i < B.n; i++) if (B.x[3 * i + 2] > W.alto) { B.x[3 * i + 2] = W.alto; if (B.v[3 * i + 2] > 0) B.v[3 * i + 2] = 0; }
  }
  W.k++; W.t += dt;
  if (W.k % ogni) return;
  const Dt = dt * ogni, T = W.A.F.nome === 'vuoto' ? 298.15 : (W.T ?? 298.15), sigma = W.sigma ?? 0.05, morti = new Set(), nati = [];
  // cibo che arriva dal luogo
  W.accCibo = (W.accCibo ?? 0) + (W.flussoCibo ?? 0) * Dt; while (W.accCibo >= W.qCibo) { W.accCibo -= W.qCibo; W.ingresso += W.qCibo; aggiungiCibo(W); }
  for (const B of W.org) {
    // GRN
    const nb = Array.from({ length: B.n }, () => []); for (const l of B.legami) { nb[l.i].push(l); nb[l.j].push(l); }
    const nuovi = [], NIw = niDi(W);
    // chemiotassi: ln r dalla sorgente (immagine più vicina nel mondo periodico); il segnale è la variazione dall'ultimo controllo
    // (un elemento appena nato, o gli indici cambiati da un morso, partono da segnale nullo)
    let lnr = null; if (W.chemiotassi && W.sorgente) { lnr = new Float64Array(B.n); for (let i = 0; i < B.n; i++) { let dx = B.x[3 * i] - W.sorgente[0], dy = B.x[3 * i + 1] - W.sorgente[1]; dx -= W.lato * Math.round(dx / W.lato); dy -= W.lato * Math.round(dy / W.lato); lnr[i] = Math.log(Math.hypot(dx, dy, B.x[3 * i + 2] - W.sorgente[2])); } }
    for (let i = 0; i < B.n; i++) {
      const media = new Float64Array(NG); for (const l of nb[i]) { const j = l.i === i ? l.j : l.i; for (let r = 0; r < NG; r++) media[r] += B.g[j][r] / nb[i].length; }
      let ciboVicino = 0; for (const c of W.cibo) { const d = Math.hypot(c.x[0] - B.x[3 * i], c.x[1] - B.x[3 * i + 1], c.x[2] - B.x[3 * i + 2]); ciboVicino += Math.exp(-d / (10 * W.s)); }
      let def = 0; for (const l of nb[i]) { const d = Math.hypot(B.x[3 * l.i] - B.x[3 * l.j], B.x[3 * l.i + 1] - B.x[3 * l.j + 1], B.x[3 * l.i + 2] - B.x[3 * l.j + 2]); def += (d - l.L0) / l.L0 / nb[i].length; }
      const ing = [...B.g[i], ...media, ciboVicino, B.x[3 * i + 2] < 1.05 * W.s ? 1 : 0, Math.hypot(B.v[3 * i], B.v[3 * i + 1], B.v[3 * i + 2]) / 0.01, def * 10, B.x[3 * i + 2] / (10 * W.s), 1];
      if (W.chemiotassi) ing.push(lnr && B.lnr && B.lnr.length === B.n ? (-TAU_CHEMIO * (lnr[i] - B.lnr[i])) / Dt : 0);
      const g = new Float64Array(NG); for (let r = 0; r < NG; r++) { let s = 0; for (let q = 0; q < NIw; q++) s += B.gen[r * NIw + q] * ing[q]; g[r] = Math.tanh(s); }
      nuovi.push(g);
    }
    B.g = nuovi; if (lnr) B.lnr = lnr;
    // (il muscolo non prende più l'attivazione dalla GRN: i geni fissano i neuroni, nervi.js la calcola a ogni passo)
    // mangiare: un elemento con bocca (g5 > 0) che tocca cibo lo prende tutto
    for (let i = 0; i < B.n; i++) if (B.g[i][5] > 0) for (let c = W.cibo.length - 1; c >= 0; c--) {
      const p = W.cibo[c].x; if (Math.hypot(p[0] - B.x[3 * i], p[1] - B.x[3 * i + 1], p[2] - B.x[3 * i + 2]) < 2 * W.s) { B.S += W.cibo[c].C; W.cibo.splice(c, 1); }
    }
    // costi: mantenimento sul carbonio del corpo, lavoro muscolare (J → C-mol)
    const spesa = (mantenimento(T) * carbonioCorpo(W, B)) / (478 * 3600) * Dt + B.lavoro / 478e3; B.lavoro = 0;
    if (B.S < spesa) { morti.add(B.id); continue; }
    B.S -= spesa; W.CO2 += spesa;
    // crescita e riproduzione: un elemento con g6 > 0 si divide se la riserva paga la figlia
    if (!W.crescitaFerma) for (let i = 0, n0 = B.n; i < n0; i++) {
      const g = B.g[i], b = Math.max(0, g[4]), cc = costo(W, b); if (!(g[6] > 0) || B.S < cc) continue; // gene spento: tessuto molle (convenzione dichiarata)
      if (W.soloSviluppo && !(g[0] > 0 && B.n < (W.nmax ?? NMAX))) continue; // nello sviluppo solitario i figli non nascono
      const grad = [0, 0, 0]; for (const l of nb[i]) { const j = l.i === i ? l.j : l.i; for (let d = 0; d < 3; d++) grad[d] += (B.g[j][1] - g[1]) * (B.x[3 * j + d] - B.x[3 * i + d]); }
      const dir = [grad[0] + 0.1 * gauss(W.u, W.km++), grad[1] + 0.1 * gauss(W.u, W.km++), grad[2] + g[2]], nd = Math.hypot(...dir) || 1;
      const p = [0, 1, 2].map((d) => B.x[3 * i + d] + (2 * W.s * dir[d]) / nd); p[2] = Math.max(W.s, p[2]);
      B.S -= cc; W.CO2 += cc - carb(W, b);
      if (g[0] > 0 && B.n < (W.nmax ?? NMAX)) aggiungi(W, B, p, b, g);
      else { const gen = B.gen.slice(); for (let q = 0; q < gen.length; q++) gen[q] += sigma * gauss(W.u, W.km++); const quota = B.S / 2; B.S -= quota; const F = nuovo(W, gen, p, quota); F.b[0] = b; F.m[0] = massa(W, b); nati.push(F); }
    }
  }
  morsi(W, morti);
  // morti: il corpo e la riserva diventano cibo sul posto
  for (const B of W.org) if (morti.has(B.id)) { for (let i = 0; i < B.n; i++) W.cibo.push({ x: [B.x[3 * i], B.x[3 * i + 1], W.s], C: carb(W, B.b[i]) + (i === 0 ? B.S : 0) }); }
  W.org = W.org.filter((B) => !morti.has(B.id) && B.n > 0).concat(nati);
}

/** Morso: un elemento con bocca che tocca un elemento di un organismo più leggero lo stacca; il carbonio passa con TE. */
function morsi(W, morti) {
  const vivi = W.org.filter((B) => !morti.has(B.id)), M = vivi.map((B) => B.m.reduce((s, x) => s + x, 0));
  for (let a = 0; a < vivi.length; a++) for (let i = 0; i < vivi[a].n; i++) {
    const P = vivi[a]; if (!(P.g[i] && P.g[i][5] > 0)) continue;
    for (let b = 0; b < vivi.length; b++) { const Q = vivi[b]; if (b === a || !(M[b] < M[a]) || Q.n === 0) continue;
      let q = -1; for (let j = 0; j < Q.n; j++) if (Math.hypot(Q.x[3 * j] - P.x[3 * i], Q.x[3 * j + 1] - P.x[3 * i + 1], Q.x[3 * j + 2] - P.x[3 * i + 2]) < 2.2 * W.s) { q = j; break; }
      if (q < 0) continue;
      const c = carb(W, Q.b[q]); P.S += TE * c; W.CO2 += (1 - TE) * c; M[b] -= Q.m[q]; togli(Q, q);
      if (Q.n === 0) { P.S += TE * Q.S; W.CO2 += (1 - TE) * Q.S; Q.S = 0; W.mangiati = (W.mangiati ?? 0) + 1; }
      break;
    }
  }
}

export function carbonio(W) { let s = W.CO2; for (const c of W.cibo) s += c.C; for (const B of W.org) s += carbonioCorpo(W, B) + B.S; return s; }

/** Statistiche: popolazione, taglie, frazione d'osso, muscoli attivi, bocche, velocità media dei baricentri (dal passo prima). */
export function statistiche(W) {
  const o = W.org, n = o.map((B) => B.n), el = n.reduce((s, x) => s + x, 0);
  const osso = o.reduce((s, B) => s + B.b.filter((b) => b > 0.5).length, 0), bocche = o.reduce((s, B) => s + B.g.filter((g) => g[5] > 0).length, 0);
  const muscoli = o.reduce((s, B) => s + B.legami.filter((l) => l.att > 0.05).length, 0), legami = o.reduce((s, B) => s + B.legami.length, 0);
  const vel = o.map((B) => { let M = 0, v = [0, 0, 0]; for (let i = 0; i < B.n; i++) { M += B.m[i]; for (let d = 0; d < 3; d++) v[d] += B.m[i] * B.v[3 * i + d]; } return Math.hypot(...v) / M; });
  return { organismi: o.length, elementi: el, tagliaMax: Math.max(0, ...n), osso: el ? osso / el : 0, bocche: el ? bocche / el : 0, muscoliAttivi: legami ? muscoli / legami : 0, velMedia: vel.length ? vel.reduce((s, x) => s + x, 0) / vel.length : 0, velMax: Math.max(0, ...vel), cibo: W.cibo.length, mangiati: W.mangiati ?? 0 };
}

// ======================= DUE SCALE: il moto (fisica, secondi) e la vita (bilancio, giorni) =======================
// La fisica a passi di ms non può coprire generazioni di giorni. Si separa (regime C per il moto, B per la vita):
//  1. SVILUPPO: il genoma costruisce il corpo nel mondo fisico (divisioni guidate dalla GRN, finché g6 > 0 e n < NMAX).
//  2. FINESTRA: il corpo vive `finestra` secondi; si misurano velocità del baricentro sul piano, lavoro muscolare, estensione.
//  3. VITA (forma chiusa): incontri col cibo sul fondo = densità n·(larghezza spazzata 2R)·v (Gerritsen e Strickler 1977, [R])
//     più il cibo che cade sull'impronta π R² (flusso per area); guadagno netto = q·incontri − mantenimento(P5) − lavoro/η.
//     Prole attesa in una generazione di durata T: λ = max(0, guadagno·T)/costo del corpo figlio; campione di Poisson.
//  4. DENSITÀ DEL CIBO: n si sceglie (bisezione) perché il consumo totale eguagli l'apporto del luogo (dipendenza dalla densità).
// Nessuna fitness scritta: le grandezze sono fisiche (velocità, lavoro, sezioni), il successo è il bilancio di carbonio.

/** Sviluppo e finestra fisica di un genoma solitario. → { n, v (m/s), P (W, lavoro/η medio), R (m), osso, bocche, corpo } */
export function prestazione(o, gen, { sviluppo = 2, finestra = 10, dt = 2e-3 } = {}) {
  const W = mondo({ ...o, genoma: gen, fondatori: 1, cibo0: 0, flussoCibo: 0 }), B = W.org[0]; B.S = Infinity; W.soloSviluppo = true; // lo sviluppo è pagato dal genitore
  for (let k = 0, N = Math.round(sviluppo / dt); k < N; k++) passo(W, dt);
  const C = W.org[0]; if (!C) return null; C.S = Infinity; C.lavoro = 0; W.crescitaFerma = true;
  // RIMODELLAMENTO alla fine della crescita (rilassamento delle tensioni dei tessuti, viscoelasticità alla Maxwell: Fung 1993):
  // ogni legame prende come lunghezza a riposo la distanza raggiunta, mai meno del contatto. Senza, il corpo esce dallo
  // sviluppo precompresso e frustrato (legami fra 0,2 e 2,5 volte il riposo) e quell'energia elastica si scarica in moto gratuito
  // prima un rilassamento STATICO (solo posizioni, nessuna velocità): le sfere sovrapposte si separano e nessuna scende sotto il suolo
  for (let it = 0; it < 200; it++) { let fatto = true;
    for (let i = 0; i < C.n; i++) for (let j = i + 1; j < C.n; j++) { const d = [0, 1, 2].map((q) => C.x[3 * i + q] - C.x[3 * j + q]), r = Math.hypot(...d), sm = C.s[i] + C.s[j];
      if (r < sm * (1 - 1e-9) && r > 0) { fatto = false; const wi = 1 / C.m[i], wj = 1 / C.m[j], c = (sm - r) / (wi + wj); for (let q = 0; q < 3; q++) { C.x[3 * i + q] += (wi * c * d[q]) / r; C.x[3 * j + q] -= (wj * c * d[q]) / r; } } }
    for (let i = 0; i < C.n; i++) if (C.x[3 * i + 2] < C.s[i]) { C.x[3 * i + 2] = C.s[i]; fatto = false; }
    if (fatto) break; }
  for (const l of C.legami) { const r = Math.hypot(C.x[3 * l.i] - C.x[3 * l.j], C.x[3 * l.i + 1] - C.x[3 * l.j + 1], C.x[3 * l.i + 2] - C.x[3 * l.j + 2]); l.L0 = r; l.Lr = l.L0; }
  for (let q = 0; q < 3 * C.n; q++) C.v[q] = 0; // e parte da fermo
  // chemiotassi: la sorgente appare con la finestra, al centro del mondo (convenzione: il corpo parte da un punto della serie
  // dei fondatori, quindi a distanza e direzione dell'indirizzo); si misura la DERIVA verso la sorgente sul piano
  if (o.chemiotassi) W.sorgente = [W.lato / 2, W.lato / 2, 0];
  o.dopoSviluppo?.(W, C); // aggancio facoltativo (P15 passo 5: meccanostato dopo lo sviluppo); senza opzione nulla cambia
  const energia = () => { let E = 0; for (let q = 0; q < C.n; q++) E += 0.5 * C.m[q] * (C.v[3 * q] ** 2 + C.v[3 * q + 1] ** 2 + C.v[3 * q + 2] ** 2) + C.m[q] * W.A.g * C.x[3 * q + 2]; return E; }, E0 = energia();
  const bar = () => { let M = 0; const c = [0, 0]; for (let i = 0; i < C.n; i++) { M += C.m[i]; c[0] += C.m[i] * C.x[3 * i]; c[1] += C.m[i] * C.x[3 * i + 1]; } return c.map((u) => u / M); };
  const c0 = bar(); let lav = 0, giri = 0, sx = 0, sy = 0; const lx = W.lato;
  let prec = c0;
  const attSomma = new Float64Array(C.legami.length); let volo = 0, quota = 0, rot = 0, rPrec = null;
  for (let k = 0, N = Math.round(finestra / dt); k < N; k++) { passo(W, dt); if (C.lavoro) { lav += C.lavoro; C.lavoro = 0; } C.legami.forEach((l, q) => { attSomma[q] += l.att / N; });
    const c = bar(); let dx = c[0] - prec[0], dy = c[1] - prec[1]; dx -= lx * Math.round(dx / lx); dy -= lx * Math.round(dy / lx); sx += dx; sy += dy; prec = c; giri++;
    // ANDATURA (solo misura): tempo in volo (nessun elemento sul suolo), rotazione del corpo (vettore baricentro → elemento 0),
    // quota media del baricentro sopra il fondo
    let tocca = false, zc = 0, M = 0; for (let i = 0; i < C.n; i++) { if (C.x[3 * i + 2] <= C.s[i] * 1.02) tocca = true; zc += C.m[i] * C.x[3 * i + 2]; M += C.m[i]; }
    volo += tocca ? 0 : 1; quota += zc / M / N;
    const r0 = [C.x[0] - c[0], C.x[1] - c[1], C.x[2] - zc / M], nr = Math.hypot(...r0);
    if (nr > 0 && rPrec) { const cosA = (r0[0] * rPrec[0] + r0[1] * rPrec[1] + r0[2] * rPrec[2]) / nr; rot += Math.acos(Math.max(-1, Math.min(1, cosA))); }
    rPrec = nr > 0 ? r0.map((u) => u / nr) : null; }
  let R = 0; const cb = bar(); for (let i = 0; i < C.n; i++) R = Math.max(R, Math.hypot(C.x[3 * i] - cb[0], C.x[3 * i + 1] - cb[1]) + W.s);
  if (!Number.isFinite(R) || !Number.isFinite(sx + sy + lav) || R > W.lato / 2) return null; // corpo non vitale (instabile o più grande del mondo)
  // GUARDIA FISICA: la potenza meccanica specifica del muscolo non supera ~250 W/kg (Weis-Fogh e Alexander 1977; tetto largo 500,
  // dichiarato); un corpo che la supera, o con un elemento oltre 10 m/s, è un'instabilità numerica: non vitale (causa da trovare)
  const Mtot = C.m.reduce((u, m) => u + m, 0); let vmaxEl = 0; for (let q = 0; q < C.n; q++) vmaxEl = Math.max(vmaxEl, Math.hypot(C.v[3 * q], C.v[3 * q + 1], C.v[3 * q + 2]));
  if ((lav / finestra) * LEGGI.rendimentoMuscolo / Mtot > 500 || vmaxEl > 10) { o.alNonVitale?.(gen, { potenzaSpecifica: (lav / finestra) * LEGGI.rendimentoMuscolo / Mtot, vmaxEl }); return null; }
  // bocche: forza del morso dai muscoli legati all'elemento-bocca (σ_muscolo·A·attivazione media), rigidità della bocca
  const A = Math.PI * W.s * W.s, bocche = [];
  for (let i = 0; i < C.n; i++) if (C.g[i][5] > 0) { let F = 0; C.legami.forEach((l, q) => { if (l.muscolo && (l.i === i || l.j === i)) F += LEGGI.sigmaMuscolo * A * attSomma[q]; }); bocche.push({ F, b: C.b[i], r: punta(W.s, C.b[i], C.g[i][7]) }); }
  // la superficie della preda: a questa taglia quasi ogni elemento è in superficie; si prende il più debole di tutti
  let bDebole = 1; for (let i = 0; i < C.n; i++) bDebole = Math.min(bDebole, C.b[i]);
  // classe dell'andatura dalle misure (soglie di classificazione, non di fisica: dichiarate): nuoto se il baricentro sta più di
  // 3R sopra il fondo; salto se in volo più del 5% del tempo; rotolamento se l'angolo percorso supera metà di quello del
  // rotolamento senza slittamento (distanza/R); altrimenti strisciamento o camminata; fermo sotto 0,1 mm/s
  const Nf = Math.round(finestra / dt), dist = Math.hypot(sx, sy), v = dist / finestra;
  let vChemio, vChemioNullo; if (o.chemiotassi) { let dx = c0[0] - W.sorgente[0], dy = c0[1] - W.sorgente[1]; dx -= lx * Math.round(dx / lx); dy -= lx * Math.round(dy / lx); vChemio = (Math.hypot(dx, dy) - Math.hypot(dx + sx, dy + sy)) / finestra;
    // CONTROLLO NULLO: la stessa distanza in una direzione a caso dà in media una deriva NEGATIVA (|r₀ + d| ≥ r₀, convessità):
    // la si toglie, media esatta sulla direzione con 360 punti (quadratura dei trapezi, periodica: esponenziale nel numero di punti)
    let m = 0; for (let q = 0; q < 360; q++) { const a = (2 * Math.PI * q) / 360; m += Math.hypot(dx + dist * Math.cos(a), dy + dist * Math.sin(a)) / 360; }
    vChemioNullo = (Math.hypot(dx, dy) - m) / finestra; }
  const andatura = v < 1e-4 ? 'fermo' : quota > 3 * R ? 'nuoto' : volo / Nf > 0.05 ? (W.A.F.rho > 100 ? 'nuoto' : 'salto') : rot > 0.5 * (dist / R) ? 'rotolamento' : 'strisciamento';
  return { ...(o.chemiotassi ? { vChemio, vChemioNullo } : {}), E0, E1: energia(), andatura, volo: volo / Nf, quota, rot, morsi: bocche, bDebole, n: C.n, v: Math.hypot(sx, sy) / finestra, P: lav / finestra, R, osso: C.b.filter((b) => b > 0.5).length, bocche: C.g.filter((g) => g[5] > 0).length, b: C.b.slice(), corpo: C };
}

/**
 * Evoluzione a due scale. o: mondo (fluido, s, …) + { flussoArea (C-mol m⁻² s⁻¹ di cibo che arriva), qCibo, T (s, durata della
 * generazione), popolazione0, generazioni, assimilazione }. → storia delle statistiche per generazione.
 */
export function evolvi(o, { generazioni = 20, popolazione0 = 20, Tgen = 86400, assimilazione = 0.8, finestra = 10, cb = null, worker = 0 } = {}) {
  const it = generazioniDi(o, { generazioni, popolazione0, Tgen, assimilazione, cb });
  if (worker) return evolviInParallelo(o, it, finestra, worker); // → Promise della stessa storia (vedi sotto)
  // in serie, come sempre: le prestazioni una dopo l'altra, le callback subito dopo ciascuna
  let r = it.next();
  while (!r.done) r = it.next(r.value.map((g) => { const p = prestazione(o, g, { finestra }); if (p) o.alPrestazione?.(g, p); return p; }));
  return r.value;
}

// IL CORPO DELL'EVOLUZIONE, uno solo per i due modi: un generatore che a ogni generazione cede la popolazione e riceve le
// prestazioni nello stesso ordine; chi lo guida decide se calcolarle in serie o nei worker. Così i due modi non possono divergere.
function* generazioniDi(o, { generazioni, popolazione0, Tgen, assimilazione, cb }) {
  const u = serie(o.indirizzo, 'vita/evoluzione/due scale/fondatori'), um = serie(o.indirizzo, 'vita/evoluzione/due scale/mutazioni'); let k = 0, km = 0;
  let pop = Array.from({ length: popolazione0 }, () => Float64Array.from({ length: NG * niDi(o) }, () => gauss(u, k++)));
  const storia = [], Wm = mondo({ ...o, fondatori: 0 }), Tm = o.T ?? 298.15, sigma = o.sigma ?? 0.1;
  for (let gnr = 0; gnr < generazioni && pop.length; gnr++) {
    const pr = yield pop;
    const vivi = pr.map((p, i) => ({ p, g: pop[i] })).filter((x) => x.p && x.p.bocche > 0);
    const costoCorpo = (p) => p.b.reduce((s, b) => s + costo(Wm, b), 0), mant = (p) => (mantenimento(Tm) * p.b.reduce((s, b) => s + carb(Wm, b), 0)) / (478 * 3600);
    // incontri per unità di densità (m²/s) e cadute sull'impronta (C-mol/s)
    const tasso = (p) => 2 * p.R * p.v, caduta = (p) => o.flussoArea * Math.PI * p.R * p.R;
    // densità del cibo n (C-mol/m²): apporto = consumo + decadimento del detrito (k_dec, banda 0,1–1 /giorno, dichiarata:
    // Westrich e Berner 1984 da leggere). Lineare in n: n = (apporto − cadute)/(Σ tassi + k_dec·A). Se le sole cadute superano
    // l'apporto (impronte che coprono più dell'habitat), n = 0 e le cadute si scalano all'apporto.
    const A = o.areaHabitat ?? 1, kdec = o.kDecadimento ?? 1 / 86400, apporto = o.flussoArea * A;
    const cad = vivi.reduce((s, x) => s + caduta(x.p), 0), tas = vivi.reduce((s, x) => s + tasso(x.p), 0);
    // CHEMIOTASSI: accanto alla ricerca a caso (2R·v·n) l'incontro DIRETTO. Chi deriva verso il cibo con velocità v_c (misurata
    // nella finestra, solo se positiva) raggiunge il pezzo più vicino, a distanza media 1/(2√N) con N = n/q pezzi per m² (Clark e
    // Evans 1954), in 1/(2√N)/v_c: incassa 2·v_c·√(n·q) C-mol/s. L'apporto diventa a·n + b·√n + cadute: forma chiusa in √n.
    // (conta la sola deriva OLTRE IL CASO, v_c − v_c nullo: il pezzo geometrico non è chemiotassi)
    const dir = (p) => (o.chemiotassi ? 2 * Math.max(0, p.vChemio - p.vChemioNullo) * Math.sqrt(o.qCibo) : 0), bc = o.chemiotassi ? vivi.reduce((s, x) => s + dir(x.p), 0) : 0;
    const n = !o.chemiotassi ? Math.max(0, (apporto - cad) / (tas + kdec * A)) : apporto > cad ? ((2 * (apporto - cad)) / (bc + Math.sqrt(bc * bc + 4 * (tas + kdec * A) * (apporto - cad)))) ** 2 : 0;
    const scala = cad > apporto ? apporto / cad : 1;
    const consumo = !o.chemiotassi ? (m) => m * tas + cad * scala : (m) => m * tas + bc * Math.sqrt(m) + cad * scala;
    const diretto = (p) => (o.chemiotassi ? dir(p) * Math.sqrt(n) : 0);
    // PREDAZIONE (incontri per individuo nell'habitat A): i morde j se è veloce almeno quanto j e una sua bocca, con la forza
    // del morso, supera con la pressione di Hertz la resistenza dell'elemento più debole della superficie di j
    const pred = new Float64Array(vivi.length), perso = new Float64Array(vivi.length); let catture = 0;
    if (o.predazione !== false) vivi.forEach((P, i) => vivi.forEach((Q, j) => {
      if (i === j || P.p.v < Q.p.v) return;
      const Eq = rigidita(Q.p.bDebole), sq = resistenza(Q.p.bDebole), taglia = P.p.morsi.some((m) => resistenza(m.b) > sq && hertz(m.F, m.r, Wm.s, rigidita(m.b), Eq, nuDi(m.b), nuDi(Q.p.bDebole)) > sq); // il dente deve resistere più della preda
      if (!taglia) return;
      const r = (2 * (P.p.R + Q.p.R) * Math.max(P.p.v, 1e-12)) / A, c = carb(Wm, Q.p.bDebole) * r; pred[i] += TE * c; perso[j] += c; catture++;
    }));
    const figli = [];
    // CONTROLLO SENZA SELEZIONE (o.selezione === false; dossier 12, «Controlli nulli»): ogni individuo riceve la prole attesa
    // MEDIA della generazione invece della propria. Stesso numero atteso di figli, stesse mutazioni, stesse serie casuali; il
    // successo non dipende più dal corpo. Ciò che compare anche qui è deriva, non selezione.
    const lams = vivi.map((x, i) => {
      const guadagno = assimilazione * (n * tasso(x.p) + diretto(x.p) + caduta(x.p)) * scala - mant(x.p) - x.p.P / 478e3 + (pred[i] ?? 0) - (perso[i] ?? 0);
      const secco = (o.fluido === 'aria' && o.umidita !== undefined) ? disidratazione({ s: Wm.s, n: x.p.n, v: x.p.v, T: Tm, umidita: o.umidita }) : null;
      return (secco ? secco.tempo[1] < (o.asciutto ?? Tgen) : false) ? 0 : Math.max(0, guadagno * Tgen) / costoCorpo(x.p);
    });
    const lamMedio = lams.length ? lams.reduce((s, x) => s + x, 0) / lams.length : 0;
    vivi.forEach((x, i) => {
      const guadagno = assimilazione * (n * tasso(x.p) + diretto(x.p) + caduta(x.p)) * scala - mant(x.p) - x.p.P / 478e3 + (pred[i] ?? 0) - (perso[i] ?? 0);
      o.alBilancio?.({ gnr, i, cibo: assimilazione * (n * tasso(x.p) + diretto(x.p) + caduta(x.p)) * scala, mant: mant(x.p), moto: x.p.P / 478e3, pred: pred[i] ?? 0, perso: perso[i] ?? 0, guadagno, costo: costoCorpo(x.p), p: x.p });
      const secco = (o.fluido === 'aria' && o.umidita !== undefined) ? disidratazione({ s: Wm.s, n: x.p.n, v: x.p.v, T: Tm, umidita: o.umidita }) : null;
      x.disidratato = secco ? secco.tempo[1] < (o.asciutto ?? Tgen) : false;
      const lam = o.selezione === false ? lamMedio : x.disidratato ? 0 : Math.max(0, guadagno * Tgen) / costoCorpo(x.p), nf = Math.min(20, poisson(lam, o.indirizzo, `vita/evoluzione/due scale/figli/${gnr}/${i}`));
      for (let f = 0; f < nf; f++) { const g = x.g.slice(); for (let q = 0; q < g.length; q++) g[q] += sigma * gauss(um, km++); figli.push(g); }
      x.lam = lam;
    });
    const media = (f) => (vivi.length ? vivi.reduce((s, x) => s + f(x), 0) / vivi.length : 0);
    const bilancio = Math.abs((consumo(n) + kdec * A * n) / apporto - 1);
    const piu = vivi.reduce((a, x) => (x.p.v > (a?.p.v ?? -1) ? x : a), null), massaP = piu ? piu.p.corpo.m.reduce((u, m) => u + m, 0) : 0;
    const andature = {}; for (const x of vivi) andature[x.p.andatura] = (andature[x.p.andatura] ?? 0) + 1;
    const st = { ...(o.chemiotassi ? { vChemio: media((x) => x.p.vChemio), vChemioNullo: media((x) => x.p.vChemioNullo), vChemioOltre: media((x) => x.p.vChemio - x.p.vChemioNullo), vChemioMax: Math.max(0, ...vivi.map((x) => x.p.vChemio - x.p.vChemioNullo)) } : {}), disidratati: vivi.filter((x) => x.disidratato).length, andature, cotPiuVeloce: piu && piu.p.v > 0 ? piu.p.P / (massaP * (Wm.A.g || 9.81) * piu.p.v) : null, catture, denti: media((x) => (x.p.morsi.some((m) => m.b > 0.5 && m.r < 1e-4) ? 1 : 0)), corazza: media((x) => x.p.bDebole), bilancio, generazione: gnr, popolazione: pop.length, conBocca: vivi.length, n, elementi: media((x) => x.p.n), v: media((x) => x.p.v), vMax: Math.max(0, ...vivi.map((x) => x.p.v)), osso: media((x) => x.p.osso / x.p.n), bocche: media((x) => x.p.bocche / x.p.n), R: media((x) => x.p.R), lam: media((x) => x.lam) };
    storia.push(st); if (cb) cb(st);
    pop = figli.slice(0, 60); // tetto di calcolo (non una legge): la densità del cibo regola già la popolazione
  }
  return storia;
}

// ======================= WORKER PARALLELI (seguito 4 della CONSEGNA; dossier 12, «Worker paralleli») =======================
// prestazione(o, gen) è pura: costruisce un mondo suo, i numeri casuali vengono da serie(indirizzo, 'vita/…') e non dall'ordine
// di calcolo; lo stato di modulo è fatto solo di cache deterministiche (eventi.js, leggi.js) e delle bandiere DIAG di corpi.js,
// che si copiano nel worker a ogni lotto. Le funzioni di o non passano a un worker: alPrestazione e alNonVitale si chiamano nel
// thread principale, dopo, nell'ordine della popolazione e con gli stessi argomenti; dopoSviluppo agisce a metà del calcolo e
// quindi non si può spostare: con i worker è un errore. I moduli di node si caricano solo qui (il file resta usabile nel navigatore).
const senzaFunzioni = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v !== 'function'));
async function evolviInParallelo(o, it, finestra, worker) {
  if (o.dopoSviluppo) throw new Error('evolvi: dopoSviluppo agisce dentro prestazione() e non passa a un worker');
  const { Worker } = await import('node:worker_threads'), os = await import('node:os');
  const quanti = worker === true ? Math.max(1, (os.availableParallelism?.() ?? os.cpus().length) - 1) : worker;
  const pool = Array.from({ length: quanti }, () => new Worker(new URL('./prestazione.worker.js', import.meta.url)));
  const oW = senzaFunzioni(o);
  const lotto = (pop) => new Promise((ok, ko) => {
    const esiti = new Array(pop.length); let prossimo = 0, fatti = 0;
    if (!pop.length) return ok(esiti);
    const dai = (w) => { if (prossimo < pop.length) { const i = prossimo++; w.postMessage({ i, o: oW, gen: pop[i], finestra, diag: { ...DIAG } }); } };
    for (const w of pool) {
      w.removeAllListeners('message'); w.removeAllListeners('error');
      w.on('message', (m) => { if (m.errore) return ko(new Error(m.errore)); esiti[m.i] = m; if (++fatti === pop.length) ok(esiti); else dai(w); });
      w.on('error', ko); dai(w);
    }
  });
  try {
    let r = it.next();
    while (!r.done) {
      const pop = r.value, esiti = await lotto(pop);
      const pr = esiti.map((e, i) => { if (e.nonVitale) o.alNonVitale?.(pop[i], e.nonVitale); if (e.p) o.alPrestazione?.(pop[i], e.p); return e.p; });
      r = it.next(pr);
    }
    return r.value;
  } finally { await Promise.all(pool.map((w) => w.terminate())); }
}
