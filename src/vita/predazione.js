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
// LIMITI DICHIARATI: niente morsi (la preda si ingoia intera, quindi denti, artigli e gusci schiacciati non servono ancora);
// niente tempo di digestione; niente fuga.

/** Bocche: [{ gola (m, raggio minore dell'apertura), volume (m³, del lume) }]. Un lume dentro un altro lume non è una bocca. */
export function bocche(sv) {
  return sv.gemme.filter((g) => g.verso < 0 && !g.interna).map((g) => {
    let V = 0; for (let i = 1; i < g.st.length; i++) { const A = g.st[i - 1], B = g.st[i], h = Math.hypot(A.c[0] - B.c[0], A.c[1] - B.c[1], A.c[2] - B.c[2]);
      V += (Math.PI * h / 6) * (2 * A.a * A.b + A.a * B.b + B.a * A.b + 2 * B.a * B.b); }
    return { gola: 0.9 * Math.min(g.st[0].a, g.st[0].b), volume: 0.81 * V }; // il lume è 0,9 del raggio (parete di 0,1·r, sviluppo.js)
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

/** Incontri utili fra i tipi di una popolazione. P: [{ v, bocche, ingombro, volume }]. → K[i][j] (m²/s): area spazzata al
 *  secondo dal predatore i per la preda j, zero se j non passa o non ci sta. Vale anche i = j (cannibalismo, stessa regola). */
export function incontri(P) {
  return P.map((a) => P.map((b) => { let g = 0; for (const m of a.bocche) if (b.ingombro < m.gola && b.volume <= m.volume) g += m.gola; return 2 * g * Math.hypot(a.v, b.v); }));
}

/** Con W animali veri per ogni tipo nell'area A (m²) e C[j] mol di carbonio per preda: carbonio ingerito al secondo da ogni
 *  predatore e rischio (1/s) di ogni preda. Conservazione: Σ ingerito = Σ rischio·C. */
export function bilancioPrede(K, C, W, A) {
  const n = C.length, preso = new Float64Array(n), rischio = new Float64Array(n), k = W / A;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { preso[i] += k * K[i][j] * C[j]; rischio[j] += k * K[i][j]; }
  return { preso, rischio };
}
