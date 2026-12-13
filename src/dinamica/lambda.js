// lambda.js — NUCLEO DEL λ-CALCOLO per la chimica artificiale AlChemy (Fontana & Buss 1994; dossier research_notes/
// Ricerca e sviluppo/10_alchemy.md). Indici di de Bruijn (de Bruijn 1972): due termini α-equivalenti hanno la stessa
// scrittura, quindi l'uguaglianza fra molecole è uguaglianza di stringhe. Riduzione in ordine normale (sinistra più
// esterna), che trova la forma normale quando esiste (teorema di standardizzazione, Curry & Feys 1958; Barendregt 1984
// §13.2). Limiti di passi e di grandezza: oltre, il risultato è null (molecola che "non si forma").
// Termini: ['v', i] variabile (i ≥ 0), ['l', corpo] astrazione, ['a', f, x] applicazione. Immutabili.

export const V = (i) => ['v', i], L = (b) => ['l', b], A = (f, x) => ['a', f, x];

/** Sposta di d gli indici liberi ≥ c (Pierce 2002, TAPL §6.2.1). */
function sposta(t, d, c = 0) {
  switch (t[0]) {
    case 'v': return t[1] >= c ? V(t[1] + d) : t;
    case 'l': return L(sposta(t[1], d, c + 1));
    default: return A(sposta(t[1], d, c), sposta(t[2], d, c));
  }
}
/** Sostituzione [j ↦ s] t. */
function sost(t, j, s) {
  switch (t[0]) {
    case 'v': return t[1] === j ? s : t;
    case 'l': return L(sost(t[1], j + 1, sposta(s, 1)));
    default: return A(sost(t[1], j, s), sost(t[2], j, s));
  }
}
/** β: (λ.b) x → ↓[0 ↦ ↑x] b. */
const beta = (b, x) => sposta(sost(b, 0, sposta(x, 1)), -1);

/** Grandezza (numero di nodi). */
export function grandezza(t) { let n = 0; const p = [t]; while (p.length) { const u = p.pop(); n++; if (u[0] === 'l') p.push(u[1]); else if (u[0] === 'a') p.push(u[1], u[2]); } return n; }

/** Un passo in ordine normale; restituisce il nuovo termine o null se t è in forma normale. */
function passo(t) {
  if (t[0] === 'a') {
    if (t[1][0] === 'l') return beta(t[1][1], t[2]);
    const f = passo(t[1]); if (f) return A(f, t[2]);
    const x = passo(t[2]); return x ? A(t[1], x) : null;
  }
  if (t[0] === 'l') { const b = passo(t[1]); return b ? L(b) : null; }
  return null;
}

/** Forma normale con al più maxPassi passi β e grandezza ≤ maxGrandezza (controllata ogni `ogni` passi e alla fine);
 *  altrimenti null. */
export function normalizza(t, { maxPassi = 1000, maxGrandezza = 1000, ogni = 1 } = {}) {
  for (let k = 0; k <= maxPassi; k++) {
    if (k % ogni === 0 && grandezza(t) > maxGrandezza) return null;
    const u = passo(t); if (!u) return grandezza(t) > maxGrandezza ? null : t; t = u;
  }
  return null;
}

/** Scrittura canonica: \ per λ, indici numerici, applicazione fra parentesi. */
export function scrivi(t) {
  switch (t[0]) { case 'v': return String(t[1]); case 'l': return '\\' + scrivi(t[1]); default: return '(' + scrivi(t[1]) + ' ' + scrivi(t[2]) + ')'; }
}
/** Lettura della scrittura canonica (inversa di scrivi). */
export function leggi(s) {
  let i = 0;
  const termine = () => {
    if (s[i] === '\\') { i++; return L(termine()); }
    if (s[i] === '(') { i++; const f = termine(); i++; /* spazio */ const x = termine(); i++; /* ) */ return A(f, x); }
    let j = i; while (j < s.length && s[j] >= '0' && s[j] <= '9') j++; const v = V(Number(s.slice(i, j))); i = j; return v;
  };
  return termine();
}
/** Chiuso (nessuna variabile libera)? */
export function chiuso(t, prof = 0) { switch (t[0]) { case 'v': return t[1] < prof; case 'l': return chiuso(t[1], prof + 1); default: return chiuso(t[1], prof) && chiuso(t[2], prof); } }

/** Numerale di Church n: λf.λx.fⁿx. */
export function numerale(n) { let b = V(0); for (let k = 0; k < n; k++) b = A(V(1), b); return L(L(b)); }
