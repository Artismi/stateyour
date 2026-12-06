// test_vita_atmosfera.mjs — prototipo 7a: l'ossigeno atmosferico come serbatoio.
// Tolleranze fissate nel dossier 7a_ossigeno_atmosfera.md prima della misura. node strumenti/nodo.cjs test/test_vita_atmosfera.mjs
import { anossico, K_ESC, TMOL_PER_BAR, kW, stazionario, ossigenoAlTempo, Koxy, ossigenoDelPianeta, NOMINALI, O2_MODERNO } from '../src/vita/atmosfera.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };

prova('k_W = 0,021 (Claire et al. 2006)', Math.abs(kW() - 0.021) <= 0.0005, kW().toFixed(4));
{ const d = Math.abs(stazionario() / O2_MODERNO - 1); prova('stazionario moderno', d <= 1e-12, d.toExponential(1)); }
{
  // RK4 su dO/dt = S − k·O^{1/3} da O = 0 per 50 Ma (passo 100 anni; vicino a 0 la derivata di O^{1/3} è infinita ma O' è finito)
  const S = NOMINALI.FB - NOMINALI.FV - NOMINALI.FM, k = kW(), f = (O) => S - k * Math.cbrt(O);
  let O = 0, peggio = 0; const h = 100;
  for (let n = 1; n <= 500000; n++) {
    const k1 = f(O), k2 = f(O + (h / 2) * k1), k3 = f(O + (h / 2) * k2), k4 = f(O + h * k3); O += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    if (n % 50000 === 0) peggio = Math.max(peggio, Math.abs(ossigenoAlTempo(n * h) / O - 1));
  }
  prova('O(t) in forma chiusa = RK4', peggio <= 1e-6, `${peggio.toExponential(1)}; a 50 Ma O = ${(O / O2_MODERNO).toFixed(3)} del moderno`);
}
{
  const a = Koxy(NOMINALI), b = 18.4 / 3;
  prova('K_oxy moderno: 3,3 (nominali) e ~6 (Catling)', Math.abs(a / (10 / 3) - 1) <= 0.1 && Math.abs(b / 6 - 1) <= 0.1, `${a.toFixed(2)}, ${b.toFixed(2)}`);
}
{
  const ind = 'cosmo 1/prova pianeta', r1 = { [`${ind}/vita/fotosintesi_ossigenica`]: 1 };
  const no = ossigenoDelPianeta(ind, { FB: 10 }), si = ossigenoDelPianeta(ind, { FB: 10 }, r1), ridotto = ossigenoDelPianeta(ind, { FB: 10, FV: 6, FM: 6 }, r1);
  prova('rami e K_oxy', !no.ossico && no.Ostar === 0 && si.ossico && Math.abs(si.Ostar / O2_MODERNO - 1) < 1e-12 && !ridotto.ossico && ridotto.O(1e8) === 0 && si.peso === null);
}

// 6–8. stato anossico (aggiunte col 7a-bis, tolleranze fissate prima): coefficiente dell'eq. 19, 1,5·10⁻⁴ bar per Tmol/anno,
//      entro 5%; coefficiente dell'eq. 23, 1,2·10⁻¹¹ bar², entro 5%; esempio del testo (CH₄ = 0,003 bar → O₂ = 4·10⁻⁹ bar) entro 10%.
{
  const c19 = 1 / (K_ESC * TMOL_PER_BAR), c23 = 400 / (1e-3 * TMOL_PER_BAR * TMOL_PER_BAR);
  prova('eq. 19: CH₄ per Tmol/anno di riducenti in eccesso', Math.abs(c19 / 1.5e-4 - 1) <= 0.05, c19.toExponential(2));
  prova('eq. 23: O₂·CH₄ in bar²', Math.abs(c23 / 1.2e-11 - 1) <= 0.05, c23.toExponential(2));
  const a = anossico({ FB: 10, FV: 15, FM: 15, beta: 1 / 3 });
  prova('esempio del testo: CH₄ 0,003 bar, O₂ 4·10⁻⁹ bar', Math.abs(a.CH4bar / 0.003 - 1) <= 0.1 && Math.abs(a.O2bar / 4e-9 - 1) <= 0.1, `CH₄ ${a.CH4bar.toExponential(2)} bar, O₂ ${a.O2bar.toExponential(2)} bar`);
}

console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);
