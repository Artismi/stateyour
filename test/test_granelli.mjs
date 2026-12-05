// test_granelli.mjs — BOX2D v3 IN WEBASSEMBLY (compito 5; soglie fissate prima nel dossier research_notes/Ricerca e
// sviluppo/5_grani_frane.md §0). P1: determinismo bit per bit (due corse nello stesso processo, e un'impronta scritta
// qui come valore misurato: se cambia su un'altra macchina o con un altro V8 la prova cade). P2: legge di Coulomb sul
// piano inclinato (fermo sotto arctan μ entro un arrotondamento di float; sopra, a = g(sin θ − μ cos θ) entro
// l'accumulo di n·sotto arrotondamenti di float32).
import { readFileSync } from 'node:fs';
import { caricaGranelli } from '../src/dinamica/granelli.js';
import { mucchio, impronta } from '../src/dinamica/mucchio.js';
let ok = true; const prova = (nome, c, info = '') => { console.log(`${c ? 'ok ' : 'NO '} ${nome} ${info}`); if (!c) ok = false; };
const byte = readFileSync(new URL('../src/dinamica/wasm/granelli/granelli.wasm', import.meta.url));
const IMPRONTA = '2cc048f1' // misurata (V8 di Electron e Node di sistema);

// P1 — due motori distinti, la stessa scena (60 pentagoni versati, 2 s), stessi byte.
const corsa = () => { const g = caricaGranelli(byte); mucchio(g, { nAng: 5, mu: 0.6, seme: 7, N: 60, T: 2 }); return impronta(g.leggi()); };
const a = corsa(), b = corsa();
prova('P1 stessa scena, stessi bit', a === b, `${a} ${b}`);
prova('P1 impronta della scena fissa', a === IMPRONTA, `misurata ${a}, scritta ${IMPRONTA}`);

// P2 — blocco 0,2 m, μ = 0,5; il piano si inclina ruotando la gravità. 1 s per assestarsi, poi 2 s di misura.
const g = caricaGranelli(byte), mu = 0.5, G = 9.81, tc = Math.atan(mu), DT = 1 / 120, SOTTO = 4, EPS32 = 2 ** -23;
for (const dg of [-0.5, 0.5, 2]) {
  const th = tc + (dg * Math.PI) / 180;
  g.mondo({ gx: G * Math.sin(th), gy: -G * Math.cos(th), sonno: false });
  g.segmento(-50, 0, 50, 0, mu);
  g.poligono(0, 0.1, 0, [-0.1, -0.1, 0.1, -0.1, 0.1, 0.1, -0.1, 0.1], { mu });
  for (let i = 0; i < 120; i++) g.passo(DT, SOTTO);
  const v0 = g.leggi()[7 + 4];
  const n = 240; for (let i = 0; i < n; i++) g.passo(DT, SOTTO);
  const v1 = g.leggi()[7 + 4];
  if (dg < 0) prova(`P2 fermo a θc ${dg}°`, Math.abs(v1) <= G * DT * EPS32, `|v| = ${Math.abs(v1).toExponential(2)} m/s, soglia ${(G * DT * EPS32).toExponential(2)}`);
  else {
    const at = G * (Math.sin(th) - mu * Math.cos(th)), am = (v1 - v0) / (n * DT), rel = Math.abs(am / at - 1);
    prova(`P2 scivola a θc +${dg}°`, rel <= n * SOTTO * EPS32, `a = ${am.toFixed(6)}, teoria ${at.toFixed(6)}, errore ${rel.toExponential(2)}, soglia ${(n * SOTTO * EPS32).toExponential(2)}`);
  }
}
if (!ok) process.exit(1);
