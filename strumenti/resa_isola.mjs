// resa_isola.mjs — dossier 16: un'isola che si fa da sé (sollevamento, fiumi, versanti), il dettaglio sotto la griglia
// con lo spettro misurato, poi la resa fisica su GPU (SwiftShader). Scrive strumenti/misure/isola.png.
// Uso: node strumenti/nodo.cjs strumenti/resa_isola.mjs [anni=2e6] [W=960] [H=540]
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { conGPU } from './gpu_banco.mjs';
import { passoPaesaggio } from '../src/dinamica/paesaggio.js';
import { dettaglia } from '../src/dinamica/dettaglio.js';
import { ROERING } from '../src/dinamica/versanti.js';
import { mare, altezzaSignificativa } from '../src/dinamica/onde.js';

const anni = Number(process.argv[2] || 2e6), W = Number(process.argv[3] || 960), H = Number(process.argv[4] || 540);
// SCENARIO (ingressi, non leggi): griglia 128² da 100 m; sollevamento a cupola 1 mm/anno al centro; K = 1e-5
// (fra granito e rocce vulcaniclastiche di Stock e Montgomery 1999, come nel ramo principale); m = 0,5.
const nc = 128, dx = 100, h = new Float64Array(nc * nc), U = new Float64Array(nc * nc);
let s = 12345; const caso = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
for (let j = 0; j < nc; j++) for (let i = 0; i < nc; i++) {
  const x = (i - 60) / 40, y = (j - 66) / 30, r2 = x * x + y * y, k = j * nc + i;
  U[k] = 1e-3 * Math.max(0, 1 - r2) * (1 + 0.3 * Math.sin(3 * x + 2 * y)); h[k] = -40 + 2 * caso();
}
// coste: vento 8 m/s da dirVento 0,6 rad (scenario). K_c è del processo, non della roccia: si ricava con S_c = 5 MPa
// mettendo l'arretramento al centro geometrico dell'intervallo di Sunamura 2015 per rocce tenere (10⁻² – 10⁰ m/anno →
// 0,1 m/anno). La roccia dell'isola è basalto: S_c = 100 MPa [a memoria, da leggere] (con 5 MPa l'isola sparisce in 1 Ma:
// 0,1 m/anno × 10⁶ anni = 100 km).
const Uv = 8, dirV = 0.6, Hs = altezzaSignificativa(Uv), Kc = (0.1 * 5e6) / (1025 * 9.81 * Hs), ScR = Number(process.argv[5] || 100e6);
const coste = { Kc, Sc: ScR, Hs, dirVento: dirV };
const dt = 1e4; for (let t = 0; t < anni; t += dt) passoPaesaggio(h, nc, nc, dx, dt, { K: 1e-5, m: 0.5, U, versanti: ROERING, coste });
let mx = -1e9; for (const v of h) mx = Math.max(mx, v); console.error(`isola: quota massima ${mx.toFixed(0)} m`);
// dettaglio sotto i 200 m: β = 4,5 (Perron, Kirchner e Dietrich 2008, sotto la scala dei versanti, Eel River)
const r = 8, F = dettaglia(h, nc, dx, r, 4.5, 7), n = nc * r, lato = nc * dx;
// mare: vento 8 m/s (scenario), riquadro di 128 m, 256 modi
const Mo = 256, Lo = 128, ma = mare({ M: Mo, L: Lo, U: Uv, dirVento: dirV, seme: 5 }), [sx, sy] = ma.pendenze(0), onde = new Array(2 * Mo * Mo);
for (let q = 0; q < Mo * Mo; q++) { onde[2 * q] = Math.round(sx[q] * 1e5) / 1e5; onde[2 * q + 1] = Math.round(sy[q] * 1e5) / 1e5; }
const px = await conGPU(async (a) => {
  const { rendi } = await import('/src/dinamica/resa.js');
  const p = await rendi(window.gpu, a); return Array.from(p);
}, { Z: Array.from(F, (v) => Math.round(v * 100) / 100), n, lato, ...(process.argv[6] === 'costa' ? { occhio: [lato * 0.28, lato * 0.2, 80], guarda: [lato * 0.4, lato * 0.42, 60], fov: 0.8 } : { occhio: [lato * 0.3, lato * 0.12, 350], guarda: [lato * 0.5, lato * 0.5, 250] }), sole: [-0.7, 0.3, 0.3], W, H, esposizione: 0.5, sc: ROERING.Sc, onde, Lo, Mo, hs: Hs });
// PNG
const crc = (b) => { let c, t = []; for (let n2 = 0; n2 < 256; n2++) { c = n2; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n2] = c >>> 0; } c = 0xffffffff; for (const x of b) c = t[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const blocco = (tipo, dati) => { const l = Buffer.alloc(4); l.writeUInt32BE(dati.length); const td = Buffer.concat([Buffer.from(tipo), dati]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 6;
const raw = Buffer.alloc((W * 4 + 1) * H); for (let y = 0; y < H; y++) { raw[y * (W * 4 + 1)] = 0; for (let i = 0; i < W * 4; i++) raw[y * (W * 4 + 1) + 1 + i] = px[y * W * 4 + i]; }
writeFileSync(new URL(process.argv[6] === 'costa' ? 'misure/isola_costa.png' : 'misure/isola.png', import.meta.url), Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), blocco('IHDR', ih), blocco('IDAT', deflateSync(raw)), blocco('IEND', Buffer.alloc(0))]));
console.error('scritto', process.argv[6] === 'costa' ? 'strumenti/misure/isola_costa.png' : 'strumenti/misure/isola.png');
