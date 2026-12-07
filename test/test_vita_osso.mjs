// test_vita_osso.mjs — osso dal carico (osso.js). Soglie fissate nel dossier 15 (prova 5) prima della misura.
// node strumenti/nodo.cjs test/test_vita_osso.mjs
import { lamina, risolvi, rimodella, bordoCentro } from '../src/vita/osso.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };

// controllo del solutore: mensola omogenea, freccia contro Eulero–Bernoulli + taglio (Timoshenko) — si riporta
{
  const P = lamina({ carico: 'flessione', rho0: 1 }), { u } = risolvi(P), L = P.nx * P.h, H = P.ny * P.h, I = H ** 3 / 12, E = P.Emax;
  let v = 0; for (let j = 0; j <= P.ny; j++) v += u[2 * (j * (P.nx + 1) + P.nx) + 1] / (P.ny + 1);
  const eb = -(P.F * L ** 3) / (3 * E * I), tim = eb - (P.F * L) / ((5 / 6) * (E / (2 * (1 + P.nu))) * H);
  console.log(`     solutore: freccia ${v.toExponential(3)} m; Eulero–Bernoulli ${eb.toExponential(3)}, con taglio ${tim.toExponential(3)}`);
}
const Pf = lamina({ carico: 'flessione' }), rf = rimodella(Pf), Pt = lamina({ carico: 'trazione' }), rt = rimodella(Pt);
const bf = bordoCentro(Pf), bt = bordoCentro(Pt);
prova('flessione: osso ai bordi (bordo/centro > 1,5)', bf > 1.5, `${bf.toFixed(2)}; Δρ medio ultimo passo ${rf.storia.at(-1).toExponential(1)}`);
// la soglia del dossier è «uniforme»: la prima stesura controllava solo bt < 1,1 e faceva passare 0,010 (errore di scrittura della prova, corretto)
prova('trazione: osso uniforme (1/1,1 < bordo/centro < 1,1)', bt < 1.1 && bt > 1 / 1.1, `${bt.toFixed(3)}; Δρ medio ultimo passo ${rt.storia.at(-1).toExponential(1)}`);
const mappa = (P) => Array.from({ length: P.ny }, (_, j) => Array.from({ length: P.nx }, (_, i) => ' .:-=+*#%@'[Math.min(9, Math.floor(P.rho[(P.ny - 1 - j) * P.nx + i] * 10))]).join('')).join('\n     ');
console.log('     flessione (incastro a sinistra):\n     ' + mappa(Pf) + '\n     trazione:\n     ' + mappa(Pt));

console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);
