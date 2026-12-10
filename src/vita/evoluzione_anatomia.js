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
import { sviluppa, primitiveSviluppo, MATERIALI } from './sviluppo.js';
import { bocche, ingombro, siti, incontri, bilancioPrede } from './predazione.js';
import { viviSviluppo, NGEN_MOTO_SV } from './moto_sviluppo.js';
import { LEGGI } from './corpi.js';
import { D_O2 } from './profili.js';
import { salto, DELTA, DELTA_PELLE } from './scambio.js';
import { RESA_ANAEROBICA } from './forme.js';

/** Superficie della pelle (m²): fianchi dei tubi d'involucro, perimetro dell'ellisse ≈ π(a+b) (esatto per il cerchio; per
 *  aspetti ≤ 3 l'errore è < 2%), le giunzioni fra tronco e arti contate due volte (sovrastima dichiarata). */
export function superficiePelle(an) {
  let S = 0; for (const T of an.tubi) if (T.involucro) for (let i = 1; i < T.st.length; i++) { const a = T.st[i - 1], b = T.st[i];
    S += (Math.PI * (a.a + a.b + b.a + b.b) / 2) * Math.hypot(a.c[0] - b.c[0], a.c[1] - b.c[1], a.c[2] - b.c[2]); }
  return S;
}

/** OSSIGENO (20d, o.ossigeno): l'O₂ entra per diffusione (Fick) dalla pelle (barriera DELTA_PELLE[0], misurata, estremo
 *  favorevole) e da un organo di scambio la cui superficie è un GENE (l'ultimo, dopo quelli del moto): A_org = A_pelle·e^g.
 *  Nessun organo è scritto: la selezione decide se conviene. Costo dell'organo: il tessuto della sola barriera, A_org·δ
 *  (limite basso, dichiarato; la ventilazione non è contata). Il deficit di O₂ si paga in fermentazione, ×RESA_ANAEROBICA in
 *  carbonio (come forme.js). Circolazione ideale: l'O₂ preso arriva a tutti i tessuti (aperto: i vasi sono il passo dopo).
 *  Ap = superficie della pelle (m²), g = gene, delta = barriera dell'organo (banda DELTA di scambio.js). */
/** Sezioni del corpo per la diffusione interna: per ogni tratto d'involucro [raggio medio √(ab), volume] (cilindri). */
/** Per il corpo di sviluppo.js: superficie esterna (gemme verso fuori), superficie dei lumi (gemme verso dentro, parete a
 *  0,9 del raggio: aperti sul mezzo, sono superficie di scambio, cioè branchie, polmoni e intestini quando servono), sezioni. */
export function superficiSviluppo(sv) {
  let pelle = 0, lumi = 0; const sez = [];
  for (const g of sv.gemme) for (let i = 1; i < g.st.length; i++) { const a = g.st[i - 1], b = g.st[i], h = Math.hypot(a.c[0] - b.c[0], a.c[1] - b.c[1], a.c[2] - b.c[2]);
    const S = (Math.PI * (a.a + a.b + b.a + b.b) / 2) * h;
    if (g.verso < 0) { lumi += 0.9 * S; continue; }
    if (g.interna) { lumi += S; continue; } // piega dentro un lume (villo, lamella): superficie di scambio, non pelle
    pelle += S; const ra = Math.sqrt(a.a * a.b), rb = Math.sqrt(b.a * b.b); sez.push([(ra + rb) / 2, (Math.PI * h * (ra * ra + ra * rb + rb * rb)) / 3]); }
  return { pelle, lumi, sez };
}

export function sezioni(an) {
  const out = []; for (const T of an.tubi) if (T.involucro) for (let i = 1; i < T.st.length; i++) { const a = T.st[i - 1], b = T.st[i];
    const h = Math.hypot(a.c[0] - b.c[0], a.c[1] - b.c[1], a.c[2] - b.c[2]), ra = Math.sqrt(a.a * a.b), rb = Math.sqrt(b.a * b.b);
    out.push([(ra + rb) / 2, (Math.PI * h * (ra * ra + ra * rb + rb * rb)) / 3]); }
  return out;
}

/** CUORE ANOSSICO (Krogh, forma chiusa): cilindro di raggio b che consuma R0 (mol m⁻³ s⁻¹) con O₂ Cs al bordo. Senza core
 *  C(r) = Cs − R0(b²−r²)/4D, nullo al centro se b² = rd² = 4DCs/R0. Oltre, il core anossico di raggio a soddisfa
 *  rd² = b² − a² + 2a²·ln(a/b) (flusso nullo in a). → frazione di volume anossica a²/b², pesata sui volumi. */
export function frazioneAnossica(sez, rd) {
  let Va = 0, V = 0;
  for (const [b, v] of sez) { V += v; if (b <= rd) continue; let lo = 0, hi = b;
    for (let k = 0; k < 60; k++) { const a = (lo + hi) / 2, f = b * b - a * a + (a > 0 ? 2 * a * a * Math.log(a / b) : 0); if (f > rd * rd) lo = a; else hi = a; }
    Va += v * ((lo + hi) / 2 / b) ** 2; }
  return V > 0 ? Va / V : 0;
}

/** CIRCOLAZIONE (20e, o.circolazione): un gene c ∈ (0,1) (logistica) è la frazione del core anossico irrorata. Il liquido
 *  porta O₂ sciolto (nessun pigmento: emergerà): portata Q = J_core/Cs. Costo: vaso unico di Murray lungo L, potenza di
 *  pompa 8μLQ²/(πr⁴) + mantenimento del liquido b·πr²L, all'ottimo r⁶ = 16μQ²/(π²b) e P = (3/2)·bπr²L (un vaso solo: limite
 *  basso, dichiarato). b = mantenimento di un tessuto (il liquido è tessuto: P8), μ dell'acqua. → W */
export function costoCircolazione(Q, L, b, mu = 8.9e-4) {
  if (!(Q > 0)) return 0; const r2 = Math.cbrt((16 * mu * Q * Q) / (Math.PI * Math.PI * b)); return 1.5 * b * Math.PI * r2 * L;
}

export function ossigeno(Ap, g, delta, pO2 = 0.21, T = 298.15) {
  const Ao = Ap * Math.exp(g), Cs = salto(pO2, T);
  return { Ao, Jmax: D_O2 * Cs * (Ap / DELTA_PELLE[0] + Ao / delta), massaOrgano: Ao * delta * LEGGI.rhoMolle };
}

/** IMPRONTA: area vera della proiezione orizzontale (xy, z verticale) del corpo, rasterizzando i tubi dell'anatomia (capsule
 *  coniche). Prima la cattura usava il disco πR² con R = punto più lontano dal baricentro: un corpo minuscolo con due fruste
 *  lunghe e sottili raccoglieva il cibo di tutto il disco (sfruttamento trovato dalla selezione, generazione 11, dossier 20c).
 *  Cella = metà del raggio più sottile, al più 400×400 celle (tetto di calcolo dichiarato). → m² */
export function impronta(an) { return improntaDa(primitive(an)); }
/** Impronta da primitive [ax, ay, az, ra, bx, by, bz, rb, …] (stessa rasterizzazione). */
export function improntaDa(P) { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, rmin = Infinity;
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
export function prestazioneAnatomica(gen, { finestra = 1, dt = 5e-5, corpo = 'anatomia' } = {}) {
  if (corpo === 'sviluppo') return prestazioneSviluppo(gen, { finestra, dt });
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
  const Ri = Math.sqrt(impronta(an) / Math.PI), pelle = superficiePelle(an), sez = sezioni(an);
  return { v: r.v, P, R, Ri, pelle, sez, massa: an.massa, N: an.N, arti: an.arti.length, osso: an.perTessuto.osso / an.massa, muscolo: an.perTessuto.muscolo / an.massa, L: an.L, f: r.f };
}

/** Finestra fisica di un corpo di sviluppo.js (21). Stesse guardie di prestazioneAnatomica. */
export function prestazioneSviluppo(gen, { finestra = 1, dt = 5e-5 } = {}) {
  const sv = sviluppa(gen), r = viviSviluppo(gen, sv, { dt, cicli: 2 }); finestra = r.T; // battiti interi, non secondi fissi
  if (!r.finito || !Number.isFinite(r.v)) return null;
  const F = r.frames.at(-1), n = r.n; let cx = 0, cy = 0; for (let i = 0; i < n; i++) { cx += F[3 * i] / n; cy += F[3 * i + 1] / n; }
  let R = 0; for (let i = 0; i < n; i++) R = Math.max(R, Math.hypot(F[3 * i] - cx, F[3 * i + 1] - cy));
  let vmaxEl = 0; for (let f = 1; f < r.frames.length; f++) for (let i = 0; i < n; i++) vmaxEl = Math.max(vmaxEl, Math.hypot(r.frames[f][3 * i] - r.frames[f - 1][3 * i], r.frames[f][3 * i + 1] - r.frames[f - 1][3 * i + 1], r.frames[f][3 * i + 2] - r.frames[f - 1][3 * i + 2]) / r.dtFrame);
  const P = r.lavoro / finestra; if (vmaxEl > 10 || (P * LEGGI.rendimentoMuscolo) / sv.massa > 500) return null;
  const Ri = Math.sqrt(improntaDa(primitiveSviluppo(sv).filter((p) => p[8] !== 3)) / Math.PI), S = superficiSviluppo(sv), ps = sv.perStrato;
  const duro = Object.keys(MATERIALI).reduce((s, k) => s + ps[k], 0), L = Math.hypot(...[0, 1, 2].map((k) => sv.gemme[0].st.at(-1).c[k] - sv.gemme[0].st[0].c[k]));
  return { v: r.v, P, R, Ri, pelle: S.pelle, lumi: S.lumi, sez: S.sez, massa: sv.massa, N: sv.gemme.length, arti: sv.gemme.filter((g) => g.verso > 0 && !g.interna).length - 1, dentro: sv.gemme.filter((g) => g.verso < 0).length,
    osso: duro / sv.massa, muscolo: ps.muscolo / sv.massa, L, f: r.f, segmenti: r.segmenti, bocche: bocche(sv), ingombro: ingombro(sv), volume: sv.volume, siti: siti(sv) };
}

/** Evoluzione. o: { indirizzo, flussoArea, areaHabitat?, kDecadimento?, T?, sigma?, selezione? }. → storia per generazione. */
export async function evolviAnatomia(o, { generazioni = 10, popolazione0 = 12, Tgen = 86400, assimilazione = 0.8, finestra = 1, worker = 0, cb = null, popMax = 64 } = {}) {
  const u = serie(o.indirizzo, 'vita/anatomia/evoluzione/fondatori'), um = serie(o.indirizzo, 'vita/anatomia/evoluzione/mutazioni');
  const SV = o.corpo === 'sviluppo', NB = SV ? NGEN_MOTO_SV : NGEN_MOTO; // con sviluppo.js l'organo di scambio non è un gene: sono i lumi
  const ng = NB + (o.ossigeno && !SV ? 1 : 0) + (o.circolazione ? 1 : 0), iOrg = NB, iCirc = NB + (o.ossigeno && !SV ? 1 : 0);
  let k = 0, km = 0, pop = Array.from({ length: popolazione0 }, () => { const h = new Float64Array(ng); h.set(Float64Array.from({ length: NB }, () => gauss(u, k++))); return h; });
  if (o.ossigeno && !SV) { const uo = serie(o.indirizzo, 'vita/anatomia/evoluzione/organo'); pop.forEach((g, i) => { g[iOrg] = gauss(uo, i); }); }
  if (o.circolazione) { const uc = serie(o.indirizzo, 'vita/anatomia/evoluzione/circolazione'); pop.forEach((g, i) => { g[iCirc] = gauss(uc, i); }); }
  let areaEq = null; const sigma = o.sigma ?? 0.1, Tm = o.T ?? 298.15, storia = [], valuta = await valutatore(worker, finestra, SV ? 'sviluppo' : 'anatomia');
  try {
    for (let gnr = 0; gnr < generazioni && pop.length; gnr++) {
      const pr = await valuta(pop), vivi_ = pr.map((p, i) => ({ p, g: pop[i] })).filter((x) => x.p);
      if (o.ossigeno && !SV) for (const x of vivi_) { const ox = ossigeno(x.p.pelle, x.g[iOrg], o.deltaOrgano ?? DELTA[0], 0.21, Tm); x.p = { ...x.p, ...ox, massaTot: x.p.massa + ox.massaOrgano }; }
      // con sviluppo.js lo scambio è pelle + lumi, con la stessa barriera misurata della pelle (la parete è già nella massa)
      if (o.ossigeno && SV) for (const x of vivi_) x.p = { ...x.p, Ao: x.p.lumi, Jmax: (D_O2 * salto(0.21, Tm) * (x.p.pelle + x.p.lumi)) / DELTA_PELLE[0] };
      const C = (p) => carbonio(p.massaTot ?? p.massa), costoCorpo = (p) => C(p) * (1 + D_COSTR / 478), mant0 = (p) => (mantenimento(Tm) * C(p)) / (478 * 3600);
      // con l'ossigeno: il deficit (domanda di mantenimento e moto oltre ciò che entra) costa ×RESA_ANAEROBICA in carbonio
      // con la diffusione interna (o.circolazione): il core oltre rd è anossico salvo la frazione c irrorata, che costa la
      // pompa di Murray; R0 = domanda per volume di tessuto (mantenimento + moto), rd² = 4·D·Cs/R0
      const Cs = salto(0.21, Tm), bLiq = (mantenimento(Tm) * 1e3 * LEGGI.rhoMolle * FRAZ_C) / 12.011e-3 / 3600;
      const interno = (p, g) => { if (!o.circolazione) return { fa: 0, c: 0, Pc: 0 }; const J = mant0(p) + p.P / 478e3, V = p.massa / 1060, R0 = J / V,
        fa = frazioneAnossica(p.sez, Math.sqrt((4 * D_O2 * Cs) / R0)), c = 1 / (1 + Math.exp(-g[iCirc])); return { fa, c, Pc: costoCircolazione((c * fa * J) / Cs, p.L, bLiq) }; };
      if (o.circolazione) for (const x of vivi_) x.p = { ...x.p, ...interno(x.p, x.g) };
      const deficit = (p) => { if (!o.ossigeno) return 0; const J = mant0(p) + p.P / 478e3 + (p.Pc ?? 0) / 478e3, Jan = J * (p.fa ?? 0) * (1 - (p.c ?? 0));
        return Jan + Math.max(0, J - Jan - p.Jmax); };
      const mant = (p) => mant0(p) + (p.Pc ?? 0) / 478e3 + (RESA_ANAEROBICA - 1) * deficit(p);
      const Rc = (p) => (o.impronta === false ? p.R : p.Ri), tasso = (p) => 2 * Rc(p) * p.v, caduta = (p) => o.flussoArea * Math.PI * Rc(p) ** 2;
      // HABITAT ALLA CAPACITÀ PORTANTE (o.areaHabitat === 'equilibrio'): alla generazione 0 l'area si fissa perché l'apporto di
      // cibo eguagli il consumo dei fondatori (mantenimento + moto): A = Σ(mant + P/478 kJ)/flussoArea. Poi resta fissa e decide
      // la dipendenza dalla densità. (Un'area fissa di 1 m², tarata sui corpi da mg di P11, non regge corpi da grammi.)
      if (o.areaHabitat === 'equilibrio' && areaEq === null) areaEq = vivi_.reduce((s, x) => s + mant(x.p) + x.p.P / 478e3, 0) / o.flussoArea;
      const A = areaEq ?? o.areaHabitat ?? 1, kdec = o.kDecadimento ?? 1 / 86400, apporto = o.flussoArea * A;
      const cad = vivi_.reduce((s, x) => s + caduta(x.p), 0), tas = vivi_.reduce((s, x) => s + tasso(x.p), 0);
      // W = animali veri per ogni animale simulato (super-individui, Scheffer et al. 1995): il cibo lo mangiano tutti, non solo
      // i 24 che il calcolo regge
      // i resti delle prede (ciò che il morso recide e nessuno ingoia) cadono e tornano cibo per tutti
      const cibo = (W, b = null) => { const ap = apporto + (b ? W * carbonio(b.caduto.reduce((s, q) => s + q, 0)) : 0); return { n: Math.max(0, (ap - W * cad) / (W * tas + kdec * A)), scala: W * cad > ap ? ap / (W * cad) : 1 }; };
      const guadW = (p, c) => assimilazione * (c.n * tasso(p) + caduta(p)) * c.scala - mant(p) - p.P / 478e3;
      // PREDAZIONE (o.predazione, predazione.js): il carbonio delle prede si assimila come il cibo; chi è mangiato prima di fine
      // generazione non lascia figli: λ × exp(−rischio·Tgen)
      const K = o.predazione ? incontri(vivi_.map((x) => x.p)) : null, Mp = vivi_.map((x) => x.p.massa), cT = carbonio(1);
      const lamW = (W) => { const b = K ? bilancioPrede(K, Mp, W, A, Tgen) : null, c = cibo(W, b); return vivi_.map((x, i) => (Math.max(0, (guadW(x.p, c) + (b ? cT * (assimilazione * b.preso[i] - b.perso[i] * (1 + D_COSTR / 478)) : 0)) * Tgen) / costoCorpo(x.p)) * (b ? Math.exp(-b.rischio[i] * Tgen) : 1)); };
      const med = (v) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0);
      // ECOLOGIA ALL'EQUILIBRIO (o.equilibrio, dossier 21): la popolazione cresce finché il cibo che resta dà in media un figlio a
      // testa (λ medio = 1, la regola R* di Tilman 1982): W dalla bisezione, λ medio cala con W. Chi rende più della media
      // cresce. Se nemmeno un mondo vuoto dà λ medio ≥ 1 la popolazione si estingue davvero. Senza opzione: W = 1, come prima.
      let W = 1; if (o.equilibrio && vivi_.length) { let a = -12, b = 12; if (med(lamW(10 ** a)) > 1) { for (let q = 0; q < 80; q++) { const m = (a + b) / 2; if (med(lamW(10 ** m)) > 1) a = m; else b = m; } W = 10 ** ((a + b) / 2); } else W = 10 ** a; }
      const bp = K ? bilancioPrede(K, Mp, W, A, Tgen) : null, { n, scala } = cibo(W, bp), lams = lamW(W), lamMedio = med(lams);
      let figli = [];
      vivi_.forEach((x, i) => {
        const lam = o.selezione === false ? lamMedio : lams[i], nf = o.equilibrio ? poisson((lam * popMax) / vivi_.length, o.indirizzo, `vita/anatomia/evoluzione/figli/${gnr}/${i}`) : Math.min(20, poisson(lam, o.indirizzo, `vita/anatomia/evoluzione/figli/${gnr}/${i}`)); // (il tetto di 20 figli delle prime corse spegneva la selezione: λ medio 30–470)
        x.lam = lam; for (let f = 0; f < nf; f++) { const g = x.g.slice(); for (let q = 0; q < g.length; q++) g[q] += sigma * gauss(um, km++); figli.push(g); }
      });
      // TETTO DI CALCOLO (non di biologia, dichiarato): oltre popMax si tiene un campione uniforme dalla serie, che non guarda il corpo
      if (figli.length > popMax) { const us = serie(o.indirizzo, `vita/anatomia/evoluzione/campione/${gnr}`); figli = figli.map((g, i) => ({ g, k: us(i) })).sort((a, b) => a.k - b.k).slice(0, popMax).map((x) => x.g); }
      const media = (f) => (vivi_.length ? vivi_.reduce((s, x) => s + f(x), 0) / vivi_.length : 0);
      vivi_.forEach((x, i) => { x.lam = lams[i]; }); // il migliore si sceglie sul λ vero anche nella deriva
      const migliore = vivi_.reduce((a, x) => (x.lam > (a?.lam ?? -1) ? x : a), null);
            const riga = { W, lams, conBocca: media((x) => (x.p.bocche?.length ? 1 : 0)), predatori: K ? new Set(K.map((e) => e.i)).size : 0, mordono: K ? new Set(K.filter((e) => !e.intero).map((e) => e.i)).size : 0, denti: media((x) => (x.p.bocche ? Math.max(0, ...x.p.bocche.map((m) => m.denti)) : 0)),
        uccisi: bp ? med([...bp.rischio].map((r) => 1 - Math.exp(-r * Tgen))) : 0, pelleFerita: bp ? med([...bp.feriti].map((q) => 1 - Math.exp(-q))) : 0, perMorsi: bp ? med(Mp.map((m, i) => (bp.perso[i] * Tgen) / m)) : 0, dietaPrede: bp ? med(vivi_.map((x, i) => { const a = cT * bp.preso[i], q = a + (n * tasso(x.p) + caduta(x.p)) * scala; return q > 0 ? a / q : 0; })) : 0,
        guscio: media((x) => (x.p.siti ? x.p.siti.siti.reduce((s, q) => s + (q.strati[0].R > 1e7 ? q.p : 0), 0) : 0)), duroEsposto: media((x) => (x.p.ingombro ?? 0) / Math.cbrt(x.p.massa)), generazione: gnr, generazione: gnr, popolazione: pop.length, vitali: vivi_.length, figli: figli.length, v: media((x) => x.p.v), vMax: Math.max(0, ...vivi_.map((x) => x.p.v)),
        massa: media((x) => x.p.massa), segmenti: media((x) => x.p.N), arti: media((x) => x.p.arti), osso: media((x) => x.p.osso), muscolo: media((x) => x.p.muscolo), lam: media((x) => x.lam), n, cibo: media((x) => assimilazione * (n * tasso(x.p) + caduta(x.p)) * scala), mant: media((x) => mant(x.p)), moto: media((x) => x.p.P / 478e3), organo: media((x) => (x.p.Ao ?? 0) / (x.p.pelle || 1)), dentro: media((x) => x.p.dentro ?? 0), core: media((x) => x.p.fa ?? 0), irrorato: media((x) => x.p.c ?? 0), anossia: media((x) => { const d = deficit(x.p); return d ? d / (mant0(x.p) + x.p.P / 478e3) : 0; }), positivi: lams.filter((l) => l > 0).length, area: A,
        migliore: migliore ? { gen: Array.from(migliore.g), p: migliore.p, lam: migliore.lam } : null };
      storia.push(riga); cb?.(riga);
      pop = figli;
    }
  } finally { await valuta.chiudi?.(); }
  return storia;
}

/** Valuta una popolazione in serie o con un pool di worker (prestazione_anatomia.worker.js). */
async function valutatore(worker, finestra, corpo = 'anatomia') {
  if (!worker) { const f = async (pop) => pop.map((g) => prestazioneAnatomica(g, { finestra, corpo })); return f; }
  const { Worker } = await import('node:worker_threads'), os = await import('node:os');
  const quanti = worker === true ? Math.max(1, (os.availableParallelism?.() ?? os.cpus().length) - 1) : worker;
  const pool = Array.from({ length: quanti }, () => new Worker(new URL('./prestazione_anatomia.worker.js', import.meta.url)));
  const f = (pop) => new Promise((ok, ko) => {
    const esiti = new Array(pop.length); let prossimo = 0, fatti = 0; if (!pop.length) return ok(esiti);
    const dai = (w) => { if (prossimo < pop.length) { const i = prossimo++; w.postMessage({ i, gen: pop[i], finestra, corpo }); } };
    for (const w of pool) { w.removeAllListeners('message'); w.removeAllListeners('error');
      w.on('message', (m) => { if (m.errore) return ko(new Error(m.errore)); esiti[m.i] = m.p; if (++fatti === pop.length) ok(esiti); else dai(w); }); w.on('error', ko); dai(w); }
  });
  f.chiudi = () => Promise.all(pool.map((w) => w.terminate()));
  return f;
}
