// test_forze_wasm.mjs — IL NUCLEO DELLE FORZE IN WEBASSEMBLY DÀ GLI STESSI BIT DI JAVASCRIPT (compito 3). Soglia esatta, fissata
// prima: posizioni, velocità e forze identiche bit per bit dopo ogni passo, per il modulo scalare e per quello SIMD, in
// (1) la scatola periodica d'acqua (1000 molecole, 298 K) e (2) lo spazio aperto con una regione mobile, il contorno fermo e
// ioni Na⁺ e Cl⁻ (le triplette miste, la Yukawa in JS dopo il nucleo); più (3) avanti e indietro col nucleo ridanno lo stato;
// (4) la pelle delle liste dei vicini non cambia i bit.
import { readFileSync } from 'node:fs';
import { TEMPLATE_MW } from '../src/camera/acqua_mw.js';
import { creaStato, avanti, indietro, scatolaMW, usaNucleo } from '../src/dinamica/mw_reversibile.js';
import { caricaForzeWasm } from '../src/dinamica/forze_wasm.js';
import { serie } from '../src/camera/eredita.js';
let ok = true; const prova = (nome, c, info = '') => { console.log(`${c ? 'ok ' : 'NO '} ${nome} ${info}`); if (!c) ok = false; };
const T = 298.15, { pos, L } = scatolaMW(TEMPLATE_MW), N = pos.length / 3;
const r = (nome) => { const s = serie('prova forze wasm', nome); let q = 0; return () => Math.min(1 - 1e-12, Math.max(1e-12, s(q++))); };
const nuclei = {}; for (const v of ['scalare', 'simd']) nuclei[v] = await caricaForzeWasm(readFileSync(new URL(`../src/dinamica/wasm/forze_mw_${v}.wasm`, import.meta.url)));
const aperta = () => { const c = [L / 2, L / 2, L / 2], mob = new Uint8Array(N), tipi = new Uint8Array(N); let ioni = 0;
  for (let i = 0; i < N; i++) { const d = Math.hypot(pos[3 * i] - c[0], pos[3 * i + 1] - c[1], pos[3 * i + 2] - c[2]); if (d < 9) { mob[i] = 1; if (ioni < 12 && i % 7 === 0) tipi[i] = 1 + (ioni++ % 2); } else if (d > 14) mob[i] = 2; }
  const tieni = [...mob.keys()].filter((i) => mob[i] < 2), p = new Float64Array(3 * tieni.length); tieni.forEach((i, q) => p.set(pos.subarray(3 * i, 3 * i + 3), 3 * q));
  return creaStato(p, 0, T, r('aperta'), { mobili: Uint8Array.from(tieni, (i) => mob[i]), tipi: Uint8Array.from(tieni, (i) => tipi[i]) }); };
const casi = { periodica: () => creaStato(pos, L, T, r('periodica')), aperta };
for (const [nome, fa] of Object.entries(casi)) {
  const PASSI = 150; usaNucleo(null); const J = fa(), Fj = [];
  for (let n = 0; n < PASSI; n++) { avanti(J); Fj.push(J.F.slice()); }
  for (const [v, nu] of Object.entries(nuclei)) {
    usaNucleo(nu); const W = fa(); let uguali = true, primo = -1;
    for (let n = 0; n < PASSI && uguali; n++) { avanti(W); if (!W.F.every((f, k) => Object.is(f, Fj[n][k]))) { uguali = false; primo = n; } }
    uguali = uguali && W.X.every((x, k) => x === J.X[k]) && W.V.every((x, k) => x === J.V[k]) && Object.is(W.E, J.E);
    prova(`${nome}, ${v}: ${PASSI} passi, stessi bit di JS (forze a ogni passo, X, V, E alla fine)`, uguali, primo >= 0 ? `primo passo diverso: ${primo}` : `(N = ${J.N}, mobili ${J.nMob}, ioni ${J.ioni.length})`);
    for (let n = 0; n < PASSI; n++) indietro(W);
    const S0 = fa(); prova(`${nome}, ${v}: ${PASSI} passi indietro col nucleo ridanno lo stato di partenza`, W.X.every((x, k) => x === S0.X[k]) && W.V.every((x, k) => x === S0.V[k]));
  }
}
// (4) la pelle delle liste non cambia un bit (ordine canonico, ogni coppia controllata con r < rc): 1, 2 e 3 Å, col nucleo SIMD
{ usaNucleo(nuclei.simd); const st = [1, 2, 3].map((p) => { const S = casi.periodica(); S.pelle = p; for (let n = 0; n < 100; n++) avanti(S); return S; });
  prova('la pelle delle liste (1, 2, 3 Å) non cambia i bit', st.every((S) => S.X.every((x, k) => x === st[0].X[k]) && S.V.every((v, k) => v === st[0].V[k]))); }
usaNucleo(null);
console.log(ok ? 'tutte le prove passano' : 'QUALCHE PROVA NON PASSA'); if (!ok) process.exit(1);
