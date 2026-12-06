// test_vita_ecosistemi.mjs — prototipo 8: taglia limite dall'ossigeno e piramide trofica.
// Tolleranze fissate nel dossier 8_organismi_ecosistemi.md prima della misura. node strumenti/nodo.cjs test/test_vita_ecosistemi.mjs
import { raggioMassimo, ossigenoSciolto, consumoMinimo, pO2DaInventario, piramide, TE } from '../src/vita/ecosistemi.js';
import { D_O2 } from '../src/vita/profili.js';
import { O2_MODERNO } from '../src/vita/atmosfera.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };
const T = 298.15, pO2 = pO2DaInventario(O2_MODERNO), rhoC = 8000;

// 1. sfera: differenze finite su (1/r²)(r²C')' = M/D, C'(0) = 0, C(R) = C_s, con R = r_max → C(0) ≈ 0
{
  const R = raggioMassimo({ pO2, T, rhoC }), Cs = ossigenoSciolto(pO2, T), M = consumoMinimo(T, rhoC), N = 2000, h = R / N;
  // nodi i = 0..N−1 incogniti; i = 0 con la simmetria: 6(C1 − C0)/h² = M/D
  const a = new Float64Array(N), b = new Float64Array(N), c = new Float64Array(N), d = new Float64Array(N);
  b[0] = -6 / (h * h); c[0] = 6 / (h * h); d[0] = M / D_O2;
  for (let i = 1; i < N; i++) { const r = i * h; a[i] = 1 / (h * h) - 1 / (r * h); b[i] = -2 / (h * h); c[i] = 1 / (h * h) + 1 / (r * h); d[i] = M / D_O2; }
  d[N - 1] -= c[N - 1] * Cs; c[N - 1] = 0;
  for (let i = 1; i < N; i++) { const w = a[i] / b[i - 1]; b[i] -= w * c[i - 1]; d[i] -= w * d[i - 1]; }
  const C = new Float64Array(N); C[N - 1] = d[N - 1] / b[N - 1]; for (let i = N - 2; i >= 0; i--) C[i] = (d[i] - c[i] * C[i + 1]) / b[i];
  prova('sfera: C(0) = 0 al raggio massimo', Math.abs(C[0]) <= 1e-3 * Cs, `C(0)/C_s = ${(C[0] / Cs).toExponential(1)}; r_max = ${(R * 1e3).toFixed(2)} mm`);
}
// 2. scala
{ const a = raggioMassimo({ pO2, T }), b = raggioMassimo({ pO2: pO2 * 1e-5, T }), d = Math.abs(a / b / Math.sqrt(1e5) - 1); prova('r_max ∝ √pO₂', d <= 1e-12, d.toExponential(1)); }
// 3. conversione
prova('O₂ moderno → 0,2 ± 0,1 bar', pO2 >= 0.1 && pO2 <= 0.3, `${pO2.toFixed(3)} bar`);
// 4–5. piramide
{
  let uguali = true, monotona = true, prec = 0; const r = raggioMassimo({ pO2, T }), NPP = 1e-6;
  for (let k = 0; k < 50; k++) {
    const A = 10 ** ((14 * k) / 49), p = piramide({ NPP, A, T, r });
    let n = 0; while (NPP * TE ** n * A >= p.fabbisogno) n++; n = Math.max(1, n);
    if (n !== p.nMax) uguali = false; if (p.nMax < prec) monotona = false; prec = p.nMax;
  }
  prova('n_max in forma chiusa = conteggio', uguali);
  const base = piramide({ NPP, A: 1e6, T, r }).nMax, piuNPP = piramide({ NPP: 1e-5, A: 1e6, T, r }).nMax, menoO2 = piramide({ NPP, A: 1e6, T, r: raggioMassimo({ pO2: pO2 * 1e-3, T }) }).nMax;
  // (l'attesa «non decresce con pO₂» del dossier era sbagliata: meno O₂ → individui più piccoli → fabbisogno minore → catena
  //  non più corta. Si prova la proprietà giusta, dichiarata nel dossier)
  prova('n_max non decresce con A e NPP; con meno O₂ non si accorcia', monotona && piuNPP >= base && menoO2 >= base, `A = 10⁶ m²: ${base} livelli; con O₂ ×10⁻³ ${menoO2}`);
}

console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);
