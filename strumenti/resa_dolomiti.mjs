// resa_dolomiti.mjs — dossier 17 §14: rende uno stato di dolomiti.mjs (FINE_DIR, tempo t). Le quote sono già fini: niente
// dettaglio spettrale; i massi come prismi (blocchi.js). Roccia: calcare USGS CU02-11A (la libreria non ha dolomia).
// Uso: FINE_DIR=/percorso node strumenti/resa_dolomiti.mjs t [vista=basso|alto|pianta] [W=960] [H=540]
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { conGPU } from './gpu_banco.mjs';
import { posaMassiBlocchi } from '../src/dinamica/blocchi.js';
const dir = process.env.FINE_DIR, t = process.argv[2], vista = process.argv[3] || 'basso', W = Number(process.argv[4] || 960), H = Number(process.argv[5] || 540);
const info = JSON.parse(readFileSync(`${dir}/dol_${t}.json`)), n = info.n, dx = info.dx, lato = n * dx;
const Z = Float64Array.from(new Float32Array(readFileSync(`${dir}/dol_Z_${t}.bin`).buffer.slice(0))), d = new Float32Array(readFileSync(`${dir}/dol_d_${t}.bin`).buffer.slice(0));
let z0 = Infinity; for (const v of Z) z0 = Math.min(z0, v); for (let k = 0; k < Z.length; k++) Z[k] -= z0; // quote relative al punto più basso: le camere si posano sul rilievo, non sul mare
posaMassiBlocchi(Z, n, dx, info.massi.map(([x, y, a, b, c, rot]) => ({ x, y, a, b, c, rot })));
const gd = new Float32Array(2 * n * n); for (let k = 0; k < n * n; k++) gd[2 * k + 1] = d[k];
let kc = 0; for (let k = 0; k < n * n; k++) if (Z[k] > Z[kc]) kc = k;
const xc = ((kc % n) + 0.5) * dx, yc = (Math.floor(kc / n) + 0.5) * dx, zc = Z[kc];
const cam = {
  basso: { occhio: [lato * 0.5, lato * 0.03, zc * 0.55], guarda: [lato * 0.5, lato * 0.6, zc * 0.6], fov: 1.0 },
  alto: { occhio: [lato * 0.05, lato * 0.02, zc * 1.2], guarda: [lato * 0.55, lato * 0.55, zc * 0.4], fov: 0.9 },
  pianta: { occhio: [lato * 0.5, -lato * 0.05, zc + 1800], guarda: [lato * 0.5, lato * 0.55, 0], fov: 0.9 },
}[vista];
const ax = cam.guarda[0] - cam.occhio[0], ay = cam.guarda[1] - cam.occhio[1], al = Math.hypot(ax, ay), sole = [-(ax / al) * Math.cos(0.7) + (ay / al) * Math.sin(0.7), -(ax / al) * Math.sin(0.7) - (ay / al) * Math.cos(0.7), Math.tan(0.5)];
const px = await conGPU(async (a) => { const { rendi } = await import('/src/dinamica/resa.js'); return Array.from(await rendi(window.gpu, a)); }, {
  Z: Array.from(Z, (v) => Math.round(v * 100) / 100), n, lato, ...cam, sole, W, H, esposizione: Number(process.env.ESPOSIZIONE || 0.2), sc: 1.25,
  roccia: [0.214, 0.191, 0.158], scalaMat: 25, gd: Array.from(gd, (v) => Math.round(v * 1000) / 1000), ela: 1e9, hstella: 0.066,
});
const crc = (bb) => { let c, tt = []; for (let q = 0; q < 256; q++) { c = q; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; tt[q] = c >>> 0; } c = 0xffffffff; for (const x of bb) c = tt[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const blocco = (tipo, dati) => { const l = Buffer.alloc(4); l.writeUInt32BE(dati.length); const td = Buffer.concat([Buffer.from(tipo), dati]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 6;
const raw = Buffer.alloc((W * 4 + 1) * H); for (let y = 0; y < H; y++) for (let i = 0; i < W * 4; i++) raw[y * (W * 4 + 1) + 1 + i] = px[y * W * 4 + i];
const out = new URL(`misure/dolomiti_${t}_${vista}.png`, import.meta.url);
writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), blocco('IHDR', ih), blocco('IDAT', deflateSync(raw)), blocco('IEND', Buffer.alloc(0))]));
console.error('scritto ' + out.pathname);
