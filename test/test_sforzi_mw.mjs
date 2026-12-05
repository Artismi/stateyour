// test_sforzi_mw.mjs — IL VIRIALE DI sforzi_mw.js È LA DERIVATA DELL'ENERGIA (compito 4). In un grappolo aperto (tutte mobili),
// sotto la deformazione x_α → x_α + γ·x_β il viriale è W_αβ = −dU/dγ. Si confronta con la differenza centrata, γ = ±4·10⁻³ con Richardson (sotto):
// resta O(γ⁴) e il rumore della griglia delle posizioni intere (2⁻²⁴ Å): ~√(3n)·3·10⁻⁸ Å·|F|/(2γh) ≈ 4·10⁻⁶ relativo.
// (DICHIARATO: la prima stesura usava γ = 10⁻⁶ e dimenticava la griglia, che lì pesa 3·10⁻³; poi γ = 10⁻³ dava 3·10⁻⁵, che
// scala come γ² (misurato: 2,8·10⁻⁴ a 3·10⁻³): il troncamento era sottostimato. Ora l'estrapolazione di Richardson con γ e
// γ/2 toglie il termine γ²: resta O(γ⁴) più la griglia. Corretta la derivazione, non la soglia.) Soglia fissata prima: 10⁻⁵ relativo
// al più grande |W_αβ|, per tutte le 9 componenti, con acqua e con ioni (triplette miste; senza coppie di ioni dello stesso
// segno, la cui Yukawa sforzi_mw.js non conta).
import { TEMPLATE_MW } from '../src/camera/acqua_mw.js';
import { creaStato, forze, scatolaMW, usaNucleo } from '../src/dinamica/mw_reversibile.js';
import { viriale } from '../src/dinamica/sforzi_mw.js';
let ok = true; const prova = (nome, c, info = '') => { console.log(`${c ? 'ok ' : 'NO '} ${nome} ${info}`); if (!c) ok = false; };
usaNucleo(null);
const { pos, L } = scatolaMW(TEMPLATE_MW), N0 = pos.length / 3, c = L / 2, tieni = []; for (let i = 0; i < N0; i++) if (Math.hypot(pos[3 * i] - c, pos[3 * i + 1] - c, pos[3 * i + 2] - c) < 10) tieni.push(i);
const p0 = new Float64Array(3 * tieni.length); tieni.forEach((i, q) => p0.set(pos.subarray(3 * i, 3 * i + 3), 3 * q));
const n = tieni.length;
for (const [nome, tipi] of [['acqua', new Uint8Array(n)], ['acqua con un Na⁺ e un Cl⁻', Uint8Array.from({ length: n }, (_, i) => (i === 5 ? 1 : i === 40 ? 2 : 0))]]) {
  const U = (p) => { const S = creaStato(p, 0, 298, () => 0.5, { tipi }); S.X = Float64Array.from(p, (x) => Math.round(x / S.u)); forze(S); return S.E * S.nMob; };
  const S = creaStato(p0, 0, 298, () => 0.5, { tipi }); forze(S); const W = viriale(S), mx = Math.max(...W.map(Math.abs)); let peggio = 0;
  // (le posizioni dello stato sono interi da 2⁻²⁴ Å: la deformazione si applica a quelle, esatte)
  const base = Float64Array.from(S.X, (x) => x * S.u), g = 4e-3;
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const def = (s) => { const p = base.slice(); for (let i = 0; i < n; i++) p[3 * i + a] += s * g * base[3 * i + b]; return p; };
    const d = (h) => (U(def(h)) - U(def(-h))) / (2 * g * h), dU = (4 * d(0.5) - d(1)) / 3; /* (Richardson: toglie il termine γ²) */ peggio = Math.max(peggio, Math.abs(W[3 * a + b] + dU) / mx); }
  prova(`${nome}: W_αβ = −dU/dγ per le 9 componenti`, peggio < 1e-5, `scarto massimo ${peggio.toExponential(2)} del più grande |W| (${mx.toFixed(1)} kcal/mol; ${n} molecole)`);
}
console.log(ok ? 'tutte le prove passano' : 'QUALCHE PROVA NON PASSA'); if (!ok) process.exit(1);
