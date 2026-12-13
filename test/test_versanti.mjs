// V1 (soglia fissata prima della misura, dossier 15 §3): un versante 1D, spartiacque a x = 0 (flusso nullo), fiume a
// x = L (quota fissa 0), sollevamento U con U·L/K = 2, Sc = 1,25. Lo stato stazionario dello schema ha un rilievo che
// differisce da quello chiuso (∫ S dx, S da pendenzaStazionaria) meno di (dx/L)² relativo (regola del punto medio).
// Arresto: quando la velocità di salita dello spartiacque è sotto 1e-9·U (residuo stazionario). (Correzione dichiarata nel
// dossier 15 §3: prima l'arresto era sulla variazione per passo, 1e-12 relativo, che con dt piccolo ferma lontano dallo stato.)
import { passoVersanti, passoStabile, pendenzaStazionaria } from '../src/dinamica/versanti.js';

const K = 1, Sc = 1.25, L = 50, nc = 50, dx = L / nc, U = (2 * K) / L;
// celle 0..nc-1 centrate in (i+½)dx; cella nc = il fiume, a quota 0 (la faccia tra nc-1 e nc è a x = L)
const nx = nc + 1, h = new Float64Array(nx), fisso = new Uint8Array(nx); fisso[nc] = 1;
let passi = 0;
while (passi < 5e6) {
  const dt = passoStabile(h, nx, 1, dx, { K, Sc });
  const prima = h[0];
  passoVersanti(h, nx, 1, dx, dt, { K, Sc, U, fisso }); passi++;
  if (Math.abs(h[0] - prima) / dt <= 1e-9 * U) break;
}
// rilievo chiuso: dalla cella dello spartiacque (x = dx/2) al bordo x = L, più il mezzo passo fino al centro del fiume
// (L + dx/2), dove non c'è più sollevamento e la pendenza resta S(L); integrale con molti punti
let R = 0; const m = 200000, a = dx / 2;
for (let k = 0; k < m; k++) R += pendenzaStazionaria(a + ((k + 0.5) * (L - a)) / m, U, K, Sc) * ((L - a) / m);
R += pendenzaStazionaria(L, U, K, Sc) * (dx / 2);
const e = Math.abs(h[0] - R) / R, s = (dx / L) ** 2;
console.log(`V1 passi ${passi} rilievo ${h[0].toFixed(6)} chiuso ${R.toFixed(6)} errore ${e.toExponential(3)} soglia ${s.toExponential(3)} ${e < s ? 'PASSA' : 'FALLISCE'}`);
if (!(e < s)) process.exit(1);

// V2 (dossier 17 §1.2, soglia fissata prima): lo stesso versante di V1 col passo implicito e dt = 1000 volte il passo
// esplicito stabile iniziale; lo stato stazionario deve stare entro la stessa soglia (dx/L)² dal rilievo chiuso.
import { passoVersantiImplicito } from '../src/dinamica/versanti.js';
{
  const h2 = new Float64Array(nx); const dt = 1000 * passoStabile(h2, nx, 1, dx, { K, Sc }); let p2 = 0;
  while (p2 < 1e6) { const prima = h2[0]; passoVersantiImplicito(h2, nx, 1, dx, dt, { K, Sc, U, fisso }); p2++; if (Math.abs(h2[0] - prima) / dt <= 1e-9 * U) break; }
  const e2 = Math.abs(h2[0] - R) / R;
  console.log(`V2 implicito passi ${p2} rilievo ${h2[0].toFixed(6)} errore ${e2.toExponential(3)} soglia ${s.toExponential(3)} ${e2 < s ? 'PASSA' : 'FALLISCE'}`);
  if (!(e2 < s)) process.exit(1);
}
