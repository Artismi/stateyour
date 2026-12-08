// test_vita_scambio.mjs — quando serve un organo di respirazione (scambio.js). Soglie nel dossier 15b, fissate prima.
// node strumenti/nodo.cjs test/test_vita_scambio.mjs
import { superficieRichiesta, massaCritica, serveOrgano, metabolismo, pelle, salto, DELTA, DELTA_PELLE } from '../src/vita/scambio.js';
import { D_O2, KJ_PER_O2 } from '../src/vita/profili.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };

{ const M = 2.3, d = 5e-6, A = superficieRichiesta(M, { delta: d }), B = (A * D_O2 * salto() / d) * KJ_PER_O2 * 1e3;
  prova('S1 identità di Fick', Math.abs(B / metabolismo(M) - 1) <= 1e-12, (B / metabolismo(M) - 1).toExponential(1)); }
{ let e = 0;
  for (const termia of ['endotermo', 'ectotermo']) for (const delta of DELTA) {
    const Mc = massaCritica({ termia, delta }), f = (lm) => superficieRichiesta(Math.exp(lm), { termia, delta }) - pelle(Math.exp(lm));
    let lo = -200, hi = 200; for (let i = 0; i < 300; i++) { const m = (lo + hi) / 2; if (f(lo) * f(m) <= 0) hi = m; else lo = m; }
    e = Math.max(e, Math.abs(Math.exp((lo + hi) / 2) / Mc - 1)); }
  prova('S2 massa critica: forma chiusa = bisezione', e <= 1e-9, e.toExponential(1)); }
{ let ok = true; for (const termia of ['endotermo', 'ectotermo']) for (const delta of DELTA) { const Mc = massaCritica({ termia, delta }); if (serveOrgano(0.5 * Mc, { termia, delta }).serve || !serveOrgano(2 * Mc, { termia, delta }).serve) ok = false; }
  prova('S3 sotto M* la pelle basta, sopra serve un organo', ok); }
{ const ok = DELTA.every((delta) => massaCritica({ termia: 'endotermo', delta }) < massaCritica({ termia: 'ectotermo', delta }));
  prova('S4 endotermi: massa critica più piccola', ok); }
const f = (x) => (x < 1e-3 ? `${(x * 1e6).toPrecision(3)} mg` : x < 1 ? `${(x * 1e3).toPrecision(3)} g` : `${x.toPrecision(3)} kg`);
console.log(`     S5 banda di M* (aria, 0,21 bar, 25 °C): endotermi ${DELTA.map((d) => f(massaCritica({ delta: d }))).join(' – ')}; ectotermi ${DELTA.map((d) => f(massaCritica({ termia: 'ectotermo', delta: d }))).join(' – ')} (δ = 1 e 20 µm)`);
console.log(`     S6 con lo spessore misurato della pelle (31–41 µm): endotermi ${DELTA_PELLE.map((d) => f(massaCritica({ delta: d }))).join(' – ')}; ectotermi ${DELTA_PELLE.map((d) => f(massaCritica({ termia: 'ectotermo', delta: d }))).join(' – ')}`);
console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);
