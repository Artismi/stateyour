// amplifica.mjs: stato di canyon.mjs (o {n, dx, Z}) → terreno amplificato con dettaglio da LiDAR vero (src/dinamica/amplifica.js).
// Uso: node strumenti/amplifica.mjs stato.json esemplari.bin uscita.json
// Variabili: DX=5 SCALA=600 SCALA_M=1500 SOGLIA_M=0.02 P=256 SEME=1 PARETE_GRADI=60 RITAGLIO=<lato m>
//   MASSICCIO=1: pareti verticali sul bordo della roccia dura (strati a blocchi, campo u dello stato), dossier 24
import { readFileSync, writeFileSync } from 'node:fs';
import { scenografia } from '../src/dinamica/scenografia.js';
import { amplifica, separaMassiccio, componiMassiccio, gradoniStrati, incisioniGiunti, faldeDetrito } from '../src/dinamica/amplifica.js';
import { rilassa } from '../src/dinamica/pareti.js';
let Dout = null;
const [, , fs, fe, fo] = process.argv, E = process.env, DX = Number(E.DX || 5);
const V = JSON.parse(readFileSync(fs)), d0 = V.dx; let n0 = V.nx || V.n, Z0 = V.b || V.Z;
// roccia dura: strati di tipo «blocchi» (dolomia) affioranti
const tipi = V.strati?.tipo || [], U0 = V.u || null; let H0 = U0 ? U0.map((u) => (u >= 0 && tipi[u] === 'blocchi' ? 1 : 0)) : null;
// piattaforma: dove la pila ha le sue unità (fuori, facies di bacino = ultima unità di spessore 0)
const ultima = (V.strati?.spessori || []).length - 1; let P0 = U0 ? U0.map((u) => (u >= 0 && u !== ultima ? 1 : 0)) : null;
// RITAGLIO=lato in m: il quadrato attorno al baricentro della roccia dura (o al massimo della quota media su 1,5 km)
if (E.RITAGLIO) { const m = Math.round(Number(E.RITAGLIO) / d0); let bi = n0 >> 1, bj = n0 >> 1;
  if (H0 && H0.some((h) => h)) { let sx = 0, sy = 0, c = 0; H0.forEach((h, k) => { if (h) { sx += k % n0; sy += Math.floor(k / n0); c++; } }); bi = Math.round(sx / c); bj = Math.round(sy / c); }
  bi = Math.min(n0 - (m >> 1) - 1, Math.max(m >> 1, bi)); bj = Math.min(n0 - (m >> 1) - 1, Math.max(m >> 1, bj));
  const taglia = (A) => { const C = new Array(m * m); for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) C[j * m + i] = A[(bj - (m >> 1) + j) * n0 + bi - (m >> 1) + i]; return C; };
  Z0 = taglia(Z0); if (H0) H0 = taglia(H0); if (P0) P0 = taglia(P0); n0 = m; console.error(`ritaglio ${m}×${m} celle attorno a (${bi}, ${bj})`); }
// al passo DX (bilineare)
const n = Math.round(n0 * d0 / DX), f = d0 / DX;
const su = (A, pos) => { const O = new Float32Array(n * n), at = (i, j) => { const v = A[Math.min(n0 - 1, Math.max(0, j)) * n0 + Math.min(n0 - 1, Math.max(0, i))]; return pos ? Math.max(0, v) : v; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + 0.5) / f - 0.5, y = (j + 0.5) / f - 0.5, i0 = Math.floor(x), j0 = Math.floor(y), fx = x - i0, fy = y - j0;
    O[j * n + i] = (at(i0, j0) * (1 - fx) + at(i0 + 1, j0) * fx) * (1 - fy) + (at(i0, j0 + 1) * (1 - fx) + at(i0 + 1, j0 + 1) * fx) * fy; } return O; };
const Z = su(Z0, true);
const B = readFileSync(fe); let o = 0; const quanti = B.readInt32LE(o); o += 4; const esemplari = [];
for (let q = 0; q < quanti; q++) { const m = B.readInt32LE(o); o += 4; const Ze = new Float32Array(B.buffer.slice(B.byteOffset + o, B.byteOffset + o + 4 * m * m)); o += 4 * m * m; const M = new Uint8Array(B.buffer.slice(B.byteOffset + o, B.byteOffset + o + m * m)); o += m * m; esemplari.push({ Z: Ze, M, n: m }); }
const base = { n, dx: DX, esemplari, scalaBassa: Number(E.SCALA || 600), scalaMassiccio: Number(E.SCALA_M || 1500), sogliaMassiccio: Number(E.SOGLIA_M || 0.02), P: Number(E.P || 256), seme: Number(E.SEME || 1) };
const t0 = Date.now(); let out;
if (E.GRADONI === '1' && P0) {
  // bande dure in quota: zr = z − U·t + scarto (strati orizzontali, sollevamento uniforme: canyon.mjs) [immersione e pieghe: no]
  const ST = V.strati, Pp = ST.spessori.reduce((a, b) => a + b, 0), off = (ST.scarto || 0) - (V.U || 0) * (V.t || 0), bande = [];
  for (let c = -3; c < 8; c++) { let z = c * Pp - off; ST.spessori.forEach((sp, i) => { if (ST.tipo[i] === 'blocchi' && sp > 0) bande.push([z, z + sp]); z += sp; }); }
  console.error('bande dure (m):', bande.filter(([a, b]) => b > 1000 && a < 4000).map(([a, b]) => `${a.toFixed(0)}–${b.toFixed(0)}`).join(' '));
  const ampl = amplifica({ ...base, Z, sogliaMassiccio: 2, parT: new Float32Array(n * n).fill(0.01) });
  // dove fare i gradoni: piattaforma E roccia dura affiorante nella simulazione entro ~300 m (sfumato)
  const pf = su(P0.map((p, k) => p * (H0[k] ? 1 : 0)), false); const R = Math.round(300 / DX); const pm = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let b = -R; b <= R; b += 2) for (let a = -R; a <= R; a += 2) { const ii = Math.min(n - 1, Math.max(0, i + a)), jj = Math.min(n - 1, Math.max(0, j + b)); s += pf[jj * n + ii]; c++; } pm[j * n + i] = Math.min(1, Math.max(0, (s / c - 0.3) / 0.4)); }
  out = gradoniStrati({ Z: ampl.Z, n, dx: DX, bande, piattaforma: pm, delta: Number(E.DELTA || 0.08) });
  if (E.CANALONI === '1') { const z0 = out; out = incisioniGiunti({ Z: out, n, dx: DX, passo: Number(E.PASSO_G || 120), arretra: Number(E.ARRETRA || 120), larg: Number(E.LARG_G || 30) });
    let v = 0; for (let k = 0; k < n * n; k++) v += z0[k] - out[k]; console.error(`canaloni: ${(v * DX * DX / 1e6).toFixed(1)} Mm³ tolti`); }
  if (E.SCENA !== '0') { const z0 = out, R = scenografia({ Z: out, n, dx: DX }); out = R.Z; let v = 0; for (let k = 0; k < n * n; k++) v += z0[k] - out[k];
    console.error(`scenografia: ${R.siti} siti`, R.conta, `${(v * DX * DX / 1e6).toFixed(1)} Mm³ tolti`); }
  { // creste e punte larghe una cella (resti dei tagli): una cella più alta di 30 m di entrambe le vicine su un asse scende
    // alla più alta delle due; tre passate. Una roccia larga 5 m e alta decine di metri non sta in piedi (e a vista vola)
    let tolte = 0;
    for (let pass = 0; pass < 3; pass++) for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i;
      const mx = Math.max(out[k - 1], out[k + 1]), my = Math.max(out[k - n], out[k + n]);
      if (out[k] - mx > 30 || out[k] - my > 30) { out[k] = Math.min(out[k], out[k] - mx > 30 ? mx : my); tolte++; } }
    console.error(`creste sottili tolte: ${tolte}`); }
  if (E.FALDE !== '0') { const t1 = Date.now(); const F = faldeDetrito({ Z: out, n, dx: DX, c: Number(E.FALDA_C || 0.25), rilassa }); out = F.Z; Dout = F.D;
    let v = 0, a = 0; for (const x of Dout) { v += x; if (x > 1) a++; } console.error(`falde: ${(v * DX * DX / 1e6).toFixed(1)} Mm³, ${(100 * a / (n * n)).toFixed(1)} % dell'area con > 1 m (${Date.now() - t1} ms)`); }
} else if (E.MASSICCIO === '1' && H0) {
  const S = separaMassiccio({ Z, duro: su(H0, false), n, dx: DX });
  // le due superfici sono lisce: ricevono solo il dettaglio sotto SCALA (niente banda di massiccio); sull'altopiano poche pareti
  const pochi = (v) => new Float32Array(n * n).fill(v);
  const ad = amplifica({ ...base, Z: S.Zd, sogliaMassiccio: 2, parT: pochi(0.02), seme: base.seme + 1 });
  const at = amplifica({ ...base, Z: S.Zt, sogliaMassiccio: 2, parT: pochi(0) });
  const C = componiMassiccio({ Zd: ad.Z, Zt: at.Z, ind: S.ind, n, dx: DX, seme: base.seme, giunti: V.strati?.direzione ?? 0.35 });
  out = C.Z; console.error(`massiccio: ${(100 * C.dentro.reduce((a, b) => a + b, 0) / (n * n)).toFixed(1)} % dell'area`);
} else {
  const tanP = Math.tan((Number(E.PARETE_GRADI || 60) * Math.PI) / 180), parT = new Float32Array(n * n);
  for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i; parT[k] = Math.hypot(Z[k + 1] - Z[k - 1], Z[k + n] - Z[k - n]) / (2 * DX) > tanP ? 1 : 0; }
  out = amplifica({ ...base, Z, parT: E.PARETI === '0' ? null : parT }).Z;
}
console.error(`amplificato ${n}×${n} a ${DX} m in ${Date.now() - t0} ms`);
writeFileSync(fo, JSON.stringify({ n, dx: DX, Z: Array.from(out, (z) => Math.round(z * 100) / 100), ...(Dout ? { D: Array.from(Dout, (z) => Math.round(z * 100) / 100) } : {}) }));
