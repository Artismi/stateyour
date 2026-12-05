// test_raccordo.mjs — IL RACCORDO GUIDATO FRA DUE FINESTRE DELL'ACQUA (dinamica/raccordo.js, compito 2). Le proprietà che il
// metodo promette: (1) alla fine del raccordo lo stato guidato coincide con lo stato della finestra dopo, molecola per
// molecola secondo l'accoppiamento, entro il rumore d'arrotondamento: soglia derivata prima, 1/(ω_max·Δt)² unità intere
// (≤ 1 unità d'arrotondamento per passo, filtrata dall'oscillatore smorzato criticamente della differenza; ~10⁻⁷ Å); (2) funzione pura: due
// raccordi dagli stessi stati danno gli stessi interi; (3) l'accoppiamento è una permutazione delle mobili dello stesso tipo.
// (Il salto visivo, criterio del dossier §0.1, si misura con strumenti/salto_finestre.mjs: oggi NON passa, dossier §2.2.)
import { TEMPLATE_MW } from '../src/camera/acqua_mw.js';
import { creaStato, avanti, scatolaMW } from '../src/dinamica/mw_reversibile.js';
import { serie } from '../src/camera/eredita.js';
import { raccorda, kappaMassima, omegaDt } from '../src/dinamica/raccordo.js';
let ok = true; const prova = (nome, c, info = '') => { console.log(`${c ? 'ok ' : 'NO '} ${nome} ${info}`); if (!c) ok = false; };
const T = 298.15, { pos, L } = scatolaMW(TEMPLATE_MW), N = pos.length / 3;
const stato = (nome) => { const s = serie('prova raccordo', nome); let q = 0; const S = creaStato(pos, L, T, () => Math.min(1 - 1e-12, Math.max(1e-12, s(q++)))); for (let k = 0; k < 200; k++) avanti(S); return S; };
const A = stato('k'), B = stato('k+1'), passi = 600, kap = kappaMassima(T, 0.32);
const r1 = raccorda(A, B, passi, kap), r2 = raccorda(A, B, passi, kap);
let uguali = 0, dmax = 0; for (let i = 0; i < N; i++) for (let e = 0; e < 3; e++) { let d = r1.S.X[3 * i + e] - B.X[3 * r1.p[i] + e]; d -= 2 ** 32 * Math.round(d / 2 ** 32); if (d === 0) uguali++; dmax = Math.max(dmax, Math.abs(d)); }
const soglia = 1 / omegaDt(kap, 18.015) ** 2;
prova('alla fine il guidato è la finestra dopo, entro l\'arrotondamento', dmax <= soglia, `scarto massimo ${dmax} unità (${(dmax * A.u).toExponential(2)} Å) contro ${soglia.toFixed(1)}; ${uguali}/${3 * N} coordinate identiche`);
prova('funzione pura', r1.S.X.every((x, k) => x === r2.S.X[k]) && r1.S.V.every((v, k) => v === r2.S.V[k]));
prova('l\'accoppiamento è una permutazione', new Set(r1.p).size === N && r1.p.every((j) => j >= 0 && j < N));
console.log(ok ? 'tutte le prove passano' : 'QUALCHE PROVA NON PASSA'); if (!ok) process.exit(1);
