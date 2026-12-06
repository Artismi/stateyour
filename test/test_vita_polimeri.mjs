// test_vita_polimeri.mjs — prototipo 3: lunghezze di Flory, soglia di Eigen, ramo dell'abiogenesi.
// Tolleranze fissate nel dossier 3_polimeri_copia.md prima del codice. node strumenti/nodo.cjs test/test_vita_polimeri.mjs
import { condensazione, lunghezzaMassima, vantaggioMinimo, abiogenesi, R } from '../src/vita/polimeri.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };

// 1. Flory contro l'equilibrio risolto a mano: ogni catena in equilibrio coi monomeri, c_n = (K/a_w)^(n−1)·c₁^n, e la
//    massa Σ n·c_n = c₀ (c₁ per bisezione). Scarto relativo ≤ 10⁻¹⁰ per n ≤ 30; massa della forma chiusa entro 10⁻¹².
{
  let peggio = 0, massa = 0;
  for (const [c0, aw, dG] of [[1e-3, 1, 13.8], [0.1, 0.3, 9.2], [1, 0.05, 15.9], [10, 0.01, 13.8]]) {
    const eq = condensazione({ c0, aw, dG }), Ka = eq.K / aw, M = (c1) => { const r = Ka * c1; return c1 / ((1 - r) * (1 - r)); }; // Σ n·c₁·r^(n−1)
    let a = 0, b = Math.min(c0, (1 / Ka) * (1 - 1e-15)); for (let i = 0; i < 200; i++) { const m = (a + b) / 2; if (M(m) < c0) a = m; else b = m; }
    const c1 = (a + b) / 2; for (let n = 1; n <= 30; n++) peggio = Math.max(peggio, Math.abs(eq.c(n) / (Math.pow(Ka, n - 1) * Math.pow(c1, n)) - 1));
    let s = 0; for (let n = 1; n < 200000; n++) { const v = n * eq.c(n); s += v; if (v < 1e-30 * c0) break; } massa = Math.max(massa, Math.abs(s / c0 - 1));
  }
  prova('Flory = equilibrio risolto', peggio <= 1e-10, peggio.toExponential(1));
  prova('Flory conserva la massa', massa <= 1e-12, massa.toExponential(1));
}

// 2. Eigen: la frazione della maestra dall'autovettore del modello a classi d'errore (Swetina e Schuster 1982; 4 lettere,
//    paesaggio a picco singolo, L = 50, σ = 10) contro l'approssimazione (σq^L − 1)/(σ − 1) dove σq^L = 3: entro 0,01.
//    E la soglia: con σq^L = 0,5 la maestra è sotto 0,01.
{
  const L = 50, sigma = 10, binom = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return r; };
  const maestra = (e) => {
    const Q = Array.from({ length: L + 1 }, () => new Float64Array(L + 1));
    for (let j = 0; j <= L; j++) for (let a = 0; a <= L - j; a++) for (let b = 0; b <= j; b++) Q[j + a - b][j] += binom(L - j, a) * e ** a * (1 - e) ** (L - j - a) * binom(j, b) * (e / 3) ** b * (1 - e / 3) ** (j - b);
    let x = new Float64Array(L + 1).fill(1 / (L + 1));
    for (let it = 0; it < 20000; it++) { const y = new Float64Array(L + 1); for (let k = 0; k <= L; k++) for (let j = 0; j <= L; j++) y[k] += Q[k][j] * (j === 0 ? sigma : 1) * x[j]; const s = y.reduce((u, v) => u + v); x = y.map((v) => v / s); }
    return x[0];
  };
  const eA = 1 - Math.pow(3 / sigma, 1 / L), eB = 1 - Math.pow(0.5 / sigma, 1 / L), xA = maestra(eA), xB = maestra(eB), att = (3 - 1) / (sigma - 1);
  prova('Eigen: maestra sopra la soglia', Math.abs(xA - att) <= 0.01, `${xA.toFixed(4)} contro ${att.toFixed(4)}`);
  prova('Eigen: sotto la soglia la maestra si perde', xB < 0.01, xB.toExponential(1));
  prova('L_max e σ_min inverse', Math.abs(lunghezzaMassima(vantaggioMinimo(20, 0.1), 0.1) - 20) < 1e-12);
}

// 3. il ramo: chiuso dove le catene lunghe non ci sono, apribile dove ci sono; esito 0 di suo, 1 solo se i rami lo dicono
//    e il ramo è possibile; peso sempre ignoto (null)
{
  // (la pozza a a_w = 0,05 era il caso pensato «possibile»: all'equilibrio non lo è, ed è fisica — K del fosfodiestere ≈ 4·10⁻³ M⁻¹;
  //  resta come caso «non apribile», e si aggiunge il residuo quasi anidro, a_w = 10⁻⁴)
  const umida = abiogenesi({ indirizzo: 'cosmo 1/prova pozza umida', V: 1e-3, c0: 0.1, aw: 0.05, T: 298.15 });
  prova('abiogenesi: all\'equilibrio la pozza a a_w = 0,05 non basta', !umida.possibile, `${umida.catene.toExponential(1)} catene`);
  const pozza = { indirizzo: 'cosmo 1/prova pozza', V: 1e-3, c0: 1, aw: 1e-4, T: 298.15 }, mare = { indirizzo: 'cosmo 1/prova mare', V: 1e-3, c0: 1e-6, aw: 1, T: 298.15 };
  const a = abiogenesi(pozza), b = abiogenesi(pozza, { 'cosmo 1/prova pozza/vita/abiogenesi': 1 }), c = abiogenesi(mare, { 'cosmo 1/prova mare/vita/abiogenesi': 1 });
  prova('abiogenesi: possibile nel residuo quasi anidro, non nel mare', a.possibile && !c.possibile, `${a.catene.toExponential(1)} contro ${c.catene.toExponential(1)} catene`);
  prova('abiogenesi: esito dai rami, peso ignoto', a.esito === 0 && b.esito === 1 && c.esito === 0 && a.peso === null);
}

console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);
