// assemblaggio.js — INDICE DI ASSEMBLAGGIO MOLECOLARE (Marshall et al. 2021, Nat Commun 12:3033; dossier
// research_notes/Ricerca e sviluppo/8_indice_assemblaggio.md). I mattoni sono i legami; l'unione sovrappone atomi; ciò che
// è stato costruito si riusa; MA è la via più corta. Grafo senza idrogeni: vertici = elemento, lati = ordine di legame.
//
// Due calcoli indipendenti:
//  - indiceAssemblaggio: ricerca esaustiva per rimozione di copie (stato = frammenti; una mossa toglie la seconda copia
//    di un sottografo connesso h e stacca la prima come frammento riusabile; risparmio |h| − 1). MA = |E| − 1 − risparmio.
//  - indiceDiretto: la definizione presa alla lettera, in avanti (serbatoio di oggetti, ogni passo unisce due oggetti del
//    serbatoio in un sottografo connesso del bersaglio); solo per grafi piccoli, serve da controllo (prova A2).
// Tutto è deterministico: ordine fisso dei lati, nessun caso.

/** Grafo: { v: [etichette dei vertici], e: [[u, w, etichetta], …] }. Le maschere dei lati sono BigInt. */
const bit = (i) => 1n << BigInt(i);
const conta = (m) => { let c = 0; while (m) { m &= m - 1n; c++; } return c; };
const lati = (m) => { const r = []; for (let i = 0; m; i++, m >>= 1n) if (m & 1n) r.push(i); return r; };

/** Incidenze vertice → lati (una volta per grafo). */
function incidenze(G) {
  if (G._inc) return G._inc;
  const inc = G.v.map(() => 0n);
  G.e.forEach(([u, w], i) => { inc[u] |= bit(i); inc[w] |= bit(i); });
  return (G._inc = inc);
}
/** Lati vicini (che condividono un vertice) del lato i. */
function viciniLato(G, i) { const inc = incidenze(G), [u, w] = G.e[i]; return (inc[u] | inc[w]) & ~bit(i); }

/** Componenti connesse (per lati) di una maschera, in ordine del lato più basso. */
export function componenti(G, m) {
  const r = [];
  while (m) {
    let c = m & -m, fronte = c;
    while (fronte) { let nuovi = 0n; for (const i of lati(fronte)) nuovi |= viciniLato(G, i); nuovi &= m & ~c; c |= nuovi; fronte = nuovi; }
    r.push(c); m &= ~c;
  }
  return r;
}

/** Tutti i sottoinsiemi connessi di lati di m con almeno `minimo` lati (enumerazione senza ripetizioni: lato minimo fisso). */
export function sottografiConnessi(G, m, minimo = 2) {
  const out = [], L = lati(m);
  for (const s of L) {
    const ammessi = m & ~(bit(s) - 1n); // solo lati ≥ s
    const visti = new Set();
    const cresci = (sub, frontiera) => {
      const k = sub.toString(); if (visti.has(k)) return; visti.add(k);
      if (conta(sub) >= minimo) out.push(sub);
      for (const i of lati(frontiera)) { const n = sub | bit(i); cresci(n, (frontiera | viciniLato(G, i)) & ammessi & ~n); }
    };
    cresci(bit(s), viciniLato(G, s) & ammessi);
  }
  return out;
}

/** Piccolo grafo di una maschera: vertici, etichette, adiacenze con etichetta del lato. */
function piccolo(G, m) {
  const idx = new Map(), adj = [], et = [];
  const vid = (x) => { if (!idx.has(x)) { idx.set(x, et.length); et.push(G.v[x]); adj.push(new Map()); } return idx.get(x); };
  for (const i of lati(m)) { const [u, w, l] = G.e[i], a = vid(u), b = vid(w); adj[a].set(b, l); adj[b].set(a, l); }
  return { et, adj };
}
/** Invariante (uguale per grafi isomorfi): etichette e gradi, poi tre giri di raffinamento alla Weisfeiler–Lehman. */
function invariante(p) {
  let col = p.et.map((e, i) => `${e}:${p.adj[i].size}`);
  for (let g = 0; g < 3; g++) col = col.map((c, i) => c + '(' + [...p.adj[i]].map(([j, l]) => `${l}-${col[j]}`).sort().join(',') + ')');
  return col.slice().sort().join('|');
}
/** Isomorfismo esatto con etichette, per ritorno sui passi. */
function isomorfi(p, q) {
  const n = p.et.length; if (n !== q.et.length) return false;
  const f = new Array(n).fill(-1), usato = new Array(n).fill(false);
  const ordine = []; { const vis = new Array(n).fill(false); for (let s = 0; s < n; s++) { if (vis[s]) continue; const c = [s]; vis[s] = true; while (c.length) { const x = c.shift(); ordine.push(x); for (const y of p.adj[x].keys()) if (!vis[y]) { vis[y] = true; c.push(y); } } } }
  const va = (k) => {
    if (k === n) return true;
    const x = ordine[k];
    for (let y = 0; y < n; y++) {
      if (usato[y] || p.et[x] !== q.et[y] || p.adj[x].size !== q.adj[y].size) continue;
      let ok = true;
      for (const [x2, l] of p.adj[x]) if (f[x2] >= 0 && q.adj[y].get(f[x2]) !== l) { ok = false; break; }
      if (!ok) continue;
      f[x] = y; usato[y] = true; if (va(k + 1)) return true; f[x] = -1; usato[y] = false;
    }
    return false;
  };
  return va(0);
}

/** Classi di isomorfismo di una lista di maschere: [{ rap, membri: [maschere] }], in ordine di prima comparsa. */
function classi(G, maschere) {
  const perInv = new Map(), out = [];
  for (const m of maschere) {
    const p = piccolo(G, m), k = conta(m) + '#' + invariante(p);
    let lista = perInv.get(k); if (!lista) perInv.set(k, (lista = []));
    let c = lista.find((c) => isomorfi(c.p, p));
    if (!c) { c = { rap: m, p, membri: [] }; lista.push(c); out.push(c); }
    c.membri.push(m);
  }
  return out;
}

/** Indice di assemblaggio per rimozione di copie, esatto (ricerca esaustiva con memoria). */
export function indiceAssemblaggio(G) {
  const E = G.e.length; if (E === 0) return 0;
  const memo = new Map();
  const risparmio = (stato) => {
    const fr = stato.filter((f) => conta(f) >= 2).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    const chiave = fr.join(','); if (memo.has(chiave)) return memo.get(chiave);
    const occ = []; fr.forEach((f, k) => { for (const s of sottografiConnessi(G, f)) occ.push(s); });
    const dove = (s) => fr.findIndex((f) => (f & s) === s);
    let meglio = 0;
    for (const c of classi(G, occ)) {
      const M = c.membri, h = conta(c.rap) - 1;
      if (M.length < 2) continue;
      for (let i = 0; i < M.length; i++) for (let j = 0; j < M.length; j++) {
        const a = M[i], b = M[j]; if (i === j || (a & b)) continue;
        const fa = dove(a), fb = dove(b), nuovo = [];
        fr.forEach((f, k) => {
          if (k !== fa && k !== fb) { nuovo.push(f); return; }
          let resto = f; if (k === fa) resto &= ~a; if (k === fb) resto &= ~b;
          nuovo.push(...componenti(G, resto));
        });
        nuovo.push(a);
        const r = h + risparmio(nuovo); if (r > meglio) meglio = r;
      }
    }
    memo.set(chiave, meglio); return meglio;
  };
  const tutto = (1n << BigInt(E)) - 1n;
  return E - 1 - risparmio(componenti(G, tutto));
}

/** Indice per definizione diretta (in avanti, ricerca in ampiezza sui serbatoi). Solo per grafi piccoli (≲ 8 lati). */
export function indiceDiretto(G) {
  const E = G.e.length; if (E <= 1) return 0;
  const tutto = (1n << BigInt(E)) - 1n;
  const cl = classi(G, sottografiConnessi(G, tutto, 1));
  const classeDi = new Map(); cl.forEach((c, k) => c.membri.forEach((m) => classeDi.set(m.toString(), k)));
  const bersaglio = classeDi.get(tutto.toString());
  // per ogni classe C: le coppie (A, B) di classi tali che un rappresentante di C si divide in una copia di A e una di B
  const unioni = cl.map((c) => {
    const s = new Set(), m = c.rap;
    for (const x of sottografiConnessi(G, m, 1)) { const y = m & ~x; if (!y || componenti(G, y).length !== 1) continue; s.add(classeDi.get(x.toString()) + ',' + classeDi.get(y.toString())); }
    return [...s].map((t) => t.split(',').map(Number));
  });
  let serb = 0n; cl.forEach((c, k) => { if (conta(c.rap) === 1) serb |= bit(k); });
  let livello = [serb]; const visti = new Set([serb.toString()]);
  for (let passi = 1; passi < E; passi++) {
    const prossimo = [];
    for (const p of livello) for (let k = 0; k < cl.length; k++) {
      if (p & bit(k)) continue;
      if (!unioni[k].some(([a, b]) => (p & bit(a)) && (p & bit(b)))) continue;
      if (k === bersaglio) return passi;
      const q = p | bit(k), t = q.toString(); if (!visti.has(t)) { visti.add(t); prossimo.push(q); }
    }
    livello = prossimo;
  }
  return E - 1;
}

/** Catena di n legami identici (A1). */
export const catena = (n, elem = 'C', ordine = 1) => ({ v: Array.from({ length: n + 1 }, () => elem), e: Array.from({ length: n }, (_, i) => [i, i + 1, ordine]) });

/** Aspirina senza idrogeni, forma di Kekulé (A3): 9 C, 4 O, 13 legami. */
export function aspirina() {
  // 0–5 anello; 6 C carbossilico, 7 =O, 8 –OH; 9 O estere, 10 C acetile, 11 =O, 12 CH3
  const v = ['C', 'C', 'C', 'C', 'C', 'C', 'C', 'O', 'O', 'O', 'C', 'O', 'C'];
  const e = [[0, 1, 2], [1, 2, 1], [2, 3, 2], [3, 4, 1], [4, 5, 2], [5, 0, 1], [0, 6, 1], [6, 7, 2], [6, 8, 1], [1, 9, 1], [9, 10, 1], [10, 11, 2], [10, 12, 1]];
  return { v, e };
}
