// animale.js — dal genoma a tutto ciò che serve alla vasca. Usa SOLO i moduli veri di stateyour (src/vita).
// M = { sviluppa, viviSviluppo, corpoSviluppo, superficiSviluppo, improntaDa, primitiveSviluppo, bocche, ingombro, siti, frazioneAnossica,
//       costoCircolazione, carbonio, mantenimento, dissipazione, salto, DELTA_PELLE, D_O2, RESA_ANAEROBICA, LEGGI, massaSviluppo, NGEN_MOTO_SV, FRAZ_C }
import { viviVeloce } from './veloce.js';
import { spazio } from './spazio.js';
export const NB = 3, NFB = 12, NF = NB * NFB; // battiti misurati, quadri per battito, quadri del ciclo
export const FISICA = { dt: 5e-5, iter: 6, posa: 0.6, liscio: true, riflesso: 0.1, sforzo: 0.1, perdita: 0.3, aggiunta: 1, fondo: 0.02, solidi: true }; // leggi in veloce.js
/** Dal genoma al corpo: grammatica di sviluppo.js, poi lo spazio (due tessuti non stanno nello stesso posto). */
export const cresci = (M, gen) => spazio(M, M.sviluppa(gen));
/** Quali segmenti cadono se si recide il segmento (gid, i): se stesso e quelli a valle. → Set di "gid:i" (stessa regola di siti()). */
export function mappa(sv) {
  const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), est = sv.gemme.filter((g) => g.verso > 0 && !g.interna), att = [];
  for (const g of est) { const P = est.find((x) => x.id === g.padre); if (!P) continue; let b = 0, bd = Infinity;
    for (let i = 1; i < P.st.length; i++) { const d = D(P.st[i].c.map((v, k) => (v + P.st[i - 1].c[k]) / 2), g.st[0].c); if (d < bd) { bd = d; b = i - 1; } } att.push([g.id, P.id, b]); }
  return att;
}
/** Il corpo senza i segmenti recisi. tagli: { gid: primo segmento perso }. */
export function taglia(M, sv, tagli) {
  const att = mappa(sv), via = new Set(); let cambia = true;
  for (const [g, i] of Object.entries(tagli)) if (i === 0) via.add(+g);
  while (cambia) { cambia = false; for (const [g, p, i] of att) if (!via.has(g) && (via.has(p) || (tagli[p] !== undefined && i >= tagli[p]))) { via.add(g); cambia = true; } }
  const gemme = []; for (const g of sv.gemme) { if (via.has(g.id) || (g.padre !== null && !gemme.some((x) => x.id === g.padre))) continue;
    const t = tagli[g.id]; gemme.push(t ? { ...g, st: g.st.slice(0, t + 1), segmenti: t } : { ...g }); }
  return { gemme, ...M.massaSviluppo(gemme) };
}
export function prepara(M, gen, tagli = null, tocco = 0) {
  gen = Float64Array.from(gen); let sv = cresci(M, gen); const intero = sv, c0 = (g, s) => sv.gemme.some((x) => x.id === g && s < x.st.length - 1); if (tagli) sv = taglia(M, sv, tagli);
  const r = viviVeloce(tocco ? { ...M, corpoSviluppo: (a, b) => { const K = M.corpoSviluppo(a, b); K.c.x[0] = K.c.x[0].map((x, i) => (i ? x : x + tocco)); return K; } } : M, gen, sv, { ...FISICA, cicli: NB, quadri: NFB }); if (!r.finito || !Number.isFinite(r.v)) return null;
  const n = r.n, F = r.frames; let vm = 0; for (let f = 1; f < F.length; f++) for (let i = 0; i < 3 * n; i++) vm = Math.max(vm, Math.abs(F[f][i] - F[f - 1][i]) / r.dtFrame);
  const P = r.lavoro / r.T; if (vm > 10 || (P * M.LEGGI.rendimentoMuscolo) / sv.massa > 500) return null; // le guardie di prestazioneSviluppo
  // MOTO RIGIDO SEPARATO DALLA FORMA: di ogni quadro si tolgono baricentro (x, y) e imbardata (rotazione migliore in pianta rispetto al
  // quadro prima); la vasca li rimette uno alla volta, quindi rifà la traiettoria calcolata. Il ciclo si chiude sfumando gli ultimi
  // quadri nel battito d'avvio che precede il primo.
  const i0 = F.length - 1 - NF, SF = 8, forme = [], passi = []; let ang = 0, px = null, pc = null;
  for (let f = i0 - SF; f < F.length; f++) { const X = F[f], c = r.cs[f], Y = new Float32Array(3 * n); let a = 0, b = 0;
    if (px) { for (let i = 0; i < n; i++) { const ux = px[3 * i] - pc[0], uy = px[3 * i + 1] - pc[1], wx = X[3 * i] - c[0], wy = X[3 * i + 1] - c[1]; a += ux * wx + uy * wy; b += ux * wy - uy * wx; } const da = Math.atan2(b, a), dx = c[0] - pc[0], dy = c[1] - pc[1], ca = Math.cos(ang), sa = Math.sin(ang); passi.push([ca * dx + sa * dy, -sa * dx + ca * dy, da]); ang += da; }
    const ca = Math.cos(ang), sa = Math.sin(ang); for (let i = 0; i < n; i++) { const x = X[3 * i] - c[0], y = X[3 * i + 1] - c[1]; Y[3 * i] = ca * x + sa * y; Y[3 * i + 1] = -sa * x + ca * y; Y[3 * i + 2] = X[3 * i + 2]; }
    forme.push(Y); px = X; pc = c; }
  const q = new Float32Array(NF * 3 * n), mossa = []; let sx = 0, sy = 0, an = 0;
  for (let f = 0; f < NF; f++) { const A = forme[f + SF], w = Math.max(0, (f - (NF - SF)) / SF), Z = w > 0 ? forme[f - NF + SF] : null; for (let i = 0; i < 3 * n; i++) q[f * 3 * n + i] = Z ? (1 - w) * A[i] + w * Z[i] : A[i];
    const m = passi[f + SF]; mossa.push(m); sx += Math.cos(an) * m[0] - Math.sin(an) * m[1]; sy += Math.sin(an) * m[0] + Math.cos(an) * m[1]; an += m[2]; }
  const verso = Math.atan2(sy, sx), giro = an, vc = Math.hypot(sx, sy) / (NF * r.dtFrame);
  // SCATTO: accelerazione efficace della forma rispetto a un'oscillazione liscia con la stessa escursione (1 = liscio)
  let sA = 0, sS = 0; for (let i = 0; i < 3 * n; i++) { let m = 0; for (let f = 0; f < NF; f++) m += q[f * 3 * n + i] / NF; for (let f = 0; f < NF; f++) { const a = q[f * 3 * n + i], b = q[((f + 1) % NF) * 3 * n + i], c = q[((f + NF - 1) % NF) * 3 * n + i]; sS += (a - m) ** 2; sA += ((b - 2 * a + c) / r.dtFrame ** 2) ** 2; } }
  const scatto = sS > 0 ? Math.sqrt(sA / sS) / (2 * Math.PI * r.f) ** 2 : 0;
  // indici dei punti d'asse (stesso ordine di corpoSviluppo: J, poi per ogni segmento J1 e 4 attacchi)
  const est = []; let k = 0; for (const g of sv.gemme) { if (g.verso < 0 || g.interna) continue; const asse = [k++], lato = []; for (let s = 1; s < g.st.length; s++) { asse.push(k); lato.push(k + 1); k += 5; }
    est.push({ id: g.id, padre: g.padre, liv: g.livello, asse, lato, ab: g.st.map((s) => [s.a, s.b]), duro: g.duro, muscolo: g.muscolo, grasso: g.grasso }); }
  if (k !== n) throw new Error(`punti ${k} ≠ ${n}`);
  // energia: lo stesso bilancio di evolviAnatomia (ossigeno + circolazione)
  const T = 298.15, S = M.superficiSviluppo(sv), C = M.carbonio(sv.massa), mant0 = (M.mantenimento(T) * C) / (478 * 3600), J = mant0 + P / 478e3, Cs = M.salto(0.21, T);
  const L = Math.hypot(...[0, 1, 2].map((x) => sv.gemme[0].st.at(-1).c[x] - sv.gemme[0].st[0].c[x])), fa = M.frazioneAnossica(S.sez, Math.sqrt((4 * M.D_O2 * Cs) / (J / (sv.massa / 1060)))), c = 1 / (1 + Math.exp(-(gen[M.NGEN_MOTO_SV] ?? 0)));
  const bL = (M.mantenimento(T) * 1e3 * M.LEGGI.rhoMolle * M.FRAZ_C) / 12.011e-3 / 3600, Pc = M.costoCircolazione((c * fa * J) / Cs, L, bL), Jt = J + Pc / 478e3, Jan = Jt * fa * (1 - c), Jmax = (M.D_O2 * Cs * (S.pelle + S.lumi)) / M.DELTA_PELLE[0];
  const spesa = Jt + (M.RESA_ANAEROBICA - 1) * (Jan + Math.max(0, Jt - Jan - Jmax));
  let R0 = 0; for (let i = 0; i < 3 * n; i += 3) R0 = Math.max(R0, Math.hypot(q[i], q[i + 1]));
  const tubo = tuboDi(M, gen, intero, [Math.cos(verso), Math.sin(verso), 0], vc, R0, spesa); if (tubo) tubo.fori = tubo.fori.filter((f) => est.some((e) => e.id === f.padre));
  const bo = M.bocche(sv), lumi = sv.gemme.filter((g) => g.verso < 0 && !g.interna).map((g, i) => ({ ...bo[i], padre: g.padre, c: g.st[0].c, fondo: g.st.at(-1).c, r: g.st[0].b, rf: g.st.at(-1).b })); lumi.push(...(tubo?.fori ?? []).map((f) => ({ ...f })));
  // ogni bocca è ancorata al punto d'asse più vicino del genitore, con lo scarto espresso nel riferimento del segmento
  const x0 = r.x0; ancora(lumi, est, x0);
  const occhi = occhiDi(M, gen, intero, x0, est, c0), sOcchi = occhi.reduce((s, o) => s + o.spesa, 0);
  const st = M.siti(sv), dove = []; for (const g of est) for (let s = 0; s < g.lato.length; s++) dove.push([g.id, s]); st.siti.forEach((s, i) => { s.gid = dove[i][0]; s.i = dove[i][1]; });
  let R = 0; for (let i = 0; i < 3 * n; i += 3) R = Math.max(R, Math.hypot(q[i], q[i + 1]));
  return { riposo: Float32Array.from(x0.flat()), scatto, n, q, mossa, giro, dtq: r.dtFrame, est, f: r.f, v: vc, verso, massa: sv.massa, volume: sv.volume, C, costo: C * (1 + M.dissipazione(6, 4) / 478), occhi, spesa: spesa + sOcchi + (tubo?.spesa ?? 0), tubo: tubo?.dati ?? null, P, fa, c, L, R, lumi, ingombro: M.ingombro(sv), siti: st.siti, att: mappa(sv), dentro: sv.gemme.filter((g) => g.verso < 0).length, duri: est.filter((e) => e.duro).length, strati: sv.perStrato, Ri: Math.sqrt(M.improntaDa(M.primitiveSviluppo(sv).filter((p) => p[8] !== 3)) / Math.PI) };
}
/** OCCHI: dove li mette la rete del corpo, che cosa vedono (occhio.js). Ancorati al segmento che li porta. R: distanza di avvistamento (m) per oggetti larghi TAGLIE_V. */
export const TAGLIE_V = [1e-3, 2e-3, 4e-3, 8e-3, 1.6e-2, 3.2e-2, 6.4e-2, 0.128], GV = 6; // i geni della vista stanno dopo quelli del corpo, della circolazione e dell'indole
export function occhiDi(M, gen, sv, x0, est, c0 = () => true) { // sv è il corpo intero: un taglio toglie occhi, non li sposta
  const g = gen.slice(M.NGEN_MOTO_SV + GV, M.NGEN_MOTO_SV + GV + M.NGEN_VISTA); if (g.length < M.NGEN_VISTA) return [];
  return M.occhiCorpo(g, M.sitiPelle(gen, sv)).filter((o) => c0(o.gid, o.seg)).map((o) => { const q = rif(x0, est.find((e) => e.id === o.gid), o.seg), loc = (v) => [q.d, q.u, q.w].map((e) => e[0] * v[0] + e[1] * v[1] + e[2] * v[2]);
    return { gid: o.gid, seg: o.seg, o: loc(o.p.map((v, k) => v - q.m[k])), n: loc(o.n), r: o.r, w: o.f.w, b: o.f.b, D: o.f.D, M: o.f.M, K: Math.round(o.e.K), drho: o.e.drho, campo: o.e.campo, nome: M.nomeOcchio(o.e, o.f), spesa: M.spesaOcchio(o.e), R: TAGLIE_V.map((s) => M.distanza(o.e, s) * Math.sqrt(o.e.copre)) }; });
}
/** TUBO DIGERENTE: bocca, strada e uscita come le mette la rete del corpo (intestino.js). av: direzione di nuoto; spesa: mol C/s senza il tubo. */
export function tuboDi(M, gen, sv, av, v, R, spesa) {
  const o = M.NGEN_MOTO_SV + GV + M.NGEN_VISTA, g = gen.slice(o, o + M.NGEN_TUBO); if (g.length < M.NGEN_TUBO) return null;
  const t = M.tuboCorpo(g, M.sitiPelle(gen, sv), sv); if (!t.entra) return null; const corpo = sv.gemme.filter((x) => x.verso > 0 && !x.interna).flatMap((x) => x.st.slice(1).map((B, i) => [...x.st[i].c, ...B.c, 0.95 * Math.min(x.st[i].b, B.b)]));
  const Cf = M.carbonio(1060), D = M.DIGESTIONE, mant = (M.mantenimento(298.15) * M.carbonio(t.spesaVol * 1060)) / (478 * 3600), c = { avanti: av, v, R }; t.A = M.cattura(t.bocca, t.rm, av, v, corpo);
  const n = t.A > 0 ? M.pareggio(t, c, spesa + mant, Cf) : Infinity, r = M.rendeTubo(t, c, Number.isFinite(n) ? n : 1e6, Cf), gem = { id: -1, padre: t.bocca.gid, verso: -1, interna: false, st: [0, 1].map((k) => ({ c: t.bocca.p.map((x, i) => x - k * t.bocca.n[i] * Math.min(1.2 * t.bocca.r, 4 * t.rm)), a: t.rm, b: t.rm, u: [0, 0, 1] })) };
  const buco = (s, r0, r1) => ({ padre: s.gid, c: s.p, fondo: s.p.map((x, i) => x - s.n[i] * Math.min(1.2 * s.r, Math.max(0.6 * s.r, 4 * r0))), r: r0, rf: Math.min(r1, 0.6 * s.r) }), bo = M.bocche({ gemme: [...sv.gemme.filter((x) => x.verso > 0), gem] })[0];
  return { spesa: mant, fori: [{ ...buco(t.bocca, t.rm, t.r), ...bo, volume: t.V, bocca: true }, ...(t.ru > 0.05 * t.rm ? [{ ...buco(t.uscita, t.ru, t.r), F: 0, denti: 0, gola: 0, volume: 0, pressione: 0, uscita: true }] : [])],
    dati: { gb: t.bocca.gid, sb: t.bocca.seg, gu: t.uscita.gid, su: t.uscita.seg, posto: t.V * Cf, k: 1 / (1 / D.kIdrolisi + t.r / (2 * D.P0 * t.F)), tau: r.tau, e: r.apertura, r: t.r, rm: t.rm, ru: t.ru, L: t.L, F: t.F, dritto: t.dritto, tratti: t.tratti, regge: Number.isFinite(n), avanti: t.bocca.n[0] * av[0] + t.bocca.n[1] * av[1] } };
}
/** Aggancia ogni foro al segmento più vicino del genitore. */
export function ancora(lumi, est, x0) {
  for (const b of lumi) { const g = est.find((e) => e.id === b.padre); if (!g) { b.seg = -1; continue; } let bd = Infinity; for (let s = 0; s < g.lato.length; s++) { const m = [0, 1, 2].map((q) => (x0[g.asse[s]][q] + x0[g.asse[s + 1]][q]) / 2), d = Math.hypot(...m.map((v, q) => v - b.c[q])); if (d < bd) { bd = d; b.seg = s; } }
    const m = rif(x0, g, b.seg); for (const [da, a] of [['c', 'o'], ['fondo', 'of']]) { const w = b[da].map((v, q) => v - m.m[q]); b[a] = [m.d, m.u, m.w].map((e) => e[0] * w[0] + e[1] * w[1] + e[2] * w[2]); } delete b.c; delete b.fondo; }
  return lumi;
}
/** Riferimento di un segmento: mezzo, asse d, lato u, terzo w. X: lista di punti o array piatto. */
export function rif(X, g, s) {
  const p = (i) => (X[0].length ? X[i] : [X[3 * i], X[3 * i + 1], X[3 * i + 2]]), a = p(g.asse[s]), b = p(g.asse[s + 1]), q = p(g.lato[s]), n = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
  const m = a.map((v, k) => (v + b[k]) / 2), d = n(b.map((v, k) => v - a[k])); let u = q.map((v, k) => v - m[k]); const t = u[0] * d[0] + u[1] * d[1] + u[2] * d[2]; u = n(u.map((v, k) => v - t * d[k]));
  return { m, d, u, w: [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]] };
}
