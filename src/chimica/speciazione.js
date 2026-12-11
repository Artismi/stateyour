// speciazione.js — LA CHIMICA DELL'ACQUA ALL'EQUILIBRIO: in che forma sta ogni elemento sciolto (ioni liberi, coppie
// ioniche, complessi), a che pH e pe, con quali attività, e quali minerali e gas sono sotto o sopra saturazione; con le
// fasi all'equilibrio, ciò che precipita e ciò che si scioglie. Dossier: research_notes/Chimica/0_mappa.md §3.1.
//
// Il modello è quello a ione-associazione di PHREEQC (Parkhurst e Appelo 2013, USGS TM 6-A43, eq. 1–40), con i dati del
// suo phreeqc.dat (banca.js): nessun numero di chimica scritto qui.
//   AZIONE DI MASSA   log a_s = log K_s(T) + Σ_t ν_st log a_t   (t: i gettoni maestri della specie, banca.js)
//   BILANCI           per ogni elemento (o elemento-valenza) dato: W·Σ_s n_Gs m_s = moli_G (+ ciò che scambiano le fasi);
//                     l'alcalinità data al posto del carbonio: Σ_s alc_s m_s = Alk; la carica, se si chiede per il pH.
//   ATTIVITÀ          μ = ½Σ m z²; «-gamma a b»: log γ = −A z²√μ/(1 + B a √μ) + b μ (WATEQ, Truesdell e Jones 1974);
//                     ioni senza: Davies (1962) −A z²(√μ/(1 + √μ) − 0,3 μ); neutre: b μ, o 0,1 μ; acqua: a_w = 1 − 0,017 Σ m.
//                     A = 1,82483·10⁶ √ρ₀/(εT)^1,5, B = 50,2916 √ρ₀/√(εT) [Å⁻¹], come PHREEQC: ε di Bradley e Pitzer
//                     (1979, J. Phys. Chem. 83, 1599), ρ₀ del liquido saturo IAPWS (Wagner e Pruss 1993, SR1-86).
//   REDOX             un elemento dato come totale prende un pe: quello dato, o quello di una coppia (es. «O(0)/O(-2)»)
//                     calcolato dalle due maestre; un elemento dato per valenze ha un'incognita per valenza.
//   FASI              SI = log IAP − log K; fasi all'equilibrio: per ogni fase presente un'incognita (moli sciolte) e
//                     SI = obiettivo; le altre si sciolgono tutte e devono restare sotto l'obiettivo (insieme attivo: si
//                     provano i sottoinsiemi in ordine fisso, dal più grande, e vale il primo coerente — la regola delle fasi).
// NON qui (dichiarato): pressione ≠ 1 atm, gas reali (Peng–Robinson), densità e volume, conducibilità, scambio ionico e
// superfici, Pitzer (sopra ~1 mol/kg), bilancio di H e O nelle reazioni (il pH viene dalla carica, il pe resta dato).
// DETERMINISMO: Newton con eliminazione di Gauss a pivot parziale, somme in ordine fisso; nessun numero casuale.
import { logK, logKCatena, T25 } from './banca.js';

const LN10 = Math.LN10, M_ACQUA = 0.01801528; // kg/mol (H2O, pesi atomici IUPAC)

// ---------- l'acqua solvente
/** Costante dielettrica dell'acqua (Bradley e Pitzer 1979), T in K, P in bar. */
export function dielettrica(T, P = 1.01325) {
  const U = [3.4279e2, -5.0866e-3, 9.469e-7, -2.0525, 3.1159e3, -1.8289e2, -8.0325e3, 4.2142e6, 2.1417];
  const e1000 = U[0] * Math.exp(U[1] * T + U[2] * T * T), C = U[3] + U[4] / (U[5] + T), B = U[6] + U[7] / T + U[8] * T;
  return e1000 + C * Math.log((B + P) / (B + 1000));
}
/** Densità del liquido saturo (g/cm³), IAPWS SR1-86 (Wagner e Pruss 1993). */
export function densitaAcqua(T) {
  const t = 1 - T / 647.096, b = [1.99274064, 1.09965342, -0.510839303, -1.75493479, -45.5170352, -6.7469445e5], e = [1 / 3, 2 / 3, 5 / 3, 16 / 3, 43 / 3, 110 / 3];
  let s = 1; for (let i = 0; i < 6; i++) s += b[i] * Math.pow(t, e[i]); return (s * 322) / 1000;
}
/** A e B di Debye–Hückel come PHREEQC. */
export function debyeHuckel(T) { const eps = dielettrica(T), rho = densitaAcqua(T), eT = eps * T; return { A: (1.82483e6 * Math.sqrt(rho)) / Math.pow(eT, 1.5), B: (50.2916 * Math.sqrt(rho)) / Math.sqrt(eT), eps, rho }; }

/** log γ di una specie. */
export function logGamma(s, mu, DH) {
  const sm = Math.sqrt(mu);
  if (s.z === 0) return (s.gamma && s.gamma[0] === 0 ? s.gamma[1] : 0.1) * mu;
  if (s.gamma && s.gamma[0] > 0) return (-DH.A * s.z * s.z * sm) / (1 + DH.B * s.gamma[0] * sm) + s.gamma[1] * mu;
  return -DH.A * s.z * s.z * (sm / (1 + sm) - 0.3 * mu);
}

// ---------- algebra
function risolviLineare(A, b) {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (!(Math.abs(M[p][c]) > 1e-300)) return null; if (p !== c) [M[p], M[c]] = [M[c], M[p]];
    for (let r = c + 1; r < n; r++) { const f = M[r][c] / M[c][c]; if (f) for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  const x = new Array(n); for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]; x[r] = s / M[r][r]; }
  return x.every(Number.isFinite) ? x : null;
}

// ---------- le unità d'ingresso
const MASSE = { ppm: 1e-3, 'mg/kgs': 1e-3, ppb: 1e-6, 'ug/kgs': 1e-6, ppt: 1e-9, 'mg/l': 1e-3, 'ug/l': 1e-6 }; // g per unità per kg (o L)
const MOLALI = { 'mol/kgw': 1, 'mmol/kgw': 1e-3, 'umol/kgw': 1e-6, 'mol/l': 1, 'mmol/l': 1e-3, 'umol/l': 1e-6 };

/** I totali dell'ingresso in mol/kgw. voce: numero o [valore, { unita, as, gfw, redox, fase, si }]. */
function inMolalita(B, totali, unita, densita) {
  const voci = Object.entries(totali).map(([k, v]) => { const [val, o] = Array.isArray(v) ? v : [v, {}]; return { k, val, o: o || {}, u: String(o?.unita || unita).toLowerCase() }; });
  const perL = (u) => u.endsWith('/l');
  // i solidi sciolti (kg per kg di soluzione) per le unità di massa: la somma delle voci stesse (PHREEQC)
  let tds = 0; for (const v of voci) if (MASSE[v.u] != null) tds += (v.val * MASSE[v.u]) / 1000 / (perL(v.u) ? densita : 1);
  const out = {};
  for (const v of voci) {
    if (MOLALI[v.u] != null) { out[v.k] = (v.val * MOLALI[v.u]) / (perL(v.u) ? densita - tds * densita : 1); continue; }
    const E = v.k.replace(/\(.*\)$/, ''), e = B.el.get(E === 'Alkalinity' ? 'Alkalinity' : E);
    const gfw = v.o.gfw ?? (v.o.as ? B.gfwFormula(v.o.as) : B.gfwFormula(e.formulaGfw));
    out[v.k] = ((v.val * MASSE[v.u]) / gfw / (perL(v.u) ? densita : 1)) / (1 - tds);
  }
  return out;
}

/**
 * La soluzione all'equilibrio.
 * ingresso: { tC (°C) | T (K), pH (numero) o { carica: true, pH: iniziale }, pe, redox ('O(0)/O(-2)'…), unita ('mol/kgw'),
 *             densita (kg/L, per le unità al litro), totali: { 'Ca': 412.3, 'Alkalinity': [141.7, { as: 'HCO3' }], 'N(5)': …,
 *             'U': [3.3, { unita: 'ppb', redox: 'N(5)/N(-3)' }], 'O(0)': [1, { fase: 'O2(g)', si: -0.7 }] },
 *             fasi: { Gypsum: [SI obiettivo, moli], … } (fasi all'equilibrio), acqua (kg, 1) }
 * → { specie: [{ nome, m, la (log a), lg (log γ), z }], totali (mol/kgw per gruppo), pH, pe, mu, aw, acqua (kg), coppie, si, fasi, A, B, iterazioni }
 */
export function soluzione(B, ing = {}) {
  const T = ing.T ?? (ing.tC ?? 25) + 273.15, DH = debyeHuckel(T);
  const caricaPH = typeof ing.pH === 'object' && ing.pH?.carica;
  const pH0 = caricaPH ? ing.pH.pH ?? 7 : ing.pH ?? 7, peIn = ing.pe ?? 4, redoxDi = ing.redox ?? null;
  // gli elementi delle fasi all'equilibrio che la soluzione non ha: entrano con totale zero (le fasi li porteranno)
  const totIn = { ...(ing.totali || {}) }, dati = new Set(Object.keys(totIn).map((k) => (k === 'Alkalinity' ? 'C' : k.replace(/\(.*\)$/, ''))));
  for (const nome of Object.keys(ing.fasi || {})) { const f = B.fasi.get(nome); if (!f?.eq) continue;
    for (const [, t] of [...f.eq.destra, ...f.eq.sinistra.slice(1)]) for (const g of (B.specie.get(t)?.gettoni.keys() ?? [])) { const x = B.maestraDi.get(g); if (x && x.E !== 'H' && x.E !== 'O' && !dati.has(x.E)) { dati.add(x.E); totIn[x.E] = [0, { unita: 'mol/kgw' }]; } } }
  ing = { ...ing, totali: totIn };
  const totali = inMolalita(B, totIn, ing.unita || 'mol/kgw', ing.densita ?? 1);
  // --- i componenti (gruppi con un'incognita) e i gettoni noti
  const comp = [], fissi = new Map(); // fissi: gettone → { fase, si } (attività da una fase)
  const gruppoDiGettone = new Map(); // gettone maestro → gruppo (componente) che lo comanda
  const peDiElemento = new Map();    // elemento dato come totale → 'pe' | coppia
  const intero = new Set(), valenze = new Set(); // elementi dati come totale; elementi-valenza dati
  for (const [k, v] of Object.entries(ing.totali || {})) {
    const o = Array.isArray(v) ? v[1] || {} : {}, mm = /^([A-Za-z]+)(?:\(([+-]?\d+\.?\d*)\))?$/.exec(k), E = mm[1];
    if (E === 'Alkalinity') { const e = B.el.get('C'); comp.push({ chiave: k, tipo: 'alc', gettone: e.primaria, totale: totali[k], gruppo: `C(${e.valenzaPrimaria})` }); valenze.add(`C(${e.valenzaPrimaria})`); gruppoDiGettone.set(e.primaria, comp.at(-1)); continue; }
    const e = B.el.get(E); if (!e) throw new Error(`speciazione: elemento «${E}» non nella banca`);
    if (mm[2] == null) {
      intero.add(E); peDiElemento.set(E, o.redox ?? redoxDi ?? 'pe');
      const c = { chiave: k, tipo: 'massa', gettone: e.primaria, totale: totali[k], elemento: E }; comp.push(c); gruppoDiGettone.set(e.primaria, c);
    } else {
      const val = parseFloat(mm[2]), g = e.valenze.get(val); if (!g) throw new Error(`speciazione: ${k} non ha una maestra`);
      valenze.add(`${E}(${val})`);
      if (o.fase) { fissi.set(g, { fase: o.fase, si: o.si ?? 0 }); continue; }
      const c = { chiave: k, tipo: 'massa', gettone: g, totale: totali[k], gruppo: `${E}(${val})` }; comp.push(c); gruppoDiGettone.set(g, c);
    }
  }
  if (caricaPH) comp.push({ chiave: 'carica', tipo: 'carica', gettone: 'H+' });
  // --- quali gettoni sono noti: come si calcola il log a di ciascuno
  const statoGettone = new Map(); // gettone → { tipo: 'comp' | 'H' | 'W' | 'fisso' | 'derivato', … }
  statoGettone.set('H+', caricaPH ? { tipo: 'comp' } : { tipo: 'H' }); statoGettone.set('H2O', { tipo: 'W' }); statoGettone.set('e-', { tipo: 'E' }); // (e- solo nelle fasi: il pe della soluzione)
  for (const c of comp) if (c.gettone !== 'H+') statoGettone.set(c.gettone, { tipo: 'comp' });
  for (const g of fissi.keys()) statoGettone.set(g, { tipo: 'fisso' });
  for (const [g, x] of B.maestraDi) {
    if (statoGettone.has(g)) continue; const e = B.el.get(x.E);
    if (g === e.primaria) continue; // (una primaria non data: l'elemento manca)
    const espa = B.espansione.get(g); if (!espa) continue;
    const P = e.primaria, chiaveV = `${x.E}(${x.v})`;
    if (intero.has(x.E) && statoGettone.has(P)) statoGettone.set(g, { tipo: 'derivato', espa, P, elemento: x.E });
    else if ((x.E === 'H' || x.E === 'O') && !valenze.has(chiaveV)) statoGettone.set(g, { tipo: 'derivato', espa, P, elemento: x.E, senzaBilancio: true });
  }
  // --- le specie del modello: quelle con tutti i gettoni noti
  const specie = [];
  for (const s of B.specie.values()) {
    if (s.nome === 'H2O' || s.nome === 'e-') continue;
    let ok = true; for (const t of s.gettoni.keys()) if (Math.abs(s.gettoni.get(t)) > 1e-12 && !statoGettone.has(t)) { ok = false; break; }
    if (!ok) continue;
    // un elemento dato per valenze: le specie della valenza non data restano fuori (es. N(0) se si danno N(5) e N(-3))
    let fuori = false; for (const key of s.porta.keys()) { const E = key.replace(/\(.*\)$/, ''); if (E === 'H' || E === 'O') continue; if (!intero.has(E) && !valenze.has(key)) fuori = true; }
    if (fuori) continue;
    specie.push({ s, nome: s.nome, z: s.z, L: logKCatena(s.catena, T), lg: 0, la: 0, m: 0 });
  }
  const LG = new Map(); for (const g of statoGettone.keys()) { const st = statoGettone.get(g); if (st.tipo === 'derivato') st.L = logKCatena(st.espa.k, T); }
  // --- le fasi all'equilibrio e gli indici di saturazione
  const tutteFasi = [...B.fasi.values()].filter((f) => f.eq).map((f) => {
    const g = new Map(); // gettoni del lato dei prodotti meno gli altri reagenti (la fase è il primo a sinistra)
    let L = logK(f, T), ok = true;
    const somma = (lista, segno, salta) => lista.forEach(([c, t], i) => { if (salta && i === 0) return;
      const sp = B.specie.get(t); if (!sp) { ok = false; return; } for (const [a, b] of sp.gettoni) g.set(a, (g.get(a) || 0) + segno * c * b); L += 0; });
    somma(f.eq.destra, 1, false); somma(f.eq.sinistra, -1, true);
    // log IAP = Σ_specie ν log a_specie; in gettoni: Σ ν (L_specie + Σ ν' log a_t)
    let Lsp = 0; const addL = (lista, segno, salta) => lista.forEach(([c, t], i) => { if (salta && i === 0) return; const sp = B.specie.get(t); if (sp) Lsp += segno * c * logKCatena(sp.catena, T); });
    addL(f.eq.destra, 1, false); addL(f.eq.sinistra, -1, true);
    return ok ? { f, nome: f.nome, g, logK: L, Lsp } : null;
  }).filter((x) => x && [...x.g.keys()].every((t) => Math.abs(x.g.get(t)) < 1e-12 || statoGettone.has(t)));
  const fasiEq = Object.entries(ing.fasi || {}).map(([nome, v]) => { const [si, moli] = Array.isArray(v) ? v : [0, v]; const F = tutteFasi.find((x) => x.nome === nome); if (!F) throw new Error(`speciazione: la fase ${nome} non si può formare con questi elementi`); return { ...F, obiettivo: si, moli }; });
  // quanto porta una fase di ogni gruppo (per moli sciolte) e quanta acqua libera
  const gruppoDi = (c) => (c.tipo === 'alc' ? null : c.elemento ? (key) => key.startsWith(c.elemento + '(') : (key) => key === c.gruppo);
  for (const F of fasiEq) { F.n = comp.map((c) => { const sel = gruppoDi(c); if (!sel) return 0; let n = 0; for (const [t, nu] of F.g) { const x = B.maestraDi.get(t); if (!x) continue; const key = `${x.E}(${x.v ?? ''})`; if (sel(key) || (c.elemento && x.E === c.elemento)) n += nu * ((B.specie.get(t)?.porta.get(key)) ?? 1); } return n; }); F.acqua = F.g.get('H2O') || 0; }
  // le coppie redox
  const coppia = (nome, la) => { // pe dalla coppia «X(a)/X(b)»
    const mm = /^([A-Za-z]+)\(([+-]?\d+\.?\d*)\)\/([A-Za-z]+)\(([+-]?\d+\.?\d*)\)$/.exec(nome); if (!mm) throw new Error(`speciazione: coppia «${nome}»`);
    const e = B.el.get(mm[1]), A = e.valenze.get(parseFloat(mm[2])), Bm = e.valenze.get(parseFloat(mm[4])), P = e.primaria;
    const parti = (X) => { const espa = B.espansione.get(X); let nuP = 0, nuE = 0, c = 0; for (const [t, v] of espa.g) { if (t === P) nuP += v; else if (t === 'e-') nuE += v; else c += v * la(t); } return { L: logKCatena(espa.k, T), nuP, nuE, c }; };
    const a = parti(A), b = parti(Bm), r = a.nuP / b.nuP; // eliminando log a_P
    return (la(A) - a.L - a.c - r * (la(Bm) - b.L - b.c)) / (-a.nuE + r * b.nuE);
  };
  // --- lo stato e la sua valutazione
  const nC = comp.length, x = new Float64Array(nC); // log a dei componenti
  let peSol = peIn, pHv = pH0, logAw = 0, mu = 0, W = ing.acqua ?? 1, W0 = W;
  for (let i = 0; i < nC; i++) { const c = comp[i]; x[i] = c.tipo === 'carica' ? -pH0 : c.tipo === 'alc' ? Math.log10(Math.max(c.totale, 1e-30)) - 2 : Math.log10(Math.max(c.totale, 1e-30)); }
  const pe = new Map(); // elemento → pe
  const laFissi = new Map();
  const la = (t) => { // log a di un gettone
    const st = statoGettone.get(t);
    if (st.tipo === 'comp') return x[comp.findIndex((c) => c.gettone === t)];
    if (st.tipo === 'H') return -pHv; if (st.tipo === 'E') return -peSol; if (st.tipo === 'W') return logAw; if (st.tipo === 'fisso') return laFissi.get(t) ?? -30;
    let s = st.L; for (const [p, v] of st.espa.g) s += p === 'e-' ? -v * (pe.get(st.elemento) ?? peIn) : v * la(p); return s;
  };
  const indiceComp = new Map(comp.map((c, i) => [c.gettone, i]));
  // d(log a_t)/d(x_i): per i derivati lungo la primaria (e H+ se il pH è un'incognita)
  const derivata = (t) => { const st = statoGettone.get(t), d = new Map();
    if (st.tipo === 'comp') d.set(indiceComp.get(t), 1);
    else if (st.tipo === 'derivato') for (const [p, v] of st.espa.g) { if (p === 'e-') continue; for (const [i, w] of derivata(p)) d.set(i, (d.get(i) || 0) + v * w); }
    return d; };
  const D = new Map([...statoGettone.keys()].map((t) => [t, derivata(t)]));
  for (const sp of specie) { const d = new Map(); for (const [t, v] of sp.s.gettoni) for (const [i, w] of D.get(t)) d.set(i, (d.get(i) || 0) + v * w); sp.D = [...d]; }
  for (const F of fasiEq) { const d = new Map(); for (const [t, v] of F.g) for (const [i, w] of D.get(t)) d.set(i, (d.get(i) || 0) + v * w); F.D = [...d]; }
  // quanto ogni specie conta in ogni equazione
  for (const sp of specie) sp.n = comp.map((c) => { if (c.tipo === 'alc') return sp.s.alc; if (c.tipo === 'carica') return sp.z; let n = 0; for (const [key, v] of sp.s.porta) { if (c.elemento ? key.startsWith(c.elemento + '(') : key === c.gruppo) n += v; } return n; });
  const valuta = () => { for (const sp of specie) { let s = sp.L; for (const [t, v] of sp.s.gettoni) s += v * la(t); sp.la = s; sp.m = Math.pow(10, Math.min(300, s - sp.lg)); } };
  const aggiornaAttivita = () => { // μ, γ, a_w, i pe delle coppie, le attività fissate dalle fasi
    let I = 0, sm = 0; for (const sp of specie) { I += 0.5 * sp.m * sp.z * sp.z; sm += sp.m; } mu = I; logAw = Math.log10(1 - 0.017 * sm);
    for (const sp of specie) sp.lg = logGamma(sp.s, mu, DH);
    for (const [E, r] of peDiElemento) pe.set(E, r === 'pe' ? peIn : coppia(r, la));
    peSol = redoxDi ? coppia(redoxDi, la) : peIn; // (le fasi scritte con e-: il pe della coppia della soluzione, come PHREEQC)
    for (const [g, { fase, si }] of fissi) { const F = tutteFasi.find((y) => y.nome === fase) || (() => { throw new Error(`speciazione: fase ${fase}`); })(); let s = si + F.logK - F.Lsp, nu = 0; for (const [t, v] of F.g) { if (t === g) nu += v; else s -= v * la(t); } laFissi.set(g, s / nu); }
  };
  // --- Newton per un insieme di fasi presenti
  const risolvi = (attive) => {
    const xi = new Float64Array(fasiEq.length); fasiEq.forEach((F, j) => { xi[j] = attive.includes(j) ? 0 : F.moli; });
    let it = 0, conv = false;
    for (let esterno = 0; esterno < 200 && !conv; esterno++) {
      W = W0 + M_ACQUA * fasiEq.reduce((s, F, j) => s + xi[j] * F.acqua, 0);
      aggiornaAttivita();
      // la prima volta, un avvio per componente (come le stime iniziali di PHREEQC): ogni log a si sposta finché la sua somma
      // vale il totale, a giri, gli altri fermi; serve agli elementi la cui forma dominante è lontana dalla maestra (U(6) col
      // maestro U+4: 40 ordini di grandezza), dove Newton partirebbe da molalità fuori scala
      if (esterno === 0) for (let giro = 0; giro < 60; giro++) { valuta(); let mosso = 0;
        comp.forEach((c, i) => { if (c.tipo !== 'massa') return; let S = 0, nmax = 0; for (const sp of specie) if (sp.n[i] > 0) { S += sp.n[i] * sp.m; nmax = Math.max(nmax, sp.n[i] * (sp.D.find(([k]) => k === i)?.[1] ?? 1)); }
          let tot = c.totale * W0; fasiEq.forEach((F, j) => { tot += xi[j] * F.n[i]; }); tot /= W; if (!(tot > 0)) return;
          const d = S > 0 ? Math.log10(tot / S) / Math.max(1, nmax) : 5; const passo = Math.max(-30, Math.min(30, d)); x[i] += passo; mosso = Math.max(mosso, Math.abs(passo)); });
        if (mosso < 1e-3) break; }
      for (let interno = 0; interno < 60; interno++, it++) {
        valuta();
        const n = nC + attive.length, J = Array.from({ length: n }, () => new Float64Array(n)), r = new Float64Array(n);
        comp.forEach((c, i) => {
          let s = 0; for (const sp of specie) { const a = sp.n[i]; if (!a) continue; s += a * sp.m; for (const [k, d] of sp.D) J[i][k] += W * a * sp.m * LN10 * d; }
          if (c.tipo === 'carica') r[i] = W * s; else { let tot = c.totale * W0; fasiEq.forEach((F, j) => { tot += xi[j] * F.n[i]; }); r[i] = W * s - tot;
            attive.forEach((j, q) => { J[i][nC + q] += -fasiEq[j].n[i] + M_ACQUA * fasiEq[j].acqua * s; }); }
        });
        attive.forEach((j, q) => { const F = fasiEq[j]; let s = F.Lsp; for (const [t, v] of F.g) s += v * la(t); r[nC + q] = s - F.logK - F.obiettivo; for (const [k, d] of F.D) J[nC + q][k] += d; });
        const scala = comp.map((c, i) => Math.max(1e-30, c.tipo === 'carica' ? specie.reduce((s, sp) => s + Math.abs(sp.z) * sp.m, 0) * W : Math.abs(c.totale * W0) + specie.reduce((s, sp) => s + Math.abs(sp.n[i]) * sp.m, 0) * W * 1e-3));
        let resto = 0; for (let i = 0; i < nC; i++) resto = Math.max(resto, Math.abs(r[i]) / scala[i]); for (let q = 0; q < attive.length; q++) resto = Math.max(resto, Math.abs(r[nC + q]));
        if (resto < 1e-13) break;
        const dx = risolviLineare(J.map((row) => [...row]), [...r].map((v) => -v)); if (!dx) return null;
        let f = 1; for (let i = 0; i < nC; i++) f = Math.min(f, 1.5 / Math.max(1e-300, Math.abs(dx[i])));
        for (let i = 0; i < nC; i++) x[i] += f * dx[i]; attive.forEach((j, q) => { xi[j] += f * dx[nC + q]; });
        if (caricaPH) pHv = -x[comp.findIndex((c) => c.tipo === 'carica')];
      }
      // convergenza esterna: μ, a_w e le coppie non cambiano più
      const prima = [mu, logAw, ...pe.values(), ...laFissi.values()]; aggiornaAttivita(); valuta();
      const dopo = [mu, logAw, ...pe.values(), ...laFissi.values()]; conv = prima.every((v, i) => Math.abs(v - dopo[i]) <= 1e-12 * Math.max(1, Math.abs(v)));
    }
    return { xi, it, conv };
  };
  // l'insieme attivo: sottoinsiemi dal più grande, in ordine fisso
  let esito = null, attiveScelte = [];
  if (!fasiEq.length) esito = risolvi([]);
  else {
    const k = fasiEq.length, sotto = []; for (let m = 0; m < 1 << k; m++) sotto.push([...Array(k).keys()].filter((j) => m & (1 << j)));
    sotto.sort((a, b) => b.length - a.length || a.join() .localeCompare(b.join()));
    const x0 = Float64Array.from(x), pH00 = pHv;
    for (const att of sotto) {
      x.set(x0); pHv = pH00; for (const sp of specie) sp.lg = 0;
      const e = risolvi(att); if (!e || !e.conv) continue;
      const okPresenti = att.every((j) => e.xi[j] <= fasiEq[j].moli + 1e-12);
      const okAssenti = fasiEq.every((F, j) => att.includes(j) || siDi(F) <= F.obiettivo + 1e-9);
      if (okPresenti && okAssenti) { esito = e; attiveScelte = att; break; }
    }
    if (!esito) throw new Error('speciazione: nessun insieme di fasi coerente');
  }
  function siDi(F) { let s = F.Lsp; for (const [t, v] of F.g) s += v * la(t); return s - F.logK; }
  // --- l'uscita
  const totaliOut = {}; comp.forEach((c, i) => { if (c.tipo === 'carica') return; totaliOut[c.chiave] = specie.reduce((s, sp) => s + sp.n[i] * sp.m, 0); });
  const si = {}; for (const F of tutteFasi) { let s = F.Lsp; for (const [t, v] of F.g) s += v * la(t); si[F.nome] = { si: s - F.logK, logIAP: s, logK: F.logK }; }
  const coppie = {}; for (const r of new Set([...peDiElemento.values()].filter((v) => v !== 'pe'))) coppie[r] = coppia(r, la);
  const fasi = {}; fasiEq.forEach((F, j) => { fasi[F.nome] = { sciolte: esito.xi[j], finali: F.moli - esito.xi[j], si: siDi(F), presente: attiveScelte.includes(j) }; });
  let cariche = 0, assoluta = 0; for (const sp of specie) { cariche += sp.z * sp.m; assoluta += Math.abs(sp.z) * sp.m; }
  return { T, tC: T - 273.15, specie: specie.map((sp) => ({ nome: sp.nome, z: sp.z, m: sp.m, la: sp.la, lg: sp.lg, porta: Object.fromEntries(sp.s.porta) })).sort((a, b) => b.m - a.m),
    totali: totaliOut, ingresso: totali, pH: pHv, pe: peIn, peDi: Object.fromEntries(pe), mu, aw: Math.pow(10, logAw), acqua: W, coppie, si, fasi,
    bilancioCarica: cariche, erroreCarica: (100 * cariche) / assoluta, A: DH.A, B: DH.B, iterazioni: esito.it };
}

/** Le specie di un elemento (o elemento-valenza), con la molalità, ordinate. */
export function specieDi(sol, E) { return sol.specie.filter((s) => Object.keys(s.porta).some((k) => (E.includes('(') ? k === E : k.startsWith(E + '(')))); }
export { T25 };
