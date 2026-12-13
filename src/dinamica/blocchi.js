// LA ROCCIA A BLOCCHI (dossier 17 §13). Una roccia dura non si consuma come un continuo: è tagliata da superfici di
// strato (banchi) e da giunti, e cade a blocchi interi lungo quelle superfici. Le forme (pareti verticali lungo i giunti,
// torri, cenge sui banchi, ghiaioni di blocchi) devono uscire da questo, non da una pendenza critica.
//
// STRUTTURA. Ogni unità dura (strati.tipo[i] = 'blocchi') è fatta di banchi di spessore strati.banco[i] (m). I giunti
// verticali sono due famiglie ortogonali (direzione strati.direzione, rad) con spaziatura s = FSR·banco, FSR = 1,3
// (rapporto spaziatura/spessore: Narr e Suppe 1991, J. Struct. Geol. 13 [a memoria, da leggere]); a ogni banco la
// maglia è spostata a caso (i giunti di banchi diversi non si allineano). Un blocco = un banco × una maglia.
// DISTACCO. Le facce libere di un blocco si alterano: il danno cresce di e·A_libera/V per anno (e = 1 mm/anno, Anderson e
// Anderson 2016 [letto]: così un blocco con una faccia libera di lato s vive in media s/e, e la parete arretra di e). Il
// blocco cade quando il danno supera una soglia estratta per blocco da un'esponenziale di media 1 (vite casuali senza
// memoria: [scelta], da leggere). Una faccia è libera solo dove il vicino sta sotto metà del blocco: su un pianoro i
// dislivelli piccoli (rugosità) non staccano blocchi (correzione dichiarata, §13.4). Più facce libere (uno spigolo, una torre) → vita più breve; una parete scalzata (la
// roccia sotto arretrata) ha più faccia libera: la vita si accorcia da sé. [Non ancora: la faccia libera è contata solo per
// l'altezza del blocco, quindi lo scalzamento non accorcia la vita: §13.]
// CADUTA. Il blocco caduto scende lungo la massima pendenza finché il pendio è meno ripido del riposo (32°, Wegner e altri
// 2021 [letto]) e lì resta come masso intero (prisma s × s × banco, orientato come i giunti).
// ROTTURA. Ogni masso si spacca in due lungo il lato più lungo con tasso λ = 1/(2·10⁴ anni) [a memoria, DEBOLE: da
// leggere]; le metà più piccole di minimo·dx diventano ghiaione liscio (minimo = 1; 2 nella finestra di §14: un masso
// sotto le due celle per lato non si risolve, è rumore a punta).
// ROCCE TENERE ('omogeneo'): restano un continuo; sopra il riposo si consumano di e_tenera·√(1+S²) per anno e il
// materiale va a ghiaione (pareti.js).
const VIC = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
export const BLOCCHI = { e: 1e-3, FSR: 1.3, lambda: 1 / 2e4, riposo: Math.tan((32 * Math.PI) / 180), eTenera: 1e-3 };

// il bordo del riquadro è livello di base (mare): quello che ci arriva esce
const bordo = (k, nf) => { const i = k % nf, j = (k - i) / nf; return i === 0 || j === 0 || i === nf - 1 || j === nf - 1; };
function hash(a, b, c) { let h = (a * 374761393 + b * 668265263 + c * 2147483647) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

// RIFERIMENTO DELLA ROCCIA: zr = z − sol + scostamento(x, y). Lo scostamento mette insieme lo scarto (dove sta la superficie
// iniziale nella pila), l'immersione (verso +x) e le PIEGHE (§15): strati.pieghe = { A, lambda, direzione } aggiunge
// A·sin(2π·(x·cos φ + y·sin φ)/λ), pieghe cilindriche di asse perpendicolare a φ. A e λ sono ingressi di scenario; per una
// singola lamina competente λ ≈ 2π·t·(μ_l/6μ_m)^(1/3) (Biot 1961, Ramberg [a memoria]).
export function scostamento(x, y, strati) {
  let s = (strati.scarto || 0) + Math.tan(strati.immersione || 0) * x; const p = strati.pieghe;
  if (p) s += p.A * Math.sin((2 * Math.PI * (x * Math.cos(p.direzione || 0) + y * Math.sin(p.direzione || 0))) / p.lambda);
  return s;
}
// unità, banco e quote del banco alla quota z (riferimento della roccia)
export function bancoDi(z, x, strati, sol = 0, y = 0) {
  const sc = scostamento(x, y, strati), zr = z - sol + sc, P = strati.spessori.reduce((a, b) => a + b, 0);
  const ciclo = Math.floor(zr / P); let t = zr - ciclo * P, u = 0, base = ciclo * P;
  while (t >= strati.spessori[u]) { t -= strati.spessori[u]; base += strati.spessori[u]; u++; }
  if (strati.facies) u = strati.facies(u, x, y); // facies laterali: stessa quota, altra roccia
  if (strati.tipo[u] !== 'blocchi') return { u, blocchi: false };
  const tb = strati.banco[u], kb = Math.floor(t / tb), b0 = base + kb * tb + sol - sc;
  return { u, blocchi: true, id: (ciclo * 64 + u) * 4096 + kb, base: b0, tetto: b0 + tb, tb };
}

// stato = { Z (quota fine), d (ghiaione fine), sol (sollevamento cumulato per cella fine: riferimento della roccia),
//          massi: [], danno: Map }
export function passoBlocchi(stato, nf, dx, dt, strati, opz = {}) {
  const { e, FSR, lambda, riposo, eTenera, minimo = 1, frammenti = false, ingombro = false, sisma = null } = { ...BLOCCHI, ...opz }, { Z, d } = stato, N = nf * nf, th = strati.direzione || 0, ct = Math.cos(th), st = Math.sin(th);
  if (!stato.danno) stato.danno = new Map();
  if (!stato.massi) stato.massi = [];
  // 1. a ogni cella il suo blocco (se la superficie è in roccia a blocchi e non è coperta di ghiaione)
  const chiave = new Float64Array(N).fill(-1), info = new Map();
  for (let j = 0; j < nf; j++) for (let i = 0; i < nf; i++) {
    const k = j * nf + i; if (Z[k] <= 0 || d[k] > 0.5) continue;
    const x = (i + 0.5) * dx, y = (j + 0.5) * dx, B = bancoDi(Z[k] - 1e-6, x, strati, stato.sol ? stato.sol[k] : 0, y); if (!B.blocchi) continue;
    const s = FSR * B.tb, ox = hash(B.id, 1, 7) * s, oy = hash(B.id, 2, 7) * s, u = Math.floor((ct * x + st * y + ox) / s), v = Math.floor((-st * x + ct * y + oy) / s);
    const key = B.id * 1e8 + (u + 5000) * 1e4 + (v + 5000); chiave[k] = key;
    let b = info.get(key); if (!b) { b = { celle: [], base: B.base, s, tb: B.tb, area: 0, vol: 0, u, v }; info.set(key, b); }
    b.celle.push(k);
  }
  // 2. facce libere e volume di ogni blocco
  for (const [key, b] of info) {
    for (const k of b.celle) {
      b.vol += Math.max(0, Z[k] - b.base) * dx * dx;
      const i = k % nf, j = (k - i) / nf;
      for (let q = 0; q < 4; q++) { const [a, c] = VIC[q], ii = i + a, jj = j + c; if (ii < 0 || jj < 0 || ii >= nf || jj >= nf) continue; const w = jj * nf + ii; if (chiave[w] === key) continue; if (Z[w] >= b.base + 0.5 * b.tb) { b.appoggio = true; continue; } const f = Z[k] - Math.max(Z[w], b.base); if (f > 0) b.area += f * dx; /* faccia libera: solo dove il vicino scende sotto metà blocco (un gradino vero), e solo per l altezza del blocco */ }
    }
  }
  // 3. danno e cadute
  const cadute = [];
  for (const [key, b] of info) {
    if (b.vol <= 0 || b.area <= 0) continue;
    if (frammenti && !b.appoggio && b.celle.length * dx * dx < 0.5 * b.s * b.s) { cadute.push(b); continue; } // frammento: impronta sotto mezza maglia dei giunti e nessuna roccia più alta accanto (isolato: §14.3)
    const D = (stato.danno.get(key) || 0) + (e * dt * b.area) / b.vol; stato.danno.set(key, D);
    const soglia = -Math.log(1 - hash(key % 1e9, Math.floor(key / 1e9), 3) * 0.999999);
    if (D >= soglia) cadute.push(b);
  }
  for (const b of cadute) {
    let cx = 0, cy = 0, V = 0;
    for (const k of b.celle) { const h = Math.max(0, Z[k] - b.base); if (h <= 0) continue; const i = k % nf, j = (k - i) / nf; cx += (i + 0.5) * dx * h; cy += (j + 0.5) * dx * h; V += h * dx * dx; Z[k] = Math.min(Z[k], b.base); }
    if (V <= 0) continue; cx /= V / (dx * dx); cy /= V / (dx * dx);
    const lato = Math.sqrt(V / b.tb), mm = scendi({ x: cx, y: cy, a: lato, b: lato, c: b.tb, rot: th }, Z, nf, dx, riposo); if (ingombro) posa(mm, Z, d, nf, dx, 1); stato.massi.push(mm);
  }
  // 4. rocce tenere: consumo sopra il riposo, materiale a ghiaione nella cella a valle
  for (let j = 1; j < nf - 1; j++) for (let i = 1; i < nf - 1; i++) {
    const k = j * nf + i; if (chiave[k] >= 0 || d[k] > 0.5 || Z[k] <= 0) continue;
    if (bancoDi(Z[k] - 1e-6, (i + 0.5) * dx, strati, stato.sol ? stato.sol[k] : 0, (j + 0.5) * dx).blocchi) continue;
    let sm = 0, best = -1; for (const [a, c] of VIC) { const q = (j + c) * nf + i + a, S = (Z[k] - Z[q]) / (Math.hypot(a, c) * dx); if (S > sm) { sm = S; best = q; } }
    if (sm <= riposo) continue;
    const v = Math.min(eTenera * dt * Math.sqrt(1 + sm * sm), 0.5 * (Z[k] - Z[best])); Z[k] -= v; if (!bordo(best, nf) && Z[best] > 0) { Z[best] += v; d[best] += v; } else stato.perso = (stato.perso || 0) + v; // al bordo o in mare: perso
  }
  // 5. rottura dei massi; i pezzi sotto la cella fine diventano ghiaione
  const p = 1 - Math.exp(-lambda * dt), nuovi = [];
  for (const m of stato.massi) {
    if (hash(Math.floor(m.x * 1000), Math.floor(m.y * 1000), Math.floor(stato.t || 0)) < p) {
      if (ingombro) posa(m, Z, d, nf, dx, -1); // il masso intero lascia il suo posto ai pezzi
      const lungo = m.a >= m.b && m.a >= m.c ? 'a' : m.b >= m.c ? 'b' : 'c';
      for (const sg of [-1, 1]) { const f = { ...m }; f[lungo] = m[lungo] / 2; if (lungo !== 'c') { const ang = m.rot + (lungo === 'b' ? Math.PI / 2 : 0); f.x += sg * Math.cos(ang) * m[lungo] / 4; f.y += sg * Math.sin(ang) * m[lungo] / 4; } const g = scendi(f, Z, nf, dx, riposo); g.nuovo = true; nuovi.push(g); }
    } else nuovi.push(m);
  }
  stato.massi = [];
  for (const m of nuovi) {
    if (Math.max(m.a, m.b, m.c) < minimo * dx) { const i = Math.min(nf - 1, Math.max(0, Math.floor(m.x / dx))), j = Math.min(nf - 1, Math.max(0, Math.floor(m.y / dx))), k = j * nf + i, v = (m.a * m.b * m.c) / (dx * dx); if (Z[k] > 0 && !bordo(k, nf)) { Z[k] += v; d[k] += v; } else stato.perso = (stato.perso || 0) + v; }
    else { if (m.nuovo) { delete m.nuovo; if (ingombro) posa(m, Z, d, nf, dx, 1); } stato.massi.push(m); }
  }
  // 6. il ghiaione sta al riposo (50 passate per passo: converge nei passi successivi)
  stato.perso = (stato.perso || 0) + rilassaFine(Z, d, nf, dx, riposo, 50);
  // 7. guglie (§14.3, dopo il rilassamento, che scopre la roccia togliendo il ghiaione attorno): una colonna più stretta della maglia dei giunti non è roccia intatta. In roccia a blocchi, una cella
  // che sporge più di mezzo banco sopra tutti gli 8 vicini crolla fino al più alto; il materiale va a ghiaione nel più basso.
  if (frammenti) for (let j = 1; j < nf - 1; j++) for (let i = 1; i < nf - 1; i++) {
    const k = j * nf + i; const b = info.get(chiave[k]); if (!b) continue; // le chiavi possono essere negative: si cerca nella mappa
    let mx = -Infinity, mn = Infinity, kmn = -1;
    for (const [a2, c2] of VIC) { const w = (j + c2) * nf + i + a2; if (Z[w] > mx) mx = Z[w]; if (Z[w] < mn) { mn = Z[w]; kmn = w; } }
    if (Z[k] - mx > 0.5 * b.tb) { const v = Z[k] - mx; Z[k] = mx; if (!bordo(kmn, nf) && Z[kmn] > 0) { Z[kmn] += v; d[kmn] += v; } else stato.perso = (stato.perso || 0) + v; }
  }
  // 8. lame (§14.8): una lama o una punta più stretta di mezza maglia dei giunti non è roccia intatta (è già fratturata) e
  // cede. Per ogni cella a blocchi, lungo x, y e le due diagonali, si misura la larghezza della roccia mezzo banco sotto la
  // cima: se da entrambi i lati scende entro meno di s/2, la cella crolla fino alla più alta delle due celle che chiudono la
  // lama; il volume va a ghiaione nel vicino più basso. Una parete (roccia alle spalle) non chiude da un lato e resta.
  // 8b. terremoti (§14.9): sisma = { a475, k }. La massima accelerazione del passo si estrae dalla curva di pericolosità
  // λ(a) = (1/475)·(a/a475)^(−k) (anni⁻¹): P(max < a in dt) = exp(−λ(a)·dt). Una punta larga w che sporge h sui lati si ribalta
  // se a > g·w/h (blocco rigido, Housner 1963 [a memoria]). a475 ≈ 0,1 g per le Alpi orientali, k ≈ 2,5 [a memoria, DEBOLI].
  let aS = 0;
  if (sisma) { const U = Math.max(1e-12, hash(Math.floor(stato.t || 0), 17, 29)); aS = sisma.a475 * Math.pow(dt / 475 / -Math.log(U), 1 / sisma.k); stato.sismaUltimo = aS; }
  if (frammenti || sisma) {
    const ASSI = [[1, 0], [0, 1], [1, 1], [1, -1]], cala = [];
    for (let j = 1; j < nf - 1; j++) for (let i = 1; i < nf - 1; i++) {
      const k = j * nf + i, b = info.get(chiave[k]); if (!b || d[k] > 0.5) continue;
      const soglia = Z[k] - 0.5 * b.tb, smax = frammenti ? 0.5 * b.s : 0, wmax = Math.max(smax, 40 * dx);
      for (const [a, c] of ASSI) {
        const passo = Math.hypot(a, c) * dx; let w = passo, chiusi = 0, zc = -Infinity;
        for (const sg of [1, -1]) { let ii = i, jj = j; while (w < wmax) { ii += sg * a; jj += sg * c; if (ii < 0 || jj < 0 || ii >= nf || jj >= nf) break; const q = jj * nf + ii; if (Z[q] < soglia) { chiusi++; zc = Math.max(zc, Z[q]); break; } w += passo; } }
        if (chiusi === 2 && (w < smax || (aS > 0 && aS > w / (Z[k] - zc)))) { cala.push(k, zc); break; } // fratturata o ribaltata dal sisma
      }
    }
    for (let q = 0; q < cala.length; q += 2) {
      const k = cala[q], z = cala[q + 1]; if (Z[k] <= z) continue; const v = Z[k] - z; Z[k] = z;
      let mn = Infinity, kmn = -1; const i = k % nf, j = (k - i) / nf; for (const [a2, c2] of VIC) { const w = (j + c2) * nf + i + a2; if (Z[w] < mn) { mn = Z[w]; kmn = w; } }
      if (!bordo(kmn, nf) && Z[kmn] > 0) { Z[kmn] += v; d[kmn] += v; } else stato.perso = (stato.perso || 0) + v;
    }
  }

  stato.t = (stato.t || 0) + dt;
  return { cadute: cadute.length, blocchi: info.size, massi: stato.massi.length, ...(opz.debug ? { info, chiave } : {}) };
}

// un masso scende lungo la massima pendenza finché il pendio è meno ripido del riposo
// INGOMBRO (§14.5): con ingombro il masso fermo occupa il suo volume nel terreno (Z e d, spalmato sull'impronta): i massi
// successivi gli rotolano sopra e le conche si riempiono. Senza, i massi sono solo una lista e cadono tutti nella stessa
// conca (767 in una cella a 40 000 anni nella finestra di §14).
export function impronta(m, nf, dx) {
  const R = Math.hypot(m.a, m.b) / 2, ca = Math.cos(m.rot), sa = Math.sin(m.rot), c = [];
  const i0 = Math.max(0, Math.floor((m.x - R) / dx)), i1 = Math.min(nf - 1, Math.floor((m.x + R) / dx)), j0 = Math.max(0, Math.floor((m.y - R) / dx)), j1 = Math.min(nf - 1, Math.floor((m.y + R) / dx));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = (i + 0.5) * dx - m.x, y = (j + 0.5) * dx - m.y, u = (ca * x + sa * y) / (m.a / 2), v = (-sa * x + ca * y) / (m.b / 2); if (u ** 4 + v ** 4 < 1 && !bordo(j * nf + i, nf)) c.push(j * nf + i); } // il bordo è un pozzo: niente volume lì
  if (!c.length) c.push(Math.min(nf - 2, Math.max(1, Math.floor(m.y / dx))) * nf + Math.min(nf - 2, Math.max(1, Math.floor(m.x / dx))));
  return c;
}
export function posa(m, Z, d, nf, dx, segno) {
  const c = impronta(m, nf, dx), h = (segno * m.a * m.b * m.c) / (c.length * dx * dx);
  for (const k of c) { Z[k] += h; if (d) d[k] = Math.max(0, d[k] + h); }
}
function scendi(m, Z, nf, dx, riposo) {
  let i = Math.min(nf - 1, Math.max(0, Math.floor(m.x / dx))), j = Math.min(nf - 1, Math.max(0, Math.floor(m.y / dx)));
  for (let passi = 0; passi < 2000; passi++) {
    const k = j * nf + i; let nb = -1, s2 = 0, bi = 0, bj = 0;
    for (const [a, c] of VIC) { const ii = i + a, jj = j + c; if (ii < 0 || jj < 0 || ii >= nf || jj >= nf) continue; const w = jj * nf + ii, S = (Z[k] - Z[w]) / (Math.hypot(a, c) * dx); if (S > s2) { s2 = S; nb = w; bi = ii; bj = jj; } }
    if (s2 <= riposo || nb < 0 || Z[nb] <= 0 || bordo(nb, nf)) break; i = bi; j = bj;
  }
  // ADAGIATO (§14.6): il masso fermo giace sulla faccia più larga (minima energia potenziale): la dimensione minore va in
  // verticale. Senza, i prismi s × s × banco con s < banco (blocchi stretti dei pendii ripidi) stavano in piedi come colonne.
  const [c0, b0, a0] = [m.a, m.b, m.c].sort((p, q) => p - q), rot = m.b > m.a ? m.rot + Math.PI / 2 : m.rot;
  return { ...m, a: a0, b: b0, c: c0, rot, x: (i + 0.5) * dx, y: (j + 0.5) * dx };
}

function rilassaFine(Z, d, nf, dx, riposo, giri) {
  let perso = 0; // volume uscito dal bordo o finito in mare (m, per cella): stato.perso
  for (let it = 0; it < giri; it++) {
    let mosso = 0;
    for (let j = 1; j < nf - 1; j++) for (let i = 1; i < nf - 1; i++) {
      const k = j * nf + i; if (d[k] <= 0) continue;
      for (let q = 0; q < 8; q++) { const [a, c] = VIC[q], w = (j + c) * nf + i + a, ecc = Z[k] - Z[w] - riposo * Math.hypot(a, c) * dx; if (ecc > 0) { const m = Math.min(d[k], ecc / 2); d[k] -= m; Z[k] -= m; if (Z[w] > 0 && !bordo(w, nf)) { d[w] += m; Z[w] += m; } else perso += m; mosso = Math.max(mosso, m); } }
    }
    if (mosso < 1e-3) break;
  }
  return perso;
}

// i massi come rilievo sulla griglia fine (per la resa): superellissoide di esponente 4 (spigoli smussati) sul terreno
export function posaMassiBlocchi(Z, nf, dx, massi, ingombro = false) {
  if (ingombro) for (const m of massi) posa(m, Z, null, nf, dx, -1); // il volume spalmato torna forma di masso
  for (const m of massi) {
    const R = Math.hypot(m.a, m.b) / 2, ca = Math.cos(m.rot), sa = Math.sin(m.rot);
    const i0 = Math.max(0, Math.floor((m.x - R) / dx)), i1 = Math.min(nf - 1, Math.floor((m.x + R) / dx)), j0 = Math.max(0, Math.floor((m.y - R) / dx)), j1 = Math.min(nf - 1, Math.floor((m.y + R) / dx));
    let zb = Infinity; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) zb = Math.min(zb, Z[j * nf + i]);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = (i + 0.5) * dx - m.x, y = (j + 0.5) * dx - m.y, u = (ca * x + sa * y) / (m.a / 2), v = (-sa * x + ca * y) / (m.b / 2), q = 1 - u ** 4 - v ** 4;
      if (q > 0) { const k = j * nf + i; Z[k] = Math.max(Z[k], zb + m.c * Math.pow(q, 0.25)); }
    }
  }
}

// SQUADRATURA (§14.7): condizione iniziale di una finestra fine ricampionata da un paesaggio grosso. Il ricampionamento
// dà pareti lisce a 70–85°, che in roccia a banchi non esistono: ogni blocco (banco × maglia dei giunti, la stessa del
// passo) c'è tutto o non c'è. Un blocco resta se la roccia del campo liscio ne riempie almeno metà del volume (somma su
// tutte le celle della maglia di clamp((z − base)/tb, 0, 1), diviso per (s/dx)²); la quota di una cella diventa il tetto del
// banco più alto presente sopra di lei. Il volume cambia (condizione iniziale, non dinamica: si dichiara il bilancio).
// Celle coperte di ghiaione (d > 0,5) e rocce tenere restano come sono.
export function squadraBlocchi(Z, d, nf, dx, strati, sol, { FSR = BLOCCHI.FSR } = {}) {
  const N = nf * nf, th = strati.direzione || 0, ct = Math.cos(th), st = Math.sin(th), Rr = new Float64Array(N), X = new Float64Array(N), Y = new Float64Array(N);
  let rmin = Infinity, rmax = -Infinity;
  for (let k = 0; k < N; k++) { const i = k % nf, j = (k - i) / nf; X[k] = (i + 0.5) * dx; Y[k] = (j + 0.5) * dx; Rr[k] = Z[k] - (sol ? sol[k] : 0) + scostamento(X[k], Y[k], strati); rmin = Math.min(rmin, Rr[k]); rmax = Math.max(rmax, Rr[k]); }
  const tbMin = Math.min(...strati.banco.filter((b) => b > 0)), nuovo = Float64Array.from(Z), fatto = new Uint8Array(N);
  // dall'alto: il primo livello presente sopra una cella ne fissa il tetto
  for (let L = Math.floor(rmax / tbMin); L >= Math.floor(rmin / tbMin); L--) {
    const lo = L * tbMin, somma = new Map(), chiaveDi = new Float64Array(N).fill(NaN), tbDi = new Float64Array(N);
    for (let k = 0; k < N; k++) {
      if (fatto[k] || d[k] > 0.5 || Rr[k] < lo) continue;
      const zl = lo + 0.5 * tbMin - scostamento(X[k], Y[k], strati) + (sol ? sol[k] : 0), B = bancoDi(zl, X[k], strati, sol ? sol[k] : 0, Y[k]);
      if (!B.blocchi) continue;
      const s = FSR * B.tb, ox = hash(B.id, 1, 7) * s, oy = hash(B.id, 2, 7) * s, u = Math.floor((ct * X[k] + st * Y[k] + ox) / s), v = Math.floor((-st * X[k] + ct * Y[k] + oy) / s);
      const key = B.id * 1e8 + (u + 5000) * 1e4 + (v + 5000); chiaveDi[k] = key; tbDi[k] = B.tb;
      const zb = B.base; somma.set(key, (somma.get(key) || 0) + Math.min(1, Math.max(0, (Z[k] - zb) / B.tb)));
    }
    for (let k = 0; k < N; k++) {
      if (Number.isNaN(chiaveDi[k])) continue; const s = FSR * tbDi[k];
      if (somma.get(chiaveDi[k]) / ((s / dx) * (s / dx)) >= 0.5) { const B = bancoDi(lo + 0.5 * tbMin - scostamento(X[k], Y[k], strati) + (sol ? sol[k] : 0), X[k], strati, sol ? sol[k] : 0, Y[k]); nuovo[k] = B.tetto; fatto[k] = 1; }
    }
  }
  // celle a blocchi mai coperte da un blocco presente: scendono al livello più basso esaminato (fondo della roccia a banchi)
  let dV = 0; for (let k = 0; k < N; k++) { if (fatto[k]) { dV += (nuovo[k] - Z[k]) * dx * dx; Z[k] = nuovo[k]; } }
  return { dV };
}
