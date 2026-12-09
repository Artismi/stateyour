// test_vita_moduli.mjs — moduli di cellule e chimica dentro la cellula (moduli.js, forme.js opzione modulo).
// Soglie fissate nel dossier 14_moduli_chimica.md prima della misura. node strumenti/nodo.cjs test/test_vita_moduli.mjs
import { createHash } from 'node:crypto';
import { mondo, passo, carbonio, statistiche, scenaVita, FISICA } from '../src/vita/forme.js';
import { apriModulo, chimicaModulo, raggioModulo, assorbimentoDiffusivo, PHI } from '../src/vita/moduli.js';
import { genomaDallaRAF, protocellula } from '../src/vita/cellula.js';
import { polimeroBinario, maxRAF } from '../src/vita/raf.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };
const base = (ind, modulo) => mondo({ indirizzo: ind, L: 2e-3, n: 10, C0: 1e-3, FC: 2e-12, T: 298.15, fondatori: 8, sigma: 0.1, modulo });

// 1. modulo = 1 è il modello di prima
{
  const W = base('cosmo 1/prova forme/esp 2', 1); for (let i = 0; i < 3000; i++) passo(W, 5);
  const h = createHash('sha256').update(JSON.stringify(statistiche(W)) + JSON.stringify(Array.from(scenaVita(W).punti.pos)) + carbonio(W)).digest('hex');
  prova('modulo = 1 identico al codice di prima', h === 'caeea38fa7291361b12fb7bed65ab3931f3265d288e59585de83a2634e8f6f73', h.slice(0, 12));
}
// 2. conservazione con modulo = 8
{
  const W = base('cosmo 1/prova moduli/otto', 8), C0 = carbonio(W); for (let i = 0; i < 2000; i++) passo(W, 5);
  const d = Math.abs((carbonio(W) - C0 - W.ingresso) / (C0 + W.ingresso)), s = statistiche(W);
  prova('carbonio conservato con modulo = 8', d <= 1e-9, `${d.toExponential(1)}; ${s.organismi} org, ${s.cellule} moduli = ${8 * s.cellule} cellule, taglia max ${s.tagliaMax} moduli`);
}
// 3. apertura di un modulo
const stato = Float64Array.from([0.3, -0.95, 0.999, 0, -0.2, 0.5, 0.1, -0.7, 0.9, -0.4]), a = 1e-6, n = 8, centro = [1e-4, 2e-4, 3e-4];
const ap = apriModulo({ indirizzo: 'cosmo 1/prova moduli/m', n, a, centro, stato });
{
  let em = 0, ev = 0, fuori = 0;
  for (let r = 0; r < stato.length; r++) { const m = ap.cellule.reduce((s, c) => s + c.stato[r], 0) / n, v = ap.cellule.reduce((s, c) => s + (c.stato[r] - m) ** 2, 0) / n; em = Math.max(em, Math.abs(m - stato[r])); ev = Math.max(ev, Math.abs(v - ap.varianza[r])); }
  for (const c of ap.cellule) if (Math.hypot(...c.p.map((x, q) => x - centro[q])) > ap.A || c.stato.some((x) => !(Math.abs(x) < 1))) fuori++;
  prova('apertura del modulo: n, media, varianza, posizioni', ap.cellule.length === n && em <= 1e-12 && ev <= 1e-12 && fuori === 0, `media ${em.toExponential(1)}, varianza ${ev.toExponential(1)}, σ² = ${Array.from(ap.varianza, (x) => x.toFixed(4)).join(' ')}`);
}
// 4. chimica: molecole conservate, concentrazione media
const rete = polimeroBinario(6, 2, 2 / (2 * 120), 'cosmo 1/prova cellula'), m = maxRAF(rete), raf = { cibo: rete.cibo, reazioni: m.reazioni.map((i) => rete.reazioni[i]) };
const { geni } = genomaDallaRAF(raf), cRif = Object.fromEntries(geni.map((x) => [x, 1e-6]));
{
  const ap20 = apriModulo({ indirizzo: 'cosmo 1/prova moduli/chimica', n: 20, a: 5e-6, centro, stato }), ch = chimicaModulo(ap20, stato, 5e-6, { geni, cRif, raf });
  let ok = true, ec = 0;
  geni.forEach((x, i) => { if (i >= stato.length) return; const S = ch.cellule.reduce((s, c) => s + c.specie[x].molecole, 0); if (S !== ch.modulo[x].molecole) ok = false;
    ec = Math.max(ec, Math.abs(ch.cellule.reduce((s, c) => s + c.specie[x].c, 0) / 20 - cRif[x] * (1 + stato[i])) / cRif[x]); });
  const c0 = ch.cellule[0], att = c0.reazioni.filter((r) => r.attiva === true).length, ign = c0.reazioni.filter((r) => r.attiva === null).length;
  prova('chimica: molecole conservate, concentrazione media', ok && ec <= 1e-12, `${ec.toExponential(1)}; cellula 0: ${geni.slice(0, 4).map((x) => `${x} ${c0.specie[x].molecole}`).join(', ')} molecole; reazioni attive ${att}, non note ${ign}, su ${raf.reazioni.length}; velocità null`);
}
// 5. assorbimento diffusivo del modulo
{
  const A = raggioModulo(n, a), J = assorbimentoDiffusivo(A, 1e-3), r = J / (n * assorbimentoDiffusivo(a, 1e-3)), atteso = n ** (-2 / 3) * PHI ** (-1 / 3);
  prova('assorbimento: 4πDAC, rapporto n^(−2/3)φ^(−1/3)', Math.abs(J / (4 * Math.PI * FISICA.D * A * 1e-3) - 1) <= 1e-12 && Math.abs(r / atteso - 1) <= 1e-12, `rapporto ${r.toFixed(4)}`);
}
// 6. costo per cellula-passo
{
  const tempo = (mod) => { const W = base('cosmo 1/prova moduli/tempo', mod); for (let i = 0; i < 1500; i++) passo(W, 5); let cel = 0; const t0 = process.hrtime.bigint(); for (let i = 0; i < 300; i++) { passo(W, 5); cel += W.organismi.reduce((s, O) => s + O.pos.length, 0) * mod; } return Number(process.hrtime.bigint() - t0) / cel; };
  const t1 = tempo(1), t8 = tempo(8);
  prova('costo per cellula-passo con modulo 8 ≤ 1/4', t8 <= t1 / 4, `${t1.toFixed(0)} ns contro ${t8.toFixed(0)} ns (×${(t1 / t8).toFixed(1)})`);
}
// 7. senza RAF la chimica è null
prova('senza RAF la chimica è null', chimicaModulo(ap, stato, a, null) === null && chimicaModulo(ap, stato, a, { geni: [], cRif: {} }) === null);

console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);
