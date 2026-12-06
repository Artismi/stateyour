// test_vita_ciclo.mjs — prototipo 2 della vita: pozzi e cicli umido–secco (src/vita/ciclo.js).
// Tolleranze fissate nel dossier research_notes/Vita/2_pozzi_cicli.md PRIMA del codice; parametri dalla serie, in fila.
// Lanciare col motore dell'app: node strumenti/nodo.cjs test/test_vita_ciclo.mjs
import { fase, floquet, nAl, mediaPeriodica, stazionario, pozziDelLuogo, cambiaAcqua, concentrazioni } from '../src/vita/ciclo.js';
import { serie } from '../src/camera/eredita.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };
const logU = (u, a, b) => a * (b / a) ** u; // log-uniforme tra a e b

// 1. la forma chiusa contro RK4 a passo fine (k·h ≤ 0,01), 20 cicli dalla serie, a t = 5,3·P: errore relativo < 10⁻⁸
{
  let peggio = 0;
  for (let i = 0; i < 20; i++) {
    const u = serie(`ciclo ${i}`, 'vita/prova ciclo');
    const ciclo = { P: logU(u(0), 1e3, 1e6), s: u(1), umida: { phi: logU(u(2), 1e-12, 1e-9), k: logU(u(3), 1e-8, 1e-3) }, secca: { phi: logU(u(4), 1e-12, 1e-9), k: logU(u(5), 1e-8, 1e-3) } };
    const n0 = logU(u(6), 1e-9, 1e-3), T = 5.3 * ciclo.P;
    let n = 0 + n0, t = 0; const tu = (1 - ciclo.s) * ciclo.P;
    const rk = (n, { phi, k }, tau) => { const N = Math.max(10, Math.ceil(k * tau / 0.01)), h = tau / N, f = (x) => phi - k * x; for (let j = 0; j < N; j++) { const a = f(n), b = f(n + h * a / 2), c = f(n + h * b / 2), d = f(n + h * c); n += h * (a + 2 * b + 2 * c + d) / 6; } return n; };
    while (t + ciclo.P <= T) { n = rk(rk(n, ciclo.umida, tu), ciclo.secca, ciclo.P - tu); t += ciclo.P; }
    const r = T - t; n = r <= tu ? rk(n, ciclo.umida, r) : rk(rk(n, ciclo.umida, tu), ciclo.secca, r - tu);
    peggio = Math.max(peggio, Math.abs(nAl(T, n0, ciclo) / n - 1));
  }
  prova('Floquet = integrazione fine', peggio < 1e-8, `errore massimo ${peggio.toExponential(1)}`);
}

// 2. senza fase secca il ciclo è lo stazionario: media periodica e stato periodico = Φ/k entro 10⁻¹²
{
  const umida = { phi: 3e-11, k: 2e-6 }, ciclo = { P: 86400, s: 0, umida, secca: { phi: 0, k: 0 } }, c = stazionario(umida, 0.5);
  const e1 = Math.abs(mediaPeriodica(ciclo) / c.n - 1), e2 = Math.abs(floquet(ciclo).np / c.n - 1);
  prova('ciclo senza fase secca = stazionario', e1 < 1e-12 && e2 < 1e-12, `${e1.toExponential(1)}, ${e2.toExponential(1)}; c* = ${c.c.toExponential(3)} mol/L`);
}

// 3. evapora fino a far precipitare il salgemma, poi riempi: massa conservata e ritorno all'inizio entro 10⁻¹²;
//    al di sopra della saturazione il prodotto ionico è Ksp entro 10⁻⁹.
//    Ksp ideale del salgemma = (6,15 mol/kg)²: solubilità 36,0 g su 100 g d'acqua a 25 °C (CRC Handbook) [R].
{
  const sali = [{ nome: 'salgemma', ioni: ['Na+', 'Cl-'], Ksp: 6.15 ** 2 }], h0 = 0.1, u = serie('evapora', 'vita/prova ciclo');
  let st = { h: h0, soluti: { 'Na+': 0.48 * 100, 'Cl-': 0.56 * 100, 'Mg2+': 0.05 * 100 }, precipitati: {} }; const tot0 = { ...st.soluti };
  let errM = 0, errK = 0;
  for (let j = 0; j < 12; j++) { st = cambiaAcqua(st, h0 * logU(u(j), 1e-3, 1), sali); // 12 altezze in fila tra 0,1 mm e 10 cm
    for (const io of ['Na+', 'Cl-']) errM = Math.max(errM, Math.abs((st.soluti[io] + st.precipitati.salgemma) / tot0[io] - 1));
    errM = Math.max(errM, Math.abs(st.soluti['Mg2+'] / tot0['Mg2+'] - 1));
    if (st.precipitati.salgemma > 0) { const c = concentrazioni(st).c; errK = Math.max(errK, Math.abs(c['Na+'] * c['Cl-'] / 6.15 ** 2 - 1)); } }
  st = cambiaAcqua(st, h0, sali);
  const ritorno = Math.max(...['Na+', 'Cl-', 'Mg2+'].map((k) => Math.abs(st.soluti[k] / tot0[k] - 1)), st.precipitati.salgemma / tot0['Na+']);
  prova('evapora/riempi: massa conservata', errM < 1e-12 && ritorno < 1e-12, `${errM.toExponential(1)}, ritorno ${ritorno.toExponential(1)}`);
  prova('al di sopra della saturazione: prodotto ionico = Ksp', errK < 1e-9, errK.toExponential(1));
  const aw = concentrazioni(cambiaAcqua({ h: 1, soluti: { x: 1000 }, precipitati: {} }, 1)).aw;
  prova('Raoult: 1 mol/L di soluto', Math.abs(aw - 55.345 / 56.345) < 1e-15, aw.toFixed(5));
}

// 4. i pozzi vengono dal codice: citosina a 25 °C e pH 7, la legge di Pearce et al. 2017 k = 10^(−5620/T + 8,69) entro 10%
{
  const T = 298.15, p = pozziDelLuogo('NC1=NC(=O)NC=C1', { T_u: T, pH: 7, h: 1 }), kP = 10 ** (-5620 / T + 8.69);
  prova('pozzo della citosina dal codice', Math.abs(p.kUmido / kP - 1) < 0.1, `k = ${p.kUmido.toExponential(2)} contro ${kP.toExponential(2)} 1/s (t½ ${(Math.LN2 / p.kUmido / 3.156e7).toFixed(0)} anni)`);
}

console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);
