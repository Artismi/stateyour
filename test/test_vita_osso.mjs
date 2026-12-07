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

// 5b. reclutamento di superficie: contorno più liscio
{
  const contorno = (P) => { let L = 0; const v = (i, j) => P.rho[j * P.nx + i] - 0.5;
    for (let j = 0; j < P.ny - 1; j++) for (let i = 0; i < P.nx - 1; i++) { const q = [v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1)], pts = [];
      const lati = [[0, 1, [0, 0], [1, 0]], [1, 2, [1, 0], [1, 1]], [2, 3, [1, 1], [0, 1]], [3, 0, [0, 1], [0, 0]]];
      for (const [a, b, A, B] of lati) if ((q[a] > 0) !== (q[b] > 0)) { const t = q[a] / (q[a] - q[b]); pts.push([A[0] + t * (B[0] - A[0]), A[1] + t * (B[1] - A[1])]); }
      for (let k = 0; k + 1 < pts.length; k += 2) L += Math.hypot(pts[k][0] - pts[k + 1][0], pts[k][1] - pts[k + 1][1]); }
    return L; };
  const a = lamina({ nx: 60, ny: 15, h: 0.6e-4, carico: 'flessione', tol: 1e-9 }), b = lamina({ nx: 60, ny: 15, h: 0.6e-4, carico: 'flessione', tol: 1e-9, ell: 0.6e-4 });
  rimodella(a, 160); rimodella(b, 160);
  const ra = contorno(b) / contorno(a), m = b.rho.reduce((s, x) => s + x, 0) / a.rho.reduce((s, x) => s + x, 0);
  prova('reclutamento di superficie: contorno più liscio (< 0,9)', ra < 0.9, `rapporto ${ra.toFixed(3)} (${contorno(a).toFixed(1)} → ${contorno(b).toFixed(1)} elementi); massa ×${m.toFixed(3)}`);
}

console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);
