// test_navigazione.mjs — LA NAVIGAZIONE REVERSIBILE (src/camera/navigazione.js, mappa.js mappaDopo).
// La proprietà, fissata prima di scrivere il codice (richiesta dell'utente, 6/12/2026): N scatti della rotella avanti e N
// indietro, col cursore fermo, riportano allo STATO ESATTO di partenza. TOLLERANZA 0: lo stato si confronta campo per campo
// con Object.is (nessuna differenza, neanche nell'ultimo bit). E ripassare per lo stesso numero di scatti dà lo stesso stato,
// qualunque sia la strada (la vista è funzione pura di stato d'inizio, àncora e n·PASSO), anche quando il gesto attraversa
// più viste (la catena). Le sequenze di scatti e di fotogrammi sono tutte quelle di una griglia dichiarata qui sotto, non
// estratte a caso.
import assert from 'node:assert/strict';
import { PASSO, creaContatore, creaRotella, creaCatena, zoomVerso, scalaCon } from '../src/camera/navigazione.js';
import { mappaDopo, camSuRegione } from '../src/camera/mappa.js';
import { universo } from '../src/camera/biblioteca.js';

let ok = 0; const prova = (nome, f) => { f(); ok++; console.log('  ✓', nome); };
// lo stesso stato, bit per bit (tolleranza 0)
function uguale(a, b, dove = 'stato') {
  if (typeof a === 'number' || typeof b === 'number') { assert.ok(Object.is(a, b), `${dove}: ${a} ≠ ${b}`); return; }
  if (a === null || b === null || typeof a !== 'object') { assert.equal(a, b, dove); return; }
  const k = new Set([...Object.keys(a), ...Object.keys(b)]); for (const x of k) uguale(a[x], b[x], `${dove}.${x}`);
}
// i fotogrammi a mano: la rotella chiede un fotogramma, la prova lo dà con il passo di tempo che vuole
function orologio() { let coda = [], ms = 1000; return { fotogramma: (f) => { coda.push(f); return coda.length; }, annulla: () => { coda = []; }, gira(dt) { ms += dt; const c = coda; coda = []; for (const f of c) f(ms); return c.length; }, finisci(dt = 16) { let n = 0; while (this.gira(dt) && n < 10000) n++; } }; }

console.log('la rotella (navigazione.js)');
prova('i deltaY diventano scatti interi; N tacche avanti e N indietro sommano zero, in pixel, righe e pagine, e con tacche da 125 o 120 pixel', () => {
  for (const [modo, tacca] of [[0, 100], [0, 125], [0, 120], [0, 4], [1, 3], [1, 1], [2, 1]]) for (let N = 1; N <= 30; N++) {
    const c = creaContatore(); let n = 0; for (let i = 0; i < N; i++) n += c({ deltaY: -tacca, deltaMode: modo }); const avanti = n; for (let i = 0; i < N; i++) n += c({ deltaY: tacca, deltaMode: modo });
    assert.equal(n, 0, `${tacca} (modo ${modo}), ${N} tacche`); assert.ok(avanti <= 0);
  }
});
// una vista pura qualunque: un punto e una larghezza (lo stato), l'àncora sotto il cursore
const vistaPiana = () => { let stato = { p: [0.3141592653589793, -2.718281828459045, 1e7], w: 6.02214076e23 / 7 }; return {
  get stato() { return stato; }, inizio: (x, y) => ({ s0: structuredClone(stato), A: [x * 1e-3, y * 1e-3, 5e6] }),
  passo: (s, a) => { stato = { p: zoomVerso(a.s0.p, a.A, s), w: scalaCon(a.s0.w, s) }; } }; };
// la griglia delle sequenze: N scatti (1…60) in gruppi di g (1, 2, 3, 7) per gesto, con fotogrammi da dt ms (4, 16, 33, 100)
prova('N scatti avanti e N indietro, a gruppi e con fotogrammi di ogni durata, riportano lo stato esatto di partenza (tolleranza 0)', () => {
  for (const N of [1, 2, 3, 5, 10, 17, 30, 60]) for (const g of [1, 2, 3, 7]) for (const dt of [4, 16, 33, 100]) for (const verso of [-1, 1]) {
    const V = vistaPiana(), O = orologio(), R = creaRotella({ inizio: V.inizio, passo: V.passo, fotogramma: O.fotogramma, annulla: O.annulla }), s0 = structuredClone(V.stato);
    for (let i = 0; i < N; i += g) { R.scatto(verso * Math.min(g, N - i), 120, 80); O.gira(dt); }
    O.finisci(dt); const meta = structuredClone(V.stato);
    for (let i = 0; i < N; i += g) { R.scatto(-verso * Math.min(g, N - i), 120, 80); O.gira(dt); }
    O.finisci(dt); uguale(V.stato, s0, `N ${N}, gruppi ${g}, ${dt} ms, verso ${verso}`);
    // e di nuovo avanti: lo stesso stato di prima a N scatti, bit per bit
    for (let i = 0; i < N; i++) R.scatto(verso, 120, 80); O.finisci(dt); uguale(V.stato, meta, `di nuovo a N ${N}`);
  }
});
prova('a metà inerzia, invertire il verso: lo stato a riposo dipende solo dal numero di scatti', () => {
  for (const k of [1, 2, 5, 9]) { const V = vistaPiana(), O = orologio(), R = creaRotella({ inizio: V.inizio, passo: V.passo, fotogramma: O.fotogramma, annulla: O.annulla }), s0 = structuredClone(V.stato);
    for (let i = 0; i < 12; i++) R.scatto(-1, 7, 9); for (let i = 0; i < k; i++) O.gira(16); for (let i = 0; i < 12; i++) R.scatto(1, 7, 9); O.finisci(16); uguale(V.stato, s0, `inversione dopo ${k} fotogrammi`); }
});
prova('un altro comando a metà gesto (chiudi): la vista va subito dove il gesto doveva arrivare', () => {
  const V = vistaPiana(), O = orologio(), R = creaRotella({ inizio: V.inizio, passo: V.passo, fotogramma: O.fotogramma, annulla: O.annulla }), V2 = vistaPiana(), O2 = orologio(), R2 = creaRotella({ inizio: V2.inizio, passo: V2.passo, fotogramma: O2.fotogramma, annulla: O2.annulla });
  for (let i = 0; i < 8; i++) { R.scatto(-1, 3, 4); R2.scatto(-1, 3, 4); } O.gira(16); R.chiudi(); O2.finisci(16); uguale(V.stato, V2.stato, 'chiudi');
});

console.log('la catena delle viste (navigazione.js creaCatena)');
// tre viste pure, ognuna con la sua scala (log10 della larghezza) e il suo punto; si passa dall'una all'altra a una soglia
// sola, la stessa nei due versi: dalla «grande» alla «media» sotto 10⁴, dalla «media» alla «piccola» sotto 10⁻²
function tre() {
  const mostrata = { nome: null, stato: null }, V = {}, SOGLIE = { grande: [null, 4], media: [4, -2], piccola: [-2, null] };
  const fa = (nome, sopra, sotto) => ({ nome,
    inizio: (x, y) => ({ nome, w: mostrata.stato.w, p: mostrata.stato.p.slice(), A: [x, y] }),
    applica: (st, s) => { mostrata.nome = nome; mostrata.stato = { w: scalaCon(st.w, s), p: zoomVerso(st.p, st.A, s) }; },
    passa: (st, s, verso) => { const L = Math.log10(scalaCon(st.w, s)); if (verso < 0 && SOGLIE[nome][1] != null && L < SOGLIE[nome][1]) return V[sotto]; if (verso > 0 && SOGLIE[nome][0] != null && L >= SOGLIE[nome][0]) return V[sopra]; return null; } });
  V.grande = fa('grande', null, 'media'); V.media = fa('media', 'grande', 'piccola'); V.piccola = fa('piccola', 'media', null);
  mostrata.nome = 'grande'; mostrata.stato = { w: 3.3e7, p: [0.1, 0.2] }; return { V, mostrata };
}
prova('un gesto che attraversa tre viste e torna: la stessa vista e lo stesso stato, bit per bit; ripassare per n dà lo stesso stato', () => {
  for (const N of [10, 47, 80, 100, 131]) for (const dt of [16, 50]) {
    const { V, mostrata } = tre(), O = orologio(), s0 = structuredClone(mostrata);
    const R = creaRotella({ inizio: (x, y) => creaCatena(V[mostrata.nome], x, y), passo: (s, c) => c.vai(s), fotogramma: O.fotogramma, annulla: O.annulla });
    for (let i = 0; i < N; i++) { R.scatto(-1, 11, 13); if (i % 3 === 0) O.gira(dt); } O.finisci(dt); const giu = structuredClone(mostrata);
    for (let i = 0; i < N; i++) { R.scatto(1, 11, 13); if (i % 5 === 0) O.gira(dt); } O.finisci(dt); uguale(mostrata, s0, `${N} scatti, ${dt} ms`);
    for (let i = 0; i < N; i++) R.scatto(-1, 11, 13); O.finisci(dt); uguale(mostrata, giu, `di nuovo giù, ${N} scatti`);
    if (N >= 100) assert.equal(giu.nome, 'piccola', 'la catena non è scesa fino in fondo');
  }
});
prova('la vista che si vede dipende solo dalla scala: la soglia è la stessa scendendo e salendo, anche in gesti separati', () => {
  const { V, mostrata } = tre(), O = orologio(), R = creaRotella({ inizio: (x, y) => creaCatena(V[mostrata.nome], x, y), passo: (s, c) => c.vai(s), fotogramma: O.fotogramma, annulla: O.annulla });
  const visto = []; for (let i = 0; i < 120; i++) { R.scatto(-1, 0, 0); O.finisci(16); R.chiudi(); visto.push([Math.log10(mostrata.stato.w), mostrata.nome]); }
  for (let i = 0; i < 120; i++) { R.scatto(1, 0, 0); O.finisci(16); R.chiudi(); visto.push([Math.log10(mostrata.stato.w), mostrata.nome]); }
  for (const [L, nome] of visto) assert.equal(nome, L >= 4 ? 'grande' : L >= -2 ? 'media' : 'piccola', `a 10^${L.toFixed(3)} si vede la ${nome}`);
});

console.log('la mappa piatta (mappa.js mappaDopo)');
prova('la mappa dal cosmo alla stella e ritorno: avanti e indietro lo stato esatto, attraverso i passaggi di livello', () => {
  const W = 800, H = 600, cam0 = camSuRegione(universo(309721).cella.indirizzo, W, H); let cam = cam0, livelli = new Set();
  const O = orologio(), R = creaRotella({ inizio: (x, y) => ({ c0: structuredClone(cam), x, y }), passo: (s, a) => { cam = mappaDopo(a.c0, a.x, a.y, s, W, H); livelli.add(cam.livello); }, fotogramma: O.fotogramma, annulla: O.annulla });
  for (const N of [5, 20, 60]) { const prima = structuredClone(cam); for (let i = 0; i < N; i++) R.scatto(1, 400, 300); O.finisci(16); for (let i = 0; i < N; i++) R.scatto(-1, 400, 300); O.finisci(16); uguale(cam, prima, `mappa, ${N} scatti fuori e dentro`); }
  for (const N of [5, 20]) { const prima = structuredClone(cam); for (let i = 0; i < N; i++) R.scatto(-1, 400, 300); O.finisci(16); for (let i = 0; i < N; i++) R.scatto(1, 400, 300); O.finisci(16); uguale(cam, prima, `mappa, ${N} scatti dentro e fuori`); }
  assert.ok(livelli.size >= 2, `la mappa non ha cambiato livello (${[...livelli]})`);
});
console.log(`\n${ok} prove superate`);
