// test_vita_organismi.mjs — prototipo 5: energia del luogo, resa e mantenimento, biomassa e cellule.
// Tolleranze fissate nel dossier 5_primi_organismi.md prima del codice. node strumenti/nodo.cjs test/test_vita_organismi.mjs
import { CATABOLISMI, energiaLibera, standard, dissipazione, mantenimento, biomassa, celluleNelLuogo } from '../src/vita/organismi.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };

// 1. ΔG°′ (pH 7, gas a 1 bar, 25 °C) contro Thauer, Jungermann e Decker 1977 (Bacteriol. Rev. 41, 100): metanogenesi −131,
//    acetogenesi −95, solfatoriduzione −152, ossidazione dell'idrogeno −237 kJ/mol; entro 3 kJ/mol
{
  const attese = { metanogenesi: -131, acetogenesi: -95, solfatoriduzione: -152, idrogenoOssidazione: -237 };
  for (const [k, v] of Object.entries(attese)) { const g = energiaLibera(CATABOLISMI[k], 298.15, { 'H+(aq)': 1e-7 }); prova(`ΔG°′ ${k}`, Math.abs(g - v) <= 3, `${g.toFixed(1)} contro ${v}`); }
  prova('Gibbs–Helmholtz: a 25 °C è ΔG°', standard(CATABOLISMI.metanogenesi, 298.15).G === -50.72 - 2 * 237.13 + 394.36);
}
// 2. resa e mantenimento contro la tabella 4 di IOP Conf. Ser. 1143, 012016: glucosio (c = 6, γ = 4) 236,051 kJ/C-mol;
//    mantenimento a 310 K con μ = 0,097/h: 138,491 kJ/C-mol; entro 0,1
{
  const D = dissipazione(6, 4), M = mantenimento(310) / 0.097;
  prova('dissipazione del glucosio', Math.abs(D - 236.051) <= 0.1, D.toFixed(3));
  prova('mantenimento a 310 K', Math.abs(M - 138.491) <= 0.1, M.toFixed(3));
}
// 3. biomassa stazionaria: forma chiusa contro dX/dt = (P − mX)/D − dX integrata (RK4) fino a 30 tempi propri; 10⁻⁹ relativo
{
  const b = biomassa({ J: 1e-12, dG: -40, T: 330, ricambio: 1e-7 }), k = b.m / b.D + 1e-7, f = (X) => (b.P - b.m * X) / b.D - 1e-7 * X;
  let X = 0; const passi = 20000, h = 30 / k / passi; for (let i = 0; i < passi; i++) { const a1 = f(X), a2 = f(X + h * a1 / 2), a3 = f(X + h * a2 / 2), a4 = f(X + h * a3); X += h * (a1 + 2 * a2 + 2 * a3 + a4) / 6; }
  prova('biomassa: forma chiusa = integrata', Math.abs(X / b.X - 1) <= 1e-9, `${b.X.toExponential(4)} C-mol/L (scarto ${Math.abs(X / b.X - 1).toExponential(1)})`);
}
// 4. limite energetico: |ΔG| = 5 → niente; 15 → incerto; 40 → vivibile
{
  const s = [5, 15, 40].map((g) => biomassa({ J: 1e-12, dG: -g, T: 298 }).stato).join(',');
  prova('limite energetico', s === 'no,incerto,vivibile', s);
}
// 5. cellule: media di Poisson entro 3 errori standard (400 indirizzi), e lo stesso indirizzo dà lo stesso numero
{
  const X = 1e-6, V = 1e-9, g = 20e-15, lam = (X * 12.011 * V) / g, N = 400, xs = [];
  for (let s = 0; s < N; s++) xs.push(celluleNelLuogo(X, V, g, `cellule ${s}`));
  const m = xs.reduce((a, b) => a + b) / N;
  prova('cellule: Poisson per indirizzo', Math.abs(m - lam) <= 3 * Math.sqrt(lam / N) && celluleNelLuogo(X, V, g, 'cellule 7') === xs[7], `${m.toFixed(1)} contro ${lam.toFixed(1)}`);
}
console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);
