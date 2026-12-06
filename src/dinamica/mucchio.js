// mucchio.js — la scena del mucchio versato (El Shourbagy e Matuttis 2005, RIMS Kokyuroku 1413, 75–83, §2) e la misura
// del suo angolo di riposo (ivi §2.3: minimi quadrati sui centri di massa dei grani più alti in ogni tratto di ≈ ½
// diametro). Geometria in diametri medi d: la scatola, la tramoggia e la finestra del fit scalano con d e con N.
import { mulberry32, poligonoQuasiRegolare, area } from './granelli.js';

export const D_MEDIO = 0.2;               // m: diametro equivalente medio (Box2D lavora bene fra 0,1 e 10 m)
export const RAPPORTO_AREE = 10.3 / 4.5;  // larghezza della distribuzione uniforme delle aree (Matuttis Fig. 5, letto)
export const DT = 1 / 120, SOTTO = 4;     // s, sottopassi: il passo consigliato da Box2D v3 a 60 Hz, dimezzato (§3)

/** Costruisce e fa evolvere il mucchio. Restituisce la geometria che serve alla misura e il tempo simulato. */
export function mucchio(g, { nAng = 5, mu = 0.6, seme = 1, N = 1000, T = 60, allungamento = 1 } = {}) {
  const d = D_MEDIO, caso = mulberry32(seme);
  // Area media π d²/4 = A0 (1 + ρ)/2 con aree uniformi in [A0, ρ A0].
  const A0 = (Math.PI * d * d) / 4 / ((1 + RAPPORTO_AREE) / 2);
  // Scatola: il mucchio più basso atteso (θ ≈ 15°) ha mezzo piede h/tan θ con h² = N ā / (φ cot θ); φ = 0,8.
  const Atot = (N * Math.PI * d * d) / 4 / 0.8, tanMin = Math.tan((15 * Math.PI) / 180);
  const hMax = Math.sqrt(Atot * Math.tan((35 * Math.PI) / 180));
  const mezza = Math.sqrt(Atot / tanMin) * 1.25, L = 2 * mezza;
  // Bocca 12 d (correzione dichiarata nel dossier §2: con 6 d la tramoggia si intasava per archi, To, Lai e Pak 2001).
  const bocca = 12 * d, yBocca = hMax * 1.3 + 2 * d, pend = Math.tan((60 * Math.PI) / 180);
  g.mondo({ gy: -9.81 });
  g.segmento(-mezza, 0, mezza, 0, mu);
  g.segmento(-mezza, 0, -mezza, 1e4, mu);
  g.segmento(mezza, 0, mezza, 1e4, mu);
  // Tramoggia: due pareti a 60° dalla bocca in su, alte quanto serve a contenere i grani.
  const righe = Math.ceil(N / 8) + 2, alt = righe * 1.6 * d * 1.2;
  g.segmento(-bocca / 2, yBocca, -bocca / 2 - alt / pend, yBocca + alt, mu);
  g.segmento(bocca / 2, yBocca, bocca / 2 + alt / pend, yBocca + alt, mu);
  // Grani in file sopra la bocca, distanza 1,6 d (il diametro massimo è √ρ d ≈ 1,2 d).
  let posti = 0;
  for (let riga = 0; posti < N; riga++) {
    const y = yBocca + d + riga * 1.6 * d, largo = bocca + (2 * (y - yBocca)) / pend - 1.6 * d;
    const quanti = Math.max(1, Math.floor(largo / (1.6 * d)));
    for (let k = 0; k < quanti && posti < N; k++, posti++) {
      const x = (k - (quanti - 1) / 2) * 1.6 * d;
      const A = A0 * (1 + (RAPPORTO_AREE - 1) * caso());
      let v = poligonoQuasiRegolare(nAng, d / 2, caso, allungamento);
      const s = Math.sqrt(A / area(v));
      v = v.map((c) => c * s);
      g.poligono(x, y, 2 * Math.PI * caso(), v, { mu, densita: 1 });
    }
  }
  let t = 0;
  const passi = Math.round(T / DT);
  for (let i = 0; i < passi; i++) { g.passo(DT, SOTTO); t += DT; if ((i & 63) === 63 && g.svegli() === 0) break; }
  return { d, L, mezza, yBocca, t, primo: 3 };
}

/** Angolo dei due fianchi: per ogni tratto di ½ d il grano più alto; fit lineare dei tratti con altezza fra il 20 e
 *  l'80 % della cima (fuori il piede che si appiattisce sul pavimento e la punta tonda), §0 del dossier. */
export function angoloFianchi(S, { d, mezza, primo, yBocca }) {
  let intasati = 0;
  const n = S.length / 7, w = d / 2, nb = Math.ceil((2 * mezza) / w), alto = new Float64Array(nb).fill(-1), xs = new Float64Array(nb);
  for (let i = primo; i < n; i++) {
    const x = S[7 * i], y = S[7 * i + 1]; if (y < 0) continue;
    if (y > yBocca - d) { intasati++; continue; } // ancora nella tramoggia: la corsa non è valida
    const b = Math.min(nb - 1, Math.max(0, Math.floor((x + mezza) / w)));
    if (y > alto[b]) { alto[b] = y; xs[b] = x; }
  }
  // La cima: il tratto più alto; i fianchi sono a sinistra e a destra.
  let bc = 0; for (let b = 1; b < nb; b++) if (alto[b] > alto[bc]) bc = b;
  const h = alto[bc];
  const fit = (da, a) => {
    let sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0, m = 0;
    for (let b = da; b !== a; b += Math.sign(a - da)) {
      if (alto[b] < 0.2 * h || alto[b] > 0.8 * h) continue;
      const X = xs[b], Y = alto[b]; sx += X; sy += Y; sxx += X * X; sxy += X * Y; syy += Y * Y; m++;
    }
    const pend = (m * sxy - sx * sy) / (m * sxx - sx * sx);
    const res = (syy - sy * sy / m) - pend * (sxy - sx * sy / m);
    const ep = Math.sqrt(Math.max(0, res / (m - 2)) / (sxx - sx * sx / m));
    return { gradi: (Math.atan(Math.abs(pend)) * 180) / Math.PI, errore: (ep / (1 + pend * pend)) * 180 / Math.PI, punti: m };
  };
  return { sinistro: fit(bc, -1), destro: fit(bc, nb), h: +h.toFixed(3), cima: +xs[bc].toFixed(3), intasati };
}

/** FNV-1a a 32 bit dei byte dello stato: un'impronta per confrontare due corse bit per bit. */
export function impronta(S) {
  const b = new Uint8Array(S.buffer, S.byteOffset, S.byteLength); let h = 0x811c9dc5;
  for (let i = 0; i < b.length; i++) { h ^= b[i]; h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}

/** Versamento a portata fissa da una sorgente puntiforme (compito 5 §7): un grano ogni 1/Q s, fermo, centrato in
 *  x = ±d/4 (dal seme) e a 2 d sopra il grano più alto entro 2 d dall'asse. La caduta resta di circa 2 d mentre il
 *  mucchio cresce, e non c'è tramoggia da intasare. Restituisce la geometria per angoloFianchi. */
export function mucchioVersato(g, { nAng = 5, mu = 0.6, seme = 1, N = 1000, Q = 20, T = 30, allungamento = 1 } = {}) {
  const d = D_MEDIO, caso = mulberry32(seme);
  const A0 = (Math.PI * d * d) / 4 / ((1 + RAPPORTO_AREE) / 2);
  const Atot = (N * Math.PI * d * d) / 4 / 0.8, tanMin = Math.tan((15 * Math.PI) / 180);
  const mezza = Math.sqrt(Atot / tanMin) * 1.25;
  g.mondo({ gy: -9.81 });
  g.segmento(-mezza, 0, mezza, 0, mu);
  g.segmento(-mezza, 0, -mezza, 1e4, mu);
  g.segmento(mezza, 0, mezza, 1e4, mu);
  const ogni = Math.max(1, Math.round(1 / (Q * DT)));
  let t = 0, posti = 0, passi = 0;
  const finePosa = Math.round(T / DT);
  for (;;) {
    if (posti < N && passi % ogni === 0) {
      let cima = 0; const S = g.leggi();
      for (let i = 3; i < S.length / 7; i++) if (Math.abs(S[7 * i]) < 2 * d && S[7 * i + 1] > cima) cima = S[7 * i + 1];
      const A = A0 * (1 + (RAPPORTO_AREE - 1) * caso());
      let v = poligonoQuasiRegolare(nAng, d / 2, caso, allungamento);
      const s = Math.sqrt(A / area(v)); v = v.map((c) => c * s);
      g.poligono((caso() - 0.5) * d / 2, cima + 2 * d, 2 * Math.PI * caso(), v, { mu, densita: 1 });
      posti++;
    }
    g.passo(DT, SOTTO); t += DT; passi++;
    if (posti === N && (passi & 63) === 0 && g.svegli() === 0) break;
    if (posti === N && passi > N * ogni + finePosa) break;
  }
  return { d, L: 2 * mezza, mezza, yBocca: Infinity, t, primo: 3 };
}
