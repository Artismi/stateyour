// resa_valle.mjs — dossier 17: la valle glaciale di valle.mjs (letto roccioso, ghiaccio, detrito) vestita e resa.
// Letto: dettaglio spettrale β = 4,5 (Perron e altri 2008) sotto la griglia; ghiaccio e detrito: interpolazione
// bilineare (il ghiaccio liscia il letto: sotto il ghiaccio il dettaglio si spegne con lo spessore); massi: massi.js
// (Dussauge e altri 2003) sul ghiaione. Materiali in resa.js: roccia calcarea (USGS CU02-11A), neve (mSnw01a), ghiaccio
// pulito e sporco (Paterson 1994), detrito (la roccia stessa).
// Uso: node strumenti/resa_valle.mjs [vista=valle|alto|circo|morena] [W=960] [H=540] [r=16]
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { conGPU } from './gpu_banco.mjs';
import { dettaglia } from '../src/dinamica/dettaglio.js';
import { posaMassi } from '../src/dinamica/massi.js';
import { ROERING } from '../src/dinamica/versanti.js';
import { posaMassiBlocchi } from '../src/dinamica/blocchi.js';

const vista = process.argv[2] || 'valle', W = Number(process.argv[3] || 960), Hh = Number(process.argv[4] || 540), r = Number(process.argv[5] || 16);
const V = JSON.parse(readFileSync(new URL('misure/' + (process.env.VALLE_OUT || 'valle.json'), import.meta.url)));
const nc = V.n, dx = V.dx, n = nc * r, dxF = dx / r, lato = nc * dx;
const b = Float64Array.from(V.b), Hc = Float64Array.from(V.H), dc = Float64Array.from(V.d), zc = b.map((v, k) => v + Hc[k] + dc[k]);
// bilineare su centri di cella
const bil = (A, x, y) => {
  const u = Math.min(nc - 1, Math.max(0, x / dx - 0.5)), v = Math.min(nc - 1, Math.max(0, y / dx - 0.5)), i = Math.min(nc - 2, Math.floor(u)), j = Math.min(nc - 2, Math.floor(v)), fx = u - i, fy = v - j;
  return (A[j * nc + i] * (1 - fx) + A[j * nc + i + 1] * fx) * (1 - fy) + (A[(j + 1) * nc + i] * (1 - fx) + A[(j + 1) * nc + i + 1] * fx) * fy;
};
const Bd = dettaglia(b, nc, dx, r, 4.5, 7), F = new Float64Array(n * n), gd = new Float32Array(2 * n * n);
// il ghiaccio copre il dettaglio del letto: peso = spessore / (spessore + un lato di cella fine) (scelta di resa, non legge)
for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
  const x = (i + 0.5) * dxF, y = (j + 0.5) * dxF, k = j * n + i, hf = Math.max(0, bil(Hc, x, y)), df = Math.max(0, bil(dc, x, y)), w = hf / (hf + dxF);
  F[k] = (1 - w) * Bd[k] + w * bil(b, x, y) + hf + df; gd[2 * k] = hf; gd[2 * k + 1] = df;
}
// massi sul ghiaione (detrito fuori dal ghiaccio)
const dR = dc.map((v, k) => (Hc[k] > 0 ? 0 : v)), mas = !process.env.MASSI ? { posati: 0, volume: 0 } : posaMassi(F, nc, r, dxF, dR, zc, { seme: 3 });
console.error(`massi ${mas.posati}, ${(mas.volume / 1e6).toFixed(3)} milioni di m³`);
// stato fine dei blocchi (blocchi_fine.mjs, FINE = cartella): sostituisce quote e ghiaione, e posa i massi come prismi
if (process.env.FINE) {
  const D = process.env.FINE, info = JSON.parse(readFileSync(D + '/fine.json'));
  if (info.nf !== n) throw new Error(`stato fine ${info.nf}² ma resa ${n}²: usa r = ${info.nf / nc}`);
  const Zf = new Float32Array(readFileSync(D + '/fine_Z.bin').buffer.slice(0)), df = new Float32Array(readFileSync(D + '/fine_d.bin').buffer.slice(0));
  for (let k = 0; k < n * n; k++) { F[k] = Zf[k]; gd[2 * k] = 0; gd[2 * k + 1] = df[k]; }
  posaMassiBlocchi(F, n, dxF, info.massi); console.error(`stato fine: ${info.massi.length} massi`);
}
// dove guardare: il fronte del ghiacciaio (la cella di ghiaccio più bassa) e la cima
let kf = -1, kc = 0; for (let k = 0; k < nc * nc; k++) { if (Hc[k] > 1 && (kf < 0 || zc[k] < zc[kf])) kf = k; if (zc[k] > zc[kc]) kc = k; }
if (kf < 0) kf = (nc - 8) * nc + (nc >> 1); // senza ghiaccio: un punto basso verso il bordo nord
const xy = (k) => [((k % nc) + 0.5) * dx, (Math.floor(k / nc) + 0.5) * dx], [xf, yf] = xy(kf), [xc, yc] = xy(kc);
const suolo = (x, y) => bil(zc, x, y), dirx = (xf - xc) / Math.hypot(xf - xc, yf - yc), diry = (yf - yc) / Math.hypot(xf - xc, yf - yc);
console.error(`fronte (${xf.toFixed(0)}, ${yf.toFixed(0)}) a ${zc[kf].toFixed(0)} m, cima (${xc.toFixed(0)}, ${yc.toFixed(0)}) a ${zc[kc].toFixed(0)} m, ELA ${V.ELA.toFixed(0)} m`);
const viste = {
  // dentro la valle, a valle del fronte, guardando la cima
  valle: () => { const x = xf + dirx * 900, y = yf + diry * 900; return { occhio: [x, y, suolo(x, y) + 40], guarda: [xc, yc, zc[kc] * 0.85], fov: 0.9 }; },
  // dall'alto, di sbieco
  alto: () => ({ occhio: [xf + dirx * 600, yf + diry * 600, zc[kc] * 0.9], guarda: [xc, yc, zc[kc] * 0.45], fov: 0.95 }),
  // in pianta, obliqua da sud, alta
  mappa: () => ({ occhio: [lato * 0.5, -lato * 0.35, zc[kc] + 5500], guarda: [lato * 0.5, lato * 0.5, 0], fov: 0.9 }),
  // il circo: vicino alla cima, sopra il ghiaccio
  circo: () => { const x = xc + dirx * 1800, y = yc + diry * 1800; return { occhio: [x, y, suolo(x, y) + 120], guarda: [xc, yc, zc[kc] * 0.92], fov: 0.8 }; },
  // la morena e il fronte da vicino
  morena: () => { const x = xf + dirx * 500, y = yf + diry * 500; return { occhio: [x, y, suolo(x, y) + 90], guarda: [xf - dirx * 1500, yf - diry * 1500, zc[kf] + 150], fov: 0.9 }; },
};
const cam = viste[vista]();
// sole: alle spalle della camera, 40° a sinistra, alto 25° (scelta di inquadratura); 'controluce' come sesto argomento lo mette davanti
const ax = cam.guarda[0] - cam.occhio[0], ay = cam.guarda[1] - cam.occhio[1], al = Math.hypot(ax, ay), seg = process.argv[6] === 'controluce' ? 1 : -1;
const ca = Math.cos(0.7), sa = Math.sin(0.7), sx0 = seg * ax / al, sy0 = seg * ay / al, sole = [sx0 * ca - sy0 * sa, sx0 * sa + sy0 * ca, Math.tan(0.44)];
const px = await conGPU(async (a) => { const { rendi } = await import('/src/dinamica/resa.js'); return Array.from(await rendi(window.gpu, a)); }, {
  Z: Array.from(F, (v) => Math.round(v * 100) / 100), n, lato, ...cam, sole, W, H: Hh, esposizione: Number(process.env.ESPOSIZIONE || 0.2), sc: ROERING.Sc,
  roccia: [0.214, 0.191, 0.158], scalaMat: dx, gd: Array.from(gd, (v) => Math.round(v * 1000) / 1000), ela: V.ELA, hstella: 0.066,
});
const crc = (bb) => { let c, t = []; for (let q = 0; q < 256; q++) { c = q; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[q] = c >>> 0; } c = 0xffffffff; for (const x of bb) c = t[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const blocco = (tipo, dati) => { const l = Buffer.alloc(4); l.writeUInt32BE(dati.length); const td = Buffer.concat([Buffer.from(tipo), dati]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(Hh, 4); ih[8] = 8; ih[9] = 6;
const raw = Buffer.alloc((W * 4 + 1) * Hh); for (let y = 0; y < Hh; y++) for (let i = 0; i < W * 4; i++) raw[y * (W * 4 + 1) + 1 + i] = px[y * W * 4 + i];
const out = `misure/${(process.env.VALLE_OUT || 'valle.json').replace('.json', '')}_${vista}.png`;
writeFileSync(new URL(out, import.meta.url), Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), blocco('IHDR', ih), blocco('IDAT', deflateSync(raw)), blocco('IEND', Buffer.alloc(0))]));
console.error('scritto strumenti/' + out);
