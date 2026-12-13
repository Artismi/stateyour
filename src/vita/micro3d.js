// micro3d.js — LA SCENA 3D A SCALA BATTERICA di un luogo (il generatore di strumenti/suolo3d.mjs, ora un modulo che gira anche
// nella pagina e nei fili): granelli del luogo, rivestimenti, acqua nei pori (capillarità), radice o parete, frammenti
// organici, oggetti del luogo (diatomee, gel, pellet…), batteri delle gilde in microcolonie, virus, ife, protisti.
// Quanti e quali da microbioma.js (il contesto C di campione.js); dove, dalle regole qui sotto. Unità: 1 = 0,1 µm se il lato è
// 200 µm (U unità per µm, la scatola è larga 2000 unità). → { dati (per il visore: vista_suolo.modello.html), res (le righe del
// riassunto), U, BOX, fuoco }
import * as I from './istologia.js';
import { GILDE } from './microbioma.js';
import { poisson } from './gillespie.js';
import { specieDellaGilda, cellulaDi, CODICE_FORMA } from './specie.js';

/** C: il contesto (campione.js); luogo: il nome (prato, pianeta, sedimento, intestino, mare, neve, riva); FINESTRA: m, una finestra dentro il campione. */
export function scenaMicro(C, { luogo = C.tipo ?? 'prato', FINESTRA = null } = {}) {
  const ind = C.indirizzo; let U = 2000 / (C.lato * 1e6); // unità per µm: la scatola è sempre larga 2000 unità (il visore ha le sue grane per quella scala); il prato ha U = 10
  const mb = C.vita?.mb ?? null, L = mb?.luogo ?? {};
  const hex = (c) => '#' + c.map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
  const h = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16) / 255);
  let nC = 0; const S0 = I.seme(ind, 'vita/suolo'); let vQui = null; const v = () => (vQui ? vQui() : I.hashU(S0, nC++, 7)); // (vQui: il caso di una colonia, col suo indirizzo nel tratto)
  // il lato del contesto; z ∈ [−BOX₂, 0], il taglio è z = 0. C.scatola (l'acqua libera): un cubo, perché nell'acqua le cose sono rade
  // e si vedono una dietro l'altra in profondità; le griglie dell'acqua e degli oggetti allora sono più rade (l'acqua è uniforme)
  const BOX = C.scatola ? [...C.scatola] : [2000, 1200, 500], RADA = !!C.scatola;
  let Vcm3 = (BOX[0] * BOX[1] * BOX[2]) / U ** 3 * 1e-12, grammi = Vcm3 * C.densita;
  const res = [];
  // LA RIVA (C.riva): z è la verticale (z = 0 il taglio, in alto); il fondo yb(x) < 0 sale verso sinistra, il mare arriva a ys. sopra(p) > 0 sopra il fondo.
  const RV = C.riva ?? null, RIVA = RV ? { ys: -RV.mare * 1e6 * U, yb: (x) => -(RV.y0 + RV.pendenza * (x - BOX[0] / 2) / (1e6 * U) + RV.onda.A * Math.sin((2 * Math.PI * x) / (RV.onda.L * 1e6 * U))) * 1e6 * U } : null;
  let SOPRA = 0; // (il suolo del tratto: la superficie scende a z = −SOPRA e sopra c'è l'aria, dove sporgono i granelli)
  const sopra = (p) => (RIVA ? p[2] - RIVA.yb(p[0]) : SOPRA > 0 ? p[2] + SOPRA : -1e9);
  let fB = 1; if (RIVA) { let a = 0; for (let i = 0; i < 400; i++) a += Math.min(1, Math.max(0, (RIVA.yb((i + 0.5) * BOX[0] / 400) + BOX[2]) / BOX[2])); fB = a / 400; } // frazione della scatola sotto il fondo
  let fM = 0; if (RIVA) { let a = 0; for (let i = 0; i < 400; i++) { const yb = RIVA.yb((i + 0.5) * BOX[0] / 400); a += Math.max(0, RIVA.ys - Math.max(-BOX[2], yb)) / BOX[2]; } fM = a / 400; } // frazione d'acqua libera
  const grammiLetto = grammi * fB, grammiMare = Vcm3 * fM; // l'acqua di mare: un grammo per cm³

  // ---------------------------------------------------------------- la radice: la più vicina all'indirizzo
  // cilindro lungo x; il campione è preso sul suo fianco (rizoplano), perché c'è sempre una radice entro ≈ distanzaMedia
  // sul pianeta (campione di mm) la radice attraversa il campione e il taglio la sega di fianco: asse a metà, poco sotto il taglio
  const conRadice = !!C.vita?.radice; let RR = conRadice ? (L.radice.diametro / 2) * 1e6 * U : 0, RAD = !conRadice ? [-1e7, -1e7] : luogo === 'pianeta' ? [BOX[1] * 0.5, -RR * 0.6] : [-RR + 180, -250]; // asse (y, z): nel prato la superficie arriva a y ≈ 180
  const dRadice0 = (p) => (conRadice ? Math.hypot(p[1] - RAD[0], p[2] - RAD[1]) - RR : 1e9);
  // LA PARETE (il colon): epitelio sotto y = PAR.y con le bocche delle cripte (fori di raggio rc su una maglia di passo P); muco interno fino a PAR.m
  const PAR = C.parete ? { y: C.parete.y * 1e6 * U, m: (C.parete.y + C.parete.muco) * 1e6 * U, rc: C.parete.cripta * 1e6 * U, P: C.parete.passo * 1e6 * U } : null;
  const dParete = (p) => { if (!PAR) return 1e9; const cx = (Math.floor(p[0] / PAR.P) + 0.5) * PAR.P, cz = (Math.floor(p[2] / PAR.P) + 0.5) * PAR.P; return Math.max(p[1] - PAR.y, PAR.rc - Math.hypot(p[0] - cx, p[2] - cz)); };
  const dRadice = (p) => Math.min(dRadice0(p), dParete(p)); // la radice o la parete: i solidi che non sono granelli
  const nelMuco = (p) => !!PAR && p[1] < PAR.m; // il muco interno: i batteri non ci entrano [R: Johansson et al. 2008]
  res.push(`${C.descrizione}; lato ${(C.lato * 1e6).toFixed(0)} µm`);
  if (conRadice) res.push(`radice Ø ${(L.radice.diametro * 1e6).toFixed(0)} µm (distanza media fra radici ${(mb.radici.distanzaMedia * 1e3).toFixed(1)} mm, ${mb.radici.densitaLunghezza.toFixed(1)} cm/cm³)`);

  // ---------------------------------------------------------------- i granelli: tessitura → dimensioni, inserimento casuale
  // classi USDA: sabbia 50–2000 µm, limo 2–50 µm; l'argilla (< 2 µm) è il rivestimento dei granelli. Diametri log-uniformi
  // nella classe; si inseriscono dal più grande, senza sovrapporsi, finché il solido arriva a 1 − porosità [R: tessitura del luogo]
  // i granelli: le classi del contesto (log-uniformi fra dMin e dMax, o lognormali con d50 e σ), il minerale dalla classe;
  // si inseriscono dal più grande, senza sovrapporsi, finché il solido arriva a (1 − porosità)·(1 − argilla)
  const MIN = C.minerali, indiceMin = (nome) => Math.max(0, MIN.findIndex((m) => m.nome === nome));
  const sceltaMin = (lista) => { let a = v() * lista.reduce((s, [, q]) => s + q, 0); for (const [n, q] of lista) { a -= q; if (a <= 0) return indiceMin(n); } return indiceMin(lista[0][0]); };
  const forma = (min) => { const ab = MIN[min]?.abito ?? 0; return ab === 1 ? 0.3 : ab === 2 ? 0.4 + 0.2 * v() : 0.75 + 0.25 * v(); }; // lamine, prismi, granuli
  const grani = [], volSolido = (1 - C.porosita) * (1 - C.argilla.quota); // l'argilla sta nei rivestimenti
  const estratti = []; const Vtot = BOX[0] * BOX[1] * BOX[2];
  const gaussV = () => Math.sqrt(-2 * Math.log(Math.max(v(), 1e-12))) * Math.cos(2 * Math.PI * v());
  if (typeof C.granelli !== 'function') for (const cl of C.classi) { let vol = 0; const obj = cl.quota * volSolido * Vtot * 3 * fB; // ×3: anche fuori dalla scatola
    for (let t = 0; vol < obj && t < 200000; t++) { const dm = cl.dMin ? cl.dMin * Math.pow(cl.dMax / cl.dMin, v()) : cl.d50 * Math.exp(cl.sigma * gaussV()); const d = Math.max(2e-6, dm) * 1e6 * U, V = (Math.PI / 6) * d ** 3;
      if (V > obj * 2 || d > 2.2 * BOX[0]) continue; estratti.push([d / 2, sceltaMin(cl.minerali)]); vol += V; } }
  estratti.sort((x, y) => y[0] - x[0]);
  // (la griglia dei granelli: chiavi numeriche e un timbro per non contare due volte lo stesso granello: è il cuore del costo)
  const G = 60, griglia = new Map(), chiave = (i, j, k) => ((i + 1024) * 2048 + (j + 1024)) * 2048 + (k + 1024); let timbro = 0;
  const vicini = (p, r) => { const out = []; const n = Math.ceil(r / G) + 1, i0 = Math.floor(p[0] / G), j0 = Math.floor(p[1] / G), k0 = Math.floor(p[2] / G); const t = ++timbro;
    for (let i = i0 - n; i <= i0 + n; i++) for (let j = j0 - n; j <= j0 + n; j++) for (let k = k0 - n; k <= k0 + n; k++) { const l = griglia.get(chiave(i, j, k)); if (l) for (const g of l) if (g._t !== t) { g._t = t; out.push(g); } } return out; };
  const grandi = [];
  const norma = (x) => { const n = Math.hypot(...x) || 1; return x.map((y) => y / n); };
  const registra = (g) => { if (g.r > 300) { grandi.push(g); return; } const lo = g.c.map((x) => Math.floor((x - g.r) / G)), hi = g.c.map((x) => Math.floor((x + g.r) / G));
    for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) { const c = chiave(i, j, k); (griglia.get(c) ?? griglia.set(c, []).get(c)).push(g); } };
  // MICROAGGREGATI: il limo e l'argilla stanno legati in grumi (53–250 µm [R: Six et al. 2004]) con porosità interna φᵢ;
  // fra i grumi e i granelli di sabbia restano i macropori, che a −10 kPa drenano e si riempiono d'aria. Volume dei grumi =
  // volume del limo / (1 − φᵢ). Prima la sabbia, poi i grumi (inserimento casuale senza sovrapporsi), poi il limo dentro.
  const PHI_INTRA = 0.35; // [R: porosità dei microaggregati 0,3–0,4, Horn e Smucker 2005]
  const aggregati = [];
  const piazza = ([r, min], centro) => { for (let t = 0; t < 200; t++) { const c = centro();
      if (dRadice(c) < r) continue; // non dentro la radice (o la parete)
      if (grandi.some((g) => Math.hypot(...c.map((x, i) => x - g.c[i])) < g.r + r) || vicini(c, r).some((g) => Math.hypot(...c.map((x, i) => x - g.c[i])) < g.r + r)) continue;
      const g = { c, r, min, a: forma(min), s: v() };
      grani.push(g); registra(g); return true; } return false; };
  const ovunque = (r) => () => { let p; for (let t = 0; t < 60; t++) { p = [-r * 0.6 + (BOX[0] + 1.2 * r) * v(), -r * 0.6 + (BOX[1] + 1.2 * r) * v(), -BOX[2] - r * 0.6 + (BOX[2] + 1.2 * r) * v()]; if (!RIVA || sopra(p) < -0.2 * r) break; } return p; };
  const RLIMO = C.vita?.aggregati ? 25 * U : Infinity; // i grumi li tiene insieme la vita (ife, radici, mucillagini [R: Six et al. 2004]); senza vita niente grumi
  // I GRANELLI DEL SUOLO (C.granelli, campione.js → suolo.js granelli3D): non un impaccamento a caso, ma quelli del tratto,
  // gli stessi che vede chi guarda da più lontano; prima i grossi in tutto il campione (≥ lato/100), poi, nella finestra, i fini
  const DAL_SUOLO = typeof C.granelli === 'function' && !RIVA && !C.parete;
  // LA RADICE CON L'INDIRIZZO NEL TRATTO: una per striscia di larghezza la distanza media fra le radici, lungo x, alla y che dà
  // il caso della striscia: il campione (largo più di quella distanza) contiene quella della striscia del punto
  if (DAL_SUOLO && conRadice && luogo === 'pianeta' && C.granelli.centro && mb?.radici?.distanzaMedia > 0) { const D = mb.radici.distanzaMedia, yc = C.granelli.centro[1], j = Math.floor(yc / D);
    const yr = (j + I.hashU(I.seme(C.granelli.chiave, `radice ${j}`), 0, 1)) * D, yScena = (yr - (yc - C.lato / 2)) * 1e6 * U; if (yScena > RR && yScena < BOX[1] - RR) RAD = [yScena, RAD[1]]; }
  const AGG_ARGILLA = 1e-5; // m: l'argilla del suolo nei suoi aggregati (suolo.js granelli3D, argilla) [R: domini sotto i 20 µm, Tisdall e Oades 1982]
  const metti3D = (lista, Us) => { const a2s = (c) => [c[0] * 1e6 * Us, c[1] * 1e6 * Us, c[2] * 1e6 * Us]; for (const q of lista) { const min = indiceMin(q.minerale), ab = MIN[min]?.abito ?? 0, o = q.orienta;
    const g = { c: a2s(q.c), r: (q.d / 2) * 1e6 * Us, min, a: ab === 1 ? 0.3 : ab === 2 ? 0.4 + 0.2 * (o[0] + 0.5) : 0.75 + 0.25 * (o[0] + 0.5), s: o[1] + 0.5 };
    if (dRadice(g.c) < 0) continue; grani.push(g); registra(g); } return lista.length; };
  const dGrossi = DAL_SUOLO ? Math.max(2e-6, C.lato / (FINESTRA && FINESTRA < C.lato ? 100 : 150)) : 0;
  const RIF = DAL_SUOLO ? C.granelli : C.riferimento ?? null; // (il riferimento del luogo: il tratto del suolo, o quello del pianeta)
  let ORIGINE = RIF?.centro ? [RIF.centro[0] - C.lato / 2, RIF.centro[1] - C.lato / 2] : null; // l'angolo della scatola nel luogo (m)
  if (DAL_SUOLO) { const n = metti3D(C.granelli({ x0: -C.lato / 2, y0: -C.lato / 2, lato: C.lato, profondita: BOX[2] / U * 1e-6, dMin: dGrossi, argilla: FINESTRA && FINESTRA < C.lato ? null : AGG_ARGILLA }), U);
    res.push(`granelli${C.tipo === 'suolo' && C.padre ? ' del suolo' : ''} (il modello booleano con l'indirizzo nel luogo, suolo.js): ${n} di Ø ≥ ${(dGrossi * 1e6).toFixed(1)} µm`); }
  else for (const e of estratti) if (e[0] > RLIMO || RLIMO === Infinity) piazza(e, ovunque(e[0])); // sabbia (o tutto)
  if (RLIMO < Infinity && !DAL_SUOLO) { const volLimo = estratti.filter(([r]) => r <= RLIMO).reduce((a, [r]) => a + (4 / 3) * Math.PI * r ** 3, 0) / 3; // per la scatola (gli estratti sono ×3)
    let volAgg = 0; const obj = volLimo / (1 - PHI_INTRA);
    for (let t = 0; t < 5000 && volAgg < obj; t++) { const R = 265 * Math.pow(1250 / 265, v()), c = [BOX[0] * v(), BOX[1] * v(), -BOX[2] * v()];
      if (dRadice(c) < R * 0.8 || grani.some((g) => Math.hypot(...c.map((x, i) => x - g.c[i])) < g.r + R * 0.8) || aggregati.some((a) => Math.hypot(...c.map((x, i) => x - a.c[i])) < a.R + R * 0.8)) continue; // si toccano un poco
      aggregati.push({ c, R }); // volume dentro la scatola (stima con la sfera tagliata dai lati, Monte Carlo)
      let n = 0; for (let k = 0; k < 200; k++) { const d = norma([v() - 0.5, v() - 0.5, v() - 0.5]), q = c.map((x, i) => x + d[i] * R * Math.cbrt(v())); if (q[0] >= 0 && q[0] <= BOX[0] && q[1] >= 0 && q[1] <= BOX[1] && q[2] <= 0 && q[2] >= -BOX[2]) n++; }
      volAgg += (n / 200) * (4 / 3) * Math.PI * R ** 3; } }
  const pesiAgg = aggregati.map((a) => a.R ** 3), sommaAgg = pesiAgg.reduce((a, b) => a + b, 0);
  const dentroAggregato = (r) => () => { let u = v() * sommaAgg, k = 0; while (k < aggregati.length - 1 && u > pesiAgg[k]) { u -= pesiAgg[k]; k++; } const a = aggregati[k], d = norma([v() - 0.5, v() - 0.5, v() - 0.5]);
    return a.c.map((x, i) => x + d[i] * Math.max(0, a.R - r) * Math.cbrt(v())); };
  for (const e of estratti) if (e[0] <= RLIMO && aggregati.length) piazza(e, dentroAggregato(e[0]));
  if (aggregati.length) res.push(`microaggregati ${aggregati.length} (Ø ${aggregati.map((a) => (2 * a.R / U).toFixed(0)).join(', ')} µm)`);
  // LA FINESTRA: un punto della superficie dei granelli, nei pori, vicino al taglio; tutto si ingrandisce di f = lato/finestra
  // attorno a quel punto (il taglio resta z = 0). Sono gli stessi granelli: la finestra è condizionata dal campione grande.
  // l'argilla per volume di granelli: dal modello booleano del suolo, la parte del vuoto dei grossi che l'argilla occupa (φ^(1−y) − φ)/(1 − φ^(1−y)); se no y/(1 − y)
  const argPerGrani = DAL_SUOLO ? 0.02 : C.argilla.perGrani ?? C.argilla.quota / (1 - C.argilla.quota); // (dal suolo l'argilla sta negli aggregati; resta un velo [L: 2% del volume dei granelli])
  let tArgF = null; if (FINESTRA && FINESTRA < C.lato) { const f = C.lato / FINESTRA, zMax = (BOX[2] / f) * 0.8; let p0 = null;
    for (let t = 0; t < 20000 && !p0; t++) { const p = [BOX[0] * (0.2 + 0.6 * v()), BOX[1] * (0.2 + 0.6 * v()), -zMax * (0.2 + 0.6 * v())], d = Math.min(...[...grandi, ...vicini(p, 60)].map((g) => Math.hypot(...p.map((x, i) => x - g.c[i])) - g.r), 1e9), dr = dRadice(p);
      if (conRadice ? d > 0 && dr > 0 && dr < 60 / f : d > 0 && d < 60 / f) p0 = p; } // con la radice la finestra è sul rizoplano, dove la vita è più fitta
    // (se nel taglio non c'è un poro accanto a una superficie, la si cerca più a fondo e più lontano; poi basta un poro)
    for (let t = 0; t < 20000 && !p0; t++) { const p = [BOX[0] * (0.1 + 0.8 * v()), BOX[1] * (0.1 + 0.8 * v()), -(BOX[2] / f) * (0.1 + 0.8 * v())], d = Math.min(...[...grandi, ...vicini(p, 60)].map((g) => Math.hypot(...p.map((x, i) => x - g.c[i])) - g.r), 1e9);
      if (d > 0 && (t > 10000 || d < 600 / f)) p0 = p; }
    if (!p0) throw new Error('nessuna superficie per la finestra');
    { const A = grani.reduce((s2, g) => s2 + 4 * Math.PI * g.r ** 2, 0), V = grani.reduce((s2, g) => s2 + (4 / 3) * Math.PI * g.r ** 3, 0); tArgF = DAL_SUOLO || !(A > 0) ? null : Math.min(0.3 * V / A * 3, (argPerGrani * V) / A) * f; } // (dal suolo: dopo, su tutti i granelli della finestra) // il rivestimento del campione grande
    const nuovi = grani.map((g) => ({ ...g, c: [(g.c[0] - p0[0]) * f + BOX[0] / 2, (g.c[1] - p0[1]) * f + BOX[1] / 2, g.c[2] * f], r: g.r * f })).filter((g) => g.c[0] + g.r > -50 && g.c[0] - g.r < BOX[0] + 50 && g.c[1] + g.r > -50 && g.c[1] - g.r < BOX[1] + 50 && g.c[2] - g.r < 50 && g.c[2] + g.r > -BOX[2] - 50);
    grani.length = 0; grandi.length = 0; griglia.clear(); for (const g of nuovi) { grani.push(g); registra(g); }
    if (DAL_SUOLO) { const lf = C.lato / f, cx = p0[0] / U * 1e-6 - C.lato / 2, cy = p0[1] / U * 1e-6 - C.lato / 2, Uf = U * f; // i fini, nella finestra (in m dal punto)
      if (ORIGINE) ORIGINE = [C.granelli.centro[0] + cx - lf / 2, C.granelli.centro[1] + cy - lf / 2];
      const n = metti3D(C.granelli({ x0: cx - lf / 2, y0: cy - lf / 2, lato: lf, profondita: BOX[2] / Uf * 1e-6, dMin: Math.max(2e-6, lf / 150), dMax: dGrossi, argilla: AGG_ARGILLA }), Uf);
      res.push(`nella finestra i granelli fini del suolo: ${n} di Ø ${(Math.max(2e-6, lf / 150) * 1e6).toFixed(1)}–${(dGrossi * 1e6).toFixed(1)} µm`); }
    if (conRadice) { RAD = [(RAD[0] - p0[1]) * f + BOX[1] / 2, RAD[1] * f]; RR *= f; }
    U *= f; Vcm3 = (BOX[0] * BOX[1] * BOX[2]) / U ** 3 * 1e-12; grammi = Vcm3 * C.densita;
    res.push(`finestra di ${(FINESTRA * 1e6).toFixed(0)} µm a ${(p0[0] / U * f).toFixed(0)}, ${(p0[1] / U * f).toFixed(0)}, ${(-p0[2] / U * f).toFixed(0)} µm nel campione di ${(C.lato * 1e6).toFixed(0)} µm (×${f.toFixed(0)}): ${grani.length} granelli`); }
  // LA SUPERFICIE DEL SUOLO DENTRO LA SCATOLA: nel modello booleano i centri stanno sotto z = 0 e i granelli ne sporgono; la
  // scatola, tagliata a z = 0, mostrerebbe la sezione piatta. Si abbassa tutto di un quinto della scatola [L]: sopra c'è
  // l'aria (niente acqua, niente frammenti), e chi arriva dal mondo vede la superficie in rilievo come dall'alto
  if (DAL_SUOLO) { SOPRA = BOX[2] * 0.2; const tutti = grani.slice(); grani.length = 0; grandi.length = 0; griglia.clear();
    for (const g of tutti) { g.c = [g.c[0], g.c[1], g.c[2] - SOPRA]; if (g.c[2] - g.r < 0) { grani.push(g); registra(g); } }
    if (conRadice) RAD = [RAD[0], RAD[1] - SOPRA]; res.push(`la superficie a ${(SOPRA / U).toFixed(0)} µm sotto il bordo della scatola, l'aria sopra`); }
  // solido dentro la scatola (Monte Carlo) e acqua: il menisco riempie i pori più stretti del raggio capillare 2σ/|ψ|
  const statoAcqua = C.acqua.stato, rCap = statoAcqua === 'nessuna' ? 0 : C.acqua.rCap === Infinity ? 1e9 : (C.acqua.rCap ?? 0) * 1e6 * U; // unità; il raggio che lascia pieni θ dei pori
  const dGrano = (p, g) => Math.hypot(p[0] - g.c[0], p[1] - g.c[1], p[2] - g.c[2]) - g.r;
  const smin = (a, b, k) => { const hh = Math.max(Math.min(0.5 + (0.5 * (b - a)) / k, 1), 0); return b * (1 - hh) + a * hh - k * hh * (1 - hh); };
  const KM = Math.min(rCap * 0.5, 200); // ampiezza del raccordo dell'acqua: i menischi si toccano dove la fessura è più stretta del raggio capillare [L: forma]
  const campo = (p) => { let s = dRadice(p), w = s; for (const g of grandi) { const d = dGrano(p, g); if (d < s) s = d; w = smin(w, d, KM); } for (const g of vicini(p, 60)) { const d = dGrano(p, g); if (d < s) s = d; w = smin(w, d, KM); } return [s, w]; };
  // l'acqua è dove l'aria non entra: a potenziale ψ drenano i pori in cui sta una sfera d'aria di raggio rCap (Young–Laplace),
  // cioè l'apertura morfologica dello spazio dei pori (centri con distanza dal solido ≥ rCap, dilatati di rCap). Griglia di 1 µm.
  const GW = Math.max(U, Math.round(BOX[0] / (!RADA ? 300 : C.classi?.length ? 150 : 60))), NW = BOX.map((x) => Math.round(x / GW)), NWt = NW[0] * NW[1] * NW[2], dS = new Float32Array(NWt);
  const iw = (i, j, k) => i + NW[0] * (j + NW[1] * k);
  for (let k = 0; k < NW[2]; k++) for (let j = 0; j < NW[1]; j++) for (let i = 0; i < NW[0]; i++) dS[iw(i, j, k)] = campo([(i + 0.5) * GW, (j + 0.5) * GW, -(k + 0.5) * GW])[0];
  // trasformata della distanza esatta (Felzenszwalb e Huttenlocher 2012) dai centri d'aria, in celle²
  const INF = 1e12, D2 = new Float64Array(NWt); for (let n = 0; n < NWt; n++) D2[n] = rCap > 0 && dS[n] >= rCap ? 0 : INF;
  const passa1 = (f, n) => { const d = new Float64Array(n), vv = new Int32Array(n), z = new Float64Array(n + 1); let k = 0; vv[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < n; q++) { let s; while (true) { const p = vv[k]; s = ((f[q] + q * q) - (f[p] + p * p)) / (2 * q - 2 * p); if (s <= z[k]) { k--; if (k < 0) { k = 0; break; } } else break; }
      if (k === 0 && ((f[q] + q * q) - (f[vv[0]] + vv[0] * vv[0])) / (2 * q - 2 * vv[0]) <= z[0]) { vv[0] = q; z[0] = -INF; z[1] = INF; continue; } k++; vv[k] = q; z[k] = s; z[k + 1] = INF; }
    k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - vv[k]) ** 2 + f[vv[k]]; } return d; };
  for (const ax of [0, 1, 2]) { const n = NW[ax], f = new Float64Array(n); const [a1, a2] = [0, 1, 2].filter((x) => x !== ax);
    for (let u2 = 0; u2 < NW[a2]; u2++) for (let u1 = 0; u1 < NW[a1]; u1++) { const id = (t) => { const c = [0, 0, 0]; c[ax] = t; c[a1] = u1; c[a2] = u2; return iw(c[0], c[1], c[2]); };
      for (let t = 0; t < n; t++) f[t] = D2[id(t)]; const d = passa1(f, n); for (let t = 0; t < n; t++) D2[id(t)] = d[t]; } }
  const acqua = new Float32Array(NWt); let nS = 0, nW = 0; const rc2 = rCap > 0 ? (rCap / GW) ** 2 : -1;
  for (let n = 0; n < NWt; n++) { if (dS[n] < 0) { nS++; continue; } if (rCap >= 1e9 || (rc2 >= 0 && D2[n] > rc2)) { acqua[n] = 1; nW++; } } // saturo: ogni poro è pieno
  if (SOPRA > 0) for (let k = 0; k < NW[2]; k++) for (let j = 0; j < NW[1]; j++) for (let i = 0; i < NW[0]; i++) { const n = iw(i, j, k); if (acqua[n] && -(k + 0.5) * GW > -SOPRA) { acqua[n] = 0; nW--; } } // sopra la superficie: aria
  if (RIVA) for (let k = 0; k < NW[2]; k++) for (let j = 0; j < NW[1]; j++) for (let i = 0; i < NW[0]; i++) { const n = iw(i, j, k), p = [(i + 0.5) * GW, (j + 0.5) * GW, -(k + 0.5) * GW]; // sopra il mare e sopra il fondo: aria
    if (acqua[n] && p[2] > RIVA.ys && p[2] > RIVA.yb(p[0])) { acqua[n] = 0; nW--; } }
  const fS = nS / NWt, fW = nW / NWt;
  res.push(`granelli ${grani.length} (solido ${(fS * 100).toFixed(0)}%, porosità del luogo ${(C.porosita * 100).toFixed(0)}%), ${statoAcqua === 'ghiaccio' ? 'ghiaccio' : 'acqua'} ${(fW * 100).toFixed(0)}% del volume (luogo ${(C.porosita * C.acqua.theta * 100).toFixed(0)}%; raggio capillare ${rCap >= 1e9 ? '∞' : (rCap / U).toFixed(1)} µm)`);
  // spessore del rivestimento d'argilla: volume d'argilla / superficie dei granelli
  const areaGrani = grani.reduce((s, g) => s + 4 * Math.PI * g.r ** 2, 0), volGrani = grani.reduce((s, g) => s + (4 / 3) * Math.PI * g.r ** 3, 0);
  const tArg = !grani.length ? 0 : tArgF ?? Math.min(0.3 * volGrani / areaGrani * 3, (argPerGrani * volGrani) / areaGrani, DAL_SUOLO ? U : Infinity); // al più 0,3 del raggio medio (dal suolo un velo di 1 µm al più [L]: l'argilla è negli aggregati)
  if (grani.length) res.push(`rivestimento di ${C.argilla.nome} ${(tArg / U).toFixed(2)} µm`);

  // ---------------------------------------------------------------- frammenti di sostanza organica (punti caldi)
  // taglie da 3 a 150 µm (semilato), stesso volume per ogni ottava di taglia: i pezzi piccoli sono i più numerosi (n ∝ s⁻³)
  // [R: la sostanza organica particolata va da 53 µm in su, la frazione fine fin sotto i µm; Christensen 2001]
  const PC = C.puntiCaldi ?? L.puntiCaldi; // i punti caldi: la lettiera del suolo, il detrito del sedimento
  const pom = []; if (mb && (L.frazioneRadici > 0 || C.puntiCaldi)) { const ottave = []; for (let sz = 30; sz <= 1500; sz *= 2) ottave.push(sz);
    for (const [k, sz0] of ottave.entries()) { const n = poisson((PC.volume * Vtot * fB) / ottave.length / (sz0 * 1.5) ** 3 / (0.8 * 0.3 * 8), ind, `vita/suolo/frammenti ${k}`);
      for (let i = 0, t = 0; i < n && t < 20 * n + 100; t++) { const sz = sz0 * (1 + v()), c = [BOX[0] * v(), BOX[1] * v(), -BOX[2] * v()], dim = [sz, sz * (0.6 + 0.4 * v()), sz * (0.2 + 0.2 * v())];
        if (campo(c)[0] < -dim[2] * 0.5 || sopra(c) > 0) continue; pom.push({ c, dim, s: v() }); i++; } } }
  if (mb && (L.frazioneRadici > 0 || C.puntiCaldi)) res.push(`frammenti organici ${pom.length}`);
  for (const f of pom) f.m = Math.min(...f.dim);
  const dPom = (p) => { let d = 1e9; for (let i = 0; i < pom.length; i++) { const f = pom[i], c = f.c, e = Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) - f.m; if (e < d) d = e; } return d; };
  // GLI OGGETTI del luogo (C.oggetti): diatomee, frustuli, picoalghe, lieviti, amido, grasso, cellule sfaldate, gel, bolle, pellet.
  // Quanti: Poisson di (per grammo × grammi), o fino alla quota di volume; dove: nell'acqua (lontano dai solidi) o adagiati su
  // una superficie (l'asse corto lungo la normale). Forma: un ellissoide (o una scatola di Petri per le centriche) con i
  // semiassi della specie, ruotato come nel visore: rot(h) con h = (s, fract(7,3·s), fract(13,1·s)).
  const SEMI = { 1: [[1, 0.28, 0.18], [0.35, 1, 1]], 2: [[1, 1, 1]], 3: [[1, 0.45, 0.45]], 4: [[1, 0.85, 0.7]], 5: [[1, 1, 1]], 6: [[1, 0.75, 0.35]], 9: [[1, 0.8, 0.05]], 10: [[1, 1, 1]], 11: [[1, 1, 1]], 12: [[1, 0.28, 0.18], [0.35, 1, 1]], 13: [[1, 0.85, 0.85]], 14: [[1, 0.7, 0.5]], 15: [[1, 0.6, 0.15]] };
  const fr = (x) => x - Math.floor(x), ruota = (sd) => { const h = [sd, fr(sd * 7.3), fr(sd * 13.1)].map((x) => x - 0.5 + 1e-3), a = norma(h), t = Math.abs(a[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    const b = norma([a[1] * t[2] - a[2] * t[1], a[2] * t[0] - a[0] * t[2], a[0] * t[1] - a[1] * t[0]]); return [a, b, [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]]; };
  const oggetti = [], GO = 200, grigliaO = new Map();
  const dOgg1 = (p, o) => { const c = o.c, R = o.R, u0 = p[0] - c[0], u1 = p[1] - c[1], u2 = p[2] - c[2];
    const l0 = R[0][0] * u0 + R[0][1] * u1 + R[0][2] * u2, l1 = R[1][0] * u0 + R[1][1] * u1 + R[1][2] * u2, l2 = R[2][0] * u0 + R[2][1] * u1 + R[2][2] * u2;
    const r0 = o.semi[0] * o.r, r1 = o.semi[1] * o.r, r2 = o.semi[2] * o.r;
    const k0 = Math.hypot(l0 / r0, l1 / r1, l2 / r2), k1 = Math.hypot(l0 / r0 ** 2, l1 / r1 ** 2, l2 / r2 ** 2); return (k0 * (k0 - 1)) / Math.max(k1, 1e-6); };
  const chiaveO = (i, j, k) => ((i + 1024) * 2048 + (j + 1024)) * 2048 + (k + 1024);
  const dOgg = (p) => { let d = 1e9; const i0 = Math.floor(p[0] / GO), j0 = Math.floor(p[1] / GO), k0 = Math.floor(p[2] / GO); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const q = grigliaO.get(chiaveO(i0 + i, j0 + j, k0 + k)); if (q) for (let n = 0; n < q.length; n++) d = Math.min(d, dOgg1(p, q[n])); } return d; };
  const solido = (p) => Math.min(campo(p)[0], dPom(p), dOgg(p));
  const grad = (f, p) => { const e = 1; return [0, 1, 2].map((i) => { const a = [...p], b = [...p]; a[i] += e; b[i] -= e; return (f(a) - f(b)) / 2; }); };

  // ---------------------------------------------------------------- batteri: conteggi delle gilde, microcolonie in acqua sulle superfici
  // cellule nel campione = (cellule per grammo sul rizoplano) × grammi; per gilda in proporzione; microcolonie di taglia
  // geometrica con media 6 [R: Grundmann 2004; Raynaud e Nunan 2014: soprattutto cellule isolate e colonie < 10];
  // gli aerobi dove l'acqua è sottile (vicino all'aria), gli anaerobi nelle sacche d'acqua più profonde e nei frammenti.
  const fattoreRiz = mb?.rizosfera?.rapporto ?? 1, cellule = [], chiaveTratto = RIF?.chiave ?? ind;
  const HC = 10, posti = new Map(), kc = (p) => p.map((x) => Math.floor(x / HC)).join(',');
  const segna = (c) => { const k = kc(c); (posti.get(k) ?? posti.set(k, []).get(k)).push(c); };
  const occupato = (c, di) => { const b = c.map((x) => Math.floor(x / HC)); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++)
    for (const o of posti.get(`${b[0] + i},${b[1] + j},${b[2] + k}`) ?? []) if (Math.hypot(o[0] - c[0], o[1] - c[1], o[2] - c[2]) < di) return true; return false; };
  const acquaDi = (p) => { const x = p[0] / GW - 0.5, y = p[1] / GW - 0.5, z = -p[2] / GW - 0.5, i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let s = 0;
    for (let a = 0; a < 2; a++) for (let b2 = 0; b2 < 2; b2++) for (let c = 0; c < 2; c++) { const ii = Math.min(Math.max(i + a, 0), NW[0] - 1), jj = Math.min(Math.max(j + b2, 0), NW[1] - 1), kk = Math.min(Math.max(k + c, 0), NW[2] - 1);
      s += acqua[iw(ii, jj, kk)] * (a ? x - i : 1 - x + i) * (b2 ? y - j : 1 - y + j) * (c ? z - k : 1 - z + k); } return (0.5 - s) * 2 * GW; }; // < 0 in acqua, in unità
  const distAria = (p) => RIVA ? (RIVA.yb(p[0]) - p[2]) / 4 : distAria0(p);
  const distAria0 = (p) => { const i = Math.min(NW[0] - 1, Math.max(0, Math.floor(p[0] / GW))), j = Math.min(NW[1] - 1, Math.max(0, Math.floor(p[1] / GW))), k = Math.min(NW[2] - 1, Math.max(0, Math.floor(-p[2] / GW))); return Math.sqrt(D2[iw(i, j, k)]) - rCap / GW; };
  const contiOggetti = [];
  for (const [io, og] of (C.oggetti ?? []).entries()) { const semi = SEMI[og.k][og.forma ?? 0], dMin = og.d[0] * 1e6 * U, dMax = og.d[1] * 1e6 * U;
    const taglia = () => dMin * Math.pow(dMax / dMin, v()) / 2, volEll = (r) => (4 / 3) * Math.PI * r ** 3 * semi[0] * semi[1] * semi[2];
    const gz = og.zona === 'colonna' ? grammiMare : og.zona === 'letto' ? grammiLetto : grammi;
    let n = og.perGrammo != null ? poisson(og.perGrammo * gz, ind, `vita/luogo/oggetti ${io}`) : Infinity, volObj = og.volume != null ? og.volume * Vtot : Infinity, vol = 0, fatti = 0;
    for (let t = 0; fatti < n && vol < volObj && t < 4000; t++) { const r = taglia(), spess = r * Math.min(...semi); let c = [BOX[0] * v(), BOX[1] * v(), -BOX[2] * v()], sd = v();
      if (og.dove === 'superficie') { for (let k = 0; k < 30; k++) { const s0 = solido(c); if (Math.abs(s0) < 2) break; const g = norma(grad(solido, c)); c = c.map((x, i) => x - g[i] * s0); }
        const nn = norma(grad(solido, c)); c = c.map((x, i) => x + nn[i] * (spess + 1)); // adagiato: l'asse più corto lungo la normale
        const asse = semi.indexOf(Math.min(...semi)); for (let q = 0; q < 300; q++) { const R = ruota(sd); if (Math.abs(R[asse].reduce((a, x, i) => a + x * nn[i], 0)) > 0.9) break; sd = v(); } }
      if (c[2] > -spess || c[2] < -BOX[2] - r || solido(c) < spess || (acquaDi(c) > 0 && (og.dove === 'acqua' || statoAcqua !== 'nessuna')) || nelMuco(c)) continue; // (dove non c'è acqua, sulle superfici asciutte: la polvere sulla neve)
      if (og.zona === 'letto' && sopra(c) > spess) continue; if (og.zona === 'colonna' && (sopra(c) < spess || c[2] > RIVA.ys - r)) continue;
      const o = { c, r, k: og.k, forma: og.forma ?? 0, sd, semi, R: ruota(sd), solido: og.k !== 10 && og.k !== 5 };
      if (oggetti.some((q) => Math.hypot(...q.c.map((x, i) => x - c[i])) < (q.r + r) * 0.7)) continue;
      oggetti.push(o); fatti++; vol += volEll(r); if (o.solido) { const lo = c.map((x) => Math.floor((x - r) / GO)), hi = c.map((x) => Math.floor((x + r) / GO));
        for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) { const kk = chiaveO(i, j, k); (grigliaO.get(kk) ?? grigliaO.set(kk, []).get(kk)).push(o); } } }
    contiOggetti.push({ ...og, n: fatti, attesi: og.perGrammo != null ? og.perGrammo * gz : null }); }
  if (contiOggetti.length) res.push(`oggetti: ${contiOggetti.map((o) => `${o.nome} ${o.n}${o.attesi != null ? ` (attesi ${o.attesi < 10 ? o.attesi.toFixed(2) : o.attesi.toFixed(0)})` : ''}`).join(', ')}`);
  // le cellule libere (C.vita.liberi: nel liquido del colon, nell'acqua del mare) stanno sospese, lontane dalle superfici
  let libera = false, LIBERI = C.vita?.liberi ?? 0, ZONA = null; // ZONA: 'letto' o 'colonna' nella riva
  const sullaSuperficie = (anaerobio) => { let best = null, bv = -1e9; libera = false;
    if (LIBERI > 0 && v() < LIBERI) { for (let t = 0; t < 50; t++) { const p = [BOX[0] * v(), BOX[1] * v(), -8 - (BOX[2] - 16) * v()]; if (solido(p) > 8 && acquaDi(p) < -4 && !nelMuco(p) && (ZONA !== 'letto' || sopra(p) < -4) && (ZONA !== 'colonna' || sopra(p) > 8)) { libera = true; return p; } } return null; }
    for (let t = 0; t < (anaerobio ? 60 : 3); t++) { let p = [BOX[0] * v(), BOX[1] * v(), -BOX[2] * v()], s;
      if (pom.length && v() < PC.respirazione) { const f = pom[Math.floor(v() * pom.length)]; p = f.c.map((x, i) => x + (v() - 0.5) * f.dim[i] * 2.4); }
      for (let k = 0; k < 30; k++) { s = solido(p); if (Math.abs(s) < 2) break; const n = norma(grad(solido, p)); p = p.map((x, i) => x - n[i] * s); }
      if (Math.abs(s) > 4 || p[2] > -8 || p[2] < -BOX[2] || nelMuco(p) || (ZONA === 'letto' && sopra(p) > 4)) continue; const w = acquaDi(p.map((x, i) => x + norma(grad(solido, p))[i] * 8)); if (w > -2) continue; // deve stare in acqua
      const val = anaerobio ? distAria(p) : -distAria(p); if (val > bv) { bv = val; best = p; } } return best; };
  // le specie: ogni colonia è un clone di una specie, scelta per abbondanza; ogni cellula dorme o cresce (specie.js)
  const tutteSpecie = [], specieNelCampione = new Map();
  const attesiTot = mb ? mb.gilde.reduce((a, g) => a + g.perGrammo, 0) * fattoreRiz * (RIVA ? grammiLetto : grammi) + (mb.fototrofi ? mb.fototrofi.perGrammoStrato * grammi * Math.min(1, mb.fototrofi.spessore * 1e6 * U / BOX[2]) : 0) : 0;
  const disegnaCellule = attesiTot < 300000; // oltre, le cellule non si disegnano a questa scala: si guardano in una finestra più piccola (--lato)
  if (mb && !disegnaCellule) res.push(`cellule attese ${attesiTot.toExponential(1)}: troppe per questa scala, si vedono con --lato=2e-4`);
  const popola = (mb, grammi, ind, coda) => { for (const [gi, g] of GILDE.entries()) { const gm = mb.gilde[gi], n = poisson(gm.perGrammo * fattoreRiz * grammi, ind, `vita/suolo/gilda ${gi}${coda}`);
    const pool = specieDellaGilda(ind, gm.chiave, gm.perGrammo, 4000, mb.specieLuogo ?? null), base = tutteSpecie.length; for (const sp of pool.specie) tutteSpecie.push({ ...sp, gilda: gi });
    if (!coda) g.specieNelGrammo = pool.S; const cum = []; { let a = 0; for (const sp of pool.specie) { a += sp.peso; cum.push(a); } }
    const pesca = (u) => { let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < u) lo = m + 1; else hi = m; } return lo; };
    const anaer = g.ambito === 'anossico', attivi = mb.dormienza.attivi; let fatte = 0;
    // LE COLONIE CON L'INDIRIZZO NEL TRATTO (il suolo: ORIGINE): un reticolo di celle di LC nel tratto, ognuna col suo numero di
    // colonie (Poisson, media perGrammo·ρ·V/6: 6 cellule per colonia, la media della geometrica sotto) e ogni colonia col suo
    // caso: il punto di partenza è nella sua cella, poi la superficie bagnata più vicina; se lì non c'è, la colonia non c'è.
    // Due finestre sovrapposte hanno le stesse colonie dove hanno gli stessi granelli
    const eventi = []; let attese = 0;
    if (ORIGINE && !RIVA) { const LC = 20 * U, Lm = 20e-6, ox = ORIGINE[0] / Lm, oy = ORIGINE[1] / Lm, oz = SOPRA / LC, m = gm.perGrammo * fattoreRiz * C.densita * (Lm * 100) ** 3 * (Math.min(1, LIBERI) + (1 - Math.min(1, LIBERI)) / 6); // (le libere sono sole)
      attese = m * BOX[0] * BOX[1] * (BOX[2] - SOPRA) / LC ** 3; const i0 = Math.floor(ox), i1 = Math.floor(ox + BOX[0] / LC), j0 = Math.floor(oy), j1 = Math.floor(oy + BOX[1] / LC), k0 = Math.floor(-(BOX[2] / LC) + oz), k1 = Math.floor(oz);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) { const sc = I.seme(chiaveTratto, `colonie ${gi}/${i},${j},${k}`); let nc = 0; const r0 = () => I.hashU(sc, nc++, 1);
        const quante = poisson(m, `${chiaveTratto}/colonie ${gi}/${i},${j},${k}`, 'n');
        for (let q = 0; q < quante; q++) { const sq = I.hashU(sc, q, 2) * 4294967296 >>> 0; eventi.push({ sq, lo: [(i - ox) * LC, (j - oy) * LC, (k - oz) * LC] }); } } }
    const daEventi = eventi.length > 0 || (ORIGINE && !RIVA); let ie = 0, colonieFatte = 0; const nMax = daEventi ? Infinity : n;
    let falliti = 0; while (fatte < nMax && falliti < 20000) { let p0;
      if (daEventi) { if (ie >= eventi.length) break; const e = eventi[ie++]; let nq = 0; vQui = () => I.hashU(e.sq, nq++, 3); const LC = 20 * U;
        p0 = null; let bv = -1e9; libera = false;
        if (LIBERI > 0 && v() < LIBERI) { for (let t = 0; t < 10 && !p0; t++) { const p = e.lo.map((x) => x + LC * v()); if (p[0] > 0 && p[0] < BOX[0] && p[1] > 0 && p[1] < BOX[1] && p[2] < -8 && p[2] > -BOX[2] + 8 && solido(p) > 8 && acquaDi(p) < -4 && !nelMuco(p)) { p0 = p; libera = true; } } if (!p0) { vQui = null; continue; } }
        else for (let t = 0; t < (anaer ? 12 : 3); t++) { let p = e.lo.map((x) => x + LC * v()), s0; for (let k = 0; k < 30; k++) { s0 = solido(p); if (Math.abs(s0) < 2) break; const nn = norma(grad(solido, p)); p = p.map((x, i2) => x - nn[i2] * s0); }
          if (Math.abs(s0) > 4 || p[0] < 0 || p[0] > BOX[0] || p[1] < 0 || p[1] > BOX[1] || p[2] > -8 || p[2] < -BOX[2] || acquaDi(p.map((x, i2) => x + norma(grad(solido, p))[i2] * 8)) > -2) continue;
          const val = anaer ? distAria(p) : -distAria(p); if (val > bv) { bv = val; p0 = p; } }
        if (!p0) { vQui = null; continue; } }
      else p0 = sullaSuperficie(anaer);
      if (!p0) { falliti++; continue; } let q = p0, nCol = 1; const sospesa = libera; if (!sospesa) while (v() > 1 / 6) nCol++; // geometrica, media 6; le sospese sono sole (o in catena, sotto)
      const js = pesca(v() * cum[cum.length - 1]), sp = pool.specie[js], gid = base + js, catena = sp.forma === 'filamento';
      let ultimo = null; // la colonia cresce di fianco all'ultima cellula (in fila se la specie fa filamenti); se il posto è preso prova un altro lato
      for (let c = 0, prove = 0; c < nCol && fatte < n && prove < 8; ) { const ce = cellulaDi(sp, attivi, v(), v(), v()), lu = ce.L * U, di = ce.d * U;
        const nn = norma(grad(solido, q)), a = catena && ultimo && v() < 0.85 ? ultimo.t : norma([v() - 0.5, v() - 0.5, v() - 0.5]); const t = norma(a.map((x, i) => x - nn[i] * a.reduce((s, y, j) => s + y * nn[j], 0)));
        const cen = q.map((x, i) => x + nn[i] * (di / 2 + 0.5)), half = Math.max(lu - di, 0) / 2;
        const libero = !occupato(cen, Math.min(di, 6)) && acquaDi(cen) < 0; // non si compenetrano e stanno in acqua
        if (libero) { const fo = CODICE_FORMA[ce.forma]; cellule.push({ a: cen.map((x, i) => x - t[i] * half), b: cen.map((x, i) => x + t[i] * half), r: di / 2, g: gi, sp: gid, fo, dorm: ce.dormiente ? 1 : 0 });
          segna(cen); fatte++; c++; prove = 0; ultimo = { q, t, nn, lu, di }; specieNelCampione.set(gid, (specieNelCampione.get(gid) ?? 0) + 1); }
        else { prove++; if (!ultimo) break; }
        const o = ultimo, side = norma([o.t[1] * o.nn[2] - o.t[2] * o.nn[1], o.t[2] * o.nn[0] - o.t[0] * o.nn[2], o.t[0] * o.nn[1] - o.t[1] * o.nn[0]]);
        let q2 = catena && prove === 0 ? o.q.map((x, i) => x + o.t[i] * (o.lu + 1)) // la catena prosegue in fila (e ogni tanto ramifica, sopra)
          : o.q.map((x, i) => x + side[i] * (o.di + 1) * (v() < 0.5 ? 1 : -1) + o.t[i] * (v() - 0.5) * 2 * o.lu);
        for (let k = 0; k < 20; k++) { const s = solido(q2); if (Math.abs(s) < 1) break; const n2 = norma(grad(solido, q2)); q2 = q2.map((x, i) => x - n2[i] * s); } q = q2; }
      vQui = null; if (!ultimo) falliti++; else colonieFatte++; }
    if (daEventi) { g.colonie = colonieFatte; g.coloniaAttese = attese; }
    g.nelCampione = (g.nelCampione ?? 0) + fatte; if (coda) g.nelMare = (g.nelMare ?? 0) + fatte; } };
  if (mb && disegnaCellule) { GILDE.forEach((g) => { g.nelCampione = 0; g.colonie = undefined; g.coloniaAttese = undefined; });
    if (RIVA) { ZONA = 'letto'; popola(mb, grammiLetto, ind, ''); const MM = RV.acqua.vita.mb; ZONA = 'colonna'; LIBERI = 1; popola(MM, grammiMare, `${ind}/acqua`, ' mare'); ZONA = null; LIBERI = C.vita.liberi;
      res.push(`nell'acqua sopra il fondo ${GILDE.reduce((a, g) => a + (g.nelMare ?? 0), 0)} cellule libere (attese ${(MM.gilde.reduce((a, g) => a + g.perGrammo, 0) * grammiMare).toFixed(1)} in ${(grammiMare * 1e3).toFixed(4)} µL)`); }
    else popola(mb, grammi, ind, ''); }
  // la crosta fototrofa (suoli senza piante): alla superficie (z = 0 è il suolo), fino allo spessore del tappeto, sulle superfici in luce
  const FOTO = mb?.fototrofi; if (FOTO && disegnaCellule) { const chiave = FOTO.tipo === 'ossigenico' ? 'fototrofi_ossigenici' : 'fototrofi_anossigenici', zf = FOTO.spessore * 1e6 * U;
    const n = poisson(FOTO.perGrammoStrato * grammi * Math.min(1, zf / BOX[2]), ind, 'vita/suolo/fototrofi'), pool = specieDellaGilda(ind, chiave, FOTO.perGrammoStrato), base = tutteSpecie.length;
    for (const sp of pool.specie) tutteSpecie.push({ ...sp, gilda: 9 }); const cum = []; { let a = 0; for (const sp of pool.specie) { a += sp.peso; cum.push(a); } }
    let fatte = 0, falliti = 0; while (fatte < n && falliti < 20000) { const p0 = [BOX[0] * v(), BOX[1] * v(), -Math.min(BOX[2], zf) * v()]; if (acquaDi(p0) > -2 || solido(p0) < 2) { falliti++; continue; } let q = p0, nCol = 1; while (v() > 1 / 12) nCol++; // nel tappeto le cellule stanno nella matrice, in tutto il volume bagnato
      const u = v() * cum[cum.length - 1]; let js = cum.findIndex((c) => c >= u); if (js < 0) js = 0; const sp = pool.specie[js], gid = base + js, catena = sp.forma === 'filamento'; let ultimo = null;
      for (let c = 0, prove = 0; c < nCol && fatte < n && prove < 8; ) { const ce = cellulaDi(sp, mb.dormienza.attivi * 3, v(), v(), v()), lu = ce.L * U, di = ce.d * U; // in luce i fototrofi sono più attivi [L]
        const nn = norma([v() - 0.5, v() - 0.5, v() - 0.5]), t = catena && ultimo && v() < 0.9 ? ultimo.t : norma([v() - 0.5, v() - 0.5, v() - 0.5]);
        const cen = q, half = Math.max(lu - di, 0) / 2;
        if (!occupato(cen, Math.min(di, 6)) && acquaDi(cen) < 0 && solido(cen) > di / 2 && cen[2] < -di) { cellule.push({ a: cen.map((x, i) => x - t[i] * half), b: cen.map((x, i) => x + t[i] * half), r: di / 2, g: 9, sp: gid, fo: CODICE_FORMA[ce.forma], dorm: ce.dormiente ? 1 : 0 }); segna(cen); fatte++; c++; prove = 0; ultimo = { q, t, nn, lu, di }; specieNelCampione.set(gid, (specieNelCampione.get(gid) ?? 0) + 1); }
        else { prove++; if (!ultimo) break; }
        const o = ultimo, side = norma([o.t[1] * o.nn[2] - o.t[2] * o.nn[1], o.t[2] * o.nn[0] - o.t[0] * o.nn[2], o.t[0] * o.nn[1] - o.t[1] * o.nn[0]]);
        let q2 = catena && prove === 0 ? o.q.map((x, i) => x + o.t[i] * (o.lu + 0.1)) : o.q.map((x, i) => x + side[i] * (o.di + 0.1) * (v() < 0.5 ? 1 : -1) + o.t[i] * (v() - 0.5) * 2 * o.lu);
        q = q2; }
      if (!ultimo) falliti++; }
    FOTO.nelCampione = fatte; res.push(`fototrofi (${FOTO.tipo === 'ossigenico' ? 'cianobatteri' : 'batteri porpora e verdi'}) ${fatte} su ${n} attesi, tappeto spesso ${(FOTO.spessore * 1e3).toFixed(1)} mm`); }
  if (mb && disegnaCellule) { const top = [...specieNelCampione.entries()].sort((a, b) => b[1] - a[1]);
    res.push(`specie nel campione ${specieNelCampione.size} (nel grammo: ${GILDE.map((g) => g.specieNelGrammo).join(' + ')}); le più comuni: ${top.slice(0, 5).map(([k, n]) => `${tutteSpecie[k].nome} [${tutteSpecie[k].forma}] ${n}`).join(', ')}`);
    const dorm = cellule.filter((c) => c.dorm).length, spore = cellule.filter((c) => c.fo === 8).length; res.push(`dormienti ${dorm} (spore ${spore})`); }
  if (mb && disegnaCellule && GILDE.some((g) => g.colonie != null)) res.push(`colonie con l'indirizzo nel luogo (celle di 20 µm): ${GILDE.reduce((a, g) => a + (g.colonie ?? 0), 0)} (attese ${GILDE.reduce((a, g) => a + (g.coloniaAttese ?? 0), 0).toFixed(0)})`);
  if (mb && disegnaCellule) res.push(`batteri ${cellule.length} (${GILDE.map((g) => `${g.nome.split(' ')[0]} ${g.nelCampione}`).join(', ')})`);

  // ---------------------------------------------------------------- virus: Poisson nel campione, sospesi nell'acqua
  // capside di 50–90 nm (icosaedro), con la coda per la quota «coda» dei fagi [R: Ackermann 2007]; nel muco del colon più fitti
  const VIR = C.virus ?? (mb?.virus?.perGrammo ? { perGrammo: mb.virus.perGrammo, coda: 0.5 } : null), virus = [];
  if (VIR && disegnaCellule && !RIVA) { const n = poisson(VIR.perGrammo * grammi, ind, 'vita/luogo/virus'), fm = VIR.muco ?? 1, qm = PAR ? (PAR.m / BOX[1]) * fm / ((PAR.m / BOX[1]) * fm + 1 - PAR.m / BOX[1]) : 0;
    for (let i = 0, t = 0; i < n && t < n * 20; t++) { const muco = v() < qm, p = [BOX[0] * v(), muco ? PAR.y + (PAR.m - PAR.y) * v() : (PAR ? PAR.m : 0) + (BOX[1] - (PAR ? PAR.m : 0)) * v(), -2 - (BOX[2] - 4) * v()];
      const r = (0.025 + 0.02 * v()) * U; if (solido(p) < r * 3 || acquaDi(p) > -r) continue; virus.push({ p, r, coda: v() < VIR.coda ? 1 : 0, sd: v() }); i++; }
    res.push(`virus ${virus.length} (attesi ${(VIR.perGrammo * grammi).toFixed(0)}${fm > 1 ? `, ${fm}× più fitti nel muco` : ''})`); }
  // nella riva: i virus del sedimento nei pori del letto, quelli del mare nell'acqua sopra
  if (RIVA && disegnaCellule) for (const [zona, V, gz] of [['letto', VIR, grammiLetto], ['colonna', VIR.mare, grammiMare]]) { const n = poisson(V.perGrammo * gz, ind, `vita/luogo/virus ${zona}`); let k = 0;
    for (let i = 0, t = 0; i < n && t < n * 60 + 100; t++) { const p = [BOX[0] * v(), BOX[1] * v(), -2 - (BOX[2] - 4) * v()], r = (0.025 + 0.02 * v()) * U, so = sopra(p);
      if (zona === 'letto' ? so > 0 : so < r * 3 || p[2] > RIVA.ys - r) continue; if (solido(p) < r * 3 || acquaDi(p) > -r) continue; virus.push({ p, r, coda: v() < V.coda ? 1 : 0, sd: v() }); i++; k++; }
    res.push(`virus ${zona === 'letto' ? 'nel letto' : "nell'acqua"} ${k} (attesi ${(V.perGrammo * gz).toFixed(0)})`); }
  // ---------------------------------------------------------------- ife: lunghezza dalla densità, cammino persistente nei pori d'aria
  // ogni ifa è di una specie (diametro lognormale 2–8 µm [R: Bärlocher 2003]); ramifica ogni unità di crescita ≈ 60 µm
  // [R: Trinci 1974]; dove una punta finisce nell'aria porta una catena di conidi [R: Penicillium, Aspergillus]
  const ife = [], conidi = []; if (mb) { const Lif = mb.eucarioti.funghi.ifeMetriPerGrammo * grammi * 1e6 * U, P = 100 * U, passo = 20, UCI = 60 * U; let fatta = 0;
    const ri = 0.5 * U * 3 * Math.exp(0.35 * (v() + v() + v() - 1.5) * 2); const punte = [];
    const parti = (p, d) => { for (let k = 0; k < 2000 && fatta < Lif; k++) { const sig = Math.sqrt(passo / P); d = norma(d.map((x) => x + sig * (v() - 0.5) * 2)); let q = p.map((x, i) => x + d[i] * passo);
        const s = solido(q); if (s < ri + 2) { const n = norma(grad(solido, q)); q = q.map((x, i) => x + n[i] * (ri + 2 - s)); d = norma(d.map((x, i) => x - n[i] * d.reduce((a, y, j) => a + y * n[j], 0))); }
        if (q[0] < -100 || q[0] > BOX[0] + 100 || q[1] < -100 || q[1] > BOX[1] + 100 || q[2] < -BOX[2] - 100 || q[2] > 100) return;
        ife.push([p, q, ri]); fatta += passo; p = q;
        if (v() < passo / UCI) { const b = norma(d.map((x) => x + (v() - 0.5) * 2.4)); punte.push([p, b]); } } // ramo
      if (acquaDi(p) > 0 && p[2] < -40) { let c = p; const dd = norma([v() - 0.5, v() - 0.5, 0.6]); for (let k = 0, n = 4 + Math.floor(v() * 8); k < n; k++) { const r = 15 + 5 * v(); c = c.map((x, i) => x + dd[i] * r * 1.9); conidi.push([c, r]); } } };
    let giri = 0; while (fatta < Lif && giri++ < 20) { const p = pom.length ? pom[0].c.map((x, i) => x + (v() - 0.5) * pom[0].dim[i]) : [BOX[0] * v(), BOX[1] * v(), -BOX[2] * (0.2 + 0.6 * v())];
      parti(p, norma([v() - 0.5, v() - 0.5, (v() - 0.5) * 0.4])); while (punte.length && fatta < Lif) parti(...punte.shift()); } }
  if (mb) res.push(`ife ${(ife.length * 20 / U).toFixed(0)} µm, conidi ${conidi.length}`);
  // ---------------------------------------------------------------- peli radicali (Poisson sulla superficie della radice nel campione)
  const peli = []; if (conRadice) { const area = (BOX[0] / U) * (2 * Math.PI * RR / U) * 1e-6, n = poisson(area * 60, ind, 'vita/suolo/peli'); // 60 peli/mm² [R: graminacee 20–100] su tutta la radice; restano quelli nel campione
    for (let i = 0; i < n; i++) { const x = BOX[0] * v(), th = 2 * Math.PI * v(), base = [x, RAD[0] + RR * Math.cos(th), RAD[1] + RR * Math.sin(th)], dir = [0.15 * (v() - 0.5), Math.cos(th), Math.sin(th)];
      if (base[1] < 0 || base[1] > BOX[1] || base[2] > 0 || base[2] < -BOX[2]) continue;
      let p = base; const kp = U / 10; for (let k = 0; k < 60; k++) { const q = p.map((y, j) => y + dir[j] * 25 * kp); if ((solido(q) < 50 * kp && k > 2) || q[2] > 0) break; peli.push([p, q]); p = q; } } }
  if (conRadice) res.push(`peli radicali ${peli.length ? 'sì' : 'nessuno nel campione'}`);
  // ---------------------------------------------------------------- protisti e nematodi: Poisson nel campione
  const protisti = []; if (mb) for (const [k, t] of mb.eucarioti.protisti.entries()) { const n = poisson(t.perGrammo * grammi, ind, `vita/suolo/protisti ${k}`);
    for (let i = 0; i < n; i++) { const r = (t.d / 2) * U; for (let tt = 0; tt < 400; tt++) { const p = [BOX[0] * v(), BOX[1] * v(), -BOX[2] * v()]; if (p[2] > -r || solido(p) < r || acquaDi(p) > -r * 0.5) continue; protisti.push({ p, r, k }); break; } } }
  const nNem = mb ? poisson(mb.eucarioti.nematodi.perGrammo * grammi, ind, 'vita/suolo/nematodi') : 0;
  if (mb) res.push(`protisti ${protisti.length} (attesi ${(mb.eucarioti.protistiPerGrammo * grammi).toFixed(2)}), nematodi ${nNem} (attesi ${(mb.eucarioti.nematodi.perGrammo * grammi).toFixed(4)})`);

  // ---------------------------------------------------------------- griglia del visore
  const CL = Math.max(20, Math.round(BOX[0] / (!RADA ? 100 : C.classi?.length ? 70 : 50))), NG = BOX.map((x) => Math.ceil(x / CL)), NCEL = NG[0] * NG[1] * NG[2], liste = Array.from({ length: NCEL }, () => []);
  const metti = (lo, hi, voce) => { const a = lo.map((x, i) => Math.max(0, Math.floor((i === 2 ? x + BOX[2] : x) / CL))), b = hi.map((x, i) => Math.min(NG[i] - 1, Math.floor((i === 2 ? x + BOX[2] : x) / CL)));
    for (let i = a[0]; i <= b[0]; i++) for (let j = a[1]; j <= b[1]; j++) for (let k = a[2]; k <= b[2]; k++) liste[i + NG[0] * (j + NG[1] * k)].push(voce); };
  const M = 12; // l'acqua viene dalla tessitura uAq, non dal raccordo: basta il rivestimento e il rumore
  for (const g of grani) { const e = g.r + 1.3 * tArg + M; if (g.c[0] + e < 0 || g.c[0] - e > BOX[0] || g.c[1] + e < 0 || g.c[1] - e > BOX[1] || g.c[2] - e > 0 || g.c[2] + e < -BOX[2]) continue;
    metti(g.c.map((x) => x - e), g.c.map((x) => x + e), [...g.c, 1, g.r, g.a, g.s, g.min]); } // (e: il rivestimento arriva a 1,3·tArg)
  for (const c of cellule) { const e = c.r + 4; const ex = c.fo === 3 ? c.r * 2.6 + 4 : c.fo === 2 ? Math.hypot(...c.a.map((x, i) => x - c.b[i])) * 0.2 + e : c.fo === 5 ? c.r * 6 + e : e; // spirilli, vibrioni, peduncoli sporgono
    metti(c.a.map((x, i) => Math.min(x, c.b[i]) - ex), c.a.map((x, i) => Math.max(x, c.b[i]) + ex), [...c.a, 2 + 10 * c.sp, ...c.b, c.g * 16384 + c.fo * 1024 + c.dorm * 512 + Math.min(511, Math.round(c.r * 4))]); }
  for (const [a, b, r] of ife) { const e = r + 5; metti(a.map((x, i) => Math.min(x, b[i]) - e), a.map((x, i) => Math.max(x, b[i]) + e), [...a, 3, ...b, r]); }
  for (const [c, r] of conidi) { const e = r + 4; metti(c.map((x) => x - e), c.map((x) => x + e), [...c, 7, r, 0, 0, 0]); }
  for (const [a, b] of peli) { const e = 60 * U / 10; metti(a.map((x, i) => Math.min(x, b[i]) - e), a.map((x, i) => Math.max(x, b[i]) + e), [...a, 4, ...b, 5 * U]); } // pelo Ø 10 µm [R: 5–20]
  for (const f of pom) { const e = Math.hypot(...f.dim) + 10; metti(f.c.map((x) => x - e), f.c.map((x) => x + e), [...f.c, 5, ...f.dim, f.s]); }
  for (const o of oggetti) { const e = o.r * Math.max(...o.semi) * 1.15 + 6; metti(o.c.map((x) => x - e), o.c.map((x) => x + e), [...o.c, 9 + 10 * o.forma, o.r, o.k, o.sd, 0]); }
  for (const q of virus) { const e = q.r * 4 + 2; metti(q.p.map((x) => x - e), q.p.map((x) => x + e), [...q.p, 8, q.r, q.coda, q.sd, 0]); }
  for (const q of protisti) { const e = q.r * 1.6; metti(q.p.map((x) => x - e), q.p.map((x) => x + e), [...q.p, 6, q.r, q.k, v(), 0]); }
  // (una cella della griglia più piena di quanto il visore legge, 192 voci: succede nei tappeti più fitti; si tengono le strutture e
  // si tolgono le cellule in più di quella cella, e lo si dice)
  let tolte = 0; for (const l of liste) if (l.length > 192) { const altre = l.filter((x) => Math.round(x[3]) % 10 !== 2); if (altre.length > 192) continue; const cc = l.filter((x) => Math.round(x[3]) % 10 === 2); tolte += l.length - 192; l.length = 0; l.push(...altre, ...cc.slice(0, 192 - altre.length)); }
  if (tolte) res.push(`${tolte} voci di cellule tolte dove una cella della griglia ne aveva più di 192 (i tappeti più fitti)`);
  const testa = [], voci = []; let piuPiena = 0; liste.forEach((l) => { testa.push(voci.length, l.length, 0, 0); piuPiena = Math.max(piuPiena, l.length); for (const x of l) voci.push(x); });
  if (piuPiena > 192) { const l = liste.find((x) => x.length === piuPiena), n = {}; for (const x of l) { const t = Math.round(x[3]) % 10; n[t] = (n[t] ?? 0) + 1; } throw new Error(`cella con ${piuPiena} voci (per tipo ${JSON.stringify(n)}): il visore ne legge 192`); } // i biofilm del rizoplano sono fitti: fino a ~150 cocci in 2 µm³

  // la vista sulle colonie guarda dove i batteri sono più fitti vicino al taglio
  let fuoco = [BOX[0] / 2, BOX[1] / 2, -BOX[2] / 5], fv = -1; { const passo = Math.max(1, Math.floor(cellule.length / 400)), cam = cellule.filter((_, i) => i % Math.max(1, Math.floor(cellule.length / 5000)) === 0); // campionato: con 10⁵ cellule il confronto di tutte con tutte non finisce
    for (let i = 0; i < cellule.length; i += passo) { const c = cellule[i]; if (c.a[2] < -150) continue; const n = cam.filter((d) => Math.hypot(...d.a.map((x, k) => x - c.a[k])) < 120).length; if (n > fv) { fv = n; fuoco = c.a; } } }
  const COL_GILDE = ['#3dff8b', '#ffd23d', '#ff9a2a', '#2ad7ff', '#ff3d9a', '#a64dff', '#ff5a3d', '#5a7dff', '#ff3df0', FOTO?.tipo === 'ossigenico' ? '#1f9e6e' : '#b0306a'];
  // colori: uK[0..15] le strutture (gli indici 0–2 e 12–13 erano i minerali del prato, ora liberi), uK[16..31] i minerali del contesto
  const STRUTTURE = [null, null, null, [`rivestimento di ${C.argilla.nome}`, C.argilla.colore], ['sostanza organica (frammento vegetale)', '#5a3a22'],
    ['radice: pareti cellulari', '#e9f2c8'], ['radice: citoplasma e vacuolo', '#8fbf6a'], ['pelo radicale', '#cfe8a8'], ['ifa di fungo', '#f4f1ea'], ['flagellato', '#7fe0ff'], ['ameba', '#c79bff'], ['ciliato', '#ffb3d9'], null, null, ['conidio di fungo', '#5f7d4a'], null];
  // uK[32..47]: le strutture degli altri luoghi (MAT 33 + k)
  const NUOVE = [['virus', '#dfe8ff'], ['diatomee (frustulo di silice e plastidi bruni)', '#b8923a'], ['picoalghe eucariote', '#5aa84e'], ['pellet fecali', '#4f3d2a'], ["granuli d'amido", '#f3efe2'], ['gocce di grasso', '#f2cf5a'],
    ['cellule epiteliali sfaldate', '#d99a9a'], ['epitelio del colon (cripte)', '#d47a7a'], ['muco interno (senza batteri)', '#cfe3b4'], ['TEP: gel di polisaccaridi', '#cfeaf0'], ['bolle di gas', '#f4f8ff'], ['Synechococcus (cianobatteri)', '#2f8f7a'], ['frustuli vuoti di silice', '#e6ebee'], ['lieviti', '#e8dcc0'], ['granelli minerali sospesi (argilla, polvere, cristalli)', '#c8b48e'], ['colloidi e aggregati', '#a9b8c2']];
  const presentiN = { 0: virus.length > 0, 7: !!PAR, 8: !!PAR }; for (const o of oggetti) presentiN[o.k] = true;
  const legNuove = NUOVE.map((x, i) => (x && presentiN[i] ? [`${x[0]}${i ? (() => { const n = oggetti.filter((o) => o.k === i).length; return n ? `: ${n}` : ''; })() : `: ${virus.length}`}`, x[1]] : null)).filter(Boolean);
  const usate = new Set(grani.map((g) => g.min));
  const presenti = { 3: grani.length > 0, 4: pom.length > 0, 5: conRadice, 6: conRadice, 7: peli.length > 0, 8: ife.length > 0, 9: protisti.some((q) => q.k === 0), 10: protisti.some((q) => q.k === 1), 11: protisti.some((q) => q.k === 2), 14: conidi.length > 0 };
  const legStrutture = STRUTTURE.filter((x, i) => x && presenti[i]); // solo ciò che c'è nel campione
  const vivo = mb && !disegnaCellule ? ` La vita c'è (${C.vita.crosta ? 'crosta fototrofa e chi ne vive' : 'microbioma.js'}), ma ${attesiTot.toExponential(1)} cellule a questa scala non si disegnano: si guardano in una finestra di 200 µm.` : mb ? `${C.vita.piante ? ` Il ramo delle piante è aperto (con l'ossigeno a ${C.vita.pO2.toFixed(2)} bar) e il clima fa ${C.vita.vegetazione.nome} (Holdridge: PET/pioggia ${C.vita.vegetazione.rapporto.toFixed(2)}); lettiera a C:N ${C.vita.vegetazione.CNlettiera}; una radice fine di ${(L.radice.diametro * 1e6).toFixed(0)} µm attraversa il campione, NPP ${(C.vita.NPP * 12.011 * 3.156e7).toFixed(0)} g C m⁻² l'anno (modello di Miami, limitata da ${C.vita.limite}); lettiera, essudati e funghi sulla lignina.` : ''}${C.vita.crosta ? ` Il ramo dell'abiogenesi è aperto, quello delle piante no: alla superficie una crosta di ${FOTO.tipo === 'ossigenico' ? 'cianobatteri' : 'batteri fototrofi anossigenici (l\'aria non ha ossigeno)'}, NPP ${(C.vita.NPP * 12.011 * 3.156e7).toFixed(0)} g C m⁻² l'anno alla luce di ${C.vita.I.toFixed(0)} W/m²; sotto, chi vive di quello che produce.` : ''} ${cellule.length} batteri di ${GILDE.filter((g) => g.nelCampione).length} gilde: quanti ne regge l'energia del luogo (microbioma.js), ${LIBERI >= 1 ? 'tutti sospesi nell\'acqua, uno per uno:' : `${LIBERI ? `il ${Math.round(LIBERI * 100)}% sospesi nell'acqua, gli altri ` : ''}in microcolonie clonali sulle superfici bagnate:`} ${specieNelCampione.size} specie, ognuna con forma e taglia sue (bastoncelli, cocchi, vibrioni, spirilli, filamenti, sarcine, peduncolati); l'${Math.round((1 - mb.dormienza.attivi) * 100)}% dorme (cellule nane spente, spore chiare).`
    : ` Nessuna cellula: su questo pianeta il ramo dell'abiogenesi non è deciso (vita.js), e qui non si inventa.`;
  const acquaTesto = !grani.length && statoAcqua === 'liquida' ? `tutto è ${C.aria.nome} (azzurra, trasparente).` : statoAcqua === 'liquida' ? `l'acqua (azzurra, trasparente) riempie i pori più stretti di ${rCap >= 1e9 ? 'ogni taglia (saturo)' : (rCap / U).toFixed(0) + ' µm'}; il resto è ${C.aria.nome}.` : statoAcqua === 'ghiaccio' ? `i pori sono pieni di ghiaccio (bianco azzurro); il resto è ${C.aria.nome}.` : `nei pori c'è solo ${C.aria.nome}.`;
  const dati = { fuoco: [...fuoco], K: [...STRUTTURE.map((x) => (x ? h(x[1]) : [0.5, 0.5, 0.5])), ...Array.from({ length: 16 }, (_, i) => h(MIN[i]?.colore ?? '#808080')), ...NUOVE.map((x) => (x ? h(x[1]) : [0.5, 0.5, 0.5]))], par: PAR ? [PAR.y, PAR.m, PAR.P, PAR.rc] : [0, 0, 0, 0], C: [...COL_GILDE.map(h), ...Array(15).fill([0.5, 0.5, 0.5])], S: Array(24).fill([1, 1, 1, 0]),
    hab: Array.from({ length: 16 }, (_, i) => MIN[i]?.abito ?? 0), statoAcqua: statoAcqua === 'ghiaccio' ? 1 : 0,
    box: [...BOX, CL], ng: [...NG, 0], nw: [...NW, GW], acqua: Array.from(acqua), rad: [RAD[0], RAD[1], RR, U / 10], acq: [KM, tArg, 0, 0], seme: I.seme(ind, 'vita/suolo/visore'),
    titolo: `Un campione: ${C.nome}`,
    testo: `${C.descrizione}, di ${(BOX[0] / U).toFixed(0)}×${(BOX[1] / U).toFixed(0)}×${(BOX[2] / U).toFixed(0)} µm, all'indirizzo ${ind}, tagliato a z = 0. ${usate.size ? `Granelli di ${[...usate].map((i) => MIN[i].nome).join(', ')} con il rivestimento di ${C.argilla.nome}` : `Nessun granello${FINESTRA ? ' in questa finestra' : ''}${conRadice ? ': è sul fianco della radice' : ''}`}${aggregati.length ? '; i granelli fini stanno nei microaggregati, fra questi e la sabbia i macropori' : ''}; ${acquaTesto}${PAR ? ` Sotto, l'epitelio del colon con le bocche delle cripte; sopra, ${((PAR.m - PAR.y) / U).toFixed(0)} µm di muco interno senza batteri (verdino), poi il muco esterno e il lume.` : ''}${vivo}${contiOggetti.length ? ` Con loro: ${contiOggetti.filter((o) => o.n).map((o) => `${o.nome} ${o.n}`).join(', ')}.` : ''}${virus.length ? ` E ${virus.length} virus (capsidi di 50–90 nm, alcuni con la coda).` : ''} Colori illustrativi.`,
    leg: [...(FOTO ? [[`fototrofi della crosta (${FOTO.genere}): ${FOTO.nelCampione ?? 0} cellule`, COL_GILDE[9]]] : []), ...(mb && disegnaCellule ? GILDE.filter((g) => g.nelCampione > 0).map((g) => [`${g.nome}: ${g.nelCampione} cellule, ${[...specieNelCampione.keys()].filter((k) => tutteSpecie[k].gilda === GILDE.indexOf(g)).length} specie`, COL_GILDE[GILDE.indexOf(g)]]) : []), ...[...usate].map((i) => [MIN[i].nome, MIN[i].colore]), ...legStrutture, ...legNuove], griglia: { testa, voci: voci.flat().map((x) => Math.round(x * 100) / 100) } };
  return { dati, res, U, BOX, fuoco, voci: voci.length, piuPiena, cellule: cellule.length, grani: grani.map((g) => [g.c[0], g.c[1], g.c[2], g.r, g.min]), celle: cellule.map((c) => [...c.a, ...c.b, c.r, c.g]) }; // (grani: centro, raggio in unità della scatola e l'indice del minerale; celle: i due capi dell'asse, il raggio e la gilda: per chi scende nel bagno)
}
