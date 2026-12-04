// bagno_pieno.worker.js — un filo del mezzo pieno (bagno_pieno.js). Due mestieri, scelti da chi lo apre:
//   · GENERA: riceve una lista di celle (le più vicine prima; ogni lista nuova sostituisce la vecchia) e risponde cella per
//     cella con gli atomi finiti. Le celle sono deterministiche: due fili che fanno la stessa cella danno gli stessi bit.
//   · MUOVE: il moto termico delle celle vicine al punto guardato. Ogni corpo (molecola, ione) vibra attorno alla sua casa,
//     la posizione della cella: Langevin con una molla che tiene ⟨d²⟩ = σ² per asse (nei liquidi σ = 0,3 Å: la gabbia delle
//     vicine; nei gas il volo libero di dinamica/volo_gas.js; nelle reti amorfe 0,12 Å) e la stessa cosa per l'orientamento (librazione di 0,35 rad nei
//     liquidi, rotazione libera nei gas); velocità di Maxwell–Boltzmann alla T del luogo (bagno_moto.js), attrito 1/(100 fs)
//     nei liquidi e 1/(500 fs) nei gas. Gli atomi dei solidi oscillano come oscillatori di Einstein (θ_E dall'elasticità del minerale, dinamica/debye_minerali.js; 0,8·500 K dove mancano i moduli,
//     bagno_moto.js). Lo spostamento disegnato è w·(stato − casa), con w = 1 entro 0,6 del raggio del moto e 0 al raggio,
//     liscio in mezzo: chi entra o esce dal moto non salta. Fuori dal raggio le celle restano ferme (il modo economico).
//     ORA IN FORMA CHIUSA (dinamica/moto_chiuso.js): gli stessi σ, attriti e θ_E, ma come funzioni pure del tempo fine τ
//     (il processo di Langevin scritto col metodo spettrale di Rice 1944; rotore libero; oscillatori di Einstein), col caso
//     di serie(indirizzo, «moto/cella i,j,k»): avanti, indietro, in pausa, il disegno è sempre quello di τ.
import { preparaMezzo, cella, tavolozzaOttica, descrivi } from './bagno_pieno.js';
import { serie } from '../camera/eredita.js';
import { ruota } from './bagno_moto.js';
import { preparaCellaMW, portaA, spostamenti, orientamenti, IMPOSTAZIONI_MW } from '../dinamica/bagno_mw.js';
import { DT } from '../dinamica/mw_reversibile.js';
import { caso, gabbia, rotore, einstein, valore } from '../dinamica/moto_chiuso.js';
import { motoAcqua } from '../dinamica/moto_acqua.js';
import { urtoGas, voloGas, valoreVolo } from '../dinamica/volo_gas.js';
import { CRITICI } from './bagno.js';
import { thetaDebye, thetaEinstein } from '../dinamica/debye_minerali.js';
import { CELLE, SINONIMI } from './minerali_celle.js';
// la banda di librazione dell'acqua liquida nell'infrarosso: 486 cm⁻¹ (il dato sperimentale citato in
// arXiv:1909.10632; altre letture della banda, larga, danno fino a ~665 cm⁻¹: σθ cambierebbe da 0,16 a 0,12 rad)
const OMEGA_LIBRAZIONE = 2 * Math.PI * 2.99792458e10 * 486 * 1e-15; // rad/fs
const MASSE_ATOMI = { H: 1.008, C: 12.011, N: 14.007, O: 15.999, F: 18.998, NA: 22.99, MG: 24.305, AL: 26.982, SI: 28.085, P: 30.974, S: 32.06, CL: 35.45, AR: 39.948, K: 39.098, CA: 40.078, FE: 55.845, NE: 20.18, HE: 4.0026 };
// LA DINAMICA VERA DELL'ACQUA (dinamica/bagno_mw.js, PROGETTO_DINAMICA.md): nelle celle col centro entro 0,6 del raggio del
// moto (più mezza cella) le molecole d'acqua liquida si muovono con le forze di mW, un passo di 10 fs per fotogramma,
// e il loro spostamento sostituisce quello dell'agitazione qui sotto (per intero, senza la rampa: la cella è un blocco solo).
// Una cella che ha cominciato la dinamica la tiene finché resta fra le vicine. Gli ioni, i gas e i solidi: come prima.
// Per non fermare il filo: la dinamica parte solo in celle con tutte le 26 vicine già fra le celle del moto (il contorno
// c'è già, nessuna cella in più da generare); il rilassamento si fa un passo per fotogramma, come il resto.
// IL TEMPO: chi disegna manda il tempo fine del bagno τ (fs); lo stato delle celle in dinamica è quello a τ (bagno_mw.js:
// finestra e passo dentro la finestra, avanti o indietro). Se fra un fotogramma e l'altro τ salta più di una finestra il
// moto è troppo veloce per l'occhio: si disegna lo stato d'equilibrio (la casa), senza dinamica.
let tau = 0, tauPrima = null, secondo = 0;
// IL TEMPO ASSOLUTO: (secondo del mondo, τ in fs dentro quel secondo). Lo stato è funzione di (luogo, cella, secondo, τ): chi entra
// nello stesso luogo allo stesso istante del mondo vede le stesse molecole. Ogni secondo ha i suoi casi (le serie portano
// «secondo S»; il secondo 0 ha i nomi di prima). Un secondo di mondo sono 10¹⁵ fs: a 300 fs al secondo non si attraversa mai.

const KB = 1.380649e-23, UMA = 1.66053907e-27, HBAR = 1.054571817e-34;
let M = null, coda = [], gen = 0, inCorso = false, vicine = [], centro = [0, 0, 0], raggio = 30, passo = 0;
const stati = new Map();
// LA PARTE DEL MOTO (solo calcolo): con più fili del moto, ognuno muove le celle (i,j,k) per cui mia() vale; ogni cella è una
// funzione pura di (luogo, cella, secondo, τ), quindi dividerle fra fili non cambia un bit.
let parte = [0, 1];
const mia = (i, j, k) => parte[1] === 1 || ((((i * 73856093) ^ (j * 19349663) ^ (k * 83492791)) >>> 0) % parte[1]) === parte[0];
self.onmessage = async ({ data }) => {
  if (data.tipo === 'luogo') { parte = Array.isArray(data.parte) ? data.parte : [0, 1]; M = await preparaMezzo(data.luogo, data.opz || {}); stati.clear(); self.postMessage({ tipo: 'pronto', descr: descrivi(M), tavolozza: data.coloreSopra ? tavolozzaOttica(M, data.coloreSopra) : null }); avanti(); return; }
  if (data.tipo === 'celle') { coda = data.lista.slice(); gen = data.gen; avanti(); return; }
  if (data.tipo === 'moto') { vicine = data.lista; centro = data.centro; raggio = data.raggio; return; }
  if (data.tipo === 'passo') { const sec = Number.isFinite(data.secondo) ? data.secondo : secondo; if (sec !== secondo) { secondo = sec; stati.clear(); tauPrima = null; } tau = Number.isFinite(data.tau) ? data.tau : tau + DT; muovi(); tauPrima = tau; return; } // (un passo per fotogramma disegnato: chi disegna non resta indietro)
};
function avanti() { if (inCorso || !M || !coda.length) return; inCorso = true; setTimeout(() => { inCorso = false; lavora(); avanti(); }, 0); }
function lavora() {
  const [i, j, k] = coda.shift(), t0 = performance.now(), c = cella(M, i, j, k);
  const pos = c.pos.slice(), r = c.raggio.slice(), f = c.fase.slice(), co = c.corpo.slice();
  self.postMessage({ tipo: 'cella', gen, ch: c.ch, i, j, k, n: c.n, pos, el: c.el, raggio: r, fase: f, corpo: co, ms: performance.now() - t0 }, [pos.buffer, r.buffer, f.buffer, co.buffer]);
}
// il moto
const qDa = (th) => { const a = Math.hypot(...th); if (a < 1e-12) return [1, 0, 0, 0]; const s = Math.sin(a / 2) / a; return [Math.cos(a / 2), th[0] * s, th[1] * s, th[2] * s]; };
const qPer = (a, b) => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
function muovi() {
  if (!M || !vicine.length) { self.postMessage({ tipo: 'moto', celle: [], passo }); return; }
  passo++;
  const T = M.T;
  const tutte = new Set(vicine.map((v) => v.join(','))), circondata = (i, j, k) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let d = -1; d <= 1; d++) if (!tutte.has(`${i + a},${j + b},${k + d}`)) return false; return true; };
  const rampa = (d) => { const t = Math.min(1, Math.max(0, (raggio - d) / (0.4 * raggio))); return t * t * (3 - 2 * t); }, uscita = [], trasferiti = [], tmp = [0, 0, 0];
  for (const [i, j, k] of vicine) {
    if (!mia(i, j, k)) continue;
    const c = cella(M, i, j, k); let S = stati.get(c.ch);
    if (!S) { // il moto in forma chiusa (dinamica/moto_chiuso.js): gli stessi σ, ω₀ = v_termica/σ e attriti di prima
      const s = serie(M.indirizzo, `moto/cella ${c.ch}${secondo ? ` secondo ${secondo}` : ''}`);
      const AQ = motoAcqua(T); // la gabbia e l'attrito dell'acqua alla T del luogo (misurati con mW a più temperature)
      S = { corpi: c.corpi.map((b, q) => { const r = caso(s, 100 * q), F = M.fasi[b.fase], gas = F.stato === 'gas', sv = Math.sqrt((KB * T) / (b.m * UMA)) * 1e-5;
        // il momento d'inerzia medio attorno al baricentro, I = (2/3)·Σ mₐ|rₐ|² (amu·Å²), dagli atomi veri del corpo
        let I = 0; if (b.n > 1) { const ma = Array.from({ length: b.n }, (_, a) => MASSE_ATOMI[c.el[b.primo + a]] ?? 12), mt = ma.reduce((x, y) => x + y, 0), g0 = [0, 1, 2].map((e) => ma.reduce((x, m, a) => x + m * b.b[3 * a + e], 0) / mt);
          for (let a = 0; a < b.n; a++) I += ma[a] * ((b.b[3 * a] - g0[0]) ** 2 + (b.b[3 * a + 1] - g0[1]) ** 2 + (b.b[3 * a + 2] - g0[2]) ** 2); I *= 2 / 3; }
        const sw = I > 0 ? Math.sqrt((KB * T) / (I * UMA * 1e-20)) * 1e-15 : 0; // rad/fs per asse
        const acqua = b.n === 3 && c.el[b.primo] === 'O' && c.el[b.primo + 1] === 'H' && c.el[b.primo + 2] === 'H';
        // la LIBRAZIONE dell'acqua liquida: un pozzo armonico alla frequenza della banda di librazione misurata (ω_L, sotto),
        // quindi σθ = √(kT/(I·ω_L²)) = v_angolare/ω_L per equipartizione; altrove 0,35 rad (A MANO)
        const sigmaT = gas ? Infinity : acqua && F.stato === 'liquido' && sw ? sw / OMEGA_LIBRAZIONE : 0.35;
        // nei liquidi d'acqua la gabbia e l'attrito MISURATI dalla dinamica di mW (dinamica/moto_acqua.js, alla T del luogo): ω₀ = Ω₀ (la
        // frequenza di Einstein del liquido), σ = v_termica/Ω₀, γ = kT/(m_acqua·D); altrove i valori di prima (A MANO)
        const inAcqua = F.stato === 'liquido' && F.specie?.some((x) => x.nome === 'H2O');
        // nei gas il VOLO LIBERO fra un urto e l'altro (dinamica/volo_gas.js: Chapman–Enskog con σ, ε dalle costanti critiche)
        const ug = gas ? urtoGas(F, CRITICI) : null;
        if (ug) return { volo: voloGas(ug, b.m, F.n, T), base: 100 * q, th: sw ? rotore(r, sw) : null };
        const d = inAcqua ? gabbia(r, sv / AQ.Omega0, AQ.Omega0, AQ.gamma) : (() => { const sigma = gas ? 3 : b.rete ? 0.12 : 0.3; return gabbia(r, sigma, sv / sigma, gas ? 1 / 500 : 1 / 100); })(), g = inAcqua ? AQ.gamma : gas ? 1 / 500 : 1 / 100;
        return { d, th: !sw ? null : isFinite(sigmaT) ? gabbia(r, sigmaT, sw / sigmaT, g) : rotore(r, sw) }; }) };
      const nS = c.n - (c.corpi.length ? c.corpi[c.corpi.length - 1].primo + c.corpi[c.corpi.length - 1].n : 0); S.nS = nS; S.u = [];
      // θ_E dall'elasticità misurata del minerale (dinamica/debye_minerali.js: Debye da K, G, ρ, poi θ_D/√3); se manca, 0,8·500 K (A MANO)
      const fS = M.solido >= 0 ? M.fasi[M.solido] : null, nomeS = fS ? M.luogo.fasi.filter((x) => x.volume > 0)[M.solido]?.minerale : null;
      const thD = nomeS ? thetaDebye(CELLE[nomeS] ? nomeS : SINONIMI[nomeS], fS.atomiPerA3) : null;
      const om = (KB * (thD ? thetaEinstein(thD) : 0.8 * 500)) / HBAR;
      for (let a = 0; a < nS; a++) { const e = c.el[c.n - nS + a], m = { H: 1.008, O: 16, SI: 28.09, FE: 55.85, MG: 24.3, CA: 40.08, NA: 22.99, CL: 35.45, AL: 26.98, K: 39.1, C: 12.01, S: 32.06 }[e] || 30;
        S.u.push(einstein(caso(s, 1e6 + 20 * a), Math.sqrt((KB * T) / (m * UMA * om * om)) * 1e10, om * 1e-15)); }
      stati.set(c.ch, S); }
    const W = IMPOSTAZIONI_MW.finestraFs, fin = Math.floor(tau / W), obiettivo = Math.floor((tau - fin * W) / DT), lento = tauPrima === null || Math.abs(tau - tauPrima) <= W;
    if (S.md === undefined && circondata(i, j, k) && Math.hypot((i + 0.5) * M.L - centro[0], (j + 0.5) * M.L - centro[1], (k + 0.5) * M.L - centro[2]) < 0.6 * raggio + 0.5 * M.L)
      S.md = preparaCellaMW(M, c, (a, b, d) => cella(M, a, b, d), fin, secondo);
    let spMD = null;
    if (S.md && lento) {
      if (S.md.finestra !== fin || !portaA(S.md, obiettivo, IMPOSTAZIONI_MW.passiPerFotogramma)) { S.md = preparaCellaMW(M, c, (a, b, d) => cella(M, a, b, d), fin, secondo); portaA(S.md, obiettivo, IMPOSTAZIONI_MW.passiPerFotogramma); }
      spMD = spostamenti(S.md);
    } else if (S.md) spMD = new Map(S.md.mobili.map((q) => [q, [0, 0, 0]]));
    const rotMD = S.md && lento ? orientamenti(S.md, c.corpi) : null;
    // le posizioni disegnate, tutte funzioni di τ: l'acqua e gli ioni delle celle in dinamica dalla dinamica (gli idrogeni da
    // orientamenti), gli altri corpi la casa più w·(agitazione in forma chiusa), gli atomi dei solidi gli oscillatori di Einstein
    const P = c.pos.slice();
    c.corpi.forEach((b, q) => { const dm = spMD?.get(q);
      if (dm) { const R = rotMD?.get(q), A0 = b.primo, o = [c.pos[3 * A0] + dm[0], c.pos[3 * A0 + 1] + dm[1], c.pos[3 * A0 + 2] + dm[2]];
        for (let a = 0; a < b.n; a++) { const A = b.primo + a;
          if (R) { const v = [b.b[3 * a] - b.b[0], b.b[3 * a + 1] - b.b[1], b.b[3 * a + 2] - b.b[2]]; for (let e = 0; e < 3; e++) P[3 * A + e] = o[e] + R[3 * e] * v[0] + R[3 * e + 1] * v[1] + R[3 * e + 2] * v[2]; }
          else for (let e = 0; e < 3; e++) P[3 * A + e] = c.pos[3 * A + e] + dm[e]; }
        return; }
      const st = S.corpi[q], w = rampa(Math.hypot(b.c[0] - centro[0], b.c[1] - centro[1], b.c[2] - centro[2])); if (w <= 0) return;
      const d = st.volo ? valoreVolo(st.volo, (k) => serie(M.indirizzo, `moto/gas cella ${c.ch}${secondo ? ` secondo ${secondo}` : ''}/finestra ${k}`), st.base, IMPOSTAZIONI_MW.finestraFs, tau, [0, 0, 0]) : valore(st.d, tau, [0, 0, 0]), th = st.th ? valore(st.th, tau, [0, 0, 0]) : [0, 0, 0], qq = qPer(qDa(th.map((x) => w * x)), b.q);
      for (let a = 0; a < b.n; a++) { const p = ruota(qq, b.b[3 * a], b.b[3 * a + 1], b.b[3 * a + 2]), A = b.primo + a; P[3 * A] = b.c[0] + w * d[0] + p[0]; P[3 * A + 1] = b.c[1] + w * d[1] + p[1]; P[3 * A + 2] = b.c[2] + w * d[2] + p[2]; } });
    for (let a = 0; a < S.nS; a++) { const A = c.n - S.nS + a, w = rampa(Math.hypot(P[3 * A] - centro[0], P[3 * A + 1] - centro[1], P[3 * A + 2] - centro[2])); if (w <= 0) continue; valore(S.u[a], tau, tmp); for (let e = 0; e < 3; e++) P[3 * A + e] += w * tmp[e]; }
    uscita.push({ ch: c.ch, pos: P }); trasferiti.push(P.buffer);
  }
  for (const ch of stati.keys()) if (!vicine.some(([i, j, k]) => `${i},${j},${k}` === ch)) stati.delete(ch);
  self.postMessage({ tipo: 'moto', celle: uscita, passo }, trasferiti);
}
