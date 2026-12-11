// corpi.js — CORPI E AMBIENTE: le leggi da cui possono emergere nuoto, volo, salto, morso, ossa, nervi. Dossier: research_notes/Vita/11_corpi_fisica.md.
//
// Muscolo = molla passiva del tessuto (L0) + elemento contrattile che SOLO TIRA (forza ≤ σA, velocità ≤ Hill).
// Elementi di tessuto (sfere di raggio s) legati ai vicini; proprietà dal genoma (P10). Ambiente dal luogo: fluido (acqua,
// aria o vuoto) con ρ e μ(T), gravità g, suolo con attrito. Integrazione XPBD (Macklin, Müller e Chentanez 2016) con
// resistenza implicita (stabile dalle cellule ai metri). Nessun numero casuale; ordine dei vincoli fisso.

export const LEGGI = Object.freeze({
  Cn: 1.28, // lastra piana normale al flusso (Hoerner 1965)
  // MUSCOLO: una riga sola della tab. 2 di Barclay e Curtin 2023 (J. Biomech. 156, 111669; fonti/, letta dall'indice),
  // muscolo veloce di topo (EDL, 30 °C), perché i valori restino coerenti fra loro. Banda fra le specie della tabella:
  // F₀ 188–241 kPa, v_max 0,28–8,9 L/s, a/F₀ 0,07–0,47, calore isometrico 0,35–195 mW/g, rendimento meccanico 27–75%.
  // La scelta per gruppo e per temperatura (Q₁₀) resta da fare: dichiarata.
  sigmaMuscolo: 193e3, // Pa, F₀
  contrazione: 0.3, // accorciamento massimo
  etaTessuto: 10, // Pa·s, viscosità del tessuto (Kelvin–Voigt). Muscolo in vivo 6,5 ± 4,3 Pa·s a riposo, 14,9 dopo fatica (Chalchat 2020); 5–11 Pa·s sotto stiramento (Zhao 2026) [Va, via Consensus]
  vMaxMuscolo: 8.9, // lunghezze di fibra al secondo
  rendimentoMuscolo: 0.30, // rendimento meccanico (lavoro / (lavoro + calore))
  kHill: 0.47, // a/F₀ della curva di Hill
  // COSTO ISOMETRICO: tenere una forza costa anche senza lavoro (ATP dei ponti trasversali e delle pompe del calcio): il
  // calore isometrico stazionario della stessa riga, 195 mW/g = 195 W per kg di muscolo a piena attivazione. (Prima: 46,
  // centro di una banda non letta.)
  costoIsometrico: 195, rhoMuscolo: 1060, // kg/m³: 1,0558 g/cm³ negli adulti (Leonard 2020 [Va]); Mendez e Keys 1960
  // tendine e legamento (collagene): E ≈ 1,2 GPa (Bennett, Ker, Dimery e Alexander 1986, J. Zool. 209). Usato dai legamenti
  // articolari, che lavorano SOLO IN TRAZIONE oltre la loro lunghezza a riposo (legame con legamento: true e L0 dato).
  Etendine: 1.2e9,
  Emolle: 1e4, Eosso: 17e9, rhoMolle: 1050, rhoOsso: 2000, // Pa, kg/m³ (Currey 2002 per l'osso)
});

/** Interruttori diagnostici (tutti spenti di norma): servono a trovare una sorgente d'energia spegnendo un pezzo di fisica alla volta. */
export const DIAG = { noIdrodinamica: false, noAttrito: false, noViscosita: false, noContattoInterno: false, noFacce: false, noPassivo: false, noAnelastico: true, spintaSomma: false, noAppoggio: false,
  // FLUIDO INERZIALE (spento di norma; vedi passo() e forzeInerzialiFaccia): massa aggiunta delle sfere e delle facce, portanza
  // di Kutta sulle facce. CK: coefficiente di portanza, BANDA DICHIARATA 0–1: 0 nel flusso di Stokes (Re ≪ 1, nessuna
  // circolazione), ~1 a Re ~ 10³ (Andersen, Pesavento e Wang 2005, C_T ≈ 1,2; MuJoCo, fluid.rst, C_K = 1,0 di default)
  fluidoInerziale: false, CK: 1 };

/** Viscosità e densità del fluido. fluido: 'acqua' | 'aria' | 'vuoto'; T (K), p (Pa). */
export function fluido(nome, T = 298.15, p = 101325) {
  if (nome === 'acqua') return { nome, rho: 997, mu: 2.414e-5 * Math.pow(10, 247.8 / (T - 140)) };
  if (nome === 'aria') return { nome, rho: (p * 0.028965) / (8.314462618 * T), mu: (1.716e-5 * Math.pow(T / 273.15, 1.5) * (273.15 + 110.4)) / (T + 110.4) };
  return { nome: 'vuoto', rho: 0, mu: 0 };
}

/** Ambiente: { fluido, g (m/s²), suolo (bool), attrito } */
export const ambiente = ({ fluido: f = 'acqua', T = 298.15, p = 101325, g = 9.81, suolo = true, attrito = 0.5 } = {}) => ({ F: fluido(f, T, p), g, suolo, attrito });

/** Coefficiente di resistenza lineare equivalente c (F = −c·v) di una sfera: Schiller–Naumann, 0,44 sopra Re = 1000. */
export function resistenzaSfera(F, s, v) {
  if (!(F.mu > 0)) return 0;
  const d = 2 * s, Re = (F.rho * v * d) / F.mu;
  return Re < 1000 ? 3 * Math.PI * F.mu * d * (1 + 0.15 * Math.pow(Re, 0.687)) : 0.5 * F.rho * 0.44 * Math.PI * s * s * v;
}

/**
 * Un corpo: n elementi. c: { x: [[x,y,z]…], v?, s: [raggi], rho: [densità], legami: [{ i, j, E, muscolo?, att? }], facce?: [[i,j,k]] }
 * Facoltativi (anatomia.js, 20b): m: [masse] al posto di ρ·4πs³/3; vol: [volumi] (spinta di Archimede) al posto di 4πs³/3; legame.A: sezione (m²) al posto di π·min(s)²; contattoInterno:
 * false quando gli elementi rappresentano punti d'attacco di un corpo continuo (si sovrappongono per costruzione).
 * → stato con Float64Array e lunghezze a riposo dai legami iniziali.
 */
export function corpo(c) {
  const n = c.x.length, x = new Float64Array(3 * n), v = new Float64Array(3 * n), m = new Float64Array(n);
  c.x.forEach((p, i) => { x.set(p, 3 * i); if (c.v) v.set(c.v[i], 3 * i); m[i] = c.m ? c.m[i] : (c.rho[i] * 4 * Math.PI * c.s[i] ** 3) / 3; });
  const legami = c.legami.map((l) => ({ ...l, L0: l.L0 ?? Math.hypot(...[0, 1, 2].map((d) => x[3 * l.i + d] - x[3 * l.j + d])), att: l.att ?? 0, lam: 0 }));
  return { n, x, v, m, s: Float64Array.from(c.s), legami, facce: c.facce ?? [], lavoro: 0, contattoInterno: c.contattoInterno ?? true, vol: c.vol ? Float64Array.from(c.vol) : null };
}

const baricentro = (B) => { let M = 0; const c = [0, 0, 0]; for (let i = 0; i < B.n; i++) { M += B.m[i]; for (let d = 0; d < 3; d++) c[d] += B.m[i] * B.x[3 * i + d]; } return c.map((u) => u / M); };
export { baricentro };

/** Fattori di schermo idrodinamico λ_i (0 < λ ≤ 1) delle sfere di un corpo che trasla (vedi passo()). */
export function schermo(B, mu) {
  const n = B.n, c = Float64Array.from({ length: n }, (_, i) => 6 * Math.PI * mu * B.s[i]), lam = new Float64Array(n);
  const prodotto = (x, y) => { for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) y[3 * i + k] = x[3 * i + k] / c[i];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { if (i === j) continue; // (stessi conti, senza allocazioni: 50 volte più veloce)
      const d0 = B.x[3 * i] - B.x[3 * j], d1 = B.x[3 * i + 1] - B.x[3 * j + 1], d2 = B.x[3 * i + 2] - B.x[3 * j + 2], dd = Math.sqrt(d0 * d0 + d1 * d1 + d2 * d2), a = (B.s[i] + B.s[j]) / 2, r = Math.max(2 * a, dd);
      const h0 = dd > 0 ? d0 / dd : 1, h1 = dd > 0 ? d1 / dd : 0, h2 = dd > 0 ? d2 / dd : 0;
      // sfere sovrapposte (dd < 2ā): forma di sovrapposizione di Rotne–Prager–Yamakawa, (1 − 9r/32ā)·I + (3r/32ā)·r̂r̂, su 6πμā
      // (Rotne e Prager 1969, eq. 15; continua con quella lontana a r = 2ā e definita positiva per raggi uguali). Prima si
      // usava la forma lontana con r fermato a 2ā: nei corpi di anatomia.js, fatti di punti sovrapposti, dava λ da −160 a +200.
      const ov = dd < 2 * a, c1 = ov ? (1 - (9 * dd) / (32 * a)) / (6 * Math.PI * mu * a) : (1 + (2 * a * a) / (3 * r * r)) / (8 * Math.PI * mu * r),
        c2 = ov ? ((3 * dd) / (32 * a)) / (6 * Math.PI * mu * a) : (1 - (2 * a * a) / (r * r)) / (8 * Math.PI * mu * r), rx = h0 * x[3 * j] + h1 * x[3 * j + 1] + h2 * x[3 * j + 2];
      y[3 * i] += c1 * x[3 * j] + c2 * h0 * rx; y[3 * i + 1] += c1 * x[3 * j + 1] + c2 * h1 * rx; y[3 * i + 2] += c1 * x[3 * j + 2] + c2 * h2 * rx; } };
  for (let dir = 0; dir < 3; dir++) {
    const b = new Float64Array(3 * n); for (let i = 0; i < n; i++) b[3 * i + dir] = 1;
    const x = new Float64Array(3 * n), r = b.slice(), p = b.slice(), Ap = new Float64Array(3 * n); let rr = r.reduce((s, v) => s + v * v, 0);
    for (let it = 0; it < 3 * n && rr > 1e-28; it++) { prodotto(p, Ap); let pAp = 0; for (let q = 0; q < 3 * n; q++) pAp += p[q] * Ap[q]; const al = rr / pAp;
      for (let q = 0; q < 3 * n; q++) { x[q] += al * p[q]; r[q] -= al * Ap[q]; } const rn = r.reduce((s, v) => s + v * v, 0); for (let q = 0; q < 3 * n; q++) p[q] = r[q] + (rn / rr) * p[q]; rr = rn; }
    for (let i = 0; i < n; i++) lam[i] += x[3 * i + dir] / c[i] / 3; // componente lungo la direzione, media sulle tre
  }
  return lam;
}

/** Forza normale (N) su una faccia d'area A (m²) che si muove con velocità normale vn (m/s) nel fluido F. */
export const forzaFaccia = (F, area, vn) => -(16 * F.mu * Math.sqrt(area / Math.PI) + 0.5 * F.rho * LEGGI.Cn * area * Math.abs(vn)) * vn;

/**
 * FORZE INERZIALI DEL FLUIDO SU UNA FACCIA (DIAG.fluidoInerziale), aggiunte a forzaFaccia: la faccia è un disco sottile di
 * pari area (raggio a), normale n̂, velocità del centro v (fluido fermo), velocità di rotazione della normale ṅ.
 *  · MASSA AGGIUNTA, termine giroscopico: un disco che si muove lungo la normale trascina m_A = (8/3)·ρ·a³ di fluido (Lamb
 *    1932, §108); quando ruota, l'impulso del fluido ρ·m_A·(n̂·v)·n̂ dà la forza p × ω con ω = n̂ × ṅ, cioè
 *    −ρ·m_A·(n̂·v)·ṅ (Lamb 1932, cap. 6; MuJoCo engine_passive.c, mj_addedMassForces). Il termine in accelerazione
 *    (−m_A·dv/dt) è omesso, come in MuJoCo; per le sfere la massa aggiunta entra invece nell'inerzia, in passo(). Con la
 *    forza va la sua COPPIA p × v = ρ·m_A·(n̂·v)·(n̂ × v): nelle equazioni di Kirchhoff le due insieme non fanno lavoro
 *    (F·v + τ·ω = 0); la sola forza crea energia (lo mostrava un «rotolante» a 3,3 volte la legge dei copepodi).
 *  · PORTANZA DI KUTTA–JOUKOWSKI (Andersen, Pesavento e Wang 2005, generalizzata in MuJoCo mj_viscousForces): circolazione
 *    C_K·ρ·cosα·A·(n̂×v) e forza Γ × v; per un disco sottile vale C_K·ρ·A·(c/U)·(c·v − U²·n̂), con c = n̂·v e U = |v|:
 *    perpendicolare a v, ∝ sin 2α.
 * → { f: [fx, fy, fz] (N), forza totale; t: [tx, ty, tz] (N·m), coppia attorno al centro della faccia }.
 */
export function forzeInerzialiFaccia(F, area, nh, v, nd) {
  const c = nh[0] * v[0] + nh[1] * v[1] + nh[2] * v[2], U2 = v[0] * v[0] + v[1] * v[1] + v[2] * v[2], U = Math.sqrt(U2);
  const a = Math.sqrt(area / Math.PI), mA = (8 / 3) * F.rho * a * a * a, k = U > 0 ? (DIAG.CK * F.rho * area * c) / U : 0;
  return { f: [0, 1, 2].map((d) => -mA * c * nd[d] + k * (c * v[d] - U2 * nh[d])), t: [mA * c * (nh[1] * v[2] - nh[2] * v[1]), mA * c * (nh[2] * v[0] - nh[0] * v[2]), mA * c * (nh[0] * v[1] - nh[1] * v[0])] };
}
/** Una coppia τ su tre punti come forze a somma nulla: f_q = w × r_q con J·w = τ, J = Σ(|r|²·I − r·rᵀ) dal centro. */
function coppiaSuiVertici(X, ids, t, f) {
  const cx = [0, 1, 2].map((d) => (X[3 * ids[0] + d] + X[3 * ids[1] + d] + X[3 * ids[2] + d]) / 3), r = ids.map((q) => [0, 1, 2].map((d) => X[3 * q + d] - cx[d]));
  const J = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (const u of r) { const u2 = u[0] * u[0] + u[1] * u[1] + u[2] * u[2]; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) J[a][b] += (a === b ? u2 : 0) - u[a] * u[b]; }
  const det = (M) => M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]), D = det(J); if (!(Math.abs(D) > 0)) return;
  const w = [0, 1, 2].map((col) => det(J.map((riga, a) => riga.map((x, b) => (b === col ? t[a] : x)))) / D); // Cramer
  ids.forEach((q, m) => { const u = r[m]; f[3 * q] += w[1] * u[2] - w[2] * u[1]; f[3 * q + 1] += w[2] * u[0] - w[0] * u[2]; f[3 * q + 2] += w[0] * u[1] - w[1] * u[0]; });
}

/** Un passo dt per tutti i corpi. iter: iterazioni dei vincoli. */
export function passo(A, corpi, dt, iter = 8) {
  const F = A.F, L = LEGGI;
  for (const B of corpi) {
    const n = B.n, f = new Float64Array(3 * n), fi = DIAG.fluidoInerziale && F.rho > 0;
    // MASSA AGGIUNTA DELLE SFERE: una sfera che accelera nel fluido trascina ½·ρ·V (Lamb 1932, §92; vale anche a basso Re,
    // Maxey e Riley 1983). Entra nell'INERZIA (velocità, vincoli, proiezioni di conservazione), non nel peso. Spento o nel
    // vuoto mI è B.m stesso: nulla cambia. (contatti() fra corpi diversi usa ancora B.m: dichiarato.)
    const mI = fi ? Float64Array.from(B.m, (m, i) => m + 0.5 * F.rho * ((4 * Math.PI * B.s[i] ** 3) / 3)) : B.m;
    // pressione sulle facce (pinne, ali): lungo la normale, esplicita
    if (F.rho > 0 && !DIAG.noFacce) for (const [i, j, k] of B.facce) {
      const X = B.x, V = B.v, e10 = X[3 * j] - X[3 * i], e11 = X[3 * j + 1] - X[3 * i + 1], e12 = X[3 * j + 2] - X[3 * i + 2], e20 = X[3 * k] - X[3 * i], e21 = X[3 * k + 1] - X[3 * i + 1], e22 = X[3 * k + 2] - X[3 * i + 2];
      const n0 = e11 * e22 - e12 * e21, n1 = e12 * e20 - e10 * e22, n2 = e10 * e21 - e11 * e20, a2 = Math.hypot(n0, n1, n2); if (!(a2 > 0)) continue;
      const nh = [n0 / a2, n1 / a2, n2 / a2], area = a2 / 2, vn = ((V[3 * i] + V[3 * j] + V[3 * k]) / 3) * nh[0] + ((V[3 * i + 1] + V[3 * j + 1] + V[3 * k + 1]) / 3) * nh[1] + ((V[3 * i + 2] + V[3 * j + 2] + V[3 * k + 2]) / 3) * nh[2];
      // resistenza della faccia lungo la normale: termine viscoso esatto di un disco di piatto in flusso di Stokes, 16·μ·a·U
      // (Oberbeck 1876; Lamb 1932, §339), con a il raggio del disco di pari area, più il termine quadratico (Hoerner): la
      // somma dei due asintoti, come il C_D di una sfera in Kiørboe et al. 2010 (eq. 2.5). Senza il termine viscoso le pinne a
      // Re ≈ 1–30 spingevano ~10 volte meno dei copepodi veri (crociera v = 10^0,38·L^0,93 mm/s, Kiørboe et al. 2010, fig. 5).
      const Fn = forzaFaccia(F, area, vn); for (let d = 0; d < 3; d++) { const g = (Fn * nh[d]) / 3; f[3 * i + d] += g; f[3 * j + d] += g; f[3 * k + d] += g; }
      if (fi) { // ṅ dalla derivata di N = e1 × e2 con le velocità dei vertici, tolta la parte lungo n̂ (senza stato)
        const u10 = V[3 * j] - V[3 * i], u11 = V[3 * j + 1] - V[3 * i + 1], u12 = V[3 * j + 2] - V[3 * i + 2], u20 = V[3 * k] - V[3 * i], u21 = V[3 * k + 1] - V[3 * i + 1], u22 = V[3 * k + 2] - V[3 * i + 2];
        const N0 = u11 * e22 - u12 * e21 + e11 * u22 - e12 * u21, N1 = u12 * e20 - u10 * e22 + e12 * u20 - e10 * u22, N2 = u10 * e21 - u11 * e20 + e10 * u21 - e11 * u20, Nn = N0 * nh[0] + N1 * nh[1] + N2 * nh[2];
        const nd = [(N0 - Nn * nh[0]) / a2, (N1 - Nn * nh[1]) / a2, (N2 - Nn * nh[2]) / a2], vc = [0, 1, 2].map((d) => (V[3 * i + d] + V[3 * j + d] + V[3 * k + d]) / 3);
        const Fi = forzeInerzialiFaccia(F, area, nh, vc, nd); for (let d = 0; d < 3; d++) { const g = Fi.f[d] / 3; f[3 * i + d] += g; f[3 * j + d] += g; f[3 * k + d] += g; }
        coppiaSuiVertici(X, [i, j, k], Fi.t, f);
      }
    }
    // SCHERMO IDRODINAMICO FRA LE SFERE (Rotne e Prager 1969; Yamakawa 1970). Le sfere vicine si schermano: un corpo di N sfere
    // non paga N volte la resistenza di una sola (doppietto a contatto lungo l'asse: 0,645 della sfera isolata, Stimson e
    // Jeffery 1926). Si calcola, dalla geometria, il fattore λ_i di ogni sfera nella TRASLAZIONE del corpo: (C⁻¹ + T)·F = U,
    // C = diag(6πμa_i), T_ij = [(1 + 2ā²/3r²)·I + (1 − 2ā²/r²)·r̂r̂]/(8πμr) (r ≥ 2ā), risolto con gradienti coniugati (matrice
    // simmetrica definita positiva), media sulle tre direzioni; λ_i = |F_i|/(6πμa_i·U). La resistenza resta implicita con
    // c_i·λ_i: stabile per costruzione. (La prima versione, esplicita col ritardo di un passo, divergeva nei grumi compatti.)
    // LIMITE dichiarato: è lo schermo del corpo che trasla, non quello fra parti in moto relativo (pinne contro corpo).
    // Si ricalcola quando cambia il numero di elementi o ogni 200 passi.
    if (F.mu > 0 && n > 1 && !DIAG.noIdrodinamica && (!B.lamIdro || B.lamIdro.length !== n || (B.passiIdro = (B.passiIdro ?? 0) + 1) % (B.ogniIdro ?? 200) === 0)) { B.lamIdro = schermo(B, F.mu);
      // SCHERMO MEDIO (B.schermoMedio, corpi di anatomia.js): punti d'attacco sovrapposti di raggi molto diversi danno λ_i anche
      // negativi (una sfera sepolta in una più grande porta forza negativa); con la resistenza implicita per punto è instabile.
      // Si usa allora un solo λ, la resistenza totale del corpo divisa per la somma delle resistenze isolate: la resistenza
      // complessiva in traslazione resta quella di Rotne–Prager; si perde la sua ripartizione fra i punti (dichiarato).
      if (B.schermoMedio) { let num = 0, den = 0; for (let i = 0; i < n; i++) { num += B.lamIdro[i] * B.s[i]; den += B.s[i]; } B.lamIdro.fill(Math.min(1, Math.max(0, num / den))); } }
    for (let i = 0; i < n; i++) {
      const V = B.vol ? B.vol[i] : (4 * Math.PI * B.s[i] ** 3) / 3, vi = Math.hypot(B.v[3 * i], B.v[3 * i + 1], B.v[3 * i + 2]), c = resistenzaSfera(F, B.s[i], vi) * (B.lamIdro && B.lamIdro.length === n && !DIAG.noIdrodinamica ? B.lamIdro[i] : 1);
      f[3 * i + 2] += -B.m[i] * A.g + F.rho * V * A.g; // peso e spinta di Archimede
      for (let d = 0; d < 3; d++) B.v[3 * i + d] = (B.v[3 * i + d] + (dt * f[3 * i + d]) / mI[i]) / (1 + (dt * c) / mI[i]);
    }
    // appoggio: un elemento già sul suolo non può scendere (la reazione normale regge il peso): niente affondamento e
    // niente proiezione a ogni passo, cioè niente tremolio numerico che l'attrito o il fluido trasformerebbero in moto
    if (A.suolo && !DIAG.noAppoggio) for (let i = 0; i < n; i++) if (B.x[3 * i + 2] <= B.s[i] * (1 + 1e-9) && B.v[3 * i + 2] < 0) B.v[3 * i + 2] = 0;
    // XPBD
    const x0 = B.x.slice(), xp = B.x, vzPrima = new Float64Array(n); for (let i = 0; i < n; i++) vzPrima[i] = B.v[3 * i + 2]; for (let q = 0; q < 3 * n; q++) xp[q] += dt * B.v[q];
    const spinta = new Float64Array(n);
    // CONSERVAZIONE ESATTA (proiezione sulla legge): legami, contatti interni e viscosità sono antisimmetrici, ma in virgola
    // mobile ogni correzione arrotonda e lo scarto si accumula (3·10⁻¹² m di deriva del baricentro in 10⁴ passi nel vuoto).
    // Si annota ciò che le sole forze ESTERNE (predizione con peso, fluido, suolo) fanno al baricentro, e a fine passo si
    // riporta il baricentro lì con una traslazione uniforme, che non tocca la geometria interna; lo stesso per la quantità di
    // moto dopo la viscosità. Il bersaglio si ricalcola a ogni passo dalle posizioni vere (resta valido se altri moduli
    // spostano il corpo): l'errore resta all'ordine dell'ulp e non si accumula.
    // (bersagli dalla quantità di moto dopo le forze esterne, pE, e dal baricentro d'inizio passo, non da posizioni già arrotondate)
    let M = 0; const cPred = [0, 0, 0], pE = [0, 0, 0], est = [0, 0, 0];
    for (let i = 0; i < n; i++) { M += mI[i]; for (let k = 0; k < 3; k++) { cPred[k] += mI[i] * x0[3 * i + k]; pE[k] += mI[i] * B.v[3 * i + k]; } }
    for (let k = 0; k < 3; k++) cPred[k] += dt * pE[k];
    for (const l of B.legami) { l.lam = 0; l.lamA = 0; // la lunghezza a riposo attiva segue il comando alla velocità massima di Hill
      if (l.muscolo) { const bers = l.L0 * (1 - L.contrazione * Math.max(0, Math.min(1, l.att))), lr = l.Lr ?? l.L0, mx = L.vMaxMuscolo * l.L0 * dt; l.Lr = lr + Math.max(-mx, Math.min(mx, bers - lr)); } }
    for (let it = 0; it < iter; it++) {
      for (const l of B.legami) {
        // parte passiva: molla del tessuto con lunghezza a riposo fissa L0 (spinge e tira)
        const { i, j } = l, wi = 1 / mI[i], wj = 1 / mI[j], Ar = (l.A ?? Math.PI * Math.min(B.s[i], B.s[j]) ** 2);
        // (senza allocazioni nel ciclo caldo: stessi valori e stesso ordine delle operazioni di prima, bit per bit)
        let d0 = xp[3 * i] - xp[3 * j], d1 = xp[3 * i + 1] - xp[3 * j + 1], d2 = xp[3 * i + 2] - xp[3 * j + 2], r = Math.hypot(d0, d1, d2); if (!(r > 0)) continue;
        const at = l.L0 / (l.E * Ar) / (dt * dt); let dl = (-(r - l.L0) - at * l.lam) / (wi + wj + at);
        if (l.legamento) { const nuovo = Math.min(0, l.lam + dl); dl = nuovo - l.lam; } // legamento: solo trazione (λ ≤ 0)
        l.lam += dl; xp[3 * i] += (wi * dl * d0) / r; xp[3 * j] -= (wj * dl * d0) / r; xp[3 * i + 1] += (wi * dl * d1) / r; xp[3 * j + 1] -= (wj * dl * d1) / r; xp[3 * i + 2] += (wi * dl * d2) / r; xp[3 * j + 2] -= (wj * dl * d2) / r;
        // parte attiva (muscolo): SOLO TRAZIONE verso la lunghezza attiva Lr, forza ≤ σ·A (λ ∈ [−λmax, 0])
        if (!l.muscolo) continue;
        d0 = xp[3 * i] - xp[3 * j]; d1 = xp[3 * i + 1] - xp[3 * j + 1]; d2 = xp[3 * i + 2] - xp[3 * j + 2]; r = Math.hypot(d0, d1, d2); if (!(r > 0)) continue;
        // CURVA FORZA–VELOCITÀ DI HILL (1938): la forza massima cala con la velocità d'accorciamento u = v/v_max (dal passo
        // precedente, esplicita): f_V = (1 − u)/(1 + u/k), k = a/F₀ = 0,25. Senza, la potenza arrivava a σ·v_max/ρ (~2800 W/kg,
        // misurati 1100–1500 nei corpi evoluti, contro ~400 dei muscoli veri); con, il massimo è ≈ 0,0955·σ·v_max/ρ.
        // (implicita: u dall'accorciamento già avvenuto in questo passo, a ogni iterazione; il muscolo rigido scatta in un passo solo)
        if (l.r0 === undefined || it === 0) l.r0 = Math.hypot(x0[3 * i] - x0[3 * j], x0[3 * i + 1] - x0[3 * j + 1], x0[3 * i + 2] - x0[3 * j + 2]);
        const uV = Math.min(1, Math.max(0, (l.r0 - r) / dt / (L.vMaxMuscolo * l.L0))), fV = (1 - uV) / (1 + uV / L.kHill);
        const lmax = L.sigmaMuscolo * Ar * Math.max(0, Math.min(1, l.att)) * fV * dt * dt, la = l.lamA ?? 0, C = r - l.Lr;
        let dA = (-C) / (wi + wj); const nuovo = Math.max(-lmax, Math.min(0, la + dA)); dA = nuovo - la; l.lamA = nuovo;
        xp[3 * i] += (wi * dA * d0) / r; xp[3 * j] -= (wj * dA * d0) / r; xp[3 * i + 1] += (wi * dA * d1) / r; xp[3 * j + 1] -= (wj * dA * d1) / r; xp[3 * i + 2] += (wi * dA * d2) / r; xp[3 * j + 2] -= (wj * dA * d2) / r;
      }
      // gli elementi sono sfere solide: nessuna compenetrazione anche dentro lo stesso corpo (con i legami e il suolo, a ogni iterazione)
      if (!DIAG.noContattoInterno && B.contattoInterno !== false) for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        // (prestazioni, senza cambiare un bit: hypot ≥ la componente più grande, quindi se una componente arriva già a sm la
        // coppia non si tocca, esattamente come col test completo)
        const d0 = xp[3 * i] - xp[3 * j], sm = B.s[i] + B.s[j]; if (!(Math.abs(d0) < sm)) continue;
        const d1 = xp[3 * i + 1] - xp[3 * j + 1]; if (!(Math.abs(d1) < sm)) continue;
        const d2 = xp[3 * i + 2] - xp[3 * j + 2]; if (!(Math.abs(d2) < sm)) continue;
        const r = Math.hypot(d0, d1, d2); if (!(r < sm && r > 0)) continue;
        const wi = 1 / mI[i], wj = 1 / mI[j], c = (sm - r) / (wi + wj); xp[3 * i] += (wi * c * d0) / r; xp[3 * j] -= (wj * c * d0) / r; xp[3 * i + 1] += (wi * c * d1) / r; xp[3 * j + 1] -= (wj * c * d1) / r; xp[3 * i + 2] += (wi * c * d2) / r; xp[3 * j + 2] -= (wj * c * d2) / r;
      }
      if (A.suolo) for (let i = 0; i < n; i++) { const pen = B.s[i] - xp[3 * i + 2]; if (pen > 0) { est[2] += mI[i] * pen; xp[3 * i + 2] = B.s[i]; spinta[i] = DIAG.spintaSomma ? spinta[i] + pen : Math.max(spinta[i], pen); } }
    }
    { const c = [0, 0, 0]; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c[k] += mI[i] * xp[3 * i + k];
      const dc = [0, 1, 2].map((k) => (c[k] - (cPred[k] + est[k])) / M); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) xp[3 * i + k] -= dc[k]; }
    for (let q = 0; q < 3 * n; q++) B.v[q] = (xp[q] - x0[q]) / dt;
    { const p = [0, 0, 0]; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) p[k] += mI[i] * B.v[3 * i + k];
      const dv = [0, 1, 2].map((k) => (p[k] - (pE[k] + est[k] / dt)) / M); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) B.v[3 * i + k] -= dv[k]; }
    // contatto anelastico col suolo: la spinta di proiezione corregge la posizione ma non diventa velocità (niente rimbalzo
    // numerico, che a ogni passo iniettava energia); un elemento appoggiato non può avere velocità verso il basso
    // ATTRITO DI COULOMB A LIVELLO DI VELOCITÀ (Macklin, Müller e Chentanez 2016): l'impulso normale del suolo in questo passo
    // è m·spinta/dt; l'attrito toglie al più μ volte quell'impulso alla velocità tangenziale, senza mai invertirla: è
    // dissipativo per costruzione e non può raddrizzare tremolii in moto (l'attrito sulle posizioni lo faceva)
    if (A.suolo && !DIAG.noAttrito) for (let i = 0; i < n; i++) {
      if (!(spinta[i] > 0)) continue;
      const vx = B.v[3 * i], vy = B.v[3 * i + 1], vt = Math.hypot(vx, vy); if (!(vt > 0)) continue;
      const k = Math.max(0, 1 - (A.attrito * spinta[i]) / dt / vt); B.v[3 * i] = vx * k; B.v[3 * i + 1] = vy * k;
    }
    // CONTATTO ANELASTICO: il suolo non dà a un elemento più velocità verso l'alto di quella con cui entrava nel passo (la
    // proiezione corregge la posizione, non crea rimbalzo); vale solo per gli elementi corretti dal suolo in questo passo
    if (A.suolo && !DIAG.noAnelastico) for (let i = 0; i < n; i++) if (spinta[i] > 0) B.v[3 * i + 2] = Math.min(B.v[3 * i + 2], Math.max(0, vzPrima[i]));
    // viscosità del tessuto (Kelvin–Voigt): smorza la velocità relativa lungo ogni legame, implicita, conserva la quantità di moto
    const pPrima = [0, 0, 0]; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) pPrima[k] += mI[i] * B.v[3 * i + k];
    if (!DIAG.noViscosita) for (const l of B.legami) {
      const { i, j } = l, e0 = xp[3 * i] - xp[3 * j], e1 = xp[3 * i + 1] - xp[3 * j + 1], e2 = xp[3 * i + 2] - xp[3 * j + 2], r = Math.hypot(e0, e1, e2); if (!(r > 0) || (l.legamento && r < l.L0)) continue;
      const n0 = e0 / r, n1 = e1 / r, n2 = e2 / r, wi = 1 / mI[i], wj = 1 / mI[j], c = (L.etaTessuto * (l.A ?? Math.PI * Math.min(B.s[i], B.s[j]) ** 2)) / l.L0;
      const vr = 0 + (B.v[3 * i] - B.v[3 * j]) * n0 + (B.v[3 * i + 1] - B.v[3 * j + 1]) * n1 + (B.v[3 * i + 2] - B.v[3 * j + 2]) * n2, f = (dt * c * (wi + wj)) / (1 + dt * c * (wi + wj)), D = vr * f / (wi + wj);
      B.v[3 * i] -= wi * D * n0; B.v[3 * j] += wj * D * n0; B.v[3 * i + 1] -= wi * D * n1; B.v[3 * j + 1] += wj * D * n1; B.v[3 * i + 2] -= wi * D * n2; B.v[3 * j + 2] += wj * D * n2;
    }
    { const p = [0, 0, 0]; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) p[k] += mI[i] * B.v[3 * i + k];
      const dv = [0, 1, 2].map((k) => (p[k] - pPrima[k]) / M); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) B.v[3 * i + k] -= dv[k]; }
    // FORZA DEI LEGAMI DAL MOLTIPLICATORE (Macklin, Müller e Chentanez 2016: f = λ/Δt²), non dalla lunghezza: con poche
    // iterazioni un legame molto rigido resta stirato più di quanto la forza dica (residuo dei vincoli). Chi misura sforzi
    // e deformazioni (meccanostato, rottura) legga l.forza (N, trazione > 0) e l.deformazione = forza/(E·A).
    for (const l of B.legami) { const Ar = (l.A ?? Math.PI * Math.min(B.s[l.i], B.s[l.j]) ** 2); l.forza = -l.lam / (dt * dt); l.forzaAttiva = -(l.lamA ?? 0) / (dt * dt); l.deformazione = l.forza / (l.E * Ar); }
    // lavoro muscolare positivo (accorciamento sotto trazione) / rendimento
    // costo isometrico: ∝ attivazione e volume del muscolo (sezione della forza × lunghezza a riposo), indipendente dal lavoro
    for (const l of B.legami) if (l.muscolo) { const a = Math.max(0, Math.min(1, l.att)); if (a > 0) { const V = (l.A ?? Math.PI * Math.min(B.s[l.i], B.s[l.j]) ** 2) * l.L0, e = L.costoIsometrico * L.rhoMuscolo * V * a * dt; B.lavoro += e; B.costoIso = (B.costoIso ?? 0) + e; } }
    for (const l of B.legami) if (l.muscolo) { const Fm = -(l.lamA ?? 0) / (dt * dt), r0 = Math.hypot(x0[3 * l.i] - x0[3 * l.j], x0[3 * l.i + 1] - x0[3 * l.j + 1], x0[3 * l.i + 2] - x0[3 * l.j + 2]), r1 = Math.hypot(xp[3 * l.i] - xp[3 * l.j], xp[3 * l.i + 1] - xp[3 * l.j + 1], xp[3 * l.i + 2] - xp[3 * l.j + 2]);
      if (Fm > 0 && r1 < r0) { B.lavoro += (Fm * (r0 - r1)) / L.rendimentoMuscolo;
        // potenza meccanica specifica del muscolo (W per kg di muscolo): il massimo misurato è ~400 W/kg (Askew e Marsh 2001 [R]);
        // si annota il massimo del corpo, per controllare che le velocità raggiunte non vengano da potenze impossibili
        const mM = L.rhoMuscolo * (l.A ?? Math.PI * Math.min(B.s[l.i], B.s[l.j]) ** 2) * l.L0, Ps = (Fm * (r0 - r1)) / dt / mM; if (!(B.potenzaSpecificaMax >= Ps)) B.potenzaSpecificaMax = Ps; } }
  }
  contatti(corpi);
}

/** Contatti fra elementi di corpi diversi: nessuna compenetrazione (spostamento pesato sulle masse, velocità corrette). */
function contatti(corpi) {
  for (let A = 0; A < corpi.length; A++) for (let B = A + 1; B < corpi.length; B++) {
    const P = corpi[A], Q = corpi[B];
    for (let i = 0; i < P.n; i++) for (let j = 0; j < Q.n; j++) {
      const d = [0, 1, 2].map((k) => P.x[3 * i + k] - Q.x[3 * j + k]), r = Math.hypot(...d), s = P.s[i] + Q.s[j]; if (!(r < s && r > 0)) continue;
      const wi = 1 / P.m[i], wj = 1 / Q.m[j], c = (s - r) / (wi + wj);
      for (let k = 0; k < 3; k++) { P.x[3 * i + k] += (wi * c * d[k]) / r; Q.x[3 * j + k] -= (wj * c * d[k]) / r; }
    }
  }
}
