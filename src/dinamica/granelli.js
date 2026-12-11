// granelli.js — GRANI E FRANE CON BOX2D v3 IN WEBASSEMBLY (compito 5; dossier research_notes/Ricerca e sviluppo/
// 5_grani_frane.md). Carica wasm/granelli/granelli.wasm (strumenti/costruisci_granelli.sh: Box2D v3.1.1 di Erin Catto,
// licenza MIT, più l'involucro granelli.c) e costruisce le due scene di convalida: il blocco sul piano inclinato
// (legge di Coulomb, tan θc = μ) e il mucchio versato da una tramoggia (angolo di riposo, El Shourbagy e Matuttis 2005).
// Deterministico: il modulo non importa nulla (niente orologio, niente caso), i float sono IEEE singoli senza fma, e il
// caso delle forme viene da mulberry32 con seme dichiarato; i vertici usano sen/cosen di mate.js (fdlibm), non Math.
// Aggancio (dichiarato, non fatto): una vista che voglia frane vere crea il mondo con caricaGranelli(byte) e a ogni
// fotogramma chiama passo(1/120, 4) e leggi(); nessun file esistente è toccato.
import { sen, cosen } from './mate.js';

/** Generatore mulberry32 (Tommy Ettinger 2017, pubblico dominio): seme intero → funzione che dà [0, 1). */
export function mulberry32(seme) {
  let a = seme >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Il motore da byte di granelli.wasm (ArrayBuffer o Uint8Array). Sincrono: il modulo è di 150 kB. */
export function caricaGranelli(byte) {
  const x = new WebAssembly.Instance(new WebAssembly.Module(byte), {}).exports;
  let vtx = 0, out = 0, nOut = 0;
  const g = {
    /** Nuovo mondo. o: { gx, gy, hz, smorz, spinta, sonno } (0 = valore di Box2D). */
    mondo(o = {}) { x.mondo(o.gx ?? 0, o.gy ?? -9.81, o.hz ?? 0, o.smorz ?? 0, o.spinta ?? 0, o.sonno === false ? 0 : 1); },
    segmento(x1, y1, x2, y2, mu) { return x.segmento(x1, y1, x2, y2, mu); },
    /** v: [x0, y0, x1, y1, …] (≤ 8 vertici) nel riferimento del corpo. */
    poligono(px, py, ang, v, { r = 0, densita = 1, mu = 0.6, rest = 0, rotolio = 0 } = {}) {
      if (!vtx) vtx = x.prendi(64);
      new Float32Array(x.memory.buffer, vtx, 16).set(v);
      return x.poligono(px, py, ang, v.length >> 1, vtx, r, densita, mu, rest, rotolio);
    },
    passo(dt = 1 / 120, sotto = 4) { x.passo(dt, sotto); },
    conta: () => x.conta(),
    svegli: () => x.svegli(),
    massa: (i) => x.massa(i),
    /** Stato di tutti i corpi: Float32Array di 7 per corpo (x, y, cos θ, sin θ, vx, vy, ω). Copia. */
    leggi() {
      const n = x.conta();
      if (n > nOut) { if (out) x.lascia(out); out = x.prendi(28 * n); nOut = n; }
      x.leggi(out);
      return new Float32Array(x.memory.buffer, out, 7 * n).slice();
    },
  };
  return g;
}

/** Poligono quasi regolare a n vertici inscritto in un cerchio di raggio R (non allungato, come in El Shourbagy e
 *  Matuttis): gli angoli dei vertici sono 2πk/n spostati di ±δ·π/n, δ = 1/4. */
export function poligonoQuasiRegolare(n, R, caso, allungamento = 1) {
  const v = [];
  for (let k = 0; k < n; k++) {
    const a = (2 * Math.PI * (k + (caso() - 0.5) * 0.5)) / n;
    v.push(R * allungamento * cosen(a), R * sen(a));
  }
  return v;
}

/** Area di un poligono [x0, y0, …] (formula del laccio). */
export function area(v) {
  let s = 0;
  for (let i = 0, n = v.length >> 1; i < n; i++) { const j = (i + 1) % n; s += v[2 * i] * v[2 * j + 1] - v[2 * j] * v[2 * i + 1]; }
  return Math.abs(s) / 2;
}
