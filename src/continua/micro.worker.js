// micro.worker.js — LA SCENA A SCALA BATTERICA E IL LUOGO DEL BAGNO di un punto, per la camera continua, tutto fuori dal filo
// principale. È micro3d.worker.js (src/vita, la stessa scena: contestoDelPunto + scenaMicro, gli stessi argomenti) più ciò che
// laboratorio.js luogoMicro fa sul filo principale (il luogo del bagno molecolare sotto la mira), ma il risultato è COMPATTO:
// solo array a 32 bit trasferiti (niente oggetti grandi da copiare sul filo principale: è lì che la copia costerebbe).
//
// IL PUNTO GUARDATO nella scena: la verticale per il centro della scatola, dove incontra il primo granello dall'alto (la cima
// della materia lì); se non ne incontra, il centro della cima. Le posizioni escono in metri RELATIVE A QUEL PUNTO (est, nord,
// su: la scatola di micro3d.js ha z in su), così la camera continua le mette dove guarda senza conti grandi.
// Il LUOGO del bagno è quello di luogoMicro: dentro una cellula il citoplasma; dentro il granello il suo cristallo (granoM la sua
// taglia); nel poro lontano più di 1 µm l'acqua dei pori; altrimenti la roccia dei minerali. Il colore di sopra è quello del
// granello sotto la mira (micro3d.js: il colore del minerale), o dell'acqua.
// Messaggi: { tipo: 'base', k, v, mare, se, cl, seme } una volta; { tipo: 'scena', id, lon, lat (gradi), acqua, gradino } →
//   { tipo: 'scena', id, grani: Float32Array(8·n: x, y, z, r, R, G, B, 0), celle: Float32Array(8·m: ax, ay, az, bx, by, bz, r, gilda),
//     lato (m), luogo (per bagno_pieno.worker.js), coloreSopra, ms, byte }
import { sistema } from '../camera/cosmo.js';
import { contestoDelPunto } from '../camera/campione.js';
import { campioneAcqua } from '../camera/mare.js';
import { scenaMicro } from '../vita/micro3d.js';
import { conSolutiDellaVita, luogoDelModello } from '../molecole_pdb/bagno_luogo.js';
import { campioneCitoplasma } from '../molecole_pdb/citoplasma.js';
import { faseOrganica } from '../molecole_pdb/organica_suolo.js';
import { finestraSuolo, immagineSuolo } from '../camera/suolo.js';

let B = null;
const hex = (h) => { const n = parseInt(String(h || '#808080').slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
self.onmessage = (e) => {
  const d = e.data;
  try {
    if (d.tipo === 'base') { const P = sistema(d.v.cosmo, d.v.galassia, d.v.stella).pianeti[d.v.pianeta]; B = { k: d.k, P, mare: d.mare, S: { k: d.k, P, se: d.se, cl: d.cl, seme: d.seme } }; return; }
    // IL SUOLO (il livello 4 di mappa.js: la finestra di suolo.js e la sua immagine, gli stessi argomenti): { tipo: 'suolo', id,
    // lon, lat (gradi), latoM, N } → { tipo: 'suolo', id, px (RGBA N², riga 0 a nord), N, latoM, lon, lat, acqua }
    if (d.tipo === 'suolo') { if (!B) throw new Error('manca il pianeta'); const t0 = performance.now(), f = finestraSuolo(B.S, { lon: d.lon, lat: d.lat, latoM: d.latoM, N: d.N });
      if (!f || f.acqua) { self.postMessage({ tipo: 'suolo', id: d.id, acqua: true, ms: performance.now() - t0 }); return; }
      const px = immagineSuolo(f); self.postMessage({ tipo: 'suolo', id: d.id, px, N: d.N, latoM: d.latoM, lon: d.lon, lat: d.lat, ms: performance.now() - t0, byte: px.byteLength }, [px.buffer]); return; }
    if (d.tipo !== 'scena') return; if (!B) throw new Error('manca il pianeta');
    const t0 = performance.now();
    // (come micro3d.worker.js, con gli stessi argomenti: la stessa scena)
    const C = contestoDelPunto({ ...B.S, mare: B.mare }, d.lon, d.lat, { pianeta: B.k, gradino: d.gradino });
    const vivo = C.vita?.mb && C.tipo !== 'mare'; if (vivo) C.scatola = [2000, 2000, 2000];
    const FINESTRA = vivo && C.lato > 1.5e-4 ? 1.5e-4 : null, r = scenaMicro(C, { luogo: C.tipo === 'mare' ? 'mare' : 'pianeta', FINESTRA });
    const U = r.U, BOX = r.BOX, um = 1e-6 / U, cx = BOX[0] / 2, cy = BOX[1] / 2, MIN = C.minerali || [];
    // la cima della materia sulla verticale del centro
    let zc = null, gSotto = null; for (const g of r.grani) { const dx = g[0] - cx, dy = g[1] - cy, q = g[3] * g[3] - dx * dx - dy * dy; if (q < 0) continue; const z = g[2] + Math.sqrt(q); if (zc === null || z > zc) { zc = z; gSotto = g; } }
    const z0 = zc ?? 0, grani = new Float32Array(8 * r.grani.length), celle = new Float32Array(8 * r.celle.length);
    r.grani.forEach((g, i) => { const c = hex(MIN[g[4]]?.colore); grani.set([(g[0] - cx) * um, (g[1] - cy) * um, (g[2] - z0) * um, g[3] * um, c[0] / 255, c[1] / 255, c[2] / 255, 0], 8 * i); });
    r.celle.forEach((c, i) => celle.set([(c[0] - cx) * um, (c[1] - cy) * um, (c[2] - z0) * um, (c[3] - cx) * um, (c[4] - cy) * um, (c[5] - z0) * um, c[6] * um, c[7]], 8 * i));
    // IL LUOGO DEL BAGNO sotto la mira (laboratorio.js luogoMicro, con la mira nel punto guardato qui sopra)
    const ind = `${B.k}/micro/${d.lon.toFixed(5)},${d.lat.toFixed(5)}`, sopra = gSotto ? hex(MIN[gSotto[4]]?.colore) : null, mira = [cx, cy, z0];
    const dentroCella = r.celle.find((c) => { const ab = [c[3] - c[0], c[4] - c[1], c[5] - c[2]], at = [mira[0] - c[0], mira[1] - c[1], mira[2] - c[2]], l2 = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2, u = l2 > 0 ? Math.max(0, Math.min(1, (at[0] * ab[0] + at[1] * ab[1] + at[2] * ab[2]) / l2)) : 0; return Math.hypot(at[0] - u * ab[0], at[1] - u * ab[1], at[2] - u * ab[2]) < c[6]; });
    const bagno = !C.acquaDeiPori ? null : { campione: conSolutiDellaVita(C.acquaDeiPori(C.lato / 2), C.vita?.mb?.luogo?.pori), saturazione: Math.min(1, (C.acqua?.theta ?? 1) / Math.max(1e-6, C.porosita)), minerali: C.classi.map((c) => ({ nome: c.minerali[0][0], frazione: c.quota })) };
    let luogo;
    if (C.tipo === 'mare' && B.mare?.esiste) luogo = luogoDelModello({ indirizzo: ind, lato: 0, mezzo: 'acqua', pianeta: B.P, campione: campioneAcqua(B.mare, { lon: d.lon, lat: d.lat, latoM: 1e-8, acqua: true }), coloreSopra: sopra });
    else if (dentroCella) { const T = bagno?.campione?.T ?? B.P?.clima?.T ?? 298; luogo = luogoDelModello({ indirizzo: `${ind}/cellula`, lato: 0, mezzo: 'acqua', pianeta: B.P, campione: campioneCitoplasma({ T }), coloreSopra: sopra }); }
    else {
      const phi = Math.max(0.05, Math.min(0.45, C.porosita ?? 0.3)), nome = gSotto ? MIN[gSotto[4]]?.nome : null;
      const mins = nome ? [{ nome, frazione: 1 }] : bagno ? bagno.minerali : (MIN.length ? MIN.map((m) => m.nome) : ['quarzo']).map((n) => ({ nome: n, frazione: 1 }));
      luogo = luogoDelModello({ indirizzo: nome ? `${ind}/granello` : ind, lato: 0, mezzo: 'roccia', pianeta: B.P, minerali: mins, porosita: phi, saturazione: bagno ? bagno.saturazione : 1, campione: bagno?.campione ?? null, coloreSopra: sopra, organico: bagno ? faseOrganica() : null });
      if (nome) luogo.granoM = 2 * gSotto[3] * um;
    }
    self.postMessage({ tipo: 'scena', id: d.id, dati: r.dati, U: r.U, zc: z0, grani, celle, lato: BOX[0] * um, luogo, coloreSopra: sopra, nome: C.nome, ms: performance.now() - t0, byte: grani.byteLength + celle.byteLength }, [grani.buffer, celle.buffer]);
  } catch (err) { self.postMessage({ tipo: 'scena', id: d.id, errore: String(err?.stack || err) }); }
};
