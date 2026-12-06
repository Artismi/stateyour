// analisi_versa_7b.mjs — dossier 5 §7.4: P5′ (due coppie consecutive compatibili), poi P3 e P4 su θ(Q*/4).
import { readFileSync } from 'node:fs';
const leggi = (f) => readFileSync(new URL('misure/' + f, import.meta.url), 'utf8').trim().split('\n').map(JSON.parse);
const R = [...leggi('versa_n1000.jsonl'), ...leggi('versa_n1000_Q2.5.jsonl'), ...leggi('versa_n1000_Q1.25.jsonl')];
const RIF = { '5 0.2': [19.0, 1.55], '5 0.3': [23.0, 1.1], '5 0.4': [26.4, 0.2], '5 0.5': [27.1, 0.75], '5 0.6': [26.7, 0.7], '6 0.6': [24.8, 0.5], '7 0.6': [20.3, 0.9], '8 0.6': [16.9, 1.3] };
const stat = (k, Q) => { const f = []; let sc = 0; for (const r of R) if (`${r.nAng} ${r.mu}` === k && r.Q === Q) { if (r.svegli || r.sinistro.gradi == null || r.destro.gradi == null) { sc++; continue; } f.push(r.sinistro.gradi, r.destro.gradi); }
  if (f.length < 2) return null; const m = f.reduce((a, b) => a + b) / f.length, sd = Math.sqrt(f.reduce((a, b) => a + (b - m) ** 2, 0) / (f.length - 1)); return { m, se: sd / Math.sqrt(f.length), n: f.length, sc }; };
const QQ = [40, 20, 10, 5, 2.5, 1.25], scelto = {}; let p3 = 0;
const comp = (a, b) => a && b && Math.abs(a.m - b.m) <= 2 * Math.hypot(a.se, b.se);
for (const k of Object.keys(RIF)) {
  const s = QQ.map((Q) => stat(k, Q));
  console.log(`${k}: ` + s.map((x, i) => x ? `${QQ[i]}:${x.m.toFixed(2)}±${x.se.toFixed(2)}${x.sc ? `(${x.sc}s)` : ''}` : `${QQ[i]}:—`).join(' '));
  let i = 0; for (; i < QQ.length - 2; i++) if (comp(s[i], s[i + 1]) && comp(s[i + 1], s[i + 2])) break;
  if (i === QQ.length - 2) { console.log('   P5′ NON converge'); continue; }
  const b = s[i + 2]; scelto[k] = b; const [tm, sm] = RIF[k], soglia = 2 * Math.hypot(b.se, sm, 0.3), d = b.m - tm;
  const passa = Math.abs(d) <= soglia; if (passa) p3++;
  console.log(`   P5′ Q* = ${QQ[i]}; θ(Q*/4) = ${b.m.toFixed(2)} ± ${b.se.toFixed(2)}  θ_M = ${tm} ± ${sm}  scarto ${d.toFixed(2)}  soglia ${soglia.toFixed(2)}  P3 ${passa ? 'passa' : 'NON passa'}`);
}
console.log(`P3 passa in ${p3} righe su ${Object.keys(RIF).length}; convergono ${Object.keys(scelto).length}`);
const df = (x, y) => scelto[x] && scelto[y] ? [scelto[x].m - scelto[y].m, Math.hypot(scelto[x].se, scelto[y].se)] : [NaN, NaN];
let [d, s] = df('5 0.4', '5 0.2'); console.log(`P4a ${d.toFixed(2)} ± ${s.toFixed(2)} ${d > 2 * s ? 'passa' : 'NON passa'}`);
[d, s] = df('5 0.6', '5 0.5'); console.log(`P4b ${Math.abs(d).toFixed(2)} ± ${s.toFixed(2)} ${Math.abs(d) <= 2 * s ? 'passa' : 'NON passa'}`);
[d, s] = df('5 0.6', '8 0.6'); console.log(`P4c ${d.toFixed(2)} ± ${s.toFixed(2)} ${d > 2 * s ? 'passa' : 'NON passa'}`);
