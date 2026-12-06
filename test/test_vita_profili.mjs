// test_vita_profili.mjs — prototipo 6b: profili di O₂ e H₂S nel tappeto.
// Tolleranze fissate nel dossier 6b_tappeti_ossigeno_solfuro.md prima della misura. node strumenti/nodo.cjs test/test_vita_profili.mjs
import { profilo, D_O2, RHO_TAPPETO } from '../src/vita/profili.js';
import { biomassaTappeto } from '../src/vita/tappeti.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };
const T = 303.15, X = biomassaTappeto({ tipo: 'ossigenico', T, Tstella: 5772, I: 340 });
const solar = (rho, I) => profilo({ tipo: 'ossigenico', X, rho, T, Tstella: 5772, I, O0: 0.2, Sb: 0.05 });

// 1. forma chiusa contro differenze finite (stesso z*)
{
  const p = solar(2000, 1000), N = 2000, h = p.zf / N, rhs = (z) => (-p.E.reduce((s, e, i) => s + (e * p.a[i] * Math.exp(-p.a[i] * z)) / p.nq, 0) + p.R0) / D_O2;
  // Thomas su O_{k−1} − 2O_k + O_{k+1} = h²·rhs, O_0 = O0, O_N = 0
  const n = N - 1, cp = new Float64Array(n), dp = new Float64Array(n);
  for (let k = 0; k < n; k++) { let d = h * h * rhs((k + 1) * h); if (k === 0) d -= 0.2; const m = -2 - (k ? cp[k - 1] : 0); cp[k] = 1 / m; dp[k] = (d - (k ? dp[k - 1] : 0)) / m; }
  const O = new Float64Array(n); for (let k = n - 1; k >= 0; k--) O[k] = dp[k] - cp[k] * (k < n - 1 ? O[k + 1] : 0);
  const Ofd = Math.max(0.2, ...O), d = Math.abs(Ofd / p.Omax - 1);
  prova('forma chiusa = differenze finite', d <= 1e-4, d.toExponential(1));
}
// 2. bilancio
{
  const p = solar(2000, 1000), prod = p.E.reduce((s, e, i) => s + (e / p.nq) * -Math.expm1(-p.a[i] * p.zf), 0), net = prod - p.R0 * p.zf;
  const d = Math.abs((p.flussoSu + p.flussoSolfuro) / net - 1);
  prova('bilancio di O₂', d <= 1e-9, d.toExponential(1));
}
// 3. notte senza solfuro
{
  const p = profilo({ tipo: 'ossigenico', X, rho: 2000, T, Tstella: 5772, I: 0, O0: 0.2, Sb: 0 }), att = Math.sqrt((2 * D_O2 * 0.2) / p.R0), d = Math.abs(p.zf / att - 1);
  prova('notte: penetrazione = √(2DO₀/R₀)', d <= 1e-9, `${(p.zf * 1e3).toFixed(3)} mm, ${d.toExponential(1)}`);
}
// 4–5. Solar Lake
{
  const [a, b] = RHO_TAPPETO.map((r) => solar(r, 1000)), lo = Math.min(a.Omax, b.Omax) / 2, hi = Math.max(a.Omax, b.Omax) * 2;
  prova('Solar Lake: 1400 µM dentro la banda', 1.4 >= lo && 1.4 <= hi, `O_max ${(a.Omax * 1e3).toFixed(0)}–${(b.Omax * 1e3).toFixed(0)} µM a ${(a.zOmax * 1e3).toFixed(2)}–${(b.zOmax * 1e3).toFixed(2)} mm; fronte ${(a.zf * 1e3).toFixed(2)}–${(b.zf * 1e3).toFixed(2)} mm`);
  const notte = RHO_TAPPETO.map((r) => solar(r, 0));
  prova('di notte il solfuro sale', notte[0].zf < a.zf && notte[1].zf < b.zf, `fronte di notte ${(notte[0].zf * 1e3).toFixed(3)}–${(notte[1].zf * 1e3).toFixed(3)} mm`);
  console.log(`     scala di convivenza √(D·21 s) = ${(Math.sqrt(D_O2 * 21) * 1e3).toFixed(2)} mm (misurata 0,25)`);
}

console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);
