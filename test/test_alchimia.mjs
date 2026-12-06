// test_alchimia.mjs — AlChemy (soglie nel dossier research_notes/Ricerca e sviluppo/10_alchemy.md, fissate prima):
// Al1 nucleo del λ-calcolo (uguaglianze esatte); Al3 determinismo. Al2 (chiusura) si applica
// agli stati finali delle serie in strumenti/alchimia.mjs.
import { V, L, A, normalizza, scrivi, numerale } from '../src/dinamica/lambda.js';
import { creaReattore } from '../src/dinamica/alchimia.js';
let ok = true; const prova = (n, c, i = '') => { console.log(`${c ? 'ok ' : 'NO '} ${n} ${i}`); if (!c) ok = false; };
const I = L(V(0)), K = L(L(V(1))), S = L(L(L(A(A(V(2), V(0)), A(V(1), V(0))))));
const piu = L(L(L(L(A(A(V(3), V(1)), A(A(V(2), V(1)), V(0))))))), per = L(L(L(A(V(2), A(V(1), V(0))))));
const om = L(A(V(0), V(0))), OM = A(om, om), n = (t) => { const r = normalizza(t); return r ? scrivi(r) : null; };
prova('Al1 S K K = I', n(A(A(S, K), K)) === scrivi(I));
prova('Al1 2 + 3 = 5', n(A(A(piu, numerale(2)), numerale(3))) === scrivi(numerale(5)));
prova('Al1 2 · 3 = 6', n(A(A(per, numerale(2)), numerale(3))) === scrivi(numerale(6)));
prova('Al1 2³ = 8', n(A(numerale(3), numerale(2))) === scrivi(numerale(8)));
prova('Al1 Ω senza forma normale', n(OM) === null);
prova('Al1 K I Ω = I (ordine normale)', n(A(A(K, I), OM)) === scrivi(I));
const impronta = (st) => { let h = 0x811c9dc5; for (const [k, c] of st) for (const ch of k + ':' + c + ';') { h ^= ch.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
const corsa = () => { const R = creaReattore({ oggetti: 200, maxPassi: 500, probCopia: 0 }, 7); R.urti(5000); return impronta(R.stato()); };
const i1 = corsa(), i2 = corsa();
prova('Al3 determinismo (200 oggetti, 5000 urti)', i1 === i2, i1);
process.exit(ok ? 0 : 1);
