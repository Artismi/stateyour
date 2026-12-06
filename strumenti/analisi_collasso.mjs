// analisi_collasso.mjs — applica M2–M4 del dossier 5 §3 a strumenti/misure/collasso_mpm.jsonl e stampa i confronti.
import { readFileSync } from 'node:fs';
const R = readFileSync(new URL(process.argv[2] ?? 'misure/collasso_mpm.jsonl', import.meta.url), 'utf8').trim().split('\n').map(JSON.parse);
const H = process.argv[3]; if (H) for (const r of R) r.corsa = r.fronti[H]; // fronte a spessore h_f (§7.2)
const E0 = R[0].E, serie = R.filter((r) => r.ris === 16 && r.E === E0).sort((a, b) => a.a - b.a);
let ok = true; const prova = (n, c, i = '') => { console.log(`${c ? 'passa    ' : 'NON passa'} ${n} ${i}`); if (!c) ok = false; };
prova('M2 zero saturazioni in tutte le corse', R.every((r) => !r.saturazioni[0] && !r.saturazioni[1]));
prova('M4 fronte fermo nell\'ultimo quarto', R.every((r) => r.fermo), R.filter((r) => !r.fermo).map((r) => `a=${r.a} ris=${r.ris}`).join(' '));
for (const r of serie) console.log(`  a = ${r.a}\t(L∞−L0)/L0 = ${r.corsa.toFixed(3)}\tH∞/L0 = ${r.altezza.toFixed(3)}\tparticelle ${r.n}\t${r.sec} s`);
// minimi quadrati per l'origine: y = k f(a)
const fit = (pts, f) => { const k = pts.reduce((s, r) => s + f(r.a) * r.corsa, 0) / pts.reduce((s, r) => s + f(r.a) ** 2, 0); return { k, rms: Math.sqrt(pts.reduce((s, r) => s + (r.corsa - k * f(r.a)) ** 2, 0) / pts.length) }; };
const lin = (a) => a, due3 = (a) => Math.cbrt(a * a);
const basso = serie.filter((r) => r.a <= 1.5), alto = serie.filter((r) => r.a >= 3);
const bl = fit(basso, lin), b23 = fit(basso, due3), al = fit(alto, lin), a23 = fit(alto, due3);
prova('M3 a ≤ 1,5: il lineare scarta meno', bl.rms < b23.rms, `rms lineare ${bl.rms.toFixed(3)} (k₁ = ${bl.k.toFixed(3)}), a^(2/3) ${b23.rms.toFixed(3)}`);
prova('M3 a ≥ 3: a^(2/3) scarta meno', a23.rms < al.rms, `rms a^(2/3) ${a23.rms.toFixed(3)} (k₂ = ${a23.k.toFixed(3)}), lineare ${al.rms.toFixed(3)}`);
// esponente libero sui punti a ≥ 3 (fit lineare di ln y su ln a)
const X = alto.map((r) => Math.log(r.a)), Y = alto.map((r) => Math.log(r.corsa)), n = X.length, mx = X.reduce((a, b) => a + b) / n, my = Y.reduce((a, b) => a + b) / n;
const sxx = X.reduce((s, x) => s + (x - mx) ** 2, 0), p = X.reduce((s, x, i) => s + (x - mx) * (Y[i] - my), 0) / sxx;
const res = Y.reduce((s, y, i) => s + (y - my - p * (X[i] - mx)) ** 2, 0), sp = Math.sqrt(res / (n - 2) / sxx);
console.log(`confronto: k₁ = ${bl.k.toFixed(2)} (Lube 1,2; Staron e Hinch 2,5); k₂ = ${a23.k.toFixed(2)} (1,9; 3,25); a* = (k₂/k₁)³ = ${((a23.k / bl.k) ** 3).toFixed(2)} (2,3); esponente libero a ≥ 3: ${p.toFixed(3)} ± ${sp.toFixed(3)} (2/3)`);
const a2 = R.filter((r) => r.a === 2 && r.E === E0).sort((x, y) => x.ris - y.ris);
if (a2.length === 3) { const [c8, c16, c32] = a2.map((r) => r.corsa), ordine = Math.log2(Math.abs((c8 - c16) / (c16 - c32))), rich = c32 + (c32 - c16) / (2 ** ordine - 1);
  console.log(`confronto: a = 2, risoluzioni 8/16/32: ${c8.toFixed(3)} ${c16.toFixed(3)} ${c32.toFixed(3)}; ordine osservato ${ordine.toFixed(2)}; Richardson ${rich.toFixed(3)}`); }
const e4 = R.find((r) => r.a === 2 && r.E !== E0), e1 = R.find((r) => r.a === 2 && r.ris === 16 && r.E === E0);
if (e4) console.log(`confronto: a = 2, E ×4: ${e4.corsa.toFixed(3)} contro ${e1.corsa.toFixed(3)} (${((e4.corsa / e1.corsa - 1) * 100).toFixed(1)} %)`);
console.log(ok ? 'M2–M4 passano' : 'qualcuna non passa');
