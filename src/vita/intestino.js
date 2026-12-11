// intestino.js — PERCHÉ UNA BOCCA, PERCHÉ UN ANO, E PERCHÉ LÌ. Dossier: 21_perche.md, passo 5.
//
// C'è una cavità che entra dalla pelle in un punto e può sboccare in un altro. Nessuno dei due punti è «davanti» o «dietro»: li sceglie la rete del corpo.
// Anche la seconda apertura è continua: con raggio nullo la cavità è un sacco cieco (medusa, planaria), poi un poro, poi un tubo passante.
// Che cosa decide:
//  1. CATTURA: in una bocca entra l'acqua che le viene incontro (nuoto) e ciò che cade; se il corpo la copre, niente.
//  2. DIGESTIONE: reattore chimico (Penry e Jumars 1987 [Va]). Il tubo passante mangia e digerisce insieme; il sacco deve fare prima una cosa e poi l'altra.
//  3. SCARTI: ciò che esce si sparge nell'acqua (avvezione e diffusione) e in parte rientra dalla bocca: conta dove sta l'uscita rispetto alla corrente.
//  4. SPAZIO E SPESA: il tubo deve stare nel corpo, dalla bocca all'uscita, e la sua parete consuma.
// LIMITI DICHIARATI: un tubo solo, raggio unico; enzimi gratis; niente stomaco acido, peristalsi gratis; la direzione di nuoto viene dal corpo già evoluto.
import { coperto } from './occhio.js';
const { PI, exp, min, max, hypot, sqrt, log } = Math;
export const DIGESTIONE = Object.freeze({
  kIdrolisi: log(5) / (sqrt(1.2 * 6.3) * 3600), // 1/s: l'80% assimilato (valore già in uso nel simulatore) nel passaggio medio misurato in larve di rombo, 1,2–6,3 h [Va]
  P0: 1e-6, // m/s, permeabilità dell'epitelio liscio ai nutrienti [R]; le pieghe F la moltiplicano
  parete: 1e-4, // m, spessore di epitelio e muscolo della parete [R]
  vCaduta: 1e-3, // m/s, velocità di caduta del detrito [R]
  riempie: 0.5, // quota del volume del corpo che i visceri possono occupare — scelta del modello
  mescola: 0.1, // diffusività della scia in unità v·R (scia turbolenta, ordine di grandezza [R])
  Dmin: 1e-6, // m²/s, rimescolamento dell'acqua quieta: sopra la diffusione molecolare (1e-9), ordine di grandezza [R]. Senza, anche chi sta fermo avrebbe una scia
});
/** Quota degli scarti che rientra: sorgente continua in una corrente U lungo −avanti (soluzione esatta di avvezione e diffusione). q: portata in bocca (m³/s); d: bocca − uscita (m). */
export function rientra(q, d, avanti, U, D, rMin) {
  const r = max(rMin, hypot(...d)), x = -(d[0] * avanti[0] + d[1] * avanti[1] + d[2] * avanti[2]); // x > 0: la bocca sta a valle dell'uscita
  return min(1, (q / (4 * PI * D * r)) * exp((-U * (r - x)) / (2 * D)));
}
/** Quota digerita e assorbita in un tempo t (s): idrolisi e assorbimento in serie. */
export const assorbe = (t, r, F) => 1 - exp(-t / (1 / DIGESTIONE.kIdrolisi + r / (2 * DIGESTIONE.P0 * F)));
/**
 * Resa di un tubo digerente. b: { A: sezione di cattura (m²·m/s = m³/s filtrati), rm, ru: raggi di bocca e uscita, r, L, F, d: bocca − uscita }, c: { avanti, v, R }, n: carbonio nell'acqua (mol/m³), Cf: carbonio nel cibo (mol/m³).
 * → { preso, assorbito (mol C/s), phi, apertura, tau }
 */
export function rendeTubo(b, c, n, Cf, presa = n * b.A) { // presa: carbonio che entra in bocca (mol/s); senza occhi è l'acqua filtrata
  const V = PI * b.r ** 2 * b.L, gm = b.rm ** 4, gu = b.ru ** 4, e = gu / (gm + gu); // gli scarti escono dalla via più larga (Poiseuille: portata ∝ r⁴)
  const D = max(DIGESTIONE.Dmin, DIGESTIONE.mescola * c.v * c.R), phi = (1 - e) * rientra(b.A, [0, 0, 0], c.avanti, 0, D, b.rm) + e * rientra(b.A, b.d, c.avanti, c.v, D, b.rm);
  const Q = presa / Cf, tf = V / max(Q, 1e-30); // tempo per riempirsi
  // il pasto resta td: conviene il td che rende di più al secondo
  let best = 0, tau = 0, preso = 0; for (let i = 0; i < 40; i++) { const td = 60 * 1.25 ** i * 2, T = max(tf, td) + (1 - e) * min(tf, td), a = (V * Cf * assorbe(td, b.r, b.F)) / T; if (a > best) { best = a; tau = td; preso = (V * Cf) / T; } }
  return { preso, assorbito: best * (1 - phi), phi, apertura: e, tau };
}
/** Il cibo più scarso con cui il corpo pareggia (mol C/m³): chi ne ha bisogno di meno vince (R* di Tilman). */
export function pareggio(b, c, spesa, Cf, presa = (n) => n * b.A) { let lo = 1e-9, hi = 1e6; if (rendeTubo(b, c, hi, Cf, presa(hi)).assorbito < spesa) return Infinity; for (let i = 0; i < 36; i++) { const m = sqrt(lo * hi); if (rendeTubo(b, c, m, Cf, presa(m)).assorbito > spesa) hi = m; else lo = m; } return hi; }

// ---- DAL GENOMA: 12 pesi per il posto della bocca, 12 per quello dell'uscita, 5 di forma
export const NGEN_TUBO = 29;
const sig = (x) => 1 / (1 + exp(-x));
/** Strada dentro il corpo fra due siti: lungo gli assi delle gemme, fino all'antenato comune. → { L, V: volume attraversato, r: raggio più stretto } */
export function strada(sv, a, b) {
  const per = new Map(sv.gemme.map((g) => [g.id, g])), D = (p, q) => hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), sale = (s) => { const o = []; let id = s.gid, k = s.seg; for (;;) { o.push([id, k]); const g = per.get(id); if (g.padre === null) break; const P = per.get(g.padre); let bd = Infinity; for (let i = 0; i < P.st.length - 1; i++) { const d = D(P.st[i].c.map((v, j) => (v + P.st[i + 1].c[j]) / 2), g.st[0].c); if (d < bd) { bd = d; k = i; } } id = g.padre; } return o; };
  const A = sale(a), B = sale(b), com = A.find(([i]) => B.some(([j]) => i === j))[0], tratti = []; const pezzo = (id, da, al) => { for (let k = da; ; k += Math.sign(al - da)) { tratti.push([id, k]); if (k === al) break; } }; // in ordine, dalla bocca all'uscita
  for (const [id, k] of A) { if (id === com) break; pezzo(id, k, 0); } pezzo(com, A.find(([i]) => i === com)[1], B.find(([i]) => i === com)[1]); for (const [id, k] of B.slice(0, B.findIndex(([i]) => i === com)).reverse()) pezzo(id, 0, k);
  let L = 0, V = 0, r = Infinity; for (const [id, k] of tratti) { const g = per.get(id), P = g.st[k], Q = g.st[k + 1], l = D(P.c, Q.c), ra = (P.a + Q.a) / 2, rb = (P.b + Q.b) / 2; L += l; V += PI * ra * rb * l; r = min(r, rb); } return { L, V, r, tratti };
}
/** Tubo digerente di un corpo. g: NGEN_TUBO geni; siti: occhio.sitiPelle. */
export function tuboCorpo(g, siti, sv) {
  const sceglie = (o) => siti.reduce((b, s) => { const y = s.h.reduce((t, v, j) => t + v * g[o + j], 0); return !b || y > b.y + 1e-12 ? { s, y } : b; }, null).s, m = sceglie(0), u = sceglie(12), w = strada(sv, m, u), D = DIGESTIONE;
  const rm = m.r * (0.05 + 0.85 * sig(g[24])), ru = u.r * 0.9 * max(0, 2 * sig(g[25]) - 1), r = min(0.75 * w.r, m.r) * (0.1 + 0.9 * sig(g[26])), F = 1 + 29 * sig(g[28] - 2), Vmax = D.riempie * w.V, L = max(w.L, min(w.L * (1 + 20 * sig(g[27] - 2)), Vmax / (PI * r * r)));
  return { bocca: m, uscita: u, rm, ru: m === u ? 0 : ru, r, F, L, dritto: w.L, entra: PI * r * r * w.L <= Vmax * 1.5, V: PI * r * r * L, spesaVol: 2 * PI * r * L * D.parete * (1 + 0.3 * (F - 1)), tratti: w.tratti, d: m.p.map((v, i) => v - u.p[i]) };
}
/** Portata utile di una bocca (m³/s): corrente incontro e caduta dall'alto, se il corpo non la copre. */
export function cattura(m, rm, avanti, v, corpo) {
  const dot = (a) => m.n[0] * a[0] + m.n[1] * a[1] + m.n[2] * a[2], A = PI * rm * rm, su = [0, 0, 1];
  return A * (v * (dot(avanti) > 0 && !coperto(m.p, m.n, m.r, avanti, corpo) ? dot(avanti) : 0) + DIGESTIONE.vCaduta * (dot(su) > 0 && !coperto(m.p, m.n, m.r, su, corpo) ? dot(su) : 0));
}
/**
 * QUANTO SI RACCOGLIE CON BOCCA E OCCHI INSIEME (mol C/s in funzione del cibo n, mol C/m³). Disco di Holling (1959 [R]) a più prede: ogni boccone costa il tempo
 * di trovarlo, di raggiungerlo e di mangiarlo a morsi. b: tubo con A, rm, V; sezioni: [m²] esplorate con la vista per ogni taglia, taglie: [m]; v, f: nuoto e battito.
 * Il tragitto è al più la distanza dal pezzo più vicino (0,554·N^(−1/3), punti a caso in tre dimensioni). Un morso per battito, grande come la bocca (semisfera); un oggetto più grande della pancia si lascia a metà. LIMITE: la virata e la mira non costano.
 */
export function raccolta(b, sezioni, taglie, v, f, Cf) {
  const cieca = b.A / v, V = b.V ?? PI * b.r ** 2 * b.L, k = taglie.length, X = taglie.map((s, i) => { const c = (PI / 6) * s ** 3 * Cf, A = max(cieca, sezioni[i] ?? 0), preso = min(c, V * Cf); return { r: (A * v) / (k * c), preso, N: 1 / (k * c), d: A > cieca ? (2 / 3) * sqrt(A / PI) : 0, h: preso / (((2 * PI) / 3) * b.rm ** 3 * Cf * f) }; });
  return (n) => { let su = 0, giu = 1; for (const x of X) { su += n * x.r * x.preso; giu += n * x.r * (x.h + min(x.d, 0.554 * (n * x.N) ** (-1 / 3)) / v); } return su / giu; };
}
