// forze_wasm.js — IL NUCLEO DELLE FORZE mW IN WEBASSEMBLY (compito 3; dossier research_notes/Ricerca e sviluppo/
// 3_forze_wasm.md). Carica wasm/forze_mw_scalare.wasm o wasm/forze_mw_simd.wasm (strumenti/costruisci_wasm.sh dal sorgente
// wasm/forze_mw.c) e dà a mw_reversibile.js (usaNucleo) la funzione sw(S, pos) che fa i cicli delle coppie e delle triplette
// di Stillinger e Weber negli stessi bit di quelli in JavaScript. Le liste e le loro cache restano in JS (mw_reversibile.js):
// qui si copiano nella memoria del modulo quando cambiano (per stato e per lista), le posizioni a ogni chiamata, le forze
// indietro. Aggancio (dichiarato): chi fa la dinamica (il lavoratore del bagno, del ramo principale) fa
//     usaNucleo(await caricaForzeWasm(byte))
// una volta; senza, tutto resta in JS.
import { MW, COPPIE, TRIPLETTE } from './mw_legge.js';

/** I parametri come li legge forze_mw.c: [A, B, a, γ, (ε, σ) 3×3, (c'è, ε, λ, cos θ₀) 3×3×3]. */
export function parametriSW() {
  const p = [MW.A, MW.B, MW.a, MW.gamma];
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const c = COPPIE[a][b]; p.push(c ? c.eps : 0, c ? c.sigma : 0); }
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) for (let c = 0; c < 3; c++) { const t = TRIPLETTE[a][b][c]; p.push(t ? 1 : 0, t ? t.eps : 0, t ? t.lambda : 0, t ? t.cos0 : 0); }
  return Float64Array.from(p);
}

/** Il nucleo da byte di un .wasm (ArrayBuffer o Uint8Array). */
export async function caricaForzeWasm(byte) {
  const { instance } = await WebAssembly.instantiate(byte, {}), x = instance.exports, mem = x.memory;
  const par = parametriSW();
  let ultimo = null, liste = null, buf = null; // (lo stato e la lista caricati nella memoria del modulo)
  const metti = (C, arr) => { const p = x.prendi(arr.byteLength); new C(mem.buffer, p, arr.length).set(arr); return p; };
  const carica = (S) => {
    x.libera_tutto(); const att = S._att, off = S._off, gj = S._gj;
    buf = { att: metti(Int32Array, att), off: metti(Int32Array, off), gj: metti(Int32Array, gj), fissa: metti(Uint8Array, S._fissa), gv: metti(Float64Array, S._gv), ok: metti(Uint8Array, S._ok),
      mob: metti(Uint8Array, S.mob), tipo: metti(Uint8Array, S.tipo), par: metti(Float64Array, par), pos: x.prendi(8 * 3 * S.N), F: x.prendi(8 * 3 * S.N), nAtt: att.length };
    ultimo = S; liste = S._liste;
  };
  return {
    nome: 'wasm',
    sw(S, pos) {
      if (ultimo !== S || liste !== S._liste) carica(S);
      new Float64Array(mem.buffer, buf.pos, 3 * S.N).set(pos);
      const E = x.forze_sw(S.N, S.L, buf.nAtt, buf.att, buf.off, buf.gj, buf.fissa, buf.gv, buf.ok, buf.pos, buf.F, buf.mob, buf.tipo, buf.par);
      S.F.set(new Float64Array(mem.buffer, buf.F, 3 * S.N));
      return E;
    },
  };
}
