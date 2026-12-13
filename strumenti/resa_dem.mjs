// resa_dem.mjs — prova di controllo (dossier 16 §13): rende un TERRENO VERO (Copernicus GLO-30, ritaglio in JSON {n, dx, Z})
// con lo stesso shader e la stessa luce delle scene simulate. Se il vero sembra vero, il difetto è della simulazione.
// Uso: node strumenti/resa_dem.mjs file.json uscita.png [MICRO=0]
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { conGPU } from './gpu_banco.mjs';
import { ROERING } from '../src/dinamica/versanti.js';
import { LITOLOGIE } from '../src/dinamica/litologie.js';
const V0 = JSON.parse(readFileSync(process.argv[2]));
// COLONNE=f (dossier 21): ricampiona × f; dove la cella ha una parete (salto > tan 60° · dx verso un vicino) la quota è quella
// della cella più vicina se è la cella ALTA del salto (colonna a pareti verticali e cima piatta, come l'arretramento parallelo la tratta: pareti.js §15),
// altrove bilineare. La posizione di campionamento è spostata da un campo liscio (±0,35 cella) perché i bordi non seguano la griglia.
function colonne(V, f) { const n0 = V.n, Z0 = V.Z, d0 = V.dx, n1 = n0 * f, Z1 = new Array(n1 * n1), at = (i, j) => Z0[Math.min(n0 - 1, Math.max(0, j)) * n0 + Math.min(n0 - 1, Math.max(0, i))];
  const ripida = new Uint8Array(n0 * n0); for (let j = 0; j < n0; j++) for (let i = 0; i < n0; i++) { const z = at(i, j); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (z - at(i + a, j + b) > 1.73 * d0) ripida[j * n0 + i] = 1; } // solo la cella ALTA del salto
  const hs = (i, j, s) => { let v = (Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(s, 83492791)) >>> 0; v ^= v >>> 13; v = Math.imul(v, 0x5bd1e995) >>> 0; v ^= v >>> 15; return (v / 4294967296) * 2 - 1; };
  const liscio = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); return (hs(i, j, s) * (1 - sx) + hs(i + 1, j, s) * sx) * (1 - sy) + (hs(i, j + 1, s) * (1 - sx) + hs(i + 1, j + 1, s) * sx) * sy; };
  for (let J = 0; J < n1; J++) for (let I = 0; I < n1; I++) { const x = (I + 0.5) / f - 0.5, y = (J + 0.5) / f - 0.5;
    const xs = x + 0.35 * (liscio(x * 1.3, y * 1.3, 1) + 0.5 * liscio(x * 3, y * 3, 2)), ys = y + 0.35 * (liscio(x * 1.3, y * 1.3, 3) + 0.5 * liscio(x * 3, y * 3, 4));
    const ni = Math.round(xs), nj = Math.round(ys), i0 = Math.floor(x), j0 = Math.floor(y), fx = x - i0, fy = y - j0;
    const bil = (at(i0, j0) * (1 - fx) + at(i0 + 1, j0) * fx) * (1 - fy) + (at(i0, j0 + 1) * (1 - fx) + at(i0 + 1, j0 + 1) * fx) * fy;
    const kn = Math.min(n0 - 1, Math.max(0, nj)) * n0 + Math.min(n0 - 1, Math.max(0, ni));
    Z1[J * n1 + I] = ripida[kn] ? Math.max(bil, at(ni, nj)) : bil; } // sotto la colonna resta il pendio interpolato (la falda)
  return { n: n1, dx: d0 / f, Z: Z1 }; }
const V = process.env.COLONNE ? colonne(V0, Number(process.env.COLONNE)) : V0, n = V.n, dx = V.dx, gdD = V0.D && !process.env.COLONNE ? Array.from({ length: 2 * n * n }, (_, q) => (q % 2 ? V0.D[(q - 1) / 2] : 0)) : null, lato = n * dx, W = 960, Hh = 540;
const q = (x, y) => V.Z[Math.min(n - 1, Math.max(0, Math.floor(y / dx))) * n + Math.min(n - 1, Math.max(0, Math.floor(x / dx)))];
// CAMERA=auto: il bersaglio è il baricentro del 2 % più alto; l'occhio è il punto più basso del cerchio di raggio OFFSET
// attorno ad esso (36 azimut), a terra + 300 m, così la vista non finisce dentro un dosso
let cx = lato / 2, cy = lato / 2, ox, oy; const off = Number(process.env.OFFSET || 3500);
if (process.env.CAMERA === 'auto') { const ord = [...V.Z].sort((a, b) => a - b), q98 = ord[Math.floor(0.98 * ord.length)]; let sx = 0, sy = 0, c = 0; V.Z.forEach((z, k) => { if (z >= q98) { sx += (k % n) * dx; sy += Math.floor(k / n) * dx; c++; } }); cx = sx / c; cy = sy / c;
  let best = 1e9; for (let a = 0; a < 36; a++) { const x = cx + off * Math.cos((a * Math.PI) / 18), y = cy + off * Math.sin((a * Math.PI) / 18); if (x < 0 || y < 0 || x > lato || y > lato) continue; if (q(x, y) < best) { best = q(x, y); ox = x; oy = y; } } }
else if (process.env.CAMERA === 'piede' && V0.D) { // piede di parete: la falda (detrito > 3 m) più alta nel mezzo del campo, guardata dal punto più basso a distanza OFFSET
  let km = 0; for (let k = 0; k < V0.D.length; k++) { const i = k % n, j = Math.floor(k / n); if (i > n / 4 && i < 3 * n / 4 && j > n / 4 && j < 3 * n / 4 && V0.D[k] > 3 && V.Z[k] > V.Z[km]) km = k; }
  cx = (km % n) * dx; cy = Math.floor(km / n) * dx; let best = 1e9;
  // l'occhio: fra 36 azimut a distanza OFFSET, quello con la linea di vista più libera verso il bersaglio (margine minimo sul
  // terreno lungo 60 campioni), a parità preferendo quelli a valle (la parete di fronte)
  const g = 200, gx = q(cx + g, cy) - q(cx - g, cy), gy = q(cx, cy + g) - q(cx, cy - g), gl = Math.hypot(gx, gy) || 1, al0 = Number(process.env.ALZO || 300), zt0 = q(cx, cy) + 100;
  let bestV = -1e9; void best;
  for (let a = 0; a < 36; a++) { const ca = Math.cos((a * Math.PI) / 18), sa = Math.sin((a * Math.PI) / 18), x = cx + off * ca, y = cy + off * sa; if (x < dx || y < dx || x > lato - dx || y > lato - dx) continue;
    const ze = q(x, y) + al0; let m = 1e9; for (let s2 = 1; s2 < 60; s2++) { const f = s2 / 60; m = Math.min(m, ze + (zt0 - ze) * f - q(x + (cx - x) * f, y + (cy - y) * f)); }
    const v = Math.min(m, 200) - 100 * (ca * gx + sa * gy) / gl; if (v > bestV) { bestV = v; ox = x; oy = y; } }
  if (!process.env.GUARDA_Z) process.env.GUARDA_Z = String(q(cx, cy) + 150); }
else { ox = cx - off; oy = cy - off; }
const zg = process.env.GUARDA_Z ? Number(process.env.GUARDA_Z) : 2700, cam = { occhio: [ox, oy, q(ox, oy) + Number(process.env.ALZO || 300)], guarda: [cx, cy, zg], fov: 0.8 };
const ax = cam.guarda[0] - cam.occhio[0], ay = cam.guarda[1] - cam.occhio[1], al = Math.hypot(ax, ay), azS = Number(process.env.SOLE_AZ || 0.7), ca = Math.cos(azS), sa = Math.sin(azS), sx0 = -ax / al, sy0 = -ay / al, sole = [sx0 * ca - sy0 * sa, sx0 * sa + sy0 * ca, Math.tan(Number(process.env.SOLE_ALT || 0.5))];
// patina degli affioramenti (licheni, ossidi, ombre dei pori): la riflettanza di laboratorio è della polvere fresca;
// la parete esposta è più scura. Fattore 0,55 [a memoria, DEBOLE]: ~0,4 a 550 nm per la dolomia in parete
const PATINA = Number(process.env.PATINA || 0.55);
const micro = process.env.MICRO === '0' ? null : { A: 1.0, betaR: 3.5, betaS: 4.5, dir: 0.35, dMax: process.env.FOTO ? 18 : 3.6, sOmog: 2 };
const px = await conGPU(async (a) => { const { rendi } = await import('/src/dinamica/resa.js'); return Array.from(await rendi(window.gpu, a)); }, {
  Z: V.Z, n, lato, ...cam, sole, W, H: Hh, esposizione: Number(process.env.ESPOSIZIONE || 0.2), sc: ROERING.Sc, roccia: LITOLOGIE.dolomia.colore.map((c) => c * PATINA), scalaMat: Math.max(2 * dx, 20), ...(gdD ? { gd: gdD } : {}), ...(process.env.VEG === '0' ? {} : { vegeta: { bosco: Number(process.env.BOSCO || 1950), prato: Number(process.env.PRATO || 2450) } }), ...(micro ? { micro } : {}), foto: Number(process.env.FOTO || 0), nuvole: Number(process.env.NUVOLE || 0), zNuvole: Number(process.env.ZNUVOLE || 4200), foschia: Number(process.env.FOSCHIA || 1) });
const crc = (bb) => { let c, tt = []; for (let p = 0; p < 256; p++) { c = p; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; tt[p] = c >>> 0; } c = 0xffffffff; for (const x of bb) c = tt[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const blocco = (tipo, dati) => { const l = Buffer.alloc(4); l.writeUInt32BE(dati.length); const td = Buffer.concat([Buffer.from(tipo), dati]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(Hh, 4); ih[8] = 8; ih[9] = 6;
const raw = Buffer.alloc((W * 4 + 1) * Hh); for (let y = 0; y < Hh; y++) for (let i = 0; i < W * 4; i++) raw[y * (W * 4 + 1) + 1 + i] = px[y * W * 4 + i];
writeFileSync(process.argv[3], Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), blocco('IHDR', ih), blocco('IDAT', deflateSync(raw)), blocco('IEND', Buffer.alloc(0))]));
console.error('scritto ' + process.argv[3]);
