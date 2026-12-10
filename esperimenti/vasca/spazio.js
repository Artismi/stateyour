// spazio.js — DUE TESSUTI NON STANNO NELLO STESSO POSTO. Si applica all'albero di gemme di sviluppo.js.
//  1. INIBIZIONE LATERALE: fra gemme vicine sullo stesso genitore nasce solo la più forte (Notch–Delta; Collier et al. 1996 [R]).
//  2. INIBIZIONE DA CONTATTO: una gemma cresce un tratto alla volta, tutte insieme; si ferma dove troverebbe altro tessuto (Abercrombie 1979 [R]).
// Le gemme speculari hanno forza uguale e crescono insieme: si fermano insieme, la simmetria non si rompe.
const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** Sfere che rappresentano una stazione: tre lungo il semiasse largo se la sezione è piatta. */
const sfere = (s) => (s.a > 1.3 * s.b ? [-1, -0.5, 0, 0.5, 1].map((f) => ({ c: s.c.map((v, k) => v + s.u[k] * f * (s.a - s.b)), r: s.b })) : [{ c: s.c, r: s.b }]);
const mezzo = (A, B) => ({ c: A.c.map((v, k) => (v + B.c[k]) / 2), a: (A.a + B.a) / 2, b: (A.b + B.b) / 2, u: A.u });

export function spazio(M, sv) {
  const G = sv.gemme.map((g) => ({ ...g })), per = new Map(G.map((g) => [g.id, g])), vivi = new Set(), tessuto = []; // tessuto: { g, k, sf }
  const livelli = Math.max(...G.map((g) => g.livello));
  const tocca = (sf, altri) => altri.some((o) => sf.some((p) => o.sf.some((q) => D(p.c, q.c) < 0.95 * (p.r + q.r))));
  const aggiungi = (g, k) => tessuto.push({ g: g.id, k, sf: [...sfere(g.st[k]), ...(k ? sfere(mezzo(g.st[k - 1], g.st[k])) : [])] });
  for (let L = 0; L <= livelli; L++) {
    let nuove = G.filter((g) => g.livello === L && (g.padre === null || vivi.has(g.padre)) && !(g.padre !== null && per.get(g.padre).corta && (() => { const P = per.get(g.padre), z = P.st.at(-1); return Math.min(...P.st.map((s) => D(s.c, g.st[0].c) - s.a)) > 0.3 * z.b; })()));
    const fuori = nuove.filter((g) => g.verso > 0 && !g.interna), dentro = nuove.filter((g) => !(g.verso > 0 && !g.interna));
    // 1. inibizione laterale, dalla più forte; a forza pari (speculari) restano entrambe se non si sovrappongono, altrimenti nessuna delle due
    const forza = (g) => g.forza ?? 1, ok = []; const ord = fuori.slice().sort((a, b) => forza(b) - forza(a) || a.id - b.id);
    for (let i = 0; i < ord.length;) { let j = i; while (j < ord.length && Math.abs(forza(ord[j]) - forza(ord[i])) < 1e-9) j++; const gr = ord.slice(i, j);
      const urta = (a, b) => a !== b && D(a.st[0].c, b.st[0].c) < 1.05 * (a.st[0].a + b.st[0].a); ok.push(...gr.filter((a) => !ok.some((b) => urta(a, b)) && !gr.some((b) => urta(a, b)))); i = j; }
    for (const g of ok) { g.fine = 0; g.ferma = false; }
    // 2. crescita a tratti, tutte insieme
    const kmax = Math.max(0, ...ok.map((g) => g.st.length - 1)), propri = new Map(ok.map((g) => [g.id, []]));
    for (let k = 1; k <= kmax; k++) {
      const prova = ok.filter((g) => !g.ferma && k < g.st.length).map((g) => ({ g, sf: [...sfere(g.st[k]), ...sfere(mezzo(g.st[k - 1], g.st[k]))], punta: sfere(g.st[k]) }));
      for (const p of prova) { const g = p.g, P = g.padre === null ? null : per.get(g.padre);
        // dal genitore si deve uscire: il centro della punta sta oltre la sua superficie; dal resto, nessun contatto (esclusa la propria base)
        const nelPadre = P && tessuto.some((o) => o.g === P.id && o.sf.some((q) => p.punta.some((x) => D(x.c, q.c) < q.r + 0.6 * x.r)));
        const altri = tessuto.filter((o) => o.g !== g.id && o.g !== g.padre), se = propri.get(g.id).filter((o) => o.k < k - 2);
        p.no = nelPadre || tocca(p.sf, altri) || tocca(p.punta, se) || prova.some((q) => q !== p && q.sf.some((y) => p.sf.some((x) => D(x.c, y.c) < 0.95 * (x.r + y.r)))) || ok.some((h) => h !== g && propri.get(h.id).length && tocca(p.sf, propri.get(h.id))); }
      for (const p of prova) if (p.no) p.g.ferma = true; else { p.g.fine = k; propri.get(p.g.id).push({ g: p.g.id, k, sf: p.sf }); }
    }
    for (const g of ok) { if (!g.fine) continue; if (g.fine < g.st.length - 1) { g.st = g.st.slice(0, g.fine + 1); g.segmenti = g.fine; g.corta = true; } vivi.add(g.id); for (let k = 0; k < g.st.length; k++) aggiungi(g, k); }
    for (const g of dentro) vivi.add(g.id);
    // LUMI: due cavità non si fondono e non escono dal genitore: fra quelle vicine resta la più larga
    const lum = dentro.filter((g) => g.verso < 0 && !g.interna).sort((a, b) => b.st[0].b - a.st[0].b || a.id - b.id), tenuti = [];
    for (const g of lum) { if (tenuti.some((b) => Math.abs(b.st[0].b - g.st[0].b) > 1e-12 && D(a0(g), a0(b)) < 1.1 * (g.st[0].a + b.st[0].a)) || ok.some((b) => b.fine && D(a0(g), a0(b)) < 1.05 * (g.st[0].a + b.st[0].a))) vivi.delete(g.id); else tenuti.push(g); }
  }
  const gemme = []; for (const g of G) { if (!vivi.has(g.id) || (g.padre !== null && !gemme.some((x) => x.id === g.padre))) continue; delete g.fine; delete g.ferma; gemme.push(g); }
  return { gemme, ...M.massaSviluppo(gemme) };
}
const a0 = (g) => g.st[0].c;
/** Volume conteso (quota del volume del corpo che sta dentro due parti diverse), per campionamento regolare. */
export function conteso(sv, N = 60) {
  const S = []; for (const g of sv.gemme) if (g.verso > 0 && !g.interna) for (let k = 1; k < g.st.length; k++) S.push({ g, A: g.st[k - 1], B: g.st[k], k }); let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const s of S) for (const q of [s.A, s.B]) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], q.c[k] - q.a); hi[k] = Math.max(hi[k], q.c[k] + q.a); }
  let uno = 0, due = 0; for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) for (let z = 0; z < N; z++) { const p = [x, y, z].map((v, k) => lo[k] + ((v + 0.5) / N) * (hi[k] - lo[k])), chi = new Set();
    for (const s of S) { const d = s.B.c.map((v, k) => v - s.A.c[k]), l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, t = Math.max(0, Math.min(1, d.reduce((t, v, k) => t + v * (p[k] - s.A.c[k]), 0) / l)), w = p.map((v, k) => v - s.A.c[k] - t * d[k]), b = s.A.b + t * (s.B.b - s.A.b), a = s.A.a + t * (s.B.a - s.A.a), u = w.reduce((t, v, k) => t + v * s.A.u[k], 0), r2 = w.reduce((t, v) => t + v * v, 0); if ((u / a) ** 2 + (r2 - u * u) / (b * b) < 1) chi.add(s.g.id); }
    if (chi.size) uno++; if (chi.size > 1) due++; }
  return uno ? due / uno : 0;
}
