// tratti.js — I CARATTERI DI OGNI SPECIE, EREDITATI LUNGO L'ALBERO E TIRATI DALLA SELEZIONE. Dossier 24.
//
// Una specie non è un corpo di catalogo scalato: è la punta di una linea che dalla radice della sua nicchia arriva a oggi, e lungo
// la strada i suoi caratteri sono cambiati. La regola (Ornstein–Uhlenbeck sull'albero: Hansen 1997, Evolution 51, 1341; Butler e
// King 2004 [R]): lungo ogni ramo un carattere x deriva a caso (σ) ed è tirato verso l'ottimo θ della nicchia (α):
//     dx = α(θ − x)dt + σ dW.
// Due specie sorelle condividono la strada fino al loro antenato comune e poi si separano: più antico l'antenato, più diverse.
// L'ottimo θ lo dà la fisica (la comunità e il corpo calcolato per la nicchia); i due parametri adattabili sono la DERIVA (lo scarto
// tipico dall'ottimo, σ/√(2α), in unità del carattere) e la MEMORIA (il tempo in cui la selezione dimezza uno scarto, ln 2/α, Ma).
//
// CALCOLO PIGRO, ESATTO SULL'ALBERO DI albero_vita.js. Nell'albero dei viventi in fila (Lambert e Stadler 2013) la linea della specie
// i si stacca da quella di i − 1 alla profondità H(i−1); la linea 0 viene dalla radice. Il valore della linea di i a una profondità h
// è: sul suo ramo se h < H(i−1), altrimenti quello della linea della specie più a sinistra il cui ramo arriva a h (la prima a sinistra
// con H > h: ricerca binaria sui massimi dell'albero). Lungo un ramo il valore si costruisce a metà successive (ponte di OU in tempo
// vero) con i numeri di serie(indirizzo, 'vita/tratti/…'): ogni punto del ramo ha sempre lo
// stesso valore, chiunque lo chieda e in qualunque ordine. Costo per specie: O(log² N) domande all'albero.
import { serie } from '../camera/eredita.js';

const LIVELLI = 40; // metà successive del ramo: oltre (4500 Ma / 2^40 ≈ 15 minuti) interpolazione lineare
const normale = (u, k) => { const a = u(2 * k) || 1e-300, b = u(2 * k + 1); return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * b); };

/**
 * albero: da alberoVita (T, foglie, antenato); indirizzo: dove stanno i suoi numeri; theta: l'ottimo (vettore);
 * deriva: scarto tipico dall'ottimo (vettore o numero); memoria: Ma per dimezzare uno scarto; x0: i caratteri alla radice (θ se manca)
 * → { tratto(i) → vettore dei caratteri della specie i, linea(i, h) → i caratteri della sua linea alla profondità h }
 */
export function trattiSullAlbero(albero, indirizzo, { theta, deriva = 0.3, memoria = 10, x0 = null, salti = null }) {
  // salti (facoltativo): { ritmo (salti per Ma lungo una linea), zona0, theta(zona) → ottimo, scegli(zona, u) → zona nuova }.
  // LA NICCHIA STESSA EVOLVE: lungo una linea, a istanti di Poisson (Simpson 1944, zone adattative; Hansen 1997 con i regimi che
  // cambiano sull'albero; Uyeda e Harmon 2014, bayou [R]), la linea entra in un'altra nicchia, e da lì il suo ottimo è quello della
  // nicchia nuova. Quale nicchia sia possibile non lo dice tratti.js: lo dice chi chiama (la fisica del luogo). Con ritmo 0 o senza
  // salti tutto è identico a prima, numero per numero.
  const d = theta.length, alfa = Math.LN2 / memoria, sd = Array.isArray(deriva) ? deriva : theta.map(() => deriva)
  const T = albero.T, N = albero.foglie, Hm = new Map(), Vm = new Map(), Sm = new Map(), Tz = new Map();
  const ritmo = salti?.ritmo ?? 0, thetaDi = (z) => { if (!salti || z === salti.zona0) return theta; const k = typeof z === 'object' ? JSON.stringify(z) : String(z); if (!Tz.has(k)) Tz.set(k, salti.theta(z)); return Tz.get(k); };
  const H = (k) => { if (!Hm.has(k)) Hm.set(k, albero.antenato(k, k + 1)); return Hm.get(k); };
  const inizio = (i) => (i > 0 ? H(i - 1) : T); // la profondità a cui il ramo di i si stacca
  // la prima specie a sinistra di i (k < i) con H(k) > h: antenato(a, i) = max H(a..i−1) cala con a
  const prima = (i, h) => { if (i === 0 || albero.antenato(0, i) <= h) return -1; let lo = 0, hi = i - 1; while (lo < hi) { const m = Math.floor((lo + hi + 1) / 2); if (albero.antenato(m, i) > h) lo = m; else hi = m - 1; } return lo; };
  // il valore sul ramo di i, carattere q, dopo un tempo u dall'inizio (lungo U), partendo da y0 = x − θ: ponte di OU a metà successive
  // in tempo vero. Dati gli estremi, il punto di mezzo è gaussiano: a priori da sinistra N(e₁y_a, v₁), e y_b ~ N(e₂y_m, v₂); quindi
  // precisione 1/v₁ + e₂²/v₂ e media (e₁y_a/v₁ + e₂y_b/v₂)/precisione — esatto e stabile per rami lunghi quanto si vuole.
  const v = (q, t) => sd[q] * sd[q] * -Math.expm1(-2 * alfa * t), e = (t) => Math.exp(-alfa * t);
  const chiave = (i, q, s) => `vita/tratti/ramo ${i}/${q}${s ? `/salto ${s}` : ''}`;
  const fineSeg = (i, q, s, U, y0) => e(U) * y0 + Math.sqrt(v(q, U)) * normale(serie(indirizzo, chiave(i, q, s)), 0);
  const ponte = (i, q, s, U, u, y0) => {
    const z = serie(indirizzo, chiave(i, q, s)); let a = 0, b = U, ya = y0, yb = e(U) * y0 + Math.sqrt(v(q, U)) * normale(z, 0), idx = 1;
    for (let l = 0; l < LIVELLI && b - a > 0; l++) {
      const m = (a + b) / 2, e1 = e(m - a), v1 = v(q, m - a), e2 = e(b - m), v2 = v(q, b - m), P = 1 / v1 + (e2 * e2) / v2, ym = (e1 * ya / v1 + e2 * yb / v2) / P + normale(z, idx) / Math.sqrt(P);
      if (u < m) { b = m; yb = ym; idx = 2 * idx; } else { a = m; ya = ym; idx = 2 * idx + 1; }
    }
    return b > a ? ya + ((yb - ya) * (u - a)) / (b - a) : ya;
  };
  // i salti sul ramo di i: le profondità (dalla più antica) e le nicchie in cui la linea entra; il primo tratto è nella nicchia di partenza
  const saltiDel = (i) => {
    if (Sm.has(i)) return Sm.get(i);
    const U = inizio(i), out = []; if (ritmo > 0) { const u = serie(indirizzo, `vita/tratti/salti ${i}`); let z = partenza(i).zona, h = U;
      for (let k = 0; ; k++) { h -= -Math.log(u(2 * k) || 1e-300) / ritmo; if (!(h > 0)) break; const nz = salti.scegli(z, u(2 * k + 1)); if (nz === z || nz == null) continue; z = nz; out.push({ h, zona: z }); } }
    Sm.set(i, out); return out;
  };
  const sulRamo = (i, h) => { // i caratteri (e la nicchia) sul ramo di i alla profondità h (h ≤ inizio(i))
    const p = partenza(i), U = inizio(i), S = saltiDel(i); let x = p.x, z = p.zona, top = U;
    for (let s = 0; s <= S.length; s++) {
      const fondo = s < S.length ? S[s].h : 0, L = top - fondo, th = thetaDi(z);
      if (h >= fondo) return { x: th.map((t, q) => t + ponte(i, q, s, L, Math.min(L, Math.max(0, top - h)), x[q] - t)), zona: z, salti: s };
      x = th.map((t, q) => t + fineSeg(i, q, s, L, x[q] - t)); z = S[s].zona; top = fondo;
    }
  };
  const lineaZ = (i, h) => sulRamo(prima(i, h) + 1, h); // la linea di i a profondità h corre sul ramo della prima specie a sinistra che ci arriva
  function partenza(i) { // i caratteri e la nicchia dove il ramo di i si stacca
    if (Vm.has(i)) return Vm.get(i);
    const v = i === 0 ? { x: x0 ?? theta, zona: salti?.zona0 ?? null } : lineaZ(i - 1, H(i - 1)); Vm.set(i, v); return v;
  }
  const controlla = (i) => { if (!(Number.isInteger(i) && i >= 0 && i < N)) throw new Error(`le specie vanno da 0 a ${N - 1}`); };
  const tratto = (i) => { controlla(i); return sulRamo(i, 0).x; };
  const specie = (i) => { controlla(i); const r = sulRamo(i, 0); return { x: r.x, zona: r.zona, salti: r.salti }; }; // con la nicchia in cui vive oggi
  const linea = (i, h) => lineaZ(i, h).x;
  return { tratto, specie, linea, nicchia: (i, h) => lineaZ(i, h).zona, alfa, sigma: sd.map((x) => x * Math.sqrt(2 * alfa)), deriva: sd, memoria, ritmo };
}

// IL POSTO NELLA NICCHIA. Una linea non entra in una nicchia piena: entra dove c'è posto. La regola (Metropolis, Hastings 1970 [R]):
// dalla nicchia a si propone la nicchia b con probabilità vicino(a, b)/V (V costante, il più grande Σ_b vicino(a, b): la proposta è
// simmetrica) e la si accetta con probabilità min(1, posto(b)/posto(a)). La catena ha come equilibrio esatto π(b) ∝ posto(b): sui
// tempi lunghi le specie si spartiscono le nicchie quanto ognuna ne regge (popolazione minima vitale), mentre sui tempi corti i salti
// restano tra nicchie vicine e le sorelle restano insieme. vicino: matrice simmetrica ≥ 0; posto: vettore > 0.
// → scegli(z, u) per tratti.js (restare è un salto mancato) e il ritmo efficace massimo (frazione di ritmo che diventa un tentativo).
export function scegliConPosto(vicino, posto) {
  const n = posto.length, V = Math.max(...vicino.map((r) => r.reduce((p, q) => p + q, 0)));
  return (z, u) => {
    if (!(V > 0)) return z; let x = u * V;
    for (let b = 0; b < n; b++) { if (b === z) continue; const w = vicino[z][b]; if (x < w) { const acc = Math.min(1, posto[b] / posto[z]); return x / w < acc ? b : z; } x -= w; }
    return z; // nessuna proposta: resta
  };
}
