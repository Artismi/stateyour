// sagoma.js — il giudice del moscerino: quanto un indirizzo di forma somiglia a come le persone disegnano una parola.
//
// Le persone disegnano di fronte (Quick, Draw!): la sagoma piena di una parola dice, cella per cella, quanta gente ha
// riempito quel punto. L'indirizzo è solido; lo si guarda di fronte, lungo y: x a destra, z in alto, il quadro è
// [-1, 1]² come il riquadro del disegno (che tiene le proporzioni: il lato lungo tocca i bordi).
//
// Il moscerino scrive con pochi PEZZI, ognuno una primitiva dell'alfabeto posata nel piano di fronte (y = 0):
//   box    box(w, d, h)                     d è la profondità (se manca, uguale alla larghezza)
//   cyl    cyl(w/2, h)                      in piedi, lungo z
//   sfera  sphere(w/2)
//   cono   revolve([(w/2, -h/2), (k·w/2, h/2)])   un tronco di cono: k = 0 punta, k = 1 cilindro, k > 1 svasato
// Di fronte un box e un cyl fanno lo stesso rettangolo: li distingue solo il peso in bit e la forma in 3D, che il
// secondo giudice (voto3d) confronta con l'immagine mentale del disegno (occhio.js).
//
// Il VOTO è in bit, come nel decodificatore (decodifica3d.js): i bit dell'indirizzo (alfabeto.peso) più i bit per dire
// dove la sua sagoma sbaglia rispetto al disegno (bitInsieme dello scarto morbido). Vince l'indirizzo che, insieme ai
// suoi errori, si scrive più corto: un pezzo in più vale se toglie più errori di quanto costa scriverlo.
import * as A from './alfabeto.js';
import { bitInsieme } from './decodifica3d.js';

export const TIPI_PEZZO = Object.freeze(['box', 'cyl', 'sfera', 'cono']);

// ---------- il bersaglio: la sagoma della parola, riga 0 in alto. Una cella è dentro se la maggioranza di chi ha
// disegnato l'ha riempita (come la lettura a celle doppie del decodificatore, t ≥ ½). La media sfumata come bersaglio
// non va: anche la forma giusta sbaglierebbe di mezzo in ogni cella incerta, e il voto non distinguerebbe più niente.
export function densita(voce) {
  const b = typeof Buffer !== 'undefined' ? Buffer.from(voce.sagoma, 'base64') : Uint8Array.from(atob(voce.sagoma), (c) => c.charCodeAt(0));
  const T = new Float32Array(voce.n * voce.n);
  for (let i = 0; i < T.length; i++) T[i] = b[i] / 255;
  return T;
}
export const bersaglio = (voce) => densita(voce).map((t) => (t >= 0.5 ? 1 : 0));

// la grana dei numeri: quella della cella del quadro (come granaDi(h) nel decodificatore)
export const granaQuadro = (n) => A.granaDi(2 / n);

// ---------- i pezzi, alla grana: è la forma scritta, non quella pensata, a essere giudicata
export function quantizzaPezzi(pezzi, q) {
  const Q = (x) => A.quantizza(x, q);
  return pezzi.map((p) => ({ tipo: p.tipo, cx: Q(p.cx), cz: Q(p.cz), w: Math.max(q, Q(p.w)), d: Math.max(q, Q(p.d ?? p.w)), h: Math.max(q, Q(p.h)), k: p.tipo === 'cono' ? Q(p.k) : 1 }));
}

export function alberoDaPezzi(pezzi) {
  let albero = null;
  for (const p of pezzi) {
    const r = p.w / 2;
    const prim = p.tipo === 'box' ? A.box(p.w, p.d ?? p.w, p.h)
      : p.tipo === 'cyl' ? A.cyl(r, p.h)
        : p.tipo === 'sfera' ? A.sfera(r)
          : A.tornio([[r, -p.h / 2], [p.k * r, p.h / 2]]);
    const n = A.posa(prim, [p.cx, 0, p.cz]);
    albero = albero ? A.unisci(albero, n) : n;
  }
  return albero;
}

// ---------- la sagoma di fronte, a copertura morbida (mezza cella di sfumatura sul bordo)
// la distanza (negativa dentro) della proiezione di un pezzo nel piano x-z
function distanza2D(p, x, z) {
  const X = Math.abs(x - p.cx), Z = z - p.cz, hh = p.h / 2;
  if (p.tipo === 'sfera') return Math.hypot(X, Z) - p.w / 2;
  if (p.tipo === 'cono') {
    const r0 = p.w / 2, r1 = p.k * r0, t = Z < -hh ? 0 : Z > hh ? 1 : (Z + hh) / p.h, hw = r0 + (r1 - r0) * t;
    const pend = (r1 - r0) / p.h, c = 1 / Math.sqrt(1 + pend * pend);
    return Math.max(Math.abs(Z) - hh, (X - hw) * c);
  }
  const dx = X - p.w / 2, dz = Math.abs(Z) - hh;
  const ox = dx > 0 ? dx : 0, oz = dz > 0 ? dz : 0, m = dx > dz ? dx : dz;
  return Math.sqrt(ox * ox + oz * oz) + (m < 0 ? m : 0);
}

export function sagomaPezzi(pezzi, n, S = new Float32Array(n * n)) {
  S.fill(0);
  const passo = 2 / n;
  for (const p of pezzi) {
    // solo le celle del riquadro del pezzo (più un margine di una cella)
    const r = Math.max(p.w / 2, p.tipo === 'cono' ? p.k * p.w / 2 : 0), hz = p.tipo === 'sfera' ? p.w / 2 : p.h / 2;
    const i0 = Math.max(0, Math.floor((p.cx - r + 1) / passo) - 1), i1 = Math.min(n - 1, Math.ceil((p.cx + r + 1) / passo) + 1);
    const j0 = Math.max(0, Math.floor((1 - p.cz - hz) / passo) - 1), j1 = Math.min(n - 1, Math.ceil((1 - p.cz + hz) / passo) + 1);
    for (let j = j0; j <= j1; j++) {
      const z = 1 - (j + 0.5) * passo;
      for (let i = i0; i <= i1; i++) {
        const c = 0.5 - distanza2D(p, -1 + (i + 0.5) * passo, z) / passo;
        if (c > 0) { const k = j * n + i, v = c < 1 ? c : 1; if (v > S[k]) S[k] = v; }
      }
    }
  }
  return S;
}

// la stessa sagoma presa dal campo 3D (per le prove: il disegno a mano deve dire quello che dice il solido)
export function sagomaAlbero(albero, n, strati = 24) {
  const f = A.compila(albero), S = new Float32Array(n * n), passo = 2 / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = -1 + (i + 0.5) * passo, z = 1 - (j + 0.5) * passo;
    for (let s = 0; s < strati; s++) if (f(x, -1 + (s + 0.5) * 2 / strati, z) <= 0) { S[j * n + i] = 1; break; }
  }
  return S;
}

// ---------- il voto
export function voto(pezzi, T, n, S = null) {
  const q = granaQuadro(n), P = quantizzaPezzi(pezzi, q), albero = alberoDaPezzi(P);
  S = sagomaPezzi(P, n, S ?? undefined);
  let E = 0, I = 0, U = 0;
  for (let k = 0; k < T.length; k++) {
    const s = S[k], t = T[k];
    E += Math.abs(s - t); I += Math.min(s, t); U += Math.max(s, t);
  }
  const indirizzo = albero ? A.peso(albero, q) : 1, residuo = bitInsieme(Math.min(E, T.length / 2), T.length);
  // (oltre metà delle celle sbagliate il conto dei sottoinsiemi tornerebbe a scendere: la forma rovesciata, giusta solo
  // dove non c'è niente, costerebbe poco. Si ferma al massimo: sbagliare più di metà vale quanto sbagliarne metà.)
  return { bit: indirizzo + residuo, indirizzo, residuo, iou: U > 0 ? I / U : 1, albero, pezzi: P, q };
}

// ---------- in 3D: i pezzi a cubetti (stesso indice di occhio.voxel), a copertura morbida
// la distanza (negativa dentro) di un pezzo, nel suo riferimento (centro in cx, 0, cz): le stesse formule di alfabeto.compila
function distanza3D(p, x, y, z) {
  const r = p.w / 2, hh = p.h / 2;
  if (p.tipo === 'sfera') return Math.sqrt(x * x + y * y + z * z) - r;
  if (p.tipo === 'box') {
    const qx = Math.abs(x) - r, qy = Math.abs(y) - (p.d ?? p.w) / 2, qz = Math.abs(z) - hh;
    const ox = qx > 0 ? qx : 0, oy = qy > 0 ? qy : 0, oz = qz > 0 ? qz : 0, m = Math.max(qx, qy, qz);
    return Math.sqrt(ox * ox + oy * oy + oz * oz) + (m < 0 ? m : 0);
  }
  const rho = Math.sqrt(x * x + y * y);
  if (p.tipo === 'cyl') {
    const dr = rho - r, dz = Math.abs(z) - hh, or = dr > 0 ? dr : 0, oz = dz > 0 ? dz : 0, m = dr > dz ? dr : dz;
    return Math.sqrt(or * or + oz * oz) + (m < 0 ? m : 0);
  }
  // il tronco di cono come revolve a due punti
  const zc = z < -hh ? -hh : z > hh ? hh : z, R = r + (p.k * r - r) * (zc + hh) / p.h, dz = Math.abs(z) - hh, rr = rho - R;
  if (dz > 0) return rr > 0 ? Math.sqrt(rr * rr + dz * dz) : dz;
  return Math.max(rr, dz);
}

export function voxelPezzi(pezzi, m, V = new Float32Array(m * m * m)) {
  V.fill(0);
  const passo = 2 / m, cella = (v) => Math.floor((v + 1) / passo);
  for (const p of pezzi) {
    const r = Math.max(p.w / 2, p.tipo === 'cono' ? p.k * p.w / 2 : 0), ry = p.tipo === 'box' ? (p.d ?? p.w) / 2 : r, hz = p.tipo === 'sfera' ? p.w / 2 : p.h / 2;
    const i0 = Math.max(0, cella(p.cx - r) - 1), i1 = Math.min(m - 1, cella(p.cx + r) + 1);
    const k0 = Math.max(0, cella(-ry) - 1), k1 = Math.min(m - 1, cella(ry) + 1);
    const j0 = Math.max(0, cella(-(p.cz + hz)) - 1), j1 = Math.min(m - 1, cella(-(p.cz - hz)) + 1);
    for (let j = j0; j <= j1; j++) {
      const z = 1 - (j + 0.5) * passo - p.cz;
      for (let i = i0; i <= i1; i++) {
        const x = -1 + (i + 0.5) * passo - p.cx, base = (j * m + i) * m;
        for (let k = k0; k <= k1; k++) {
          const c = 0.5 - distanza3D(p, x, -1 + (k + 0.5) * passo, z) / passo;
          if (c > 0) { const v = c < 1 ? c : 1; if (v > V[base + k]) V[base + k] = v; }
        }
      }
    }
  }
  return V;
}

// il voto in 3D: come voto(), ma il bersaglio è l'immagine mentale a cubetti (occhio.voxel) e gli errori si contano
// tra i cubetti. La grana dei numeri resta quella del disegno (n), perché l'indirizzo è lo stesso.
export function voto3d(pezzi, V, m, n = m, X = null) {
  const q = granaQuadro(n), P = quantizzaPezzi(pezzi, q), albero = alberoDaPezzi(P);
  X = voxelPezzi(P, m, X ?? undefined);
  let E = 0, I = 0, U = 0;
  for (let k = 0; k < V.length; k++) {
    const s = X[k], t = V[k];
    E += Math.abs(s - t); I += Math.min(s, t); U += Math.max(s, t);
  }
  const indirizzo = albero ? A.peso(albero, q) : 1, residuo = bitInsieme(Math.min(E, V.length / 2), V.length);
  return { bit: indirizzo + residuo, indirizzo, residuo, iou: U > 0 ? I / U : 1, albero, pezzi: P, q };
}

export const testoPezzi = (pezzi, n, nome = 'forma') => {
  const q = granaQuadro(n), albero = alberoDaPezzi(quantizzaPezzi(pezzi, q));
  return albero ? A.scrivi(albero, { q, nome }) : `${nome} = (niente)`;
};
