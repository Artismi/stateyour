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
export const R_GLICOGENINA = raggioProteina(2 * 37e3); // dimero di glicogenina [R]
export const RIGIDITA = 0.18; // deviazione della direzione per residuo (rad): eliche abbastanza rigide [LIBERO]
export const ACCESSO = 0.5; // frazione massima di volume occupata da altre catene perché un enzima lavori [LIBERO, fissato prima di girare]
export const P_RAMO = 0.5; // probabilità che l'enzima ramificante agisca quando può, per passo della sintasi [LIBERO: rapporto delle attività]

/** Cresce un granulo. seme: intero (dalla serie con nome del chiamante). → { punti (Float32Array x,y,z), catene, statistiche } */
export function cresci({ seme, massimo = 120000, accesso = ACCESSO }) {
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
    return vicini(q, 2 * RAGGIO_ELICA, (i) => { if (catenaDi[i] === c) { const pos = m.indexOf(i); if (pos >= m.length - 12) return true; } if (catenaDi[i] === salta && d2(P[i], bp) < 6.25) return true; if (d2(P[i], q) < dmin) return false; }); };
  // raggiungibile: la sintasi, centrata mezzo raggio oltre l'estremità, non urta nulla tranne gli ultimi residui della catena
  // raggiungibile: nel volume della sintasi (sfera di raggio R_SINTASI centrata mezzo raggio oltre l'estremità) le altre
  // catene occupano meno di ACCESSO del volume (criterio di densità, come in Meléndez-Hevia: l'enzima deve trovare posto)
  const vRes = Math.PI * RAGGIO_ELICA ** 2 * PASSO, vSin = (4 / 3) * Math.PI * R_SINTASI ** 3;
  const raggiungibile = (q, d, c) => { const s = [q[0] + d[0] * R_SINTASI * 0.5, q[1] + d[1] * R_SINTASI * 0.5, q[2] + d[2] * R_SINTASI * 0.5], r2 = R_SINTASI ** 2; let n = 0;
    vicini(s, R_SINTASI, (i) => { if (catenaDi[i] !== c && d2(P[i], s) < r2) n++; }); return (n * vRes) / vSin < accesso; };
  // innesco: la glicogenina autoglucosila una catena corta (≈8 residui) [R]
  const d0 = [1, 0, 0]; C.push({ punti: [], dir: d0, ramo: 0, strato: 1, figli: 0, attiva: true });
  for (let k = 0; k < 8; k++) metti([(R_GLICOGENINA + RAGGIO_ELICA + k * PASSO), 0, 0], 0), C[0].punti.push(P.length - 1);
  let attive = [0], passi = 0, rami = 0;
  let nVivi = 8;
  while (attive.length && nVivi < massimo) {
    passi++; const ia = Math.floor(u() * attive.length), c = attive[ia], ch = C[c], e = P[ch.punti[ch.punti.length - 1]];
    // 2. sintasi: un residuo in più, nella direzione della catena con la sua deviazione; fino a 6 tentativi
    let ok = false;
    for (let t = 0; t < 16 && !ok; t++) { const d = devia(ch.dir, t ? 0.25 + 0.08 * t : RIGIDITA), /* l'elica è flessibile: cerca strada, fino a deviazioni ampie */ q = [e[0] + d[0] * PASSO, e[1] + d[1] * PASSO, e[2] + d[2] * PASSO];
      if (libero(q, c) && raggiungibile(q, d, c)) { ch.punti.push(metti(q, c)); ch.dir = d; ok = true; nVivi++; } }
    if (!ok) { ch.attiva = false; attive.splice(ia, 1); continue; }
    // 3. ramificante
    const esterno = ch.punti.length - ch.ramo;
    if (esterno >= SOGLIA_RAMO && u() < P_RAMO) {
      const lo = ch.ramo + DISTANZA_RAMI, hi = ch.punti.length - TRASFERITI - 1; if (hi < lo) continue;
      const k = lo + Math.floor(u() * (hi - lo + 1)), b = P[ch.punti[k]];
      // la catena nuova parte di fianco, in una direzione libera: fino a 8 tentativi
      for (let t = 0; t < 16; t++) {
        let d = norm([u() - 0.5, u() - 0.5, u() - 0.5]); const pd = d[0] * ch.dir[0] + d[1] * ch.dir[1] + d[2] * ch.dir[2]; d = norm(d.map((x, i) => x - pd * ch.dir[i] + 0.2 * ch.dir[i])); // di lato (legame α-1,6), appena avanti
        const nc = C.length, pts = []; let q = [b[0] + d[0] * 2 * RAGGIO_ELICA, b[1] + d[1] * 2 * RAGGIO_ELICA, b[2] + d[2] * 2 * RAGGIO_ELICA], dd = d, buono = true;
        C.push({ punti: [], dir: d, ramo: 0, strato: ch.strato + 1, figli: 0, attiva: true });
        for (let r = 0; r < TRASFERITI; r++) { if (!libero(q, nc, c, b)) { buono = false; break; } pts.push(q); dd = devia(dd, RIGIDITA); q = [q[0] + dd[0] * PASSO, q[1] + dd[1] * PASSO, q[2] + dd[2] * PASSO]; }
        if (!buono) { C.pop(); continue; }
        for (let r = 0; r < TRASFERITI; r++) { const i = ch.punti.pop(); vivo[i] = false; nVivi--; } // gli ultimi 7 residui passano al ramo
        for (const q2 of pts) { C[nc].punti.push(metti(q2, nc)); nVivi++; } C[nc].dir = dd; C[nc].padre = c; C[nc].attacco = ch.punti[k]; C[nc].att = b;
        ch.ramo = k; ch.figli++; rami++; attive.push(nc); break;
      }
    }
  }
  // statistiche
  const punti = []; for (let i = 0; i < P.length; i++) if (vivo[i]) punti.push(...P[i]);
  const n = punti.length / 3; let rg = 0, rmax = 0; for (let i = 0; i < n; i++) { const r2 = punti[3 * i] ** 2 + punti[3 * i + 1] ** 2 + punti[3 * i + 2] ** 2; rg += r2; rmax = Math.max(rmax, Math.sqrt(r2)); }
  const lungh = C.map((c) => c.punti.length), B = C.filter((c) => c.figli > 0);
  return {
    punti: Float32Array.from(punti), catene: C.map((c) => ({ n: c.punti.length, strato: c.strato, figli: c.figli })),
    statistiche: { glucosi: n, catene: C.length, strati: Math.max(...C.map((c) => c.strato)), lunghezzaMedia: n / C.length,
      gradoRamificazione: B.length ? B.reduce((t, c) => t + c.figli, 0) / B.length : 0, raggioGirazione: Math.sqrt(rg / n), diametro: 2 * (rmax + RAGGIO_ELICA),
      quotaA: C.filter((c) => c.figli === 0).length / C.length, terminato: attive.length === 0, passi, rami, lunghezze: lungh },
  };
}
