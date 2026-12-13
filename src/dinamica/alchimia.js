// alchimia.js — AlChemy (Fontana & Buss 1994) dal codice originale LambdaReactor (W. Fontana 1994, ripubblicato da
// mathis-group/alchemy): urto A + B → A + B + (A)B in forma normale, scelta e uscita pesate per copie, filtri "comincia
// con λ", copie permesse (L0) o rese elastiche (L1). Dossier research_notes/Ricerca e sviluppo/10_alchemy.md (cosa è
// uguale al codice e cosa è approssimato è dichiarato lì). Deterministico: mulberry32 e ordine fisso delle chiavi.
import { V, L, A, normalizza, scrivi, leggi } from './lambda.js';
import { mulberry32 } from './granelli.js';

/** Parametri predefiniti di alchemy.inp (codice originale). */
export const PREDEFINITI = Object.freeze({
  oggetti: 1000, urti: 100000, maxPassi: 10000, maxGrandezza: 4000,
  profondita: 10, alfabeto: 6, appl: [0.3, 0.5], abst: [0.5, 0.3], probCopia: 1,
});

/** Riduzione protetta: troppo profonda per la pila = oltre i limiti (elastico). */
function nf(t, par) { try { return normalizza(t, par); } catch (e) { if (e instanceof RangeError) return null; throw e; } }

/** Generatore di randomexpr.c, con lo scambio degli argomenti del codice originale (dossier §Riproduzione, stranezza 1):
 *  P(astrazione) parte da appl[0] e cresce di (abst[1] − abst[0])/(profondità − 1); P(applicazione) parte da abst[0] e
 *  cresce di (appl[1] − appl[0])/(profondità − 1). Variabili per nome (0..alfabeto−1); poi de Bruijn. */
export function espressioneCasuale(caso, p = PREDEFINITI) {
  const dABS = (p.abst[1] - p.abst[0]) / (p.profondita - 1), dAPP = (p.appl[1] - p.appl[0]) / (p.profondita - 1);
  const lettera = () => Math.min(p.alfabeto - 1, Math.floor(caso() * p.alfabeto));
  const fai = (livello, ABS, APP) => {
    if (++livello > p.profondita) return { v: lettera() };
    const moneta = caso();
    if (moneta <= ABS) { const x = lettera(); return { x, b: fai(livello, ABS + dABS, APP + dAPP) }; }
    if (moneta <= ABS + APP) { const f = fai(livello, ABS + dABS, APP + dAPP); return { f, a: fai(livello, ABS + dABS, APP + dAPP) }; }
    return { v: lettera() };
  };
  for (;;) {
    const nome = fai(0, p.appl[0], p.abst[0]);
    // de Bruijn: la variabile libera di lettera k diventa l'indice (profondità + k)
    const db = (n, legati) => {
      if ('v' in n) { const i = legati.lastIndexOf(n.v); return i >= 0 ? V(legati.length - 1 - i) : V(legati.length + n.v); }
      if ('x' in n) return L(db(n.b, [...legati, n.x]));
      return A(db(n.f, legati), db(n.a, legati));
    };
    const t = nf(db(nome, []), p); if (!t) continue;
    // variabili libere in ordine di prima comparsa (da sinistra); il codice originale le lega con la più recente fuori
    const ordine = [];
    const scorri = (u, d) => { if (u[0] === 'v') { if (u[1] >= d && !ordine.includes(u[1] - d)) ordine.push(u[1] - d); } else if (u[0] === 'l') scorri(u[1], d + 1); else { scorri(u[1], d); scorri(u[2], d); } };
    scorri(t, 0);
    if (ordine.length === 0) return null; // stranezza 2: bind_all_free_vars restituisce "" → il filtro iniziale la scarta
    const rinomina = (u, d) => u[0] === 'v' ? (u[1] >= d ? V(d + ordine.indexOf(u[1] - d)) : u) : u[0] === 'l' ? L(rinomina(u[1], d + 1)) : A(rinomina(u[1], d), rinomina(u[2], d));
    let r = rinomina(t, 0); for (let k = 0; k < ordine.length; k++) r = L(r);
    return r;
  }
}
const cominciaConLambda = (t) => t && t[0] === 'l';

/** Reattore: popolazione come mappa scrittura → copie, chiavi in ordine lessicografico (come l'albero AVL del codice). */
export function creaReattore(par = {}, seme = 714321) {
  const p = { ...PREDEFINITI, ...par }, caso = mulberry32(seme);
  const copie = new Map(); let chiavi = [], totale = 0;
  const metti = (k) => { if (!copie.has(k)) { copie.set(k, 0); chiavi.push(k); chiavi.sort(); } copie.set(k, copie.get(k) + 1); totale++; };
  const togli = (k) => { const n = copie.get(k) - 1; totale--; if (n === 0) { copie.delete(k); chiavi.splice(chiavi.indexOf(k), 1); } else copie.set(k, n); };
  const scegli = () => { const P = caso() * totale; let s = 0; for (const k of chiavi) { s += copie.get(k); if (s >= P) return k; } return chiavi[chiavi.length - 1]; };
  const stat = { urti: 0, elastici: 0, copie: 0, limiti: 0, filtro: 0, memoria: 0 };
  // Memoria degli urti: il prodotto di (A)B dipende solo da A e B (riduzione deterministica), quindi si calcola una volta.
  // Esatta: nessun numero casuale è consumato dentro il calcolo del prodotto. Svuotata oltre 2²⁰ voci (solo memoria).
  const id = new Map(), memo = new Map();
  const idDi = (k) => { let i = id.get(k); if (i === undefined) { i = id.size; id.set(k, i); } return i; };
  const prodotto = (a, b) => {
    if (memo.size >= 1 << 20) { memo.clear(); id.clear(); }
    const chiave = idDi(a) * 2 ** 26 + idDi(b), m = memo.get(chiave);
    if (m !== undefined) { stat.memoria++; return m; }
    const ta = leggi(a); let r;
    if (!cominciaConLambda(ta)) r = 'filtro';
    else { const t = nf(A(ta, leggi(b)), p); r = !t ? 'limiti' : !cominciaConLambda(t) ? 'filtro' : scrivi(t); }
    memo.set(chiave, r); return r;
  };
  /** Prodotto di (A)B con filtri e regola della copia; null se elastico (e il motivo in stat). */
  const reazione = (a, b, conta = true) => {
    const k = prodotto(a, b);
    if (k === 'filtro') { if (conta) stat.filtro++; return null; }
    if (k === 'limiti') { if (conta) stat.limiti++; return null; }
    if (k === a || k === b) { if (conta) stat.copie++; if (p.probCopia < 1 && !(p.probCopia > 0 && caso() < p.probCopia)) return null; }
    return k;
  };
  // popolazione iniziale: `oggetti` tentativi, solo distinti e che passano il filtro iniziale (io.c)
  for (let j = 0; j < p.oggetti; j++) { const t = espressioneCasuale(caso, p); if (!cominciaConLambda(t)) continue; const k = scrivi(t); if (!copie.has(k)) metti(k); }
  const urto = () => {
    const a = scegli(); let b; do b = scegli(); while (b === a && copie.get(a) === 1);
    stat.urti++;
    const k = reazione(a, b);
    if (k === null) { stat.elastici++; return; }
    if (totale >= p.oggetti) togli(scegli());
    metti(k);
  };
  return {
    urti(n) { for (let i = 0; i < n; i++) urto(); },
    stato: () => chiavi.map((k) => [k, copie.get(k)]),
    diversita: () => chiavi.length, totale: () => totale, stat,
    /** Al2: ogni elemento è prodotto da almeno una coppia ordinata dello stato (filtri, senza copie)? */
    chiuso() {
      const S = new Set(chiavi), fatti = new Set();
      for (const a of chiavi) for (const b of chiavi) {
        if (a === b && copie.get(a) === 1) continue;
        const k = prodotto(a, b); if (k !== 'filtro' && k !== 'limiti' && k !== a && k !== b && S.has(k)) fatti.add(k);
      }
      return { chiuso: fatti.size === S.size, prodotti: fatti.size, elementi: S.size };
    },
    /** Nucleo autoproducente (dossier 10 §Nucleo): si tolgono ripetutamente gli elementi non prodotti da nessuna coppia
     *  ordinata del sottoinsieme corrente (senza copie), fino al punto fisso; è il più grande sottoinsieme chiuso
     *  (unico: l'unione di due chiusi è chiusa), come maxRAF per le reti di reazioni. */
    nucleo() {
      let T = new Set(chiavi);
      for (;;) {
        const fatti = new Set();
        for (const a of T) for (const b of T) {
          if (a === b && copie.get(a) === 1) continue;
          const k = prodotto(a, b); if (k !== 'filtro' && k !== 'limiti' && k !== a && k !== b && T.has(k)) fatti.add(k);
        }
        if (fatti.size === T.size) break; T = fatti;
      }
      const elementi = [...T].sort(), copieNucleo = elementi.reduce((s, k) => s + copie.get(k), 0);
      return { elementi: elementi.length, copie: copieNucleo, frazione: copieNucleo / totale, esempi: elementi.slice(0, 5) };
    },
  };
}
