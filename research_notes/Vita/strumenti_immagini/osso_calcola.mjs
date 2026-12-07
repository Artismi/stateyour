import { lamina, rimodella } from '/home/user/stateyour/src/vita/osso.js';
import { writeFileSync } from 'node:fs';
const casi = {};
for (const [nome, carico] of [['flessione', 'flessione'], ['trazione', 'trazione']]) {
  const P = lamina({ nx: 60, ny: 15, h: 0.6e-4, carico, D: 1e-4, tol: 1e-9 }); const t0 = Date.now(); const r = rimodella(P, 160);
  casi[nome] = { nx: P.nx, ny: P.ny, rho: Array.from(P.rho), dm: r.storia.at(-1) }; console.log(nome, ((Date.now() - t0) / 1000).toFixed(0) + ' s', 'Δρ', r.storia.at(-1).toExponential(1));
}
writeFileSync('casi.json', JSON.stringify(casi));
