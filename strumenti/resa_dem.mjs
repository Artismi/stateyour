// resa_dem.mjs — prova di controllo (dossier 16 §13): rende un TERRENO VERO (Copernicus GLO-30, ritaglio in JSON {n, dx, Z})
// con lo stesso shader e la stessa luce delle scene simulate. Se il vero sembra vero, il difetto è della simulazione.
// Uso: node strumenti/resa_dem.mjs file.json uscita.png [MICRO=0]
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { conGPU } from './gpu_banco.mjs';
import { ROERING } from '../src/dinamica/versanti.js';
import { LITOLOGIE } from '../src/dinamica/litologie.js';
const V = JSON.parse(readFileSync(process.argv[2])), n = V.n, dx = V.dx, lato = n * dx, W = 960, Hh = 540;
const q = (x, y) => V.Z[Math.min(n - 1, Math.max(0, Math.floor(y / dx))) * n + Math.min(n - 1, Math.max(0, Math.floor(x / dx)))];
const off = Number(process.env.OFFSET || 3500), zg = process.env.GUARDA_Z ? Number(process.env.GUARDA_Z) : 2700, cx = lato / 2, cy = lato / 2, ox = cx - off, oy = cy - off, cam = { occhio: [ox, oy, q(ox, oy) + 300], guarda: [cx, cy, zg], fov: 0.8 };
const ax = cam.guarda[0] - cam.occhio[0], ay = cam.guarda[1] - cam.occhio[1], al = Math.hypot(ax, ay), ca = Math.cos(0.7), sa = Math.sin(0.7), sx0 = -ax / al, sy0 = -ay / al, sole = [sx0 * ca - sy0 * sa, sx0 * sa + sy0 * ca, Math.tan(0.5)];
// patina degli affioramenti (licheni, ossidi, ombre dei pori): la riflettanza di laboratorio è della polvere fresca;
// la parete esposta è più scura. Fattore 0,55 [a memoria, DEBOLE]: ~0,4 a 550 nm per la dolomia in parete
const PATINA = Number(process.env.PATINA || 0.55);
const micro = process.env.MICRO === '0' ? null : { A: 1.0, betaR: 3.5, betaS: 4.5, dir: 0.35, dMax: 3.6, sOmog: 2 };
const px = await conGPU(async (a) => { const { rendi } = await import('/src/dinamica/resa.js'); return Array.from(await rendi(window.gpu, a)); }, {
  Z: V.Z, n, lato, ...cam, sole, W, H: Hh, esposizione: 0.2, sc: ROERING.Sc, roccia: LITOLOGIE.dolomia.colore.map((c) => c * PATINA), scalaMat: 50, ...(process.env.VEG === '0' ? {} : { vegeta: { bosco: Number(process.env.BOSCO || 1950), prato: Number(process.env.PRATO || 2450) } }), ...(micro ? { micro } : {}) });
const crc = (bb) => { let c, tt = []; for (let p = 0; p < 256; p++) { c = p; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; tt[p] = c >>> 0; } c = 0xffffffff; for (const x of bb) c = tt[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const blocco = (tipo, dati) => { const l = Buffer.alloc(4); l.writeUInt32BE(dati.length); const td = Buffer.concat([Buffer.from(tipo), dati]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(Hh, 4); ih[8] = 8; ih[9] = 6;
const raw = Buffer.alloc((W * 4 + 1) * Hh); for (let y = 0; y < Hh; y++) for (let i = 0; i < W * 4; i++) raw[y * (W * 4 + 1) + 1 + i] = px[y * W * 4 + i];
writeFileSync(process.argv[3], Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), blocco('IHDR', ih), blocco('IDAT', deflateSync(raw)), blocco('IEND', Buffer.alloc(0))]));
console.error('scritto ' + process.argv[3]);
