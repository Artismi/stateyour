// test_vita_giunti.mjs — articolazione dal movimento (giunti.js). Soglie fissate nel dossier 16 (16a) prima della misura.
// node strumenti/nodo.cjs test/test_vita_giunti.mjs
import { articolazione, sviluppa, superfici, curvatura } from '../src/vita/giunti.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };
const mappa = (G) => Array.from({ length: G.ny }, (_, j) => Array.from({ length: G.nx }, (_, i) => ' .:-=+*#%@'[Math.min(9, Math.floor(G.m[(G.ny - 1 - j) * G.nx + i] * 10))]).join('')).join('\n     ');
const esito = (G) => {
  let giunto = true; for (let j = 0; j < G.ny; j++) { let ok = false; for (let i = G.iS; i < G.iD; i++) if (G.m[j * G.nx + i] < 0.5) ok = true; if (!ok) giunto = false; }
  const { S, D } = superfici(G), cS = curvatura(S), cD = curvatura(D), q = (G.ny / 2) ** 2;
  return { giunto, cS, cD, forma: Math.sign(cS) === Math.sign(cD) && Math.abs(cS) * q > 0.5 && Math.abs(cD) * q > 0.5 };
};

for (const variante of ['A', 'B']) {
console.log(`  variante ${variante}`);
const fermo = articolazione({ movimento: false, variante }), sF = sviluppa(fermo);
prova('J1 senza movimento: fusione (m medio > 0,9)', sF.at(-1) > 0.9, sF.at(-1).toFixed(3));
for (const k of [0.5, 0.3, 1.0]) {
  const G = articolazione({ k, variante }), s = sviluppa(G), r = esito(G), q = (G.ny / 2) ** 2;
  const info = `m medio ${s.at(-1).toFixed(3)}; curvature ×(ny/2)²: sinistra ${(r.cS * q).toFixed(2)}, destra ${(r.cD * q).toFixed(2)} elementi`;
  if (k === 0.5) { prova('J2 con movimento: resta un giunto', r.giunto, info); prova('J3 superfici congruenti (convessa contro concava)', r.forma, info); console.log('     k = 0,5:\n     ' + mappa(G)); }
  else console.log(`     robustezza k = ${k}: giunto ${r.giunto}, forma ${r.forma}; ${info}`);
}
}

console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);
