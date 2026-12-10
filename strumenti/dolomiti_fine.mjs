// dolomiti_fine.mjs — dossier 17 §14, seconda scala: una finestra di 1,6 km a 3,125 m ritagliata dal paesaggio grosso
// (misure/dol_grosso.json, altopiano.mjs con ALT_SCEN=dolomiti) attorno alla piattaforma. Il bordo della finestra ha le
// quote del grosso (condizione al contorno: l'acqua esce lì). Dentro, a ogni passo: fiumi (incisione e deposito), versanti,
// ghiaione portato via, blocchi. Senza sollevamento nella finestra (scelta: 2·10⁵ anni a 1,5 mm/anno sono 300 m, dichiarato).
// Uso: FINE_DIR=/percorso node strumenti/dolomiti_fine.mjs [anni=2e5] [dt=2000] [ogni=25]
import { readFileSync, writeFileSync } from 'node:fs';
import { dettaglia } from '../src/dinamica/dettaglio.js';
import { passoPaesaggio } from '../src/dinamica/paesaggio.js';
import { passoBlocchi, BLOCCHI, squadraBlocchi } from '../src/dinamica/blocchi.js';
import { ROERING } from '../src/dinamica/versanti.js';
import { sollevamentoAltopiano, stratiDolomiti } from './scenari.mjs';
const anni = Number(process.argv[2] || 2e5), dt = Number(process.argv[3] || 2000), ogni = Number(process.argv[4] || 25), dir = process.env.FINE_DIR;
const V = JSON.parse(readFileSync(new URL('misure/dol_grosso.json', import.meta.url))), nc = V.n, dxc = V.dx, r = 16, dx = dxc / r, n = 512, lato = n * dx;
const x0 = 3500 - lato / 2, y0 = 3200 - lato / 2, i0 = Math.round(x0 / dx), j0 = Math.round(y0 / dx), nf = nc * r;
const sG = stratiDolomiti(3500, 3200, 900, 600);
// nella finestra le coordinate partono da (x0, y0): facies e immersione si leggono nelle coordinate del grosso
const strati = { ...sG, facies: (u, x, y) => sG.facies(u, x + i0 * dx, y + j0 * dx), scarto: sG.scarto + Math.tan(sG.immersione) * i0 * dx };
const T0 = Date.now(), F = dettaglia(Float64Array.from(V.b), nc, dxc, r, 4.5, 7);
const bil = (A, x, y) => { const u = Math.min(nc - 1, Math.max(0, x / dxc - 0.5)), v = Math.min(nc - 1, Math.max(0, y / dxc - 0.5)), i = Math.min(nc - 2, Math.floor(u)), j = Math.min(nc - 2, Math.floor(v)), fx = u - i, fy = v - j; return (A[j * nc + i] * (1 - fx) + A[j * nc + i + 1] * fx) * (1 - fy) + (A[(j + 1) * nc + i] * (1 - fx) + A[(j + 1) * nc + i + 1] * fx) * fy; };
const solC = sollevamentoAltopiano(nc, dxc).map((u) => u * 1e6), dC = Float64Array.from(V.d);
const N = n * n, Z = new Float64Array(N), d = new Float64Array(N), sol = new Float64Array(N), fissi = new Uint8Array(N);
for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
  const k = j * n + i, x = (i0 + i + 0.5) * dx, y = (j0 + j + 0.5) * dx;
  Z[k] = F[(j0 + j) * nf + i0 + i]; d[k] = Math.max(0, bil(dC, x, y)); sol[k] = bil(solC, x, y);
  if (i === 0 || j === 0 || i === n - 1 || j === n - 1) fissi[k] = 1;
}
if (process.env.SQUADRA !== '0') { const q = squadraBlocchi(Z, d, n, dx, strati, sol); console.error(`squadratura: ΔV ${(q.dV / 1e6).toFixed(3)} Mm³`); } // §14.7
console.error(`finestra pronta (${((Date.now() - T0) / 1000).toFixed(0)} s)`);
// il riferimento della roccia nel passo del paesaggio: SOLLEVATO non c'è (U = 0), quindi lo scarto per cella va nello strato
// tramite la quota: si usa uno scarto medio (la variazione di sol nella finestra è dichiarata in §14)
let sm = 0; for (const v of sol) sm += v; sm /= N; const stratiP = { ...strati, scarto: strati.scarto - sm };
const stato = { Z, d, sol, massi: [] }, VERS = { ...ROERING, implicito: true, diagonali: true };
const salva = (t) => {
  writeFileSync(`${dir}/dol_Z_${t}.bin`, Buffer.from(Float32Array.from(Z).buffer));
  writeFileSync(`${dir}/dol_d_${t}.bin`, Buffer.from(Float32Array.from(d).buffer));
  writeFileSync(`${dir}/dol_${t}.json`, JSON.stringify({ n, dx, t, massi: stato.massi.map((m) => [+m.x.toFixed(2), +m.y.toFixed(2), +m.a.toFixed(2), +m.b.toFixed(2), +m.c.toFixed(2), +m.rot.toFixed(3)]) }));
  console.error(`salvato t = ${t}`);
};
salva(0);
for (let t = 0, p = 1; t < anni; t += dt, p++) {
  passoPaesaggio(Z, n, n, dx, dt, { K: 4e-5, m: 0.5, U: 0, versanti: VERS, Ac: 5e4, G: 1, strati: stratiP, ghiaione: { d, crolli: false }, fissi });
  const rr = passoBlocchi(stato, n, dx, dt, strati, { e: BLOCCHI.e / 1.295, minimo: 2, frammenti: true, ingombro: true, sisma: { a475: 0.1, k: 2.5 } });
  if (p % 5 === 0) console.error(`t ${t + dt} (${((Date.now() - T0) / 1000).toFixed(0)} s): cadute ${rr.cadute}, massi ${rr.massi}`);
  if (p % ogni === 0) salva(t + dt);
}
salva(anni);
