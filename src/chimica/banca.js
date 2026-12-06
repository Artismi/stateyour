// banca.js — LA BANCA DATI DELLA CHIMICA IN ACQUA: legge un file di PHREEQC (phreeqc.dat, USGS, pubblico; avviso in
// dati/AVVISO_USGS_phreeqc.txt) e ne fa le tabelle che usa speciazione.js. Dossier: research_notes/Chimica/0_mappa.md §2, §3.1.
//
// Che cosa si legge (il formato è quello del manuale di PHREEQC 3, Parkhurst e Appelo 2013, cap. «Keywords»):
//   SOLUTION_MASTER_SPECIES  elemento (o elemento(valenza)), specie maestra, alcalinità, formula del gfw, gfw dell'elemento;
//   SOLUTION_SPECIES         l'equazione che definisce ogni specie (la PRIMA specie a destra del «=»), log_k, delta_h
//                            (kJ di suo, «kcal» se scritto), -analytic(al_expression) A1…A6, -gamma a b;
//   PHASES                   nome, equazione di dissoluzione (la fase è la prima specie a sinistra), log_k, delta_h, analytic.
// Tutto il resto (-Vm, -dw, -viscosity, -T_c…) si ignora: serve a densità, conducibilità, pressione e gas reali, che qui
// non si calcolano (dichiarato nel dossier, §3.1).
//
// Ogni specie diventa un insieme di «gettoni»: le specie maestre (primarie e secondarie) con il loro coefficiente, e la
// somma dei log K lungo la catena di definizioni. Così ogni specie sa quanti atomi di ogni elemento-valenza porta (il
// conto si fa per gettoni maestri: NH4SO4- porta N(-3) e S(6) senza dover attribuire elettroni) e quanta alcalinità.

const LN10 = Math.LN10, R_KJ = 8.314462618e-3; // kJ/(mol·K), esatto (SI 2019)
export const T25 = 298.15;

// ---------- formule
/** Gli atomi di una formula di PHREEQC: «CaMg(CO3)2», «(UO2)3(OH)5+», «MgSO4:7H2O», «Mg2Si3O7.5OH:3H2O». elementi: i nomi validi (il più lungo vince). */
export function atomiDi(formula, elementi) {
  const f = String(formula).replace(/[+-]\d*\.?\d*$/, ''), conto = {};
  const nomi = [...elementi].sort((a, b) => b.length - a.length);
  const pezzi = f.split(':');
  for (let p of pezzi) {
    let molt = 1; const m = /^(\d+\.?\d*)(.*)$/.exec(p); if (m && pezzi.length > 1) { molt = parseFloat(m[1]); p = m[2]; }
    const c = leggiGruppo(p, nomi); for (const [e, n] of Object.entries(c)) conto[e] = (conto[e] || 0) + n * molt;
  }
  return conto;
}
function leggiGruppo(s, nomi) {
  const pila = [{}]; let i = 0;
  const num = () => { const m = /^\d+\.?\d*/.exec(s.slice(i)); if (!m) return 1; i += m[0].length; return parseFloat(m[0]); };
  while (i < s.length) {
    const c = s[i];
    if (c === '(') { pila.push({}); i++; continue; }
    if (c === ')') { i++; const n = num(), g = pila.pop(), su = pila[pila.length - 1]; for (const [e, k] of Object.entries(g)) su[e] = (su[e] || 0) + k * n; continue; }
    const nome = nomi.find((x) => s.startsWith(x, i));
    if (!nome) throw new Error(`banca: elemento sconosciuto in «${s}» alla posizione ${i}`);
    i += nome.length; const n = num(), g = pila[pila.length - 1]; g[nome] = (g[nome] || 0) + n;
  }
  return pila[0];
}
/** La carica scritta in fondo alla formula: «Ca+2» → 2, «e-» → −1, «HCO3-» → −1, «H2O» → 0. */
export function caricaDi(specie) { const m = /([+-])(\d*\.?\d*)$/.exec(specie); if (!m) return 0; return (m[1] === '+' ? 1 : -1) * (m[2] ? parseFloat(m[2]) : 1); }

// ---------- equazioni
/** «2 H2O = O2 + 4 H+ + 4 e-» → { sinistra: [[coef, specie]], destra: [...] } */
export function leggiEquazione(testo) {
  const [a, b] = String(testo).split('=');
  const lato = (t) => { const out = []; let coef = null;
    for (const tok of t.trim().split(/\s+/)) {
      if (!tok || tok === '+') continue;
      if (/^\d+\.?\d*$/.test(tok)) { coef = parseFloat(tok); continue; }
      const m = /^(\d+\.?\d*)([A-Za-z(].*)$/.exec(tok);
      if (m) out.push([parseFloat(m[1]) * (coef ?? 1), m[2]]); else out.push([coef ?? 1, tok]);
      coef = null;
    }
    return out; };
  return { sinistra: lato(a), destra: lato(b || '') };
}

// ---------- log K(T)
/** log K alla temperatura T (K): l'espressione analitica se c'è, se no van 't Hoff da log K₂₉₈ e ΔH (kJ/mol). */
export function logK(r, T) {
  if (r.analitica) { const [A1 = 0, A2 = 0, A3 = 0, A4 = 0, A5 = 0, A6 = 0] = r.analitica; return A1 + A2 * T + A3 / T + A4 * Math.log10(T) + A5 / (T * T) + A6 * T * T; }
  return (r.logk || 0) - ((r.dh || 0) / (R_KJ * LN10)) * (1 / T - 1 / T25);
}

// ---------- il file
/** Legge il testo di un file di PHREEQC. → { maestre, specie: Map(nome → specie), fasi: Map(nome → fase), elementi } */
export function leggiBanca(testo) {
  const righe = String(testo).split(/\r?\n/).map((r) => r.replace(/#.*$/, ''));
  const maestre = [], specie = new Map(), fasi = new Map(); let blocco = null, cur = null, attesaEquazione = false;
  const opzioni = (riga, x) => { // una riga d'opzioni (anche più, separate da «;»)
    for (const pezzo of riga.split(';')) {
      const t = pezzo.trim().split(/\s+/); if (!t[0]) continue; const k = t[0].replace(/^-/, '').toLowerCase(), v = t.slice(1);
      if (k === 'log_k' || k === 'logk') x.logk = parseFloat(v[0]);
      else if (k === 'delta_h' || k === 'deltah') { let h = parseFloat(v[0]); const u = (v[1] || '').toLowerCase(); if (u.startsWith('kcal')) h *= 4.184; else if (u.startsWith('cal')) h *= 4.184e-3; else if (u === 'j/mol' || u === 'joules') h *= 1e-3; x.dh = h; }
      else if (k.startsWith('analytic') || k === 'a_e') x.analitica = v.map(parseFloat).filter((n) => !Number.isNaN(n));
      else if (k === 'gamma') x.gamma = [parseFloat(v[0]), parseFloat(v[1] || 0)];
    }
  };
  for (const grezza of righe) {
    const riga = grezza.replace(/\s+$/, ''); if (!riga.trim()) continue;
    const parola = riga.trim();
    if (/^[A-Z_]+$/.test(parola) && !/^\s/.test(riga)) { blocco = parola; cur = null; attesaEquazione = false; continue; }
    if (blocco === 'SOLUTION_MASTER_SPECIES') {
      const t = parola.split(/\s+/); maestre.push({ nome: t[0], specie: t[1], alc: parseFloat(t[2]), formulaGfw: t[3], gfw: t[4] != null ? parseFloat(t[4]) : null });
    } else if (blocco === 'SOLUTION_SPECIES') {
      if (parola.includes('=') && !/^-/.test(parola)) { const eq = leggiEquazione(parola); cur = { nome: eq.destra[0][1], eq }; specie.set(cur.nome, cur); }
      else if (cur) opzioni(parola, cur);
    } else if (blocco === 'PHASES') {
      // (il nome della fase sta in prima colonna; l'equazione e le opzioni sono rientrate)
      if (!/^\s/.test(riga) && !parola.includes('=')) { cur = { nome: parola.split(/\s+/)[0] }; fasi.set(cur.nome, cur); attesaEquazione = true; }
      else if (parola.includes('=') && !/^-/.test(parola) && attesaEquazione) { cur.eq = leggiEquazione(parola); cur.formula = cur.eq.sinistra[0][1]; attesaEquazione = false; }
      else if (cur) opzioni(parola, cur);
    }
  }
  return prepara({ maestre, specie, fasi });
}

// le maestre per elemento, i gettoni di ogni specie, l'alcalinità
function prepara(B) {
  const el = new Map(); // elemento → { primaria, gfw, formulaGfw, alc, valenze: Map(valenza → specie) }
  for (const m of B.maestre) {
    const mm = /^([A-Za-z]+)(?:\(([+-]?\d+\.?\d*)\))?$/.exec(m.nome); if (!mm) continue; const E = mm[1];
    if (!el.has(E)) el.set(E, { primaria: null, gfw: null, formulaGfw: null, alc: null, valenze: new Map() });
    const e = el.get(E);
    if (mm[2] == null) { e.primaria = m.specie; e.gfw = m.gfw; e.formulaGfw = m.formulaGfw; e.alc = m.alc; } else e.valenze.set(parseFloat(mm[2]), m.specie);
  }
  const elementi = [...el.keys()].filter((E) => E !== 'E' && E !== 'Alkalinity');
  // chi è maestra (primaria o secondaria) di quale elemento-valenza, e la sua alcalinità (la prima voce del file vince: CO3-2 è C, non Alkalinity)
  const maestraDi = new Map(), alcDi = new Map();
  for (const m of B.maestre) { if (!alcDi.has(m.specie)) alcDi.set(m.specie, m.alc); }
  for (const [E, e] of el) { if (E === 'E' || E === 'Alkalinity') continue;
    for (const [v, s] of e.valenze) if (!maestraDi.has(s)) maestraDi.set(s, { E, v }); if (e.primaria && !maestraDi.has(e.primaria)) maestraDi.set(e.primaria, { E, v: null }); }
  // la valenza della primaria: quella della voce E(v) con la stessa specie
  for (const [E, e] of el) { e.valenzaPrimaria = null; for (const [v, s] of e.valenze) if (s === e.primaria) e.valenzaPrimaria = v; }
  for (const [s, x] of maestraDi) if (x.v == null) x.v = el.get(x.E).valenzaPrimaria;
  const SPECIALI = new Set(['H+', 'e-', 'H2O']);
  // i gettoni: per una maestra se stessa; per le altre la somma lungo l'equazione (log K come lista con segni, per T qualsiasi)
  const memo = new Map();
  const gettoni = (nome, pila = new Set()) => {
    if (memo.has(nome)) return memo.get(nome);
    const s = B.specie.get(nome);
    if (SPECIALI.has(nome) || maestraDi.has(nome)) { const g = { g: new Map([[nome, 1]]), k: [] }; memo.set(nome, g); return g; }
    if (!s) throw new Error(`banca: la specie «${nome}» non è definita`);
    if (pila.has(nome)) throw new Error(`banca: definizione circolare di «${nome}»`); pila.add(nome);
    const g = new Map(), k = [[1, s]];
    const somma = (lista, segno) => { for (const [c, t] of lista) { if (t === nome) continue; const x = gettoni(t, pila); for (const [a, b] of x.g) g.set(a, (g.get(a) || 0) + segno * c * b); for (const [sg, r] of x.k) k.push([segno * c * sg, r]); } };
    somma(s.eq.sinistra, 1); somma(s.eq.destra, -1);
    // (il coefficiente della specie definita a destra è di solito 1; se no si divide)
    const cDef = s.eq.destra[0][0]; if (cDef !== 1) { for (const [a, b] of g) g.set(a, b / cDef); for (const q of k) q[0] /= cDef; }
    const out = { g, k }; memo.set(nome, out); pila.delete(nome); return out;
  };
  // l'espansione di una maestra secondaria nella sua primaria (con e-, H+, H2O): la sua equazione di definizione
  const espansione = new Map(); // maestra → { g: Map (primaria, e-, H+, H2O), k }
  const espandi = (nome, pila = new Set()) => {
    if (espansione.has(nome)) return espansione.get(nome);
    const x = maestraDi.get(nome), s = B.specie.get(nome);
    if (SPECIALI.has(nome) || !x || el.get(x.E).primaria === nome || !s) { const r = { g: new Map([[nome, 1]]), k: [] }; espansione.set(nome, r); return r; }
    if (pila.has(nome)) throw new Error(`banca: maestra circolare ${nome}`); pila.add(nome);
    const g = new Map(), k = [[1, s]];
    const somma = (lista, segno) => { for (const [c, t] of lista) { if (t === nome) continue; const y = maestraDi.has(t) || SPECIALI.has(t) ? espandi(t, pila) : (() => { const z = gettoni(t); const gg = new Map(), kk = [...z.k]; for (const [a, b] of z.g) { const w = espandi(a, pila); for (const [p, q] of w.g) gg.set(p, (gg.get(p) || 0) + b * q); for (const [sg, r] of w.k) kk.push([b * sg, r]); } return { g: gg, k: kk }; })();
      for (const [a, b] of y.g) g.set(a, (g.get(a) || 0) + segno * c * b); for (const [sg, r] of y.k) k.push([segno * c * sg, r]); } };
    somma(s.eq.sinistra, 1); somma(s.eq.destra, -1);
    const r = { g, k }; espansione.set(nome, r); pila.delete(nome); return r;
  };
  const tutti = [...B.specie.keys()];
  const nomiEl = [...el.keys()].filter((E) => E !== 'E' && E !== 'Alkalinity');
  for (const nome of tutti) {
    const s = B.specie.get(nome), x = gettoni(nome);
    s.gettoni = x.g; s.catena = x.k; s.z = caricaDi(nome);
    // gli elementi-valenza portati (dai gettoni maestri) e l'alcalinità
    s.porta = new Map(); s.alc = 0;
    for (const [t, c] of x.g) { if (Math.abs(c) < 1e-12) continue; s.alc += c * (alcDi.get(t) ?? 0); const m = maestraDi.get(t);
      if (m) { const n = atomiDi(t, nomiEl)[m.E] || 1; const chiave = `${m.E}(${m.v ?? ''})`; s.porta.set(chiave, (s.porta.get(chiave) || 0) + c * n); } }
    if (nome === 'H2O' || nome === 'H+' || nome === 'e-') s.porta = new Map();
  }
  for (const m of maestraDi.keys()) espandi(m);
  for (const f of B.fasi.values()) if (f.eq) { f.atomi = atomiDi(f.formula, nomiEl); }
  return { ...B, el, elementi, maestraDi, espansione, alcDi, gfwFormula: (formula) => gfwDi(formula, el, nomiEl) };
}

/** Il peso formula di una formula con i gfw degli elementi del file. */
function gfwDi(formula, el, nomi) { if (/^\d+\.?\d*$/.test(String(formula))) return parseFloat(formula); let m = 0; for (const [E, n] of Object.entries(atomiDi(formula, nomi))) { const e = el.get(E); if (!e || e.gfw == null) throw new Error(`banca: gfw di ${E} mancante`); m += n * e.gfw; } return m; }

/** log K della catena di una specie (somma con segni) a T. */
export const logKCatena = (catena, T) => { let s = 0; for (const [c, r] of catena) s += c * logK(r, T); return s; };

// ---------- caricamento (pagina, fili e node, come molecole_pdb/costruttore.js)
const cache = new Map();
/** La banca di un file di dati/, con un'aggiunta facoltativa nello stesso formato (come i blocchi SOLUTION_SPECIES… che un
 *  ingresso di PHREEQC può portare con sé: es. l'uranio dell'esempio 1). */
export function caricaBanca(nome = 'phreeqc.dat', aggiunta = '') {
  const chiave = nome + '\u0000' + aggiunta; if (cache.has(chiave)) return cache.get(chiave);
  const url = new URL(`./dati/${nome}`, import.meta.url);
  const p = (async () => {
    let testo; if (url.protocol === 'file:') testo = (await import('node:fs')).readFileSync(url, 'utf8'); else testo = await (await fetch(url)).text();
    return leggiBanca(testo + '\n' + aggiunta);
  })();
  cache.set(chiave, p); return p;
}
