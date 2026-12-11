// test_mate.mjs — le funzioni di dinamica/mate.js contro Math.* del motore: entro 1 ulp (la precisione dichiarata da fdlibm,
// soglia scelta prima) su argomenti tratti da una serie, nei campi in cui la dinamica le usa e oltre; più i casi speciali.
import { esp, ln, sen, cosen, rad3 } from '../src/dinamica/mate.js';
import { serie } from '../src/camera/eredita.js';
let ok = true; const prova = (n, c, i = '') => { console.log(`${c ? 'ok ' : 'NO '} ${n} ${i}`); if (!c) ok = false; };
const dv = new DataView(new ArrayBuffer(16)), ord = (x) => { dv.setFloat64(0, x); const h = dv.getInt32(0), l = dv.getUint32(4); const v = BigInt(h) * 4294967296n + BigInt(l); return h < 0 ? -(v & 0x7fffffffffffffffn) : v; };
const ulp = (a, b) => (a === b ? 0 : Number(ord(a) - ord(b) < 0n ? ord(b) - ord(a) : ord(a) - ord(b)));
const s = serie('prova mate', 'argomenti'); let q = 0; const u = () => s(q++);
function confronta(nome, f, g, gen, n = 300000) { let peggio = 0, dove = 0, uguali = 0; for (let k = 0; k < n; k++) { const x = gen(); const d = ulp(f(x), g(x)); if (d === 0) uguali++; if (d > peggio) { peggio = d; dove = x; } }
  prova(nome, peggio <= 1, `peggiore ${peggio} ulp${peggio ? ` (x = ${dove})` : ''}; identici ${(100 * uguali / n).toFixed(2)} %`); }
confronta('esp su [−745, 709]', esp, Math.exp, () => -745 + 1454 * u());
confronta('esp su [−5, 5]', esp, Math.exp, () => -5 + 10 * u());
confronta('ln su (0, 1e300)', ln, Math.log, () => 10 ** (-300 + 600 * u()));
confronta('ln vicino a 1', ln, Math.log, () => 1 + (u() - 0.5) * 1e-3);
confronta('sen su [−1e6, 1e6]', sen, Math.sin, () => (u() - 0.5) * 2e6);
confronta('cosen su [−1e6, 1e6]', cosen, Math.cos, () => (u() - 0.5) * 2e6);
confronta('sen su [−10, 10]', sen, Math.sin, () => (u() - 0.5) * 20);
confronta('cosen su [−10, 10]', cosen, Math.cos, () => (u() - 0.5) * 20);
confronta('rad3 su (0, 1e30)', rad3, Math.cbrt, () => 10 ** (30 * u()), 100000);
prova('casi speciali', esp(0) === 1 && esp(-Infinity) === 0 && esp(1000) === Infinity && ln(1) === 0 && ln(0) === -Infinity && Number.isNaN(ln(-1)) && sen(0) === 0 && cosen(0) === 1 && ln(Math.E) === 1);
console.log(ok ? 'tutte le prove passano' : 'QUALCHE PROVA NON PASSA'); if (!ok) process.exit(1);
