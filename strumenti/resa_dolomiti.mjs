// resa_dolomiti.mjs — dossier 17 §14: rende uno stato di dolomiti.mjs (FINE_DIR, tempo t). Le quote sono già fini: niente
// dettaglio spettrale; i massi come prismi (blocchi.js). Roccia: calcare USGS CU02-11A (la libreria non ha dolomia).
// Uso: FINE_DIR=/percorso node strumenti/resa_dolomiti.mjs t [vista=basso|alto|pianta] [W=960] [H=540]
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { conGPU } from './gpu_banco.mjs';
import { posaMassiBlocchi } from '../src/dinamica/blocchi.js';
import { gradini } from '../src/dinamica/gradini.js';
import { sollevamentoAltopiano, stratiDolomiti } from './scenari.mjs';
const dir = process.env.FINE_DIR, t = process.argv[2], vista = process.argv[3] || 'basso', W = Number(process.argv[4] || 960), H = Number(process.argv[5] || 540);
const info = JSON.parse(readFileSync(`${dir}/dol_${t}.json`)), n0 = info.n, dx0 = info.dx;
const Z0 = Float64Array.from(new Float32Array(readFileSync(`${dir}/dol_Z_${t}.bin`).buffer.slice(0))), d0 = new Float32Array(readFileSync(`${dir}/dol_d_${t}.bin`).buffer.slice(0));
// gradini dei banchi (gradini.js, §14.4): stessi strati e sollevamento della finestra di dolomiti_fine.mjs. GRADINI=r (1: spento)
const V = JSON.parse(readFileSync(new URL('misure/dol_grosso.json', import.meta.url))), nc = V.n, dxc = V.dx, sG = stratiDolomiti(3500, 3200, 900, 600);
const i0 = Math.round((3500 - (n0 * dx0) / 2) / dx0), j0 = Math.round((3200 - (n0 * dx0) / 2) / dx0);
const strati = { ...sG, facies: (u, x, y) => sG.facies(u, x + i0 * dx0, y + j0 * dx0), scarto: sG.scarto + Math.tan(sG.immersione) * i0 * dx0 };
const solC = sollevamentoAltopiano(nc, dxc).map((u) => u * 1e6), sol = new Float64Array(n0 * n0);
const bil = (A, x, y) => { const u = Math.min(nc - 1, Math.max(0, x / dxc - 0.5)), v = Math.min(nc - 1, Math.max(0, y / dxc - 0.5)), i = Math.min(nc - 2, Math.floor(u)), j = Math.min(nc - 2, Math.floor(v)), fx = u - i, fy = v - j; return (A[j * nc + i] * (1 - fx) + A[j * nc + i + 1] * fx) * (1 - fy) + (A[(j + 1) * nc + i] * (1 - fx) + A[(j + 1) * nc + i + 1] * fx) * fy; };
for (let j = 0; j < n0; j++) for (let i = 0; i < n0; i++) sol[j * n0 + i] = bil(solC, (i0 + i + 0.5) * dx0, (j0 + j + 0.5) * dx0);
const rG = Number(process.env.GRADINI || 3), R = rG > 1 ? gradini(Z0, d0, n0, dx0, rG, strati, sol) : { Z: Z0, d: d0, n: n0, dx: dx0 };
const Z = R.Z, d = R.d, n = R.n, dx = R.dx, lato = n * dx;
let z0 = Infinity; for (const v of Z) z0 = Math.min(z0, v); for (let k = 0; k < Z.length; k++) Z[k] -= z0; // quote relative al punto più basso: le camere si posano sul rilievo, non sul mare
posaMassiBlocchi(Z, n, dx, info.massi.map(([x, y, a, b, c, rot]) => ({ x, y, a, b, c, rot })), false); // §14.6: il volume è già nel terreno (ingombro); sottrarlo e ridisegnare faceva buche e punte (da 446 a 8768 sopra 3 m)
const gd = new Float32Array(2 * n * n); for (let k = 0; k < n * n; k++) gd[2 * k + 1] = d[k];
// banchi nello shader (§14.4): gd.x < 0 codifica −(1 + φ + 100·tb), φ tale che (z_relativa + φ)/tb è intero ai giunti di strato
if (R.fase) for (let k = 0; k < n * n; k++) { const c = R.fase[k]; if (c < 0) continue; const tb = Math.floor(c / 100), psi = c - 100 * tb, phi = (((z0 - psi) % tb) + tb) % tb; gd[2 * k] = -(1 + phi + 100 * tb); }
let kc = 0; for (let k = 0; k < n * n; k++) if (Z[k] > Z[kc]) kc = k;
const xc = ((kc % n) + 0.5) * dx, yc = (Math.floor(kc / n) + 0.5) * dx, zc = Z[kc]; console.error(`z0 ${z0.toFixed(0)} zc ${zc.toFixed(0)} n ${n}`);
const cam = {
  basso: { occhio: [lato * 0.5, -lato * 0.3, zc * 0.8], guarda: [lato * 0.5, lato * 0.5, zc * 0.55], fov: 0.7 },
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
