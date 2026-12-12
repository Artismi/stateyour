// colore_png.mjs — immagini di controllo del pigmento (dossier 28_colore.md). Uso: node strumenti/nodo.cjs strumenti/vita/colore_png.mjs
// Scrive prove/colore/*.png (PNG in scala di grigi, nero = melanina). Solo controllo: nessuna legge lo usa.
import { writeFileSync, mkdirSync } from 'node:fs'; import { deflateSync } from 'node:zlib';
import { lineare, integra } from '../../src/vita/colore.js';
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const blocco = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
export function png(file, v, nx, ny, M = null, s = 4) { let lo = Infinity, hi = -Infinity; for (let c = 0; c < v.length; c++) if (!M || M[c]) { lo = Math.min(lo, v[c]); hi = Math.max(hi, v[c]); }
  const W = nx * s, H = ny * s, raw = Buffer.alloc((W + 1) * H); for (let y = 0; y < H; y++) { raw[y * (W + 1)] = 0; for (let x = 0; x < W; x++) { const c = Math.floor(y / s) * nx + Math.floor(x / s); raw[y * (W + 1) + 1 + x] = M && !M[c] ? 160 : Math.round(255 * (1 - (v[c] - lo) / (hi - lo || 1))); } }
  const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 0; writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), blocco('IHDR', ih), blocco('IDAT', deflateSync(raw)), blocco('IEND', Buffer.alloc(0))])); }
if (import.meta.url === `file://${process.argv[1]}`) {
  mkdirSync('prove/colore', { recursive: true }); const dc = lineare({ d: 10 }).dc, d = 2 * dc, L = lineare({ d }), lam = L.lambda, h = lam / 12;
  { const n = 96, R = integra({ d }, { nx: n, ny: n, h: (8 * lam) / n, t: 60 / L.smax, indirizzo: 'vita prova A1' }); png('prove/colore/periodico_8l.png', R.u, n, n); }
  { const nx = 72, R = integra({ d }, { nx, ny: nx, h: (6 * lam) / nx, t: 60 / L.smax, indirizzo: 'vita prova A3c', bordo: 'riflesso' }); png('prove/colore/quadrato_6l.png', R.u, nx, nx); }
  { const Lx = 14 * lam, Wy = 5 * lam, nx = Math.round(Lx / h), ny = Math.round(Wy / h), M = new Uint8Array(nx * ny), larg = (x) => (x < 4 * lam ? 5 : x < 7 * lam ? 5 - (4.8 * (x - 4 * lam)) / (3 * lam) : 0.2) * lam;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) M[j * nx + i] = Math.abs((j + 0.5) * (Wy / ny) - Wy / 2) <= larg(((i + 0.5) * Lx) / nx) / 2 ? 1 : 0;
    const R = integra({ d }, { nx, ny, h: Lx / nx, t: 60 / L.smax, indirizzo: 'vita prova A3d', bordo: 'riflesso', maschera: M }); png('prove/colore/coda.png', R.u, nx, ny, M); }
  console.log('scritte prove/colore/*.png');
}
