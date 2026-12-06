// test_vita_profili.mjs — prototipo 6b: profili di O₂ e H₂S nel tappeto.
// Tolleranze fissate nel dossier 6b_tappeti_ossigeno_solfuro.md prima della misura. node strumenti/nodo.cjs test/test_vita_profili.mjs
import { profilo, D_O2, RHO_TAPPETO, K_PAR_TAPPETO, rhoDaZonaFotica } from '../src/vita/profili.js';
import { biomassaTappeto } from '../src/vita/tappeti.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };
const T = 303.15, X = biomassaTappeto({ tipo: 'ossigenico', T, Tstella: 5772, I: 340 });
const solar = (rho, I, Ek) => profilo({ tipo: 'ossigenico', X, rho, T, Tstella: 5772, I, O0: 0.2, Sb: 0.05, Ek });
// prove 1–2: la forma chiusa (Ek = Infinity), come fissate in origine

// 1. forma chiusa contro differenze finite (stesso z*)
{
  const p = solar(2000, 1000, Infinity), N = 2000, h = p.zf / N, rhs = (z) => (-p.E.reduce((s, e, i) => s + (e * p.a[i] * Math.exp(-p.a[i] * z)) / p.nq, 0) + p.R0) / D_O2;
  // Thomas su O_{k−1} − 2O_k + O_{k+1} = h²·rhs, O_0 = O0, O_N = 0
  const n = N - 1, cp = new Float64Array(n), dp = new Float64Array(n);
  for (let k = 0; k < n; k++) { let d = h * h * rhs((k + 1) * h); if (k === 0) d -= 0.2; const m = -2 - (k ? cp[k - 1] : 0); cp[k] = 1 / m; dp[k] = (d - (k ? dp[k - 1] : 0)) / m; }
  const O = new Float64Array(n); for (let k = n - 1; k >= 0; k--) O[k] = dp[k] - cp[k] * (k < n - 1 ? O[k + 1] : 0);
  const Ofd = Math.max(0.2, ...O), d = Math.abs(Ofd / p.Omax - 1);
  prova('forma chiusa = differenze finite', d <= 1e-4, d.toExponential(1));
}
// 2. bilancio
{
  const p = solar(2000, 1000, Infinity), prod = p.E.reduce((s, e, i) => s + (e / p.nq) * -Math.expm1(-p.a[i] * p.zf), 0), net = prod - p.R0 * p.zf;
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
  // registrazione: modello «solo pigmenti», respinto (dossier 6b); fuori dal conteggio
  console.log((1.4 >= lo && 1.4 <= hi ? 'ok   ' : 'DISC ') + 'Solar Lake, solo pigmenti: 1400 µM dentro la banda — ' +  `O_max ${(a.Omax * 1e3).toFixed(0)}–${(b.Omax * 1e3).toFixed(0)} µM a ${(a.zOmax * 1e3).toFixed(2)}–${(b.zOmax * 1e3).toFixed(2)} mm; fronte ${(a.zf * 1e3).toFixed(2)}–${(b.zf * 1e3).toFixed(2)} mm`);
  const notte = RHO_TAPPETO.map((r) => solar(r, 0));
  prova('di notte il solfuro sale', notte[0].zf < a.zf && notte[1].zf < b.zf, `fronte di notte ${(notte[0].zf * 1e3).toFixed(3)}–${(notte[1].zf * 1e3).toFixed(3)} mm`);
  console.log(`     scala di convivenza √(D·21 s) = ${(Math.sqrt(D_O2 * 21) * 1e3).toFixed(2)} mm (misurata 0,25)`);
}

// 6–7. (aggiunte con la saturazione, tolleranze fissate prima di misurarle) la quadratura con E_k enorme ritrova la forma
//      chiusa entro 10⁻⁶ su O_max; con E_k misurato il bilancio flusso in cima + solfuro = −D·(G′(z*) − G′(0)) − R₀z* entro 10⁻⁶.
{
  const c = solar(2000, 1000, Infinity), q = solar(2000, 1000, 1e12), d = Math.abs(q.Omax / c.Omax - 1);
  prova('quadratura = forma chiusa senza saturazione', d <= 1e-6, d.toExponential(1));
  const cb = profilo({ tipo: 'ossigenico', X, rho: 2000, T, Tstella: 5772, I: 1000, O0: 0.2, Sb: 0.05, Ek: Infinity, Kpar: 5e3 }), qb = profilo({ tipo: 'ossigenico', X, rho: 2000, T, Tstella: 5772, I: 1000, O0: 0.2, Sb: 0.05, Ek: 1e12, Kpar: 5e3 }), db = Math.abs(qb.Omax / cb.Omax - 1);
  prova('quadratura = forma chiusa, con attenuazione di fondo', db <= 1e-6 && cb.Kbg > 0, db.toExponential(1));
  const p = solar(2000, 1000), net = -D_O2 * (p.dG(p.zf) - p.dG(0)) - p.R0 * p.zf, e = Math.abs((p.flussoSu + p.flussoSolfuro) / net - 1);
  prova('bilancio con saturazione', e <= 1e-6, e.toExponential(1));
}

// 8. (aggiunta dopo il fallimento della 4, soglia fissata prima di misurare) ρ dalla zona fotica misurata (PAR all'1% a
//    0,6 mm, Kühl et al. 1997) invece che dalla banda: O_max di Solar Lake entro un fattore 2 da 1400 µM, cioè in [0,7, 2,8] mM.
{
  const rho = rhoDaZonaFotica('ossigenico', 5772), p = solar(rho, 1000);
  console.log((p.Omax >= 0.7 && p.Omax <= 2.8 ? 'ok   ' : 'DISC ') + 'Solar Lake, solo pigmenti, ρ dalla zona fotica — ' + `ρ = ${rho.toFixed(0)} C-mol/m³, O_max ${(p.Omax * 1e3).toFixed(0)} µM a ${(p.zOmax * 1e3).toFixed(2)} mm, fronte ${(p.zf * 1e3).toFixed(2)} mm`);
}

// 9. (fissata prima di misurare) attenuazione di fondo dal K_PAR misurato (4,54–6,3 mm⁻¹): 1400 µM dentro
//    [min O_max, max O_max] sui quattro estremi (ρ, K), ciascun estremo allargato di un fattore 2 (la stessa regola della 4).
{
  const v = []; for (const rho of RHO_TAPPETO) for (const K of K_PAR_TAPPETO) { const p = profilo({ tipo: 'ossigenico', X, rho, T, Tstella: 5772, I: 1000, O0: 0.2, Sb: 0.05, Kpar: K }); v.push(p); }
  const om = v.map((p) => p.Omax), lo = Math.min(...om) / 2, hi = Math.max(...om) * 2;
  prova('Solar Lake con K_PAR misurato', 1.4 >= lo && 1.4 <= hi, `O_max ${v.map((p) => (p.Omax * 1e3).toFixed(0)).join(', ')} µM; fronte ${v.map((p) => (p.zf * 1e3).toFixed(2)).join(', ')} mm; K_bg ${v.map((p) => (p.Kbg / 1e3).toFixed(1)).join(', ')} /mm`);
}

console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);
