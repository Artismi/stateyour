// glicogeno.js — IL GRANULO DI GLICOGENO CHE CRESCE DA SÉ (prototipo 22h, primo processo emergente).
// Nessuna forma scritta: solo gli enzimi e le loro regole, nello spazio (Meléndez-Hevia, Waddell e Shelton 1993,
// Biochem. J. 295, 477; Shearer e Graham 2002) [R]:
//  1. la GLICOGENINA (al centro) innesca una catena;
//  2. la GLICOGENO SINTASI aggiunge un glucosio all'estremità non riducente di una catena, se la raggiunge: l'enzima
//     (sfera di raggio dalla massa, Erickson) deve stare sull'estremità senza urtare altre catene;
//  3. l'ENZIMA RAMIFICANTE, quando il tratto esterno di una catena (dall'ultimo ramo all'estremità) è ≥ 11 residui,
//     ne stacca gli ultimi 7 e li riattacca con legame α-1,6 a un residuo distante ≥ 4 dal ramo precedente: nasce una
//     catena nuova, se c'è posto per lei;
//  4. le catene sono eliche di amilosio (6 residui per giro, passo 0,8 nm → 0,133 nm per residuo lungo l'asse;
//     diametro ≈ 1,4 nm) [R] e non si compenetrano.
// La crescita finisce quando nessuna estremità è più raggiungibile. Dimensione, strati, lunghezza delle catene e grado di
// ramificazione sono RISULTATI, confrontati con la letteratura nel test (test_vita_glicogeno.mjs).
import { hashU } from './istologia.js';
import { raggioProteina } from './molecole.js';

export const PASSO = 0.8 / 6; // nm lungo l'asse per residuo [R]
export const RAGGIO_ELICA = 0.7; // nm [R: diametro ≈ 1,3–1,4 nm]
export const SOGLIA_RAMO = 11, TRASFERITI = 7, DISTANZA_RAMI = 4; // regole dell'enzima ramificante [R]
export const R_SINTASI = raggioProteina(84e3); // glicogeno sintasi muscolare ≈ 84 kDa [R]
export const R_RAMIFICANTE = raggioProteina(80e3); // enzima ramificante ≈ 80 kDa [R]
export const R_GLICOGENINA = raggioProteina(2 * 37e3); // dimero di glicogenina [R]
export const RIGIDITA = 0.18; // deviazione della direzione per residuo (rad): eliche abbastanza rigide [LIBERO]
export const ACCESSO = 0.5; // frazione massima di volume occupata da altre catene perché un enzima lavori [LIBERO, fissato prima di girare]
export const LIMITE_FOSFORILASI = 4; // la fosforilasi si ferma a 4 residui da un ramo (destrina limite) [R]
export const P_RAMO = 0.5; // probabilità che l'enzima ramificante agisca quando può, per passo della sintasi [LIBERO: rapporto delle attività]

/** Cresce un granulo. seme: intero (dalla serie con nome del chiamante). → { punti (Float32Array x,y,z), catene, statistiche } */
/** fosforilasi: probabilità, per passo della sintasi, che la GLICOGENO FOSFORILASI tolga un glucosio da un'estremità non
 *  riducente presa a caso, se restano più di 4 residui oltre l'ultimo ramo; una catena esterna ridotta a 4 residui viene
 *  smontata dall'ENZIMA DERAMIFICANTE (transferasi + α-1,6-glucosidasi) e la sua catena madre torna libera di crescere.
 *  Il granulo allora si rimodella invece di crescere soltanto [R: Roach 2012]. 0 = solo sintesi. */
export function cresci({ seme, massimo = 120000, accesso = ACCESSO, fosforilasi = 0, passiMax = Infinity }) {
  let cnt = 0; const u = () => hashU(seme, cnt++, 7, 3);
  const P = [], vivo = [], catenaDi = [], C = [], H = new Map(), L = 1.5; // griglia spaziale di lato L nm
  const key = (x, y, z) => `${Math.floor(x / L)},${Math.floor(y / L)},${Math.floor(z / L)}`;
  const metti = (p, c) => { const i = P.length; P.push(p); vivo.push(true); catenaDi.push(c); const k = key(...p); (H.get(k) ?? H.set(k, []).get(k)).push(i); return i; };
  const vicini = (p, r, f) => { const n = Math.ceil(r / L); const [a, b, c] = p.map((v) => Math.floor(v / L));
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (let k = -n; k <= n; k++) { const l = H.get(`${a + i},${b + j},${c + k}`); if (l) for (const q of l) if (vivo[q] && f(q) === false) return false; } return true; };
  const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  const norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
  const devia = (d, s) => { const g = () => Math.sqrt(-2 * Math.log(1 - u() * 0.999999)) * Math.cos(2 * Math.PI * u()); return norm([d[0] + s * g(), d[1] + s * g(), d[2] + s * g()]); };
  // libero: il punto q della catena c non urta catene altrui (né la propria lontana), né la glicogenina
  const libero = (q, c, salta = -1, bp = null) => { if (Math.hypot(...q) < R_GLICOGENINA + RAGGIO_ELICA) return false; const m = C[c].punti, dmin = (2 * RAGGIO_ELICA) ** 2;
    return vicini(q, 2 * RAGGIO_ELICA, (i) => { if (catenaDi[i] === c) { const pos = m.indexOf(i); if (pos >= m.length - 12) return true; } if (catenaDi[i] === salta && d2(P[i], bp) < 6.25) return true; const ci = C[catenaDi[i]]; if (ci.padre === c && d2(P[i], ci.att) < 6.25) return true; /* i propri rami vicino all'attacco α-1,6 */ if (d2(P[i], q) < dmin) return false; }); };
  // raggiungibile: nel volume della sintasi (sfera di raggio R_SINTASI centrata mezzo raggio oltre l'estremità) le altre
  // catene occupano meno di ACCESSO del volume (criterio di densità, come in Meléndez-Hevia: l'enzima deve trovare posto)
  const vRes = Math.PI * RAGGIO_ELICA ** 2 * PASSO;
  const raggiungibile = (s, c, R = R_SINTASI) => { const r2 = R * R; let n = 0; // l'enzima avvolge il sito: sfera centrata sul residuo (sito attivo in una fessura fra due domini) [R]
    vicini(s, R, (i) => { if (catenaDi[i] !== c && d2(P[i], s) < r2) n++; }); return (n * vRes) / ((4 / 3) * Math.PI * R ** 3) < accesso; };
  // innesco: la glicogenina autoglucosila una catena corta (≈8 residui) [R]
  const d0 = [1, 0, 0]; C.push({ punti: [], dir: d0, ramo: 0, strato: 1, figli: 0, attiva: true });
  for (let k = 0; k < 8; k++) metti([(R_GLICOGENINA + RAGGIO_ELICA + k * PASSO), 0, 0], 0), C[0].punti.push(P.length - 1);
  let attive = [0], passi = 0, rami = 0;
  let nVivi = 8, nSpazio = 0, nAccesso = 0, nRamoFallito = 0;
  let nFos = 0, nDeram = 0;
  const fosforila = () => { const c = 1 + Math.floor(u() * (C.length - 1)), ch = C[c]; if (!ch || ch.morta || ch.figli > 0) return; // solo catene esterne (A)
    if (ch.punti.length > LIMITE_FOSFORILASI) { const i = ch.punti.pop(); vivo[i] = false; nVivi--; nFos++; if (!ch.attiva) { ch.attiva = true; attive.push(c); } return; }
    // deramificante: la catena A ridotta a 4 residui si smonta; la madre perde un figlio e torna a crescere
    for (const i of ch.punti) { vivo[i] = false; nVivi--; } ch.punti = []; ch.morta = true; ch.attiva = false; const ia = attive.indexOf(c); if (ia >= 0) attive.splice(ia, 1); nDeram++;
    const m = C[ch.padre]; if (m) { m.figli--; if (!m.attiva) { m.attiva = true; attive.push(ch.padre); } } };
  while (attive.length && nVivi < massimo && passi < passiMax) {
    if (fosforilasi > 0 && u() < fosforilasi) fosforila();
    passi++; const ia = Math.floor(u() * attive.length), c = attive[ia], ch = C[c], e = P[ch.punti[ch.punti.length - 1]];
    // 2. sintasi: un residuo in più, nella direzione della catena con la sua deviazione; fino a 6 tentativi
    let ok = false;
    for (let t = 0; t < 16 && !ok; t++) { const d = devia(ch.dir, t ? 0.25 + 0.08 * t : RIGIDITA), /* l'elica è flessibile: cerca strada, fino a deviazioni ampie */ q = [e[0] + d[0] * PASSO, e[1] + d[1] * PASSO, e[2] + d[2] * PASSO];
      const lb = libero(q, c), rg = lb && raggiungibile(q, c); if (!lb) nSpazio++; else if (!rg) nAccesso++;
      if (lb && rg) { ch.punti.push(metti(q, c)); ch.dir = d; ok = true; nVivi++; } }
    if (!ok) { ch.attiva = false; attive.splice(ia, 1); continue; }
    // 3. ramificante
    const esterno = ch.punti.length - ch.ramo;
    if (esterno >= SOGLIA_RAMO && u() < P_RAMO) {
      const lo = ch.ramo + DISTANZA_RAMI, hi = ch.punti.length - TRASFERITI - 1; if (hi < lo) continue;
      const k = lo + Math.floor(u() * (hi - lo + 1)), b = P[ch.punti[k]];
      if (!raggiungibile(b, c, R_RAMIFICANTE)) { nAccesso++; continue; } // anche il ramificante deve trovare posto
      // la catena nuova parte di fianco, in una direzione libera: fino a 8 tentativi
      for (let t = 0; t < 16; t++) {
        let d = norm([u() - 0.5, u() - 0.5, u() - 0.5]); const pd = d[0] * ch.dir[0] + d[1] * ch.dir[1] + d[2] * ch.dir[2]; d = norm(d.map((x, i) => x - pd * ch.dir[i] + 0.2 * ch.dir[i])); // di lato (legame α-1,6), appena avanti
        const nc = C.length, pts = []; let q = [b[0] + d[0] * 2 * RAGGIO_ELICA, b[1] + d[1] * 2 * RAGGIO_ELICA, b[2] + d[2] * 2 * RAGGIO_ELICA], dd = d, buono = true;
        C.push({ punti: [], dir: d, ramo: 0, strato: ch.strato + 1, figli: 0, attiva: true });
        for (let r = 0; r < TRASFERITI; r++) { if (!libero(q, nc, c, b)) { buono = false; break; } pts.push(q); dd = devia(dd, RIGIDITA); q = [q[0] + dd[0] * PASSO, q[1] + dd[1] * PASSO, q[2] + dd[2] * PASSO]; }
        if (!buono) { C.pop(); if (t === 15) nRamoFallito++; continue; }
        for (let r = 0; r < TRASFERITI; r++) { const i = ch.punti.pop(); vivo[i] = false; nVivi--; } // gli ultimi 7 residui passano al ramo
        for (const q2 of pts) { C[nc].punti.push(metti(q2, nc)); nVivi++; } C[nc].dir = dd; C[nc].padre = c; C[nc].attacco = ch.punti[k]; C[nc].att = b;
        ch.ramo = k; ch.figli++; rami++; attive.push(nc); break;
      }
    }
  }
  // statistiche
  const punti = []; for (let i = 0; i < P.length; i++) if (vivo[i]) punti.push(...P[i]);
  const n = punti.length / 3; let rg = 0, rmax = 0; for (let i = 0; i < n; i++) { const r2 = punti[3 * i] ** 2 + punti[3 * i + 1] ** 2 + punti[3 * i + 2] ** 2; rg += r2; rmax = Math.max(rmax, Math.sqrt(r2)); }
  const Cv = C.filter((c) => !c.morta), lungh = Cv.map((c) => c.punti.length), B = Cv.filter((c) => c.figli > 0);
  return {
    punti: Float32Array.from(punti), catene: Cv.map((c) => ({ n: c.punti.length, strato: c.strato, figli: c.figli })),
    statistiche: { glucosi: n, catene: Cv.length, strati: Math.max(...Cv.map((c) => c.strato)), lunghezzaMedia: n / Cv.length,
      gradoRamificazione: B.length ? B.reduce((t, c) => t + c.figli, 0) / B.length : 0, raggioGirazione: Math.sqrt(rg / n), diametro: 2 * (rmax + RAGGIO_ELICA),
      quotaA: Cv.filter((c) => c.figli === 0).length / Cv.length, nFos, nDeram, terminato: attive.length === 0, attive: attive.length, nSpazio, nAccesso, nRamoFallito, passi, rami, lunghezze: lungh },
  };
}
