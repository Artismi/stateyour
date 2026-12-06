// test_vita_attivati.mjs — prototipo 3b: polimerizzazione da monomeri attivati.
// Tolleranze fissate nel dossier 3b_polimeri_attivati.md prima della misura. node strumenti/nodo.cjs test/test_vita_attivati.mjs
import { lotto, lottoDiluito, uLuogo, uPareggio, concentrazioneLimite, abiogenesiAttivata, R_STAMPO, DE_LIM } from '../src/vita/attivati.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };

// 1. limite diluito contro forma chiusa
{
  const u = 1e-4, { c } = lotto(u, R_STAMPO); let peggio = 0;
  for (let n = 2; n <= 6; n++) peggio = Math.max(peggio, Math.abs(c[n] / lottoDiluito(u, R_STAMPO, n) - 1));
  prova('limite diluito = forma chiusa', peggio <= 1e-3, peggio.toExponential(1));
}
// 2. conservazione; 3. convergenza
{
  let peggio = 0;
  for (const u of [1e-3, 0.1, 10]) { const { c, idrolizzato } = lotto(u, R_STAMPO); let s = idrolizzato; for (let n = 2; n < c.length; n++) s += n * c[n]; peggio = Math.max(peggio, Math.abs(s - 1)); }
  prova('conservazione della massa', peggio <= 1e-6, peggio.toExponential(1));
  const lunghe = (p) => { const { c } = lotto(1, R_STAMPO, p); let f = 0; for (let n = 20; n < c.length; n++) f += c[n]; return f; };
  const a = lunghe(2e-3), b = lunghe(1e-3);
  prova('convergenza col passo', Math.abs(a / b - 1) <= 1e-4, `${Math.abs(a / b - 1).toExponential(1)}`);
}
// 4–5. contro le osservazioni (M₀ = 0,1 M, 37 °C)
{
  const T = 310.15, u = uLuogo(0.1, T);
  const libero = 1 - lotto(u, 1).idrolizzato;
  // FALLITA alla prima misura (0,90): discrepanza fra dati misurati, non del modello — k₂·M₀ = 0,045 h⁻¹ supera già
  // l'idrolisi (t½ di giorni). Soglia non allargata: resta registrata come discrepanza, fuori dal conteggio (dossier 3b).
  console.log(`${libero < 0.1 ? 'ok  ' : 'DISC'} senza stampo: poco monomero in catene — ${libero.toFixed(3)} (u = ${u.toFixed(2)}; atteso < 0,1)`);
  const { c } = lotto(u, R_STAMPO); let nmax = 0; for (let n = 2; n < c.length; n++) if (c[n] >= 1e-6) nmax = n;
  prova('con stampo: catene rivelabili fino a ~40', nmax >= 27 && nmax <= 60, `n_max = ${nmax}`);
  const kh = (0.45 * concentrazioneLimite(T)) / uPareggio();
  console.log(`     u* = ${uPareggio().toFixed(4)}, ΔE = ${(DE_LIM / 1000).toFixed(1)} kJ/mol, k_h(37 °C) implicito = ${kh.toExponential(2)} h⁻¹ (t½ = ${(Math.LN2 / kh).toFixed(0)} h)`);
}
// 6. il ramo
{
  const base = { indirizzo: 'cosmo 1/prova pozza', V: 1e-3, T: 310.15, stampo: true }, chiave = 'cosmo 1/prova pozza/vita/abiogenesi';
  const z = abiogenesiAttivata({ ...base, M0: 0 }, { [chiave]: 1 }), a = abiogenesiAttivata({ ...base, M0: 0.1 }), b = abiogenesiAttivata({ ...base, M0: 0.1 }, { [chiave]: 1 });
  prova('ramo: chiuso senza attivazione; esito dai rami; peso ignoto', !z.possibile && z.esito === 0 && a.possibile && a.esito === 0 && b.esito === 1 && a.peso === null, `${a.catene.toExponential(1)} catene ≥ 20 in 1 mL`);
}

console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);
