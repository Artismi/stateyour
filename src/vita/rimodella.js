// rimodella.js — L'OSSO NEI CORPI CHE VIVONO (prototipo 15, passo 4). Dossier: research_notes/Vita/15_zone_trasporto_organi.md.
//
// Meccanostato (Frost 1987): ogni elemento di un corpo (corpi.js) sente la deformazione dei suoi legami durante la vita. Sopra la
// soglia di modellamento si mineralizza, sotto quella di rimodellamento si riassorbe, in mezzo non cambia. La rigidità dei legami
// segue la mineralizzazione con la legge di P12. Nessun osso scritto: dove il corpo porta carico, l'osso compare; dove non lo
// porta, non compare.
import { LEGGI, passo } from './corpi.js';

export const EPS_M = 1e-3, EPS_R = 1e-4, PASSO_B = 0.05; // Frost: 1000–1500 µε e 50–200 µε [da leggere]

/** Rigidità di un legame dalla mineralizzazione dei due capi (P12). */
export const rigiditaLegame = (bi, bj) => LEGGI.Emolle * Math.pow(LEGGI.Eosso / LEGGI.Emolle, Math.min(bi, bj));

/** Deformazione quadratica media per elemento, accumulata su una finestra di passi. */
export function finestra(A, B, { passi = 400, dt = 1e-3, accumula = 200 } = {}) {
  const s2 = new Float64Array(B.n), n = new Float64Array(B.n);
  for (let t = 0; t < passi; t++) {
    passo(A, [B], dt);
    // deformazione dalla FORZA del legame (moltiplicatore XPBD: F = −λ/dt², ε = F/(E·A)), non dalla lunghezza: con pochi giri di
    // vincoli un legame molto rigido può restare geometricamente stirato senza portare sforzo (correzione dichiarata nel dossier)
    if (t >= passi - accumula) for (const l of B.legami) { const Ar = Math.PI * Math.min(B.s[l.i], B.s[l.j]) ** 2, e = -l.lam / (dt * dt) / (l.E * Ar); s2[l.i] += e * e; s2[l.j] += e * e; n[l.i]++; n[l.j]++; }
  }
  return Float64Array.from(s2, (x, i) => (n[i] ? Math.sqrt(x / n[i]) : 0));
}

/** Un giro di rimodellamento: aggiorna b e la rigidità dei legami. → ε_rms per elemento */
export function giro(A, B, o = {}) {
  const eps = finestra(A, B, o);
  for (let i = 0; i < B.n; i++) B.b[i] = eps[i] > EPS_M ? Math.min(1, B.b[i] + PASSO_B) : eps[i] < EPS_R ? Math.max(0, B.b[i] - PASSO_B) : B.b[i];
  for (const l of B.legami) l.E = rigiditaLegame(B.b[l.i], B.b[l.j]);
  return eps;
}
