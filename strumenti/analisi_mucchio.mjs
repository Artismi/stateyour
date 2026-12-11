// analisi_mucchio.mjs — riassume strumenti/misure/mucchio_n1000.jsonl e applica P3 e P4 del dossier 5 §0.
import { readFileSync } from 'node:fs';
const righe = readFileSync(process.argv[2] ?? new URL('misure/mucchio_n1000.jsonl', import.meta.url), 'utf8').trim().split('\n').map(JSON.parse);
const RIF = { '5 0.2': [19.0, 1.55], '5 0.3': [23.0, 1.1], '5 0.4': [26.4, 0.2], '5 0.5': [27.1, 0.75], '5 0.6': [26.7, 0.7], '5 0.6 f8': [26.7, 1.2], '6 0.6': [24.8, 0.5], '7 0.6': [20.3, 0.9], '8 0.6': [16.9, 1.3] };
const gruppi = {};
for (const r of righe) { const k = `${r.nAng} ${r.mu}`; (gruppi[k] ??= { scartate: 0, f: [] }); if (r.svegli || r.intasati || r.h > 8 || r.sinistro.gradi == null || r.destro.gradi == null) { gruppi[k].scartate++; continue; } gruppi[k].f.push(r.sinistro.gradi, r.destro.gradi); }
const B = {}; let ok = true;
for (const [k, g] of Object.entries(gruppi)) {
  const n = g.f.length, m = g.f.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(g.f.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)), se = sd / Math.sqrt(n);
  B[k] = [m, se];
  for (const rk of [k, k + ' f8']) { if (!RIF[rk]) continue; const [tm, sm] = RIF[rk], soglia = 2 * Math.hypot(se, sm, 0.3), d = m - tm, passa = Math.abs(d) <= soglia; if (!passa) ok = false;
    console.log(`P3 ${rk.padEnd(9)} θ_B = ${m.toFixed(2)} ± ${se.toFixed(2)} (sd ${sd.toFixed(2)}, ${n} fianchi, ${g.scartate} corse scartate)  θ_M = ${tm} ± ${sm}  scarto ${d >= 0 ? '+' : ''}${d.toFixed(2)}  soglia ${soglia.toFixed(2)}  ${passa ? 'passa' : 'NON passa'}`); }
}
const diff = (x, y) => [B[x][0] - B[y][0], Math.hypot(B[x][1], B[y][1])];
let [d, s] = diff('5 0.4', '5 0.2'); console.log(`P4a crescita θ(0,4) − θ(0,2) = ${d.toFixed(2)} ± ${s.toFixed(2)}  ${d > 2 * s ? 'passa' : 'NON passa'}`); if (!(d > 2 * s)) ok = false;
[d, s] = diff('5 0.6', '5 0.5'); console.log(`P4b saturazione |θ(0,6) − θ(0,5)| = ${Math.abs(d).toFixed(2)} ± ${s.toFixed(2)}  ${Math.abs(d) <= 2 * s ? 'passa' : 'NON passa'}`); if (!(Math.abs(d) <= 2 * s)) ok = false;
[d, s] = diff('5 0.6', '8 0.6'); console.log(`P4c calo θ(5) − θ(8) = ${d.toFixed(2)} ± ${s.toFixed(2)}  ${d > 2 * s ? 'passa' : 'NON passa'}`); if (!(d > 2 * s)) ok = false;
console.log(ok ? 'tutte passano' : 'qualcuna non passa');
