// bagno_pieno.worker.js — un filo del mezzo pieno (bagno_pieno.js). Due mestieri, scelti da chi lo apre:
//   · GENERA: riceve una lista di celle (le più vicine prima; ogni lista nuova sostituisce la vecchia) e risponde cella per
//     cella con gli atomi finiti. Le celle sono deterministiche: due fili che fanno la stessa cella danno gli stessi bit.
//   · MUOVE: il moto termico delle celle vicine al punto guardato. Ogni corpo (molecola, ione) vibra attorno alla sua casa,
//     la posizione della cella: Langevin con una molla che tiene ⟨d²⟩ = σ² per asse (nei liquidi σ = 0,3 Å: la gabbia delle
//     vicine; nei gas 3 Å; nelle reti amorfe 0,12 Å) e la stessa cosa per l'orientamento (librazione di 0,35 rad nei
//     liquidi, rotazione libera nei gas); velocità di Maxwell–Boltzmann alla T del luogo (bagno_moto.js), attrito 1/(100 fs)
//     nei liquidi e 1/(500 fs) nei gas. Gli atomi dei solidi oscillano come oscillatori di Einstein (θ_E = 0,8·500 K,
//     bagno_moto.js). Lo spostamento disegnato è w·(stato − casa), con w = 1 entro 0,6 del raggio del moto e 0 al raggio,
//     liscio in mezzo: chi entra o esce dal moto non salta. Fuori dal raggio le celle restano ferme (il modo economico).
//     Il caso del moto: un numero di serie(indirizzo, «moto/passo n») per passo semina un generatore svelto (mulberry32).
import { preparaMezzo, cella, tavolozzaOttica, descrivi } from './bagno_pieno.js';
import { serie } from '../camera/eredita.js';
import { ruota } from './bagno_moto.js';
import { preparaCellaMW, portaA, spostamenti, orientamenti, IMPOSTAZIONI_MW } from '../dinamica/bagno_mw.js';
import { DT } from '../dinamica/mw_reversibile.js';
// LA DINAMICA VERA DELL'ACQUA (dinamica/bagno_mw.js, PROGETTO_DINAMICA.md): nelle celle col centro entro 0,6 del raggio del
// moto (più mezza cella) le molecole d'acqua liquida si muovono con le forze di mW, un passo di 10 fs per fotogramma,
// e il loro spostamento sostituisce quello dell'agitazione qui sotto (per intero, senza la rampa: la cella è un blocco solo).
// Una cella che ha cominciato la dinamica la tiene finché resta fra le vicine. Gli ioni, i gas e i solidi: come prima.
// Per non fermare il filo: la dinamica parte solo in celle con tutte le 26 vicine già fra le celle del moto (il contorno
// c'è già, nessuna cella in più da generare); il rilassamento si fa un passo per fotogramma, come il resto.
// IL TEMPO: chi disegna manda il tempo fine del bagno τ (fs); lo stato delle celle in dinamica è quello a τ (bagno_mw.js:
// finestra e passo dentro la finestra, avanti o indietro). Se fra un fotogramma e l'altro τ salta più di una finestra il
// moto è troppo veloce per l'occhio: si disegna lo stato d'equilibrio (la casa), senza dinamica.
let tau = 0, tauPrima = null;

const KB = 1.380649e-23, UMA = 1.66053907e-27, HBAR = 1.054571817e-34;
let M = null, coda = [], gen = 0, inCorso = false, vicine = [], centro = [0, 0, 0], raggio = 30, passo = 0;
const stati = new Map();
self.onmessage = async ({ data }) => {
  if (data.tipo === 'luogo') { M = await preparaMezzo(data.luogo, data.opz || {}); stati.clear(); self.postMessage({ tipo: 'pronto', descr: descrivi(M), tavolozza: data.coloreSopra ? tavolozzaOttica(M, data.coloreSopra) : null }); avanti(); return; }
  if (data.tipo === 'celle') { coda = data.lista.slice(); gen = data.gen; avanti(); return; }
  if (data.tipo === 'moto') { vicine = data.lista; centro = data.centro; raggio = data.raggio; return; }
  if (data.tipo === 'passo') { tau = Number.isFinite(data.tau) ? data.tau : tau + DT; muovi(); tauPrima = tau; return; } // (un passo per fotogramma disegnato: chi disegna non resta indietro)
};
function avanti() { if (inCorso || !M || !coda.length) return; inCorso = true; setTimeout(() => { inCorso = false; lavora(); avanti(); }, 0); }
function lavora() {
  const [i, j, k] = coda.shift(), t0 = performance.now(), c = cella(M, i, j, k);
  const pos = c.pos.slice(), r = c.raggio.slice(), f = c.fase.slice(), co = c.corpo.slice();
  self.postMessage({ tipo: 'cella', gen, ch: c.ch, i, j, k, n: c.n, pos, el: c.el, raggio: r, fase: f, corpo: co, ms: performance.now() - t0 }, [pos.buffer, r.buffer, f.buffer, co.buffer]);
}
// il moto
const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const qDa = (th) => { const a = Math.hypot(...th); if (a < 1e-12) return [1, 0, 0, 0]; const s = Math.sin(a / 2) / a; return [Math.cos(a / 2), th[0] * s, th[1] * s, th[2] * s]; };
const qPer = (a, b) => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
function muovi() {
  if (!M || !vicine.length) { self.postMessage({ tipo: 'moto', celle: [], passo }); return; }
  const T = M.T, u0 = serie(M.indirizzo, `moto/passo ${passo++}`)(0), r = mulberry(Math.floor(u0 * 4294967296)), gauss = () => Math.sqrt(-2 * Math.log(Math.max(1e-12, r()))) * Math.cos(2 * Math.PI * r());
  const tutte = new Set(vicine.map((v) => v.join(','))), circondata = (i, j, k) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let d = -1; d <= 1; d++) if (!tutte.has(`${i + a},${j + b},${k + d}`)) return false; return true; };
  const dt = 2, sotto = 3, rampa = (d) => { const t = Math.min(1, Math.max(0, (raggio - d) / (0.4 * raggio))); return t * t * (3 - 2 * t); }, uscita = [], trasferiti = [];
  for (const [i, j, k] of vicine) {
    const c = cella(M, i, j, k); let S = stati.get(c.ch);
    if (!S) { S = { corpi: c.corpi.map((b) => { const F = M.fasi[b.fase], gas = F.stato === 'gas', sv = Math.sqrt((KB * T) / (b.m * UMA)) * 1e-5; let r2 = 0; for (let a = 0; a < b.n; a++) r2 += b.b[3 * a] ** 2 + b.b[3 * a + 1] ** 2 + b.b[3 * a + 2] ** 2; r2 = b.n > 1 ? r2 / b.n : 1;
        const sw = b.n > 1 ? Math.sqrt((KB * T) / (b.m * UMA * r2 * 1e-20)) * 1e-15 : 0; return { sv, sw, sigma: gas ? 3 : b.rete ? 0.12 : 0.3, sigmaT: gas ? Infinity : 0.35, g: gas ? 1 / 500 : 1 / 100, d: [0, 0, 0], v: [sv * gauss(), sv * gauss(), sv * gauss()], th: [0, 0, 0], w: [sw * gauss(), sw * gauss(), sw * gauss()] }; }), u: null };
      const nS = c.n - (c.corpi.length ? c.corpi[c.corpi.length - 1].primo + c.corpi[c.corpi.length - 1].n : 0); S.nS = nS; S.u = new Float64Array(3 * nS); S.su = new Float64Array(nS);
      for (let a = 0; a < nS; a++) { const e = c.el[c.n - nS + a], m = { H: 1.008, O: 16, SI: 28.09, FE: 55.85, MG: 24.3, CA: 40.08, NA: 22.99, CL: 35.45, AL: 26.98, K: 39.1, C: 12.01, S: 32.06 }[e] || 30, om = (KB * 0.8 * 500) / HBAR; S.su[a] = Math.sqrt((KB * T) / (m * UMA * om * om)) * 1e10; }
      stati.set(c.ch, S); }
    const W = IMPOSTAZIONI_MW.finestraFs, fin = Math.floor(tau / W), obiettivo = Math.floor((tau - fin * W) / DT), lento = tauPrima === null || Math.abs(tau - tauPrima) <= W;
    if (S.md === undefined && circondata(i, j, k) && Math.hypot((i + 0.5) * M.L - centro[0], (j + 0.5) * M.L - centro[1], (k + 0.5) * M.L - centro[2]) < 0.6 * raggio + 0.5 * M.L)
      S.md = preparaCellaMW(M, c, (a, b, d) => cella(M, a, b, d), fin);
    let spMD = null;
    if (S.md && lento) {
      if (S.md.finestra !== fin || !portaA(S.md, obiettivo, IMPOSTAZIONI_MW.passiPerFotogramma)) { S.md = preparaCellaMW(M, c, (a, b, d) => cella(M, a, b, d), fin); portaA(S.md, obiettivo, IMPOSTAZIONI_MW.passiPerFotogramma); }
      spMD = spostamenti(S.md);
    } else if (S.md) spMD = new Map(S.md.mobili.map((q) => [q, [0, 0, 0]]));
    const rotMD = S.md && lento ? orientamenti(S.md, c.corpi) : null;
    for (let s = 0; s < sotto; s++) for (const b of S.corpi) { const e1 = Math.exp(-b.g * dt), e2 = Math.sqrt(1 - e1 * e1), om2 = (b.sv / b.sigma) ** 2;
      for (let e = 0; e < 3; e++) { b.v[e] = b.v[e] * e1 + e2 * b.sv * gauss() - om2 * b.d[e] * dt; b.d[e] += b.v[e] * dt; }
      if (b.sw) { const ot2 = isFinite(b.sigmaT) ? (b.sw / b.sigmaT) ** 2 : 0; for (let e = 0; e < 3; e++) { b.w[e] = b.w[e] * e1 + e2 * b.sw * gauss() - ot2 * b.th[e] * dt; b.th[e] += b.w[e] * dt; } } }
    { const e1 = Math.exp(-(sotto * dt) / 100), e2 = Math.sqrt(1 - e1 * e1); for (let a = 0; a < S.nS; a++) for (let e = 0; e < 3; e++) S.u[3 * a + e] = S.u[3 * a + e] * e1 + e2 * S.su[a] * gauss(); }
    // le posizioni disegnate: la casa più w·(spostamento)
    const P = c.pos.slice(); let mosso = false;
    // nelle celle in dinamica tutto il disegno è funzione di τ: l'acqua e gli ioni dalla dinamica (gli idrogeni da orientamenti),
    // i corpi che non sono ancora nella dinamica restano nella loro casa (niente agitazione a fotogrammi)
    if (S.md) { c.corpi.forEach((b, q) => { const dm = spMD.get(q); if (!dm) return; mosso = true; const R = rotMD?.get(q), A0 = b.primo;
        const o = [c.pos[3 * A0] + dm[0], c.pos[3 * A0 + 1] + dm[1], c.pos[3 * A0 + 2] + dm[2]];
        for (let a = 0; a < b.n; a++) { const A = b.primo + a;
          if (R) { const v = [b.b[3 * a] - b.b[0], b.b[3 * a + 1] - b.b[1], b.b[3 * a + 2] - b.b[2]]; for (let e = 0; e < 3; e++) P[3 * A + e] = o[e] + R[3 * e] * v[0] + R[3 * e + 1] * v[1] + R[3 * e + 2] * v[2]; }
          else for (let e = 0; e < 3; e++) P[3 * A + e] = c.pos[3 * A + e] + dm[e]; } });
      uscita.push({ ch: c.ch, pos: P }); trasferiti.push(P.buffer); continue; }
    c.corpi.forEach((b, q) => { const st = S.corpi[q], dm = spMD?.get(q), w = dm ? 1 : rampa(Math.hypot(b.c[0] - centro[0], b.c[1] - centro[1], b.c[2] - centro[2])); if (w <= 0) return; mosso = true;
      const qq = qPer(qDa(st.th.map((x) => w * x)), b.q), d = dm || st.d;
      for (let a = 0; a < b.n; a++) { const p = ruota(qq, b.b[3 * a], b.b[3 * a + 1], b.b[3 * a + 2]), A = b.primo + a; P[3 * A] = b.c[0] + w * d[0] + p[0]; P[3 * A + 1] = b.c[1] + w * d[1] + p[1]; P[3 * A + 2] = b.c[2] + w * d[2] + p[2]; } });
    for (let a = 0; a < S.nS; a++) { const A = c.n - S.nS + a, w = rampa(Math.hypot(P[3 * A] - centro[0], P[3 * A + 1] - centro[1], P[3 * A + 2] - centro[2])); if (w <= 0) continue; mosso = true; for (let e = 0; e < 3; e++) P[3 * A + e] += w * S.u[3 * a + e]; }
    { uscita.push({ ch: c.ch, pos: P }); trasferiti.push(P.buffer); }
  }
  for (const ch of stati.keys()) if (!vicine.some(([i, j, k]) => `${i},${j},${k}` === ch)) stati.delete(ch);
  self.postMessage({ tipo: 'moto', celle: uscita, passo }, trasferiti);
}
