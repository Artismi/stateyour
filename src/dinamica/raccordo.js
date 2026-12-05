// raccordo.js — IL RACCORDO FRA DUE FINESTRE DELLA DINAMICA (compito 2; dossier research_notes/Ricerca e sviluppo/
// 2_finestre_senza_salti.md, §0.4 il metodo deciso prima di misurare, §2 le misure).
// Il problema: la finestra k+1 riparte da un nuovo stato d'equilibrio S_{k+1}; le molecole saltano dalla fine della finestra
// k all'inizio della k+1 (≈ √(6DW) ≈ 9 Å a W = 20 ps). Il compito 1 ha misurato il tempo di Ljapunov di mW (142 fs): dopo
// pochi ps due finestre sono statisticamente indipendenti, quindi guidare l'ultimo tratto della finestra k verso la k+1 non
// toglie nessuna informazione «vera».
//   1. dalla finestra k+1 si va ALL'INDIETRO (dinamica reversibile esatta) per T_x: Y(t), t ∈ [b − T_x, b], è dinamica vera;
//   2. nell'ultimo T_x della finestra k ogni molecola mobile sente, oltre alle forze mW, una molla verso la sua compagna in
//      Y(t), di costante κ(t) = κ_max·w(u), w(u) = 3u² − 2u³ (parte e arriva con pendenza nulla), e un ATTRITO SULLA
//      VELOCITÀ RELATIVA a Y, γ(t) = 2ω(t) = 2√(κ(t)/m) (smorzamento critico della differenza). È la sincronizzazione di due
//      sistemi caotici per accoppiamento (Pecora e Carroll 1990, Phys. Rev. Lett. 64, 821 [a memoria]), il «nudging»
//      dell'assimilazione dei dati (Hoke e Anthes 1976 [a memoria]): la differenza δ = x − Y obbedisce a
//      δ̈ ≈ (J − κ/m)δ − γδ̇ e si spegne se ω supera l'esponente di Ljapunov (λ = 7 1/ps, compito 1); alla fine x È la
//      traiettoria vera Y, non le oscilla attorno (misurato: |δ| ≤ 6 unità intere ≈ 4·10⁻⁸ Å, il rumore d'arrotondamento, dalla metà del raccordo). Il lavoro delle molle
//      scalda e l'attrito su velocità ancora indipendenti raffredda: dopo ogni passo il termostato isocinetico (Woodcock 1971)
//      riporta la temperatura cinetica a quella ISTANTANEA di Y; sincronizzati, il fattore è 1 e gli interi non cambiano.
//      (Provati e scartati, dossier §2.2: molla con termostato isocinetico, a T
//      fissa e alla T istantanea di Y: il campionamento vincolato abbassa U fuori dall'inviluppo);
//      LA COMPAGNA (dichiarato, misurato nel dossier §2.2): le molecole dello stesso tipo sono indistinguibili nel disegno (gli
//      idrogeni sono una funzione pura delle posizioni, bagno_mw.js orientamenti), quindi ogni molecola va verso la molecola
//      di Y(b − T_x) dello stesso tipo che le è più vicina (accoppiamento avido per distanze crescenti): il tragitto è la
//      distanza fra due configurazioni indipendenti accoppiate, non lo spostamento di una finestra (≈ 9 Å a 20 ps);
//   3. κ_max = 3kT/d²: l'ampiezza termica nella molla, √(3kT/κ_max), è d (lo spostamento più piccolo di un fotogramma della
//      dinamica libera: alla fine quel che resta da colmare non si vede);
//   4. a b si passa a S_{k+1}. Tutto è una funzione pura di (S_k all'inizio del raccordo, S_{k+1}, passo): stessi bit.
// Lo stesso schema a interi del leapfrog di mw_reversibile.js (Levesque e Verlet 1993), con la molla aggiunta alla forza.
import { forze, indietro, temperatura, DT } from './mw_reversibile.js';

const KCAL = 0.0019872041, CONV = 4.184e-4, U = 2 ** 32; // (gli stessi di mw_reversibile.js: kcal/mol/K, (kcal/mol/Å)/(g/mol) → Å/fs², unità per lato)

/** Una copia indipendente dello stato (le cache delle liste si rifanno). */
export const copiaStato = (S) => ({ ...S, X: S.X.slice(), V: S.V.slice(), F: S.F.slice(), liste: null, rif: null, _liste: null, _fisse: null, _ferme: null, _pos: null, _mobIdx: null });
/** w(u) = 3u² − 2u³ su [0, 1]. */
export const peso = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
/** κ_max (kcal/mol/Å²) dall'ampiezza termica d (Å) a T (K). */
export const kappaMassima = (T, d) => (3 * KCAL * T) / (d * d);
/** ω·Δt della molla più dura per la massa più leggera (stabilità del leapfrog: deve essere ≪ 2). */
export const omegaDt = (kappa, massa) => Math.sqrt((kappa * CONV) / massa) * DT;

/** La traiettoria all'indietro da S per `passi` passi: Y[j] = posizioni intere a b − j·Δt (Y[0] = S). S non
 *  cambia. */
export function traiettoriaIndietro(S, passi) {
  const C = copiaStato(S), Y = [C.X.slice()];
  for (let j = 0; j < passi; j++) { indietro(C); Y.push(C.X.slice()); }
  return { Y };
}
/** L'accoppiamento avido fra le mobili di A e di B (stesso tipo; posizioni intere, immagine minima): p[i] = la compagna in B
 *  della mobile i di A. Coppie per distanza crescente (a pari distanza: indici crescenti), ognuna presa se i due sono liberi. */
export function accoppia(A, XA, XB) {
  const mob = Array.from(A._mobIdx || A.mob.reduce((a, m, i) => (m && a.push(i), a), [])), per = A.L > 0, n = mob.length, coppie = [];
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const i = mob[a], j = mob[b]; if (A.tipo[i] !== A.tipo[j]) continue; let d2 = 0;
    for (let e = 0; e < 3; e++) { let d = XA[3 * i + e] - XB[3 * j + e]; if (per) d -= U * Math.round(d / U); d *= A.u; d2 += d * d; } coppie.push([d2, i, j]); }
  coppie.sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2]);
  const p = new Int32Array(A.N).fill(-1), presa = new Uint8Array(A.N);
  for (const [, i, j] of coppie) if (p[i] < 0 && !presa[j]) { p[i] = j; presa[j] = 1; }
  for (let i = 0; i < A.N; i++) if (p[i] < 0) p[i] = i; // (le ferme: sé stesse)
  return p;
}

const gradi = (S) => 3 * S.nMob - 3;
/** La temperatura cinetica (K) delle velocità di Y fra due istanti (posizioni intere Ya − Yb), come temperatura() di S. */
export function temperaturaY(S, Ya, Yb) {
  const per = S.L > 0; let s = 0;
  for (const i of S._mobIdx) for (let k = 3 * i; k < 3 * i + 3; k++) { let d = Ya[k] - Yb[k]; if (per) d -= U * Math.round(d / U); const v = (d * S.u) / DT; s += S.massa[i] * v * v; }
  return s / (CONV * KCAL * gradi(S));
}
/** Un passo guidato verso Y: Yn, Yn1 le posizioni intere di Y a questo istante e al passo prima (la sua velocità è
 *  Yn − Yn1), kappa (kcal/mol/Å²), p l'accoppiamento, TY la temperatura cinetica di Y dopo il passo (K). */
export function passoGuidato(S, Yn, Yn1, kappa, p, TY) {
  forze(S);
  const per = S.L > 0, ig = (k, i) => (p ? 3 * p[i] + (k - 3 * i) : k), mr = (d) => (per ? d - U * Math.round(d / U) : d);
  for (const i of S._mobIdx) { const w2 = (kappa * CONV) / S.massa[i], gam = Math.min(1, 2 * Math.sqrt(w2) * DT);
    for (let k = 3 * i; k < 3 * i + 3; k++) { const j = ig(k, i), d = mr(S.X[k] - Yn[j]), dv = S.V[k] - mr(Yn[j] - Yn1[j]);
      S.V[k] += Math.round((S.F[k] * CONV * DT * DT) / (S.massa[i] * S.u) - w2 * DT * DT * d - gam * dv);
      S.X[k] = per ? (((S.X[k] + S.V[k]) % U) + U) % U : S.X[k] + S.V[k]; } }
  // il termostato isocinetico verso la T istantanea di Y (sincronizzati: fattore 1, gli stessi interi)
  const Tk = temperatura(S), f = Tk > 0 ? Math.sqrt(TY / Tk) : 1;
  for (const i of S._mobIdx) for (let k = 3 * i; k < 3 * i + 3; k++) S.V[k] = Math.round(S.V[k] * f);
  S.n++;
  return S;
}

/** Il raccordo intero: da A (lo stato della finestra k a b − T_x) verso B (lo stato S_{k+1} a b), in `passi` passi.
 *  ogni(j, S) è chiamata dopo ogni passo j = 1…passi con lo stato guidato (per chi disegna o misura). Restituisce
 *  { S: lo stato guidato alla fine, p: l'accoppiamento (la molecola i di A diventa la p[i] di B) } (A non cambia). */
export function raccorda(A, B, passi, kappaMax, ogni = null) {
  const { Y } = traiettoriaIndietro(B, passi + 1), S = copiaStato(A); forze(S); const p = accoppia(S, S.X, Y[passi]);
  // (il passo j porta S dall'istante b − (passi − j + 1)Δt al successivo: la forza si calcola con Y allo stesso istante di S)
  for (let j = 1; j <= passi; j++) { const m = passi - j + 1; passoGuidato(S, Y[m], Y[m + 1], kappaMax * peso((j - 1) / passi), p, temperaturaY(S, Y[m - 1], Y[m])); if (ogni) ogni(j, S); }
  return { S, p };
}
