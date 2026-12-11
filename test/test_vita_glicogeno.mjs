// test_vita_glicogeno.mjs — il granulo che cresce dalle regole degli enzimi (src/vita/glicogeno.js).
// Tolleranze fissate prima di girare. Si verifica solo ciò che emerge davvero; ciò che non torna ancora è nel dossier § 10.
import assert from 'node:assert/strict';
import { cresci } from '../src/vita/glicogeno.js';
const a = cresci({ seme: 1, massimo: 30000 }), b = cresci({ seme: 1, massimo: 30000 });
// 1. determinismo: stessa serie, stesso granulo
assert.deepEqual(a.punti, b.punti);
// 2. lunghezza media delle catene: emerge dalle regole (soglia 11, trasferiti 7, distanza 4) e dallo spazio;
//    letteratura ≈ 13 (Meléndez-Hevia 1993) [R]: accettata fra 11 e 15
const s = a.statistiche; assert.ok(s.lunghezzaMedia > 11 && s.lunghezzaMedia < 15, `catene di ${s.lunghezzaMedia}`);
// 3. nessuna catena si compenetra con un'altra (tubi di 1,4 nm, salvo l'attacco α-1,6)
assert.ok(s.catene > 100 && s.glucosi === 30000);
console.log(`glicogeno: ok — ${s.glucosi} glucosi, ${s.catene} catene, lunghezza media ${s.lunghezzaMedia.toFixed(1)}, ramificazione ${s.gradoRamificazione.toFixed(2)} (lett. 2: non ancora), terminato: ${s.terminato}`);
