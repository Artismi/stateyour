// predazione.js — CHI MANGIA CHI, dalla sola geometria dei corpi (21, passo 3). Dossier: research_notes/Vita/21_perche.md.
//
// Nessun predatore è scritto e nessuna difesa è scritta. Un animale ne ingoia un altro se:
//  1. ha una cavità aperta sull'esterno (una gemma verso dentro che parte da una gemma esterna): la sua apertura è la bocca;
//  2. la preda passa dalla bocca: predazione limitata dall'apertura (Brooks e Dodson 1965; Hambright 1991 [R]);
//  3. la preda sta nella cavità: il suo volume non supera quello del lume.
// Che cosa ne può nascere, senza nominarlo: bocche e stomaci (aperture e lumi grandi), la taglia come rifugio, e gli aculei,
// perché un pezzo DURO che sporge non si piega e allarga la preda, mentre uno molle si piega lungo il corpo.
// INCONTRI: moto casuale in due dimensioni (habitat per area), nessun senso e nessuna fuga finché non ci sono nervi: tasso per
// preda = 2·(apertura)·√(v₁² + v₂²)/A, cioè conta solo chi finisce davanti alla bocca, non chi sfiora il corpo.
// Se la preda non passa intera, la bocca MORDE (vedi morso()): stacca un pezzo, si mangia solo quello, e la ferita espone gli
// strati interni, che al morso dopo non hanno più la protezione di ciò che è stato tolto.
// LIMITI DICHIARATI: un morso per incontro; niente tempo di digestione, guarigione, emorragia né fuga; l'arto perso non
// peggiora il moto finché ricresce; leva della mascella = 1;
// ogni bocca usa tutto il muscolo della gemma che la porta, e il lavoro del morso non è ancora addebitato.
import { LEGGI } from './corpi.js';
import { RHO_SVILUPPO, MATERIALI } from './sviluppo.js';

/** ROTTURA DEI TESSUTI. R: resistenza (Pa), la pressione che apre il taglio. G: tenacità (J/m²), il lavoro per unità di
 *  superficie tagliata. [Va] = letto in estratto di ricerca, [R] = ricordato, da verificare. */
export const ROTTURA = Object.freeze({
  molle: { R: 1e6, G: 17e3 }, // R come dossier 12 (banda 0,1–10 MPa); G derma di maiale 17 ± 4 kJ/m² (Comley e Fleck 2010) [Va]
  grasso: { R: 1e6, G: 4.1e3 }, // G adipe di maiale 4,1 kJ/m² (Comley e Fleck 2010) [Va]
  muscolo: { R: 1e6, G: 0.84e3 }, // G muscolo di maiale 0,84 ± 0,80 kJ/m² [Va]; valori contestati (Taylor et al. 2012)
  cartilagine: { R: 15e6, G: 1.07e3 }, // R 15–35 MPa, G 0,14–1,2 kJ/m² (rassegne) [Va]
  chitina: { R: 100e6, G: 5.56e3 }, // G cuticola di locusta 5,56 kJ/m² (Dirks e Taylor 2012) [Va]; R [R]
  osso: { R: 150e6, G: 1.5e3 }, // R Currey 2002 [R]; G = K²/E con K ≈ 5 MPa√m [R]
  cheratina: { R: 100e6, G: 12e3 }, // zoccolo, G 6–23 kJ/m² (Bertram e Gosline 1986) [R]; R [R]
  carbonato: { R: 100e6, G: 1.5e3 }, // madreperla [R]
});

/** Bocche: [{ gola (m, raggio minore dell'apertura), volume (m³, del lume) }]. Un lume dentro un altro lume non è una bocca. */
export function bocche(sv) {
  const duri = sv.gemme.filter((g) => g.verso > 0 && g.duro);
  return sv.gemme.filter((g) => g.verso < 0 && !g.interna).map((g) => {
    let V = 0; for (let i = 1; i < g.st.length; i++) { const A = g.st[i - 1], B = g.st[i], h = Math.hypot(A.c[0] - B.c[0], A.c[1] - B.c[1], A.c[2] - B.c[2]);
      V += (Math.PI * h / 6) * (2 * A.a * A.b + A.a * B.b + B.a * A.b + 2 * B.a * B.b); }
    // FORZA: il muscolo della gemma che porta la bocca, alla sezione dell'apertura (σ di corpi.js). CONTATTO: i DENTI sono i
    // pezzi duri la cui punta arriva nell'apertura (nessuno li chiama denti: basta che la punta sia lì); senza denti preme il
    // bordo, duro se la gemma ha il guscio (becco), altrimenti molle. Il bordo è la parete fra 0,9 e 1 volte il raggio.
    const gola = 0.9 * Math.min(g.st[0].a, g.st[0].b), c = g.st[0].c, P = sv.gemme.find((x) => x.id === g.padre);
    const sez = P ? P.st.reduce((b, s) => (Math.hypot(...[0, 1, 2].map((k) => s.c[k] - c[k])) < b.d ? { d: Math.hypot(...[0, 1, 2].map((k) => s.c[k] - c[k])), A: Math.PI * s.a * s.b } : b), { d: Infinity, A: 0 }).A : 0;
    const F = LEGGI.sigmaMuscolo * (P?.muscolo ?? 0) * sez;
    const denti = duri.filter((d) => Math.hypot(...[0, 1, 2].map((k) => d.st.at(-1).c[k] - c[k])) <= gola);
    const contatto = denti.length ? { A: denti.reduce((s, d) => s + Math.PI * d.st.at(-1).a * d.st.at(-1).b, 0), R: Math.min(...denti.map((d) => ROTTURA[d.duro.mat].R)) }
      : { A: Math.PI * g.st[0].a * g.st[0].b * 0.19, R: ROTTURA[P?.duro?.fuori ? P.duro.mat : 'molle'].R };
    return { F, denti: denti.length, pressione: Math.min(F / contatto.A, contatto.R), gola, volume: 0.81 * V }; // il lume è 0,9 del raggio (parete di 0,1·r, sviluppo.js)
  });
}

/** Raggio (m) che la preda oppone alla bocca, ingoiata lungo il suo asse principale: i pezzi duri contano dove sono, i molli
 *  si piegano e contano solo per il loro spessore. */
export function ingombro(sv) {
  const r = sv.gemme[0].st, o = r[0].c, f = r.at(-1).c, L = Math.hypot(f[0] - o[0], f[1] - o[1], f[2] - o[2]) || 1, d = [0, 1, 2].map((k) => (f[k] - o[k]) / L);
  let m = 0;
  for (const g of sv.gemme) { if (g.verso < 0 || g.interna) continue; const guscio = g.duro?.fuori ? 1 + 0.2 * g.duro.frac : 1;
    for (const s of g.st) { const p = [0, 1, 2].map((k) => s.c[k] - o[k]), t = p[0] * d[0] + p[1] * d[1] + p[2] * d[2], dist = Math.hypot(...[0, 1, 2].map((k) => p[k] - t * d[k]));
      m = Math.max(m, g.duro ? dist + Math.min(s.a, s.b) * guscio : Math.min(s.a, s.b)); } }
  return m;
}

/** Punti dove la preda può essere morsa: uno per segmento esterno, pesato sulla sua superficie. strati: da fuori a dentro
 *  [{ t (spessore, m), A (area in sezione, m²), R, G, rho }]. oltre: massa del corpo a valle del punto (cade se si recide). */
export function siti(sv) {
  const est = sv.gemme.filter((g) => g.verso > 0 && !g.interna), figli = new Map(est.map((g) => [g.id, []])), seg = new Map();
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  for (const g of est) { const L = [], A = []; for (let i = 1; i < g.st.length; i++) { L.push(dist(g.st[i].c, g.st[i - 1].c)); A.push((Math.PI * (g.st[i].a * g.st[i].b + g.st[i - 1].a * g.st[i - 1].b)) / 2); }
    const V = L.map((h, i) => h * A[i]), Vt = V.reduce((x, y) => x + y, 0); seg.set(g.id, { L, A, m: V.map((v) => (g.massa * v) / Vt) });
    if (figli.has(g.padre)) { const P = est.find((x) => x.id === g.padre); let b = 0, bd = Infinity; for (let i = 1; i < P.st.length; i++) { const d = dist(P.st[i].c.map((v, k) => (v + P.st[i - 1].c[k]) / 2), g.st[0].c); if (d < bd) { bd = d; b = i - 1; } } figli.get(g.padre).push({ id: g.id, i: b }); } }
  const tutto = (id) => seg.get(id).m.reduce((x, y) => x + y, 0) + figli.get(id).reduce((s, f) => s + tutto(f.id), 0);
  const out = []; let S = 0;
  for (const g of est) { const { L, A, m } = seg.get(g.id);
    for (let i = 0; i < L.length; i++) {
      const a = (g.st[i].a + g.st[i + 1].a) / 2, b = (g.st[i].b + g.st[i + 1].b) / 2, r = Math.min(a, b), q = Math.max(a, b) / r, rc = g.duro && !g.duro.fuori ? g.duro.frac * r : 0;
      const D = r * r - rc * rc, rm = Math.sqrt(rc * rc + g.muscolo * D), rg = Math.sqrt(rm * rm + g.grasso * (1 - g.muscolo) * D), strati = [];
      const str = (r1, r0, mat, rho) => { if (r1 > r0) strati.push({ t: r1 - r0, A: Math.PI * q * (r1 * r1 - r0 * r0), ...ROTTURA[mat], rho, mat }); };
      if (g.duro?.fuori) str(r * (1 + 0.2 * g.duro.frac), r, g.duro.mat, MATERIALI[g.duro.mat].rho);
      str(r, rg, 'molle', RHO_SVILUPPO.molle); str(rg, rm, 'grasso', RHO_SVILUPPO.grasso); str(rm, rc, 'muscolo', RHO_SVILUPPO.muscolo); if (rc > 0) str(rc, 0, g.duro.mat, MATERIALI[g.duro.mat].rho);
      const dopo = m.slice(i + 1).reduce((x, y) => x + y, 0) + figli.get(g.id).filter((f) => f.i >= i).reduce((s, f) => s + tutto(f.id), 0);
      const R0 = strati.reduce((s, x) => s + x.t, 0), peso = Math.PI * (a + b) * L[i]; S += peso;
      out.push({ peso, strati, r: R0, h: L[i], massa: m[i], dopo, radice: g.padre === null, ultimo: dopo === 0 });
    } }
  for (const s of out) s.p = s.peso / S; return { siti: out, S };
}

/**
 * IL MORSO, strato per strato. da: profondità già tolta da un morso precedente (la ferita espone ciò che sta sotto).
 *  · SI APRE uno strato se la pressione della bocca supera la sua resistenza (limitata da quella del dente: prima si rompe lui).
 *  · SI STACCA una semisfera di raggio ρ. La superficie di una semisfera fra le profondità z₁ e z₂ è 2πρ(z₂ − z₁) (Archimede),
 *    il lavoro della mascella è F·ρ, quindi il pezzo si stacca finché F ≥ 2π·∫G dz: conta la forza, non la taglia.
 *  · IL BOCCONE STA NELLA CAVITÀ: mai più grande del lume che lo riceve.
 *  · SI RECIDE un pezzo più sottile della bocca: F·2r ≥ (tagli)·Σ G·A. In bocca resta un tratto lungo quanto l'apertura; ciò che
 *    sta a valle cade, non è mangiato.
 * → { mangiato (kg), tessuti: { mat: kg }, ferita (m², area esposta), fondo (m, profondità raggiunta), caduto (kg), morte }
 */
export function morso(b, s, da = 0) {
  const zero = { mangiato: 0, tessuti: {}, ferita: 0, fondo: da, caduto: 0, morte: false }; if (!(b.F > 0)) return zero;
  const apre = (x) => b.pressione >= x.R;
  if (s.r <= b.gola && da === 0 && s.strati.every(apre)) {
    const lungo = Math.min(2 * b.gola, s.h, b.volume / s.strati.reduce((v, x) => v + x.A, 0)), tagli = s.ultimo && lungo === s.h ? 1 : 2;
    if (b.F * 2 * s.r >= tagli * s.strati.reduce((e, x) => e + x.G * x.A, 0)) { const q = lungo / s.h, M = s.strati.reduce((m, x) => m + x.A * x.rho, 0), mangiato = s.massa * q, tessuti = {};
      for (const x of s.strati) tessuti[x.mat] = (tessuti[x.mat] ?? 0) + (mangiato * x.A * x.rho) / M;
      return { mangiato, tessuti, ferita: Math.PI * s.r * s.r * 2, fondo: s.r, caduto: s.dopo + (s.massa * (1 - q)) / 2, morte: s.radice }; }
  }
  // ρ massimo: gli strati sotto la ferita, uno alla volta, finché la forza basta, la bocca arriva o un materiale resiste
  let z = 0, ener = 0, rho = 0; const fette = [], disp = b.F / (2 * Math.PI), max = Math.min(b.gola, s.r - da, Math.cbrt((3 * b.volume) / (2 * Math.PI)));
  for (const x of s.strati) { const z1 = z + x.t; if (z1 <= da) { z = z1; continue; } const t0 = Math.max(z, da), largo = z1 - t0; z = z1;
    if (!apre(x)) break; const t = Math.min(largo, (disp - ener) / x.G, max - rho); if (!(t > 0)) break;
    fette.push([rho, rho + t, x]); ener += t * x.G; rho += t; if (t < largo) break; }
  if (!(rho > 0)) return zero;
  const tessuti = {}; let m = 0; for (const [z0, z1, x] of fette) { const dm = Math.PI * (rho * rho * (z1 - z0) - (z1 ** 3 - z0 ** 3) / 3) * x.rho; tessuti[x.mat] = (tessuti[x.mat] ?? 0) + dm; m += dm; }
  const k = Math.min(1, s.massa / m); for (const q in tessuti) tessuti[q] *= k; // mai più di quanto c'è nel segmento
  return { mangiato: m * k, tessuti, ferita: Math.PI * rho * rho, fondo: da + rho, caduto: 0, morte: false };
}

/** Incontri fra i tipi di una popolazione. P: [{ v, bocche, ingombro, volume, massa, siti: siti(sv) }]. Per ogni coppia (i, j) e
 *  bocca: area spazzata al secondo e l'esito medio sui punti della preda, su pelle intatta e su ferita. */
export function incontri(P) {
  const E = []; P.forEach((a, i) => P.forEach((b, j) => { const u = Math.hypot(a.v, b.v); if (!(u > 0)) return; for (const m of a.bocche) {
    const k = 2 * m.gola * u; if (!(k > 0)) continue;
    if (b.ingombro < m.gola && b.volume <= m.volume) { E.push({ i, j, k, intero: true }); continue; }
    const e = { i, j, k, intero: false, S: b.siti.S, x: [0, 0], cade: [0, 0], muore: [0, 0], resta: [0, 0], ferita: 0 };
    for (const s of b.siti.siti) { const m0 = morso(m, s, 0), m1 = m0.mangiato > 0 && !m0.morte && m0.fondo < s.r ? morso(m, s, m0.fondo) : m0;
      [m0, m1].forEach((q, f) => { e.x[f] += s.p * q.mangiato; if (q.morte) { e.muore[f] += s.p; e.resta[f] += s.p * (b.massa - q.mangiato); } else e.cade[f] += s.p * q.caduto; }); e.ferita += s.p * m0.ferita; }
    if (e.x[0] > 0) E.push(e);
  } })); return E;
}

/** W animali veri per tipo nell'area A (m²), masse M (kg). Frazione di pelle già ferita, media sulla generazione senza
 *  guarigione: 1 − (1 − e^−x)/x, x = morsi·ferita/superficie. → al secondo e per animale (kg/s): mangiato, perso (da vivo),
 *  rischio di morte (1/s), caduto (torna cibo). Σ mangiato + Σ caduto = Σ perso + Σ rischio·M. */
export function bilancioPrede(E, M, W, A, Tgen) {
  const n = M.length, z = () => new Float64Array(n), preso = z(), perso = z(), rischio = z(), caduto = z(), x = z(), morsi = z(), d = W / A;
  for (const e of E) if (!e.intero) x[e.j] += (d * e.k * e.ferita * Tgen) / e.S;
  for (const e of E) { const r = d * e.k; if (e.intero) { preso[e.i] += r * M[e.j]; rischio[e.j] += r; continue; }
    const q = x[e.j], fe = q > 1e-9 ? 1 + Math.expm1(-q) / q : q / 2, mix = (v) => r * ((1 - fe) * v[0] + fe * v[1]);
    const mang = mix(e.x), mu = mix(e.muore), re = mix(e.resta), ca = mix(e.cade), daMorti = mu * M[e.j] - re; // parte mangiata dei morsi mortali
    preso[e.i] += mang; morsi[e.j] += r; rischio[e.j] += mu; caduto[e.j] += ca + re; perso[e.j] += mang - daMorti + ca; }
  return { preso, perso, rischio, caduto, morsi, feriti: x };
}
