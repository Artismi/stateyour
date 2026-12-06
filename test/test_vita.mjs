// test_vita.mjs — prototipo 1 della vita: RAF di Hordijk e Steel, Gillespie e Poisson deterministici per indirizzo.
// Tolleranze fissate nel dossier research_notes/Vita/1_rete_raf_gillespie.md PRIMA del codice; semi in fila, mai scelti.
// Lanciare col motore dell'app: node strumenti/nodo.cjs test/test_vita.mjs
import { maxRAF, eRAF, chiusura, polimeroBinario, rafDelLuogo, reteCatalizzata } from '../src/vita/raf.js';
import { finestra, poisson, expEsatto, N_A } from '../src/vita/gillespie.js';
import { serie } from '../src/camera/eredita.js';
import { reteDelLuogo } from '../src/camera/molecole.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };

// 1. maxRAF contro la definizione, per forza bruta su 200 reti piccole (indirizzi 0…199): uguaglianza esatta
{
  let uguali = 0, conRAF = 0;
  for (let s = 0; s < 200; s++) {
    const u = serie(`rete piccola ${s}`, 'vita/prova'); let j = 0; const X = ['a', 'b', 'c', 'd', 'e', 'f'], pesca = () => X[Math.floor(u(j++) * X.length)];
    const reazioni = []; for (let i = 0; i < 9; i++) { const nr = 1 + Math.floor(u(j++) * 2), np = 1 + Math.floor(u(j++) * 2), nc = Math.floor(u(j++) * 3);
      reazioni.push({ reagenti: Array.from({ length: nr }, pesca), prodotti: Array.from({ length: np }, pesca), catalizzatori: Array.from({ length: nc }, pesca) }); }
    const rete = { cibo: ['a', 'b'], reazioni };
    const unione = new Set(); for (let m = 1; m < 1 << reazioni.length; m++) { const sotto = []; for (let i = 0; i < reazioni.length; i++) if (m >> i & 1) sotto.push(i); if (eRAF(rete, sotto)) sotto.forEach((i) => unione.add(i)); }
    const atteso = [...unione].sort((x, y) => x - y).join(','), trovato = maxRAF(rete).reazioni.join(',');
    if (atteso === trovato) uguali++; if (atteso) conRAF++;
  }
  prova('maxRAF = unione di tutte le RAF (forza bruta)', uguali === 200, `${uguali}/200 uguali, ${conRAF} con una RAF`);
}

// 2. polimero binario: |R| = 196 per n = 5 (Hordijk e Steel 2016, Fig. 2); P(RAF) = 0,50 per n = 10, t = 2, p = 7,92·10⁻⁵
//    (ivi §6.1). 400 istanze (indirizzi 0…399): entro 3 errori standard, cioè 0,50 ± 0,075.
{
  prova('polimero binario n = 5: 62 specie, 196 reazioni', (() => { const m = polimeroBinario(5, 2, 0, 'x'); return m.specie.length === 62 && m.reversibili === 196; })());
  let si = 0; const N = 400, t0 = Date.now();
  for (let s = 0; s < N; s++) if (maxRAF(polimeroBinario(10, 2, 7.92e-5, `polimero ${s}`)).reazioni.length) si++;
  const P = si / N, se = Math.sqrt(0.25 / N);
  prova('P(RAF) n = 10, p = 7,92·10⁻⁵ ≈ 0,50', Math.abs(P - 0.5) <= 3 * se, `P = ${P.toFixed(3)} ± ${se.toFixed(3)} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
}

// 3. Gillespie, nascita e morte: ∅ → X (F), X → ∅ (k). Partendo da 0, al tempo t il numero è Poisson di media
//    λ = (F/k)(1 − e^(−kt)) (esatto). 400 finestre indipendenti: media e varianza entro 3 errori standard.
{
  const V = 1e-15, k = 0.5, F = 20 * k / (N_A * V), t = 1 / k, lam = 20 * (1 - Math.exp(-1)), N = 400;
  const rete = { reazioni: [{ reagenti: [], prodotti: [0], k: F }, { reagenti: [0], prodotti: [], k }] };
  const xs = []; for (let s = 0; s < N; s++) xs.push(finestra(rete, [0], { V, durata: t, indirizzo: 'nascita e morte', nome: String(s) }).x[0]);
  const m = xs.reduce((a, b) => a + b) / N, v = xs.reduce((a, b) => a + (b - m) ** 2, 0) / (N - 1);
  const seM = Math.sqrt(lam / N), seV = Math.sqrt((lam + 3 * lam * lam - lam * lam * (N - 3) / (N - 1)) / N);
  prova('Gillespie: media di Poisson', Math.abs(m - lam) <= 3 * seM, `${m.toFixed(2)} contro ${lam.toFixed(2)} ± ${seM.toFixed(2)}`);
  prova('Gillespie: varianza di Poisson', Math.abs(v - lam) <= 3 * seV, `${v.toFixed(2)} contro ${lam.toFixed(2)} ± ${seV.toFixed(2)}`);
  // 4. determinismo: stesso indirizzo → stessa traiettoria bit per bit; nome diverso → un'altra
  const a = finestra(rete, [0], { V, durata: 20, indirizzo: 'det', nome: 'x', istanti: [1, 5, 19] }), b = finestra(rete, [0], { V, durata: 20, indirizzo: 'det', nome: 'x', istanti: [1, 5, 19] }), c = finestra(rete, [0], { V, durata: 20, indirizzo: 'det', nome: 'y', istanti: [1, 5, 19] });
  prova('Gillespie: stesso indirizzo, stessa traiettoria', JSON.stringify(a) === JSON.stringify(b) && JSON.stringify(a) !== JSON.stringify(c));
}

// 5. Poisson (regime B): media e varianza entro 3 errori standard, 2000 estrazioni, λ = 7,5 (inversione) e 3000 (PTRS);
//    e^x di sole operazioni esatte entro 4·10⁻¹⁶ relativo da Math.exp
{
  for (const lam of [7.5, 3000]) { const N = 2000, xs = []; for (let s = 0; s < N; s++) xs.push(poisson(lam, `poisson ${lam}`, String(s)));
    const m = xs.reduce((a, b) => a + b) / N, v = xs.reduce((a, b) => a + (b - m) ** 2, 0) / (N - 1), seM = Math.sqrt(lam / N), seV = Math.sqrt((lam + 3 * lam * lam - lam * lam * (N - 3) / (N - 1)) / N);
    prova(`Poisson λ = ${lam}`, Math.abs(m - lam) <= 3 * seM && Math.abs(v - lam) <= 3 * seV, `media ${m.toFixed(2)}, varianza ${v.toFixed(1)}`); }
  let peggio = 0; for (let x = -700; x <= 700; x += 0.37) peggio = Math.max(peggio, Math.abs(expEsatto(x) / Math.exp(x) - 1));
  prova('expEsatto', peggio < 4e-16, peggio.toExponential(1));
}

// 6. la chimica del luogo: la catalisi dipende dalla reazione (non «uno ione catalizza tutto») e la banda è ordinata
{
  const r = reteDelLuogo({ T: 298, pH: 7, gas: { CO2: 0.9, N2: 0.05, H2: 0.05 }, molecole: { 'C=O': 1e-3, 'C#N': 1e-4 }, ioni: { 'Mg2+': 0.05 } }, { profondita: 2 });
  const rc = reteCatalizzata(r), tot = rc.reazioni.length, conCat = rc.reazioni.filter((x) => x.catalizzatori.length).length, raf = rafDelLuogo(r);
  prova('catalisi specifica nel luogo', tot > 0 && conCat < tot, `${conCat}/${tot} reazioni dirette catalizzate`);
  const n = (x) => x.reazioni.length;
  prova('banda: robusta ⊆ centrale ⊆ larga', n(raf.robusta) <= n(raf.centrale) && n(raf.centrale) <= n(raf.larga), `${n(raf.robusta)} ≤ ${n(raf.centrale)} ≤ ${n(raf.larga)}`);
}

// 7. ibrido (Haseltine e Rawlings). Rete: A ⇌ B veloce (k = 1 1/s), A → A + X lenta (ks), X → ∅ (1 1/s); da A = A0, B = 0.
//    Esatto per il continuo: A(t) = A0/2·(1 + e^(−2t)); X è Poisson di media ks·A0/2·[(1 − e^(−t)) + e^(−t)(1 − e^(−t))].
//    (a) A a t = 10 entro 10⁻⁹ relativo; (b) media e varianza di X entro 3 errori standard su 400 finestre (A0 = 10⁶);
//    (c) con A0 = 2·10⁴ l'ibrido (A continua) e Gillespie esatto (tutto discreto) danno la stessa media di X entro
//    3 errori standard della differenza, 200 finestre ciascuno.
import { finestraIbrida, volumeLiquido } from '../src/vita/gillespie.js';
{
  const V = 1e-15, NV = N_A * V, t = 10, rete = (ks) => ({ reazioni: [{ reagenti: [0], prodotti: [1], k: 1 }, { reagenti: [1], prodotti: [0], k: 1 }, { reagenti: [0], prodotti: [0, 2], k: ks }, { reagenti: [2], prodotti: [], k: 1 }] });
  const lamX = (ks, A0) => ks * A0 / 2 * ((1 - Math.exp(-t)) + Math.exp(-t) * (1 - Math.exp(-t)));
  const A0 = 1e6, ks = 2e-5, N = 400, lam = lamX(ks, A0), xs = []; let erroreA = 0;
  for (let s = 0; s < N; s++) { const f = finestraIbrida(rete(ks), [A0, 0, 0], { V, durata: t, indirizzo: 'ibrido', nome: String(s) }); xs.push(f.x[2]); if (s === 0) erroreA = Math.abs(f.x[0] / (A0 / 2 * (1 + Math.exp(-2 * t))) - 1); }
  prova('ibrido: il continuo segue l\'equazione esatta', erroreA < 1e-9, erroreA.toExponential(1));
  const m = xs.reduce((a, b) => a + b) / N, v = xs.reduce((a, b) => a + (b - m) ** 2, 0) / (N - 1), seM = Math.sqrt(lam / N), seV = Math.sqrt((lam + 3 * lam * lam - lam * lam * (N - 3) / (N - 1)) / N);
  prova('ibrido: X è Poisson', Math.abs(m - lam) <= 3 * seM && Math.abs(v - lam) <= 3 * seV, `media ${m.toFixed(2)}, varianza ${v.toFixed(2)} contro ${lam.toFixed(2)}`);
  const A1 = 2e4, ks1 = 5e-4, M = 200, mi = [], me = [];
  for (let s = 0; s < M; s++) { mi.push(finestraIbrida(rete(ks1), [A1, 0, 0], { V, durata: t, indirizzo: 'ibrido contro esatto', nome: String(s) }).x[2]); me.push(finestra(rete(ks1), [A1, 0, 0], { V, durata: t, indirizzo: 'ibrido contro esatto', nome: String(s) }).x[2]); }
  const media = (a) => a.reduce((x, y) => x + y) / a.length, va = (a) => { const q = media(a); return a.reduce((x, y) => x + (y - q) ** 2, 0) / (a.length - 1); };
  const d = media(mi) - media(me), se = Math.sqrt(va(mi) / M + va(me) / M);
  prova('ibrido = esatto entro l\'errore statistico', Math.abs(d) <= 3 * se, `${media(mi).toFixed(2)} contro ${media(me).toFixed(2)} ± ${se.toFixed(2)}`);
  // 8. il volume viene dal luogo: 1 µm di lato, porosità 0,1 piena d'acqua → 10⁻¹⁶ L
  const vol = volumeLiquido({ lato: 1e-6, fasi: [{ stato: 'solido', volume: 0.9 }, { stato: 'liquido', volume: 0.1 }] });
  prova('volume del liquido nel luogo', Math.abs(vol / 1e-16 - 1) < 1e-12, `${vol.toExponential(3)} L`);
}

console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);
