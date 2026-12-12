// Nervi, mielina e cervello (dossier 27_cervello.md). SOGLIE FISSATE PRIMA di vedere i risultati; i rossi restano rossi.
//  A. fibra: g di Rushton in [0,55; 0,75]; fibre C di Gasser 1950 entro un fattore 2; pendenza mielinica contro Boyd e Kalu entro ×1,3; incroci di velocità
//     e di costo in [0,2; 1,5] µm (Waxman e Bennett 1972, Rushton 1951); ATP per bit (1 µm, 1 mm) in [10⁵, 10⁸] (Laughlin 1998: 10⁴ sinapsi, 10⁶–10⁷ picchi);
//     1 m in 20 ms: fibra mielinica con D in [5, 20] µm (fibre Aα–Aβ).
//  B. legge sulle celle: derivate (errore relativo < 10⁻⁴); senza nervo il ritardo è percorso/v0 (< 10⁻¹²); domanda globale → ganglio (dispersione ≤ 0,1 del corpo,
//     a ≤ 1,5 celle dal punto di Weber), anche con θ = 0,05; domanda locale → rete diffusa (dispersione ≥ 0,2); il centro va verso i sensi che parlano di più
//     (monotono; agli estremi nel terzo giusto); mielina dove serve (corpo di 1 m: μ pesata sul filo ≥ 0,8; verme di 1 mm: ≤ 0,2); il controllo centro() concorda.
//  C. C. elegans (Kaiser e Hilgetag 2006, 277 neuroni): filo reale più corto di tutti i 1000 rimescolamenti; ordine 1D a costo lineare |ρ| ≥ 0,5 con il reale.
import { readFileSync } from 'node:fs';
import { NERVO as K, velocita, gOttimo, incrocio, costoBit, filoMinimo, legge, weber, centro } from '../src/vita/cervello.js';
import { serie } from '../src/camera/eredita.js';
let rossi = 0; const ok = (c, t) => { console.log(`${c ? 'ok  ' : 'ROSSO'} ${t}`); if (!c) rossi++; };
const um = 1e-6, T37 = 310.15, f3 = (x) => x.toPrecision(3);

// ---- A. FIBRA
{ const g = gOttimo(); ok(g >= 0.55 && g <= 0.75, `Rushton: g ottimo ${f3(g)} (misurato 0,6–0,7) [0,55–0,75]`); }
{ const v = velocita(0.8 * um, false, T37), m = Math.sqrt(0.6 * 2.0); ok(v / m <= 2 && m / v <= 2, `fibre C a 37 °C, 0,8 µm: ${f3(v)} m/s dal calamaro, misurato ~${f3(m)} (Gasser 1950: 0,6–2,0 m/s a 0,4–1,2 µm) [fattore 2]`); }
{ const k = velocita(10 * K.g * um, true, T37) / 10; ok(k >= 4.6 / 1.3 && k <= 5.7 * 1.3, `pendenza mielinica ${f3(k)} m/s per µm (Boyd e Kalu 1979: 4,6–5,7) [×1,3; controllo di coerenza, non indipendente]`); }
{ const x = incrocio(T37); ok(x.velocita >= 0.2 * um && x.velocita <= 1.5 * um, `incrocio di velocità a 37 °C: ${f3(x.velocita / um)} µm (Waxman e Bennett 0,2; Rushton ~1) [0,2–1,5]`);
  ok(x.costo && x.costo.dm >= 0.2 * um && x.costo.dm <= 1.5 * um, `incrocio di costo a 37 °C: la mielina conviene sopra ${x.costo ? f3(x.costo.dm / um) : '—'} µm (a ${x.costo ? f3(x.costo.v) : '—'} m/s) [0,2–1,5]`); }
{ const a = costoBit(1e-3, um, false); ok(a >= 1e5 && a <= 1e8, `ATP per bit, 1 µm senza mielina per 1 mm: ${a.toExponential(2)} [10⁵–10⁸]`); }
{ const f = filoMinimo(1, 0.02, T37), D = f.d / K.g; ok(f.mielina && D >= 5 * um && D <= 20 * um, `1 m in 20 ms: ${f.mielina ? 'mielina' : 'nuda'}, D ${f3(D / um)} µm (senza mielina servirebbero ${f.nuda ? f3(f.nuda.d / um) : '>1000'} µm, costo ×${f.nuda ? f3(f.nuda.costo / f.costo) : '∞'}) [5–20]`); }

// ---- B. LEGGE SULLE CELLE
const sig = (x) => 1 / (1 + Math.exp(-x)), lg = Math.log(K.dMax / K.dMin);
/** Discesa deterministica (Adam) sui logit di q, d (in banda logaritmica) e μ: l'ottimizzatore della prova, non della legge. */
function cerca(Lw, iter = 300, lr = 0.1) {
  const N = Lw.N, P = { q: new Float64Array(N).fill(-12), d: new Float64Array(N).fill(-3), mu: new Float64Array(N).fill(0) }, m = {}, v = {}; for (const k in P) { m[k] = new Float64Array(N); v[k] = new Float64Array(N); }
  const campi = () => ({ q: P.q.map(sig), d: P.d.map((x) => K.dMin * Math.exp(lg * sig(x))), mu: P.mu.map(sig) });
  for (let it = 1; it <= iter; it++) { const f = campi(), r = Lw.valuta(f);
    for (const k in P) for (let c = 0; c < N; c++) { const s = sig(P[k][c]), g = r.g[k][c] * (k === 'd' ? f.d[c] * lg * s * (1 - s) : s * (1 - s)); m[k][c] = 0.9 * m[k][c] + 0.1 * g; v[k][c] = 0.999 * v[k][c] + 0.001 * g * g;
      P[k][c] -= (lr * m[k][c]) / (1 - 0.9 ** it) / (Math.sqrt(v[k][c] / (1 - 0.999 ** it)) + 1e-300); } }
  const f = campi(); return { f, r: Lw.valuta(f, false) };
}
const verme = (nx, ny) => { const celle = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) celle.push([i, j, 0]); return { celle, ix: (i, j) => j * nx + i }; };
const leggi = (res, Lw, Lc) => { let W = 0, X = 0, X2 = 0, F = 0, Fm = 0; for (let c = 0; c < Lw.N; c++) { const w = res.f.q[c], x = Lw.celle[c][0]; W += w; X += w * x; X2 += w * x * x; F += res.r.filo[c]; Fm += res.r.filo[c] * res.f.mu[c]; }
  const x = X / W; return { x, spread: Math.sqrt(Math.max(0, X2 / W - x * x)) / Lc, mu: Fm / F }; };
// B1 derivate esatte, con e senza tessuto nervoso dato
{ const { celle, ix } = verme(8, 3), sensi = [{ c: ix(0, 0), bit: 50 }, { c: ix(0, 2), bit: 50 }, { c: ix(7, 1), bit: 20 }], muscoli = [2, 4, 6].flatMap((i) => [{ c: ix(i, 0), bit: 10, periodo: 0.05 }, { c: ix(i, 2), bit: 10, periodo: 0.05, usa: [1, 0, 0.5] }]);
  const Lw = legge({ h: 5e-5, celle }, { sensi, muscoli }), N = Lw.N;
  for (const conN of [false, true]) { const f = { q: Float64Array.from({ length: N }, (_, c) => 1e-4 * (1 + 0.3 * Math.sin(c))), d: Float64Array.from({ length: N }, (_, c) => 2e-7 * (1 + 0.5 * Math.cos(c))), mu: Float64Array.from({ length: N }, (_, c) => 0.3 + 0.2 * Math.sin(2 * c)) };
    if (conN) f.n = Float64Array.from({ length: N }, (_, c) => 1e-5 * (1 + 0.5 * Math.sin(3 * c)));
    const r = Lw.valuta(f); let peggio = 0;
    for (const k of ['q', 'd', 'mu', ...(conN ? ['n'] : [])]) for (const c of [0, 5, 11, 17, 23]) { const v = f[k][c], e = Math.abs(v) * 1e-5; f[k][c] = v + e; const a = Lw.valuta(f, false).J; f[k][c] = v - e; const b = Lw.valuta(f, false).J; f[k][c] = v;
      peggio = Math.max(peggio, Math.abs((a - b) / (2 * e) - r.g[k][c]) / (Math.abs(r.g[k][c]) + 1e-6 * Math.abs(r.J / v))); }
    ok(peggio < 1e-4, `derivate esatte ${conN ? 'con il tessuto nervoso dato' : 'col nervo che serve'} (scarto massimo ${peggio.toExponential(1)}, ${r.nodi} nodi)`); }
  // B2 senza nervo il segnale viaggia nel tessuto a v0
  const f = { q: new Float64Array(N).fill(1e-3), d: new Float64Array(N).fill(3e-7), mu: new Float64Array(N), n: new Float64Array(N) }, r = Lw.valuta(f, false), lun = (R) => R[1].reduce((a, x) => a + x, 0); let peggio = 0;
  for (let t = 0; t < muscoli.length; t++) { const w = muscoli[t].usa ?? [1, 1, 1], sw = w.reduce((a, x) => a + x, 0); let tau = 0;
    for (let c = 0; c < N; c++) { const m = w.reduce((a, x, s) => a + (x * (lun(Lw.rotte.RS[s * N + c]) / K.v0) ** K.pMax) / sw, 0) ** (1 / K.pMax); tau += r.pi[t][c] * (m + K.ritSinapsi + lun(Lw.rotte.RM[t * N + c]) / K.v0); }
    peggio = Math.max(peggio, Math.abs(r.ritardi[t] / tau - 1)); }
  ok(peggio < 1e-12, `senza tessuto nervoso il ritardo è percorso / v0 + sinapsi (scarto ${peggio.toExponential(1)}; ${f3(r.ritardi[0] * 1e3)} ms contro ${f3(r.ritardoMax[0] * 1e3)} ms concessi)`); }
// B3–B5 ganglio o rete diffusa: la stessa legge, cambia solo chi ha bisogno di chi
const h = 5e-5, nx = 24, ny = 4, { celle, ix } = verme(nx, ny), Lc = nx * h, muscoliG = []; for (let i = 2; i < nx; i += 2) for (const j of [0, ny - 1]) muscoliG.push({ c: ix(i, j), bit: 10, periodo: 0.5 });
{ const sensi = []; for (let j = 0; j < ny; j++) for (let i = 0; i < 2; i++) sensi.push({ c: ix(i, j), bit: 50 });
  const wp = weber([...sensi.map((s) => celle[s.c].map((x) => (x + 0.5) * h)), ...muscoliG.map((m) => celle[m.c].map((x) => (x + 0.5) * h))], [...sensi.map((s) => s.bit), ...muscoliG.map((m) => m.bit)]);
  for (const theta of [K.theta, 0.05]) { const Lw = legge({ h, celle }, { sensi, muscoli: muscoliG }, { K: { theta } }), res = cerca(Lw), L = leggi(res, Lw, Lc);
    ok(L.spread <= 0.1 && Math.abs(L.x - wp[0]) <= 1.5 * h, `sensi in testa, ogni muscolo li usa tutti (θ ${theta}): neuropilo raccolto a ${f3(L.x / h)} celle (Weber ${f3(wp[0] / h)}), dispersione ${f3(L.spread)} del corpo [≤ 0,1; ≤ 1,5 celle]`); } }
{ const sensi = muscoliG.map((m) => ({ c: m.c, bit: 50 })), muscoli = muscoliG.map((m, t) => ({ ...m, usa: sensi.map((_, s) => (s === t ? 1 : 0)) })), Lw = legge({ h, celle }, { sensi, muscoli }), res = cerca(Lw), L = leggi(res, Lw, Lc);
  ok(L.spread >= 0.2, `ogni muscolo usa solo il senso accanto: neuropilo sparso, dispersione ${f3(L.spread)} del corpo [≥ 0,2]`);
  const c = centro({ sensi: sensi.map((s) => ({ p: celle[s.c].map((x) => (x + 0.5) * h), bit: s.bit })), muscoli: muscoli.map((m, t) => ({ p: celle[m.c].map((x) => (x + 0.5) * h), bit: m.bit, usa: [t] })), ritardoMax: 0.05 });
  const g = centro({ sensi: sensi.map((s) => ({ p: celle[s.c].map((x) => (x + 0.5) * h), bit: s.bit })), muscoli: muscoli.map((m) => ({ p: celle[m.c].map((x) => (x + 0.5) * h), bit: m.bit })), ritardoMax: 0.05 });
  ok(!c.conviene && g.conviene, `controllo centro(): uso locale → centro ${c.costo.toExponential(2)} ATP/s contro rete ${c.diffuso.toExponential(2)} (sensi e muscoli nella stessa cella: la rete non ha fili); uso globale → centro ×${f3(g.costo / g.diffuso)} la rete`); }
// B6 il centro sta vicino ai sensi che parlano di più
{ const xs = []; for (const Bh of [10, 50, 250]) { const sensi = []; for (let j = 0; j < ny; j++) { for (const i of [0, 1]) sensi.push({ c: ix(i, j), bit: Bh }); for (const i of [nx - 2, nx - 1]) sensi.push({ c: ix(i, j), bit: 50 }); }
    const Lw = legge({ h, celle }, { sensi, muscoli: muscoliG }); xs.push(leggi(cerca(Lw), Lw, Lc).x / Lc); }
  ok(xs[0] > xs[1] && xs[1] > xs[2] && xs[2] < 1 / 3 && xs[0] > 2 / 3, `testa 10, 50, 250 bit/s per cella contro coda 50: centro a ${xs.map(f3).join(', ')} della lunghezza [monotono; estremi nel terzo giusto]`); }
// B7 la mielina nasce dove la distanza e il ritardo la chiedono
{ const mus = (H) => { const r = []; for (let i = 2; i < nx; i += 2) for (const j of [0, ny - 1]) r.push({ c: ix(i, j), bit: 10, periodo: 0.5 }); return r; }, sensi = []; for (let j = 0; j < ny; j++) for (let i = 0; i < 2; i++) sensi.push({ c: ix(i, j), bit: 50 });
  const out = []; for (const H of [0.04, 5e-5]) { const Lw = legge({ h: H, celle }, { sensi, muscoli: mus(H) }), res = cerca(Lw), L = leggi(res, Lw, nx * H); let dF = 0, F = 0; for (let c = 0; c < Lw.N; c++) { dF += res.r.filo[c] * Math.log(res.f.d[c]); F += res.r.filo[c]; }
    out.push({ L: nx * H, mu: L.mu, d: Math.exp(dF / F), rit: Math.max(...res.r.ritardi.map((x, t) => x / res.r.ritardoMax[t])) }); }
  ok(out[0].mu >= 0.8 && out[1].mu <= 0.2, `mielina pesata sul filo: corpo di ${f3(out[0].L)} m ${f3(out[0].mu)} (d ${f3(out[0].d / um)} µm, ritardo ${f3(out[0].rit)} del concesso), verme di ${f3(out[1].L * 1e3)} mm ${f3(out[1].mu)} (d ${f3(out[1].d / um)} µm) [≥ 0,8; ≤ 0,2]`); }

// ---- C. C. ELEGANS: Kaiser e Hilgetag 2006 (PLoS Comput. Biol. 2, e95), 277 neuroni, posizioni 2D in mm, connessioni dirette
{ const dir = new URL('./dati/celegans277/', import.meta.url), P = readFileSync(new URL('celegans277positions.csv', dir), 'utf8').trim().split('\n').map((r) => r.split(',').map(Number));
  const A = readFileSync(new URL('celegans277matrix.csv', dir), 'utf8').trim().split('\n').map((r) => r.split(',').map(Number)), n = P.length, E = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (A[i][j] && i !== j) E.push([i, j]);
  const filo = (pos) => E.reduce((a, [i, j]) => a + Math.hypot(pos[i][0] - pos[j][0], pos[i][1] - pos[j][1]), 0), reale = filo(P), u = serie('prova/cervello', 'rimescola'); let k = 0, piuCorti = 0, media = 0;
  for (let r = 0; r < 1000; r++) { const p = P.slice(); for (let i = n - 1; i > 0; i--) { const j = Math.floor(u(k++) * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } const w = filo(p); media += w / 1000; if (w <= reale) piuCorti++; }
  ok(piuCorti === 0, `C. elegans: filo reale ${f3(reale)} mm, rimescolati in media ${f3(media)} mm; più corti del reale ${piuCorti} su 1000 [0]`);
  // ordine lungo il corpo: posti = le x reali ordinate; partenza dal vettore di Fiedler (soluzione quadratica di Chklovskii 2004), poi scambi a costo lineare
  const vic = Array.from({ length: n }, () => new Map()); for (const [i, j] of E) { vic[i].set(j, (vic[i].get(j) ?? 0) + 1); vic[j].set(i, (vic[j].get(i) ?? 0) + 1); }
  const grado = vic.map((m) => [...m.values()].reduce((a, x) => a + x, 0)), cmax = 2 * Math.max(...grado); let x = Float64Array.from({ length: n }, (_, i) => Math.cos(i * 1.7) + i / n);
  for (let it = 0; it < 20000; it++) { const m = x.reduce((a, b) => a + b, 0) / n, y = new Float64Array(n); for (let i = 0; i < n; i++) { let s = (cmax - grado[i]) * (x[i] - m); for (const [j, w] of vic[i]) s += w * (x[j] - m); y[i] = s; } const l = Math.hypot(...y); x = y.map((v) => v / l); }
  const rango = (v) => { const o = [...v.keys()].sort((a, b) => v[a] - v[b] || a - b), r = new Float64Array(v.length); o.forEach((i, k) => (r[i] = k)); return r; }, posti = P.map((p) => p[0]).sort((a, b) => a - b);
  const sp = (a, b) => { const ra = rango(a), rb = rango(b); let s = 0; for (let i = 0; i < n; i++) s += (ra[i] - rb[i]) ** 2; return 1 - (6 * s) / (n * (n * n - 1)); };
  const rF = sp(x, P.map((p) => p[0])), at = Array.from(rango(x), (r) => posti[r]), costo = (i, xi) => { let s = 0; for (const [j, w] of vic[i]) s += w * Math.abs(xi - at[j]); return s; };
  for (let giro = 0, meglio = true; meglio && giro < 50; giro++) { meglio = false; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = at[i], b = at[j], prima = costo(i, a) + costo(j, b); at[i] = b; at[j] = a; const dopo = costo(i, b) + costo(j, a); if (dopo < prima - 1e-12) meglio = true; else { at[i] = a; at[j] = b; } } }
  const rL = sp(at, P.map((p) => p[0])), l1 = (q) => E.reduce((a, [i, j]) => a + Math.abs(q[i] - q[j]), 0);
  ok(Math.abs(rL) >= 0.5, `C. elegans, ordine lungo il corpo che minimizza il filo (costo lineare): ρ di Spearman ${f3(rL)} col reale (Fiedler da solo ${f3(rF)}); filo 1D ${f3(l1(at))} contro reale ${f3(l1(P.map((p) => p[0])))} mm [|ρ| ≥ 0,5]`); }
process.exit(rossi ? 1 : 0);
