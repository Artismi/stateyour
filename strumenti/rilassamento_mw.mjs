// rilassamento_mw.mjs — I TEMPI DI RILASSAMENTO DELL'ACQUA mW (compito 2, dossier 2_finestre_senza_salti.md §0.2): sulla
// scatola d'equilibrio di acqua_mw.js (1000 molecole, 298,15 K, periodica), con la dinamica reversibile a interi (NVE):
//   · D dallo spostamento quadratico medio (Einstein: MSD = 6Dt, pendenza fra T1 e T2) e dall'integrale della VACF
//     (Green–Kubo: D = ⅓∫⟨v(0)·v(t)⟩dt);
//   · S(k) sui vettori della scatola (k = 2πn/L) e il suo primo picco k*;
//   · F_s(k*, t) = ⟨sin(k*Δr)/(k*Δr)⟩ (media isotropa), τ_α dove F_s = 1/e, t_dec dove F_s ≤ 1/√N.
// (Unità: 1 Å²/fs = 0,1 cm²/s, quindi D[10⁻⁵ cm²/s] = 10⁴·D[Å²/fs].)
// R corse indipendenti (velocità iniziali da serie diverse) per l'errore standard. Le posizioni srotolate sono esatte:
// la somma intera degli spostamenti per passo V.
// Lanciare: node strumenti/nodo.cjs strumenti/rilassamento_mw.mjs [R=5] [passi=6000]
import { TEMPLATE_MW } from '../src/camera/acqua_mw.js';
import { creaStato, avanti, scatolaMW, DT } from '../src/dinamica/mw_reversibile.js';
import { serie } from '../src/camera/eredita.js';
const R = Number(process.argv[2] || 5), PASSI = Number(process.argv[3] || 6000), T = 298.15, { pos, L } = scatolaMW(TEMPLATE_MW), N = pos.length / 3;
const OGNI = 5, LAGV = 300, T1 = 10000, T2 = 30000; // (campioni di posizione ogni 50 fs; VACF fino a 3 ps; adattamento MSD 10–30 ps)
// S(k): vettori n con |n|² ≤ 100, gusci per |n|
const Sk = new Map(); { const p = pos; for (let a = -10; a <= 10; a++) for (let b = -10; b <= 10; b++) for (let c = 0; c <= 10; c++) { const n2 = a * a + b * b + c * c; if (!n2 || n2 > 100 || (c === 0 && (b < 0 || (b === 0 && a < 0)))) continue;
  const kx = (2 * Math.PI * a) / L, ky = (2 * Math.PI * b) / L, kz = (2 * Math.PI * c) / L; let re = 0, im = 0; for (let i = 0; i < N; i++) { const f = kx * p[3 * i] + ky * p[3 * i + 1] + kz * p[3 * i + 2]; re += Math.cos(f); im += Math.sin(f); }
  const g = Math.round(Math.sqrt(n2) * 2) / 2, e = Sk.get(g) || [0, 0]; e[0] += (re * re + im * im) / N; e[1]++; Sk.set(g, e); } }
let kStar = 0, sMax = 0; for (const [g, [s, c]] of [...Sk].sort((x, y) => x[0] - y[0])) { const k = (2 * Math.PI * g) / L, v = s / c; if (k > 1 && v > sMax) { sMax = v; kStar = k; } }
console.log(`S(k): primo picco a k* = ${kStar.toFixed(3)} 1/Å (S = ${sMax.toFixed(2)}; L = ${L.toFixed(2)} Å, N = ${N})`);
const Dmsd = [], Dgk = [], tauA = [], tDec = [], FsTutte = [], vacfTutte = [];
for (let r = 0; r < R; r++) {
  const s = serie('rilassamento mW', `corsa ${r}`); let q = 0; const S = creaStato(pos, L, T, () => Math.min(1 - 1e-12, Math.max(1e-12, s(q++))));
  for (let k = 0; k < 500; k++) avanti(S); // (le velocità si mescolano con le posizioni)
  const u = S.u, M = Math.floor(PASSI / OGNI), su = new Float64Array(3 * N), X = new Float64Array(M * 3 * N), vs = [];
  for (let n = 1; n <= PASSI; n++) { avanti(S); for (let k = 0; k < 3 * N; k++) su[k] += S.V[k] * u; if (n % OGNI === 0) X.set(su, (n / OGNI - 1) * 3 * N); vs.push(Float64Array.from(S.V, (v) => (v * u) / DT)); }
  // VACF (Å²/fs²), origini ogni 10 passi
  const vacf = new Float64Array(LAGV), cnt = new Float64Array(LAGV);
  for (let o = 0; o + LAGV < PASSI; o += 10) for (let l = 0; l < LAGV; l++) { const a = vs[o], b = vs[o + l]; let x = 0; for (let k = 0; k < 3 * N; k++) x += a[k] * b[k]; vacf[l] += x / N; cnt[l]++; }
  for (let l = 0; l < LAGV; l++) vacf[l] /= cnt[l];
  let gk = 0; for (let l = 1; l < LAGV; l++) gk += 0.5 * (vacf[l - 1] + vacf[l]) * DT; Dgk.push(gk / 3);
  // MSD e F_s per ritardo (in campioni), origini ogni 4 campioni
  const LAG = M - 1, msd = new Float64Array(LAG), Fs = new Float64Array(LAG), c2 = new Float64Array(LAG);
  for (let o = 0; o < M; o += 4) for (let l = 1; o + l < M; l++) { let m = 0, f = 0; const A = o * 3 * N, B = (o + l) * 3 * N;
    for (let i = 0; i < N; i++) { const dx = X[B + 3 * i] - X[A + 3 * i], dy = X[B + 3 * i + 1] - X[A + 3 * i + 1], dz = X[B + 3 * i + 2] - X[A + 3 * i + 2], d2 = dx * dx + dy * dy + dz * dz, kr = kStar * Math.sqrt(d2); m += d2; f += kr > 1e-9 ? Math.sin(kr) / kr : 1; }
    msd[l - 1] += m / N; Fs[l - 1] += f / N; c2[l - 1]++; }
  for (let l = 0; l < LAG; l++) { msd[l] /= c2[l]; Fs[l] /= c2[l]; }
  const tt = [], yy = []; for (let l = 0; l < LAG; l++) { const t = (l + 1) * OGNI * DT; if (t >= T1 && t <= T2) { tt.push(t); yy.push(msd[l]); } }
  const mt = tt.reduce((a, b) => a + b, 0) / tt.length, my = yy.reduce((a, b) => a + b, 0) / yy.length, sl = tt.reduce((a, t, k) => a + (t - mt) * (yy[k] - my), 0) / tt.reduce((a, t) => a + (t - mt) ** 2, 0);
  Dmsd.push(sl / 6);
  const attraversa = (soglia) => { for (let l = 1; l < LAG; l++) if (Fs[l] <= soglia) { const t0 = l * OGNI * DT, t1 = (l + 1) * OGNI * DT; return t0 + ((Fs[l - 1] - soglia) / (Fs[l - 1] - Fs[l])) * (t1 - t0); } return NaN; };
  tauA.push(attraversa(1 / Math.E)); tDec.push(attraversa(1 / Math.sqrt(N))); FsTutte.push(Fs); vacfTutte.push(vacf);
  console.log(`corsa ${r}: D(MSD) = ${(Dmsd[r] * 1e4).toFixed(3)}·10⁻⁵ cm²/s, D(VACF) = ${(Dgk[r] * 1e4).toFixed(3)}·10⁻⁵ cm²/s, τ_α = ${(tauA[r] / 1000).toFixed(3)} ps, t_dec(1/√N) = ${(tDec[r] / 1000).toFixed(2)} ps`);
}
const ms = (a) => { const m = a.reduce((x, y) => x + y, 0) / a.length; return [m, Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1) / a.length)]; };
const [dm, de] = ms(Dmsd), [gm, ge] = ms(Dgk), [am, ae] = ms(tauA), [tm, te] = ms(tDec);
console.log(`\nD(MSD, ${T1 / 1000}–${T2 / 1000} ps) = ${(dm * 1e4).toFixed(3)} ± ${(de * 1e4).toFixed(3)} ·10⁻⁵ cm²/s   (pubblicato 6,5; tolleranza 3σ + 0,05 = ±${(3 * de * 1e4 + 0.05).toFixed(3)}: ${Math.abs(dm * 1e4 - 6.5) <= 3 * de * 1e4 + 0.05 ? 'DENTRO' : 'FUORI'})`);
console.log(`D(VACF, fino a ${(LAGV * DT) / 1000} ps) = ${(gm * 1e4).toFixed(3)} ± ${(ge * 1e4).toFixed(3)} ·10⁻⁵ cm²/s`);
console.log(`τ_α (F_s(k*) = 1/e) = ${(am / 1000).toFixed(3)} ± ${(ae / 1000).toFixed(3)} ps;  t_dec (F_s ≤ 1/√${N}) = ${(tm / 1000).toFixed(2)} ± ${(te / 1000).toFixed(2)} ps`);
const vm = vacfTutte[0].map((_, l) => vacfTutte.reduce((a, v) => a + v[l], 0) / R), fm = FsTutte[0].map((_, l) => FsTutte.reduce((a, v) => a + v[l], 0) / R);
console.log('VACF/VACF(0) a t (fs): ' + [0, 10, 20, 30, 50, 80, 100, 150, 200, 300, 500, 1000, 2000].map((t) => `${t}:${(vm[t / DT] / vm[0]).toFixed(3)}`).join(' '));
console.log('F_s(k*, t) a t (ps): ' + [0.05, 0.1, 0.2, 0.5, 1, 2, 3, 5, 10].map((t) => `${t}:${fm[Math.round((t * 1000) / (OGNI * DT)) - 1].toFixed(3)}`).join(' '));
