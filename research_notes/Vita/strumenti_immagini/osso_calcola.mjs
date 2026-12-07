import { lamina, rimodella } from '/home/user/stateyour/src/vita/osso.js';
import { writeFileSync } from 'node:fs';
const casi = {};
for (const [nome, carico] of [['flessione', 'flessione'], ['trazione', 'trazione']]) {
  const P = lamina({ nx: 120, ny: 30, h: 0.3e-4, carico, D: 1e-4, tol: 1e-9, ell: 0.3e-4 }); const t0 = Date.now(); const r = rimodella(P, 240);
  casi[nome] = { nx: P.nx, ny: P.ny, rho: Array.from(P.rho), dm: r.storia.at(-1) }; console.log(nome, ((Date.now() - t0) / 1000).toFixed(0) + ' s', 'Δρ', r.storia.at(-1).toExponential(1));
}
writeFileSync(new URL('./casi.json', import.meta.url), JSON.stringify(casi));
