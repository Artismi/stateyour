// AMPLIFICAZIONE DEL TERRENO DA ESEMPI VERI (dossier 24). La simulazione decide la forma grande (sopra ~scalaBassa: dove
// stanno massicci, valli, pareti); il dettaglio sotto quella scala viene da rilievi laser veri (LiDAR 2,5 m della
// Provincia di Bolzano, CC0), a pezzi: per ogni finestra del bersaglio si sceglie la finestra d'esempio con la forma
// grande più simile (pendenza, curvatura, frazione di pareti), la si ruota perché la sua linea di massima pendenza
// coincida, e se ne somma la parte fine. Scelta e rotazione dipendono dal seme (l'indirizzo): niente è a caso puro.
// Metodo: sovrapposizione al 50 % con finestre sin·sin (Σa² = 1: la varianza del dettaglio non cala nelle giunte), come
// nella sintesi di tessiture per esempi (Efros e Freeman 2001) e nell'amplificazione di terreni (Guérin e altri 2016)
// [a memoria per i riferimenti; le formule sono queste].
// Limite dichiarato: le giunte fra pezzi non cercano il taglio di minimo errore; una parete può finire a metà finestra.

function sfoca(Z, n, sigma) {
  const r = Math.ceil(3 * sigma), k = new Float32Array(2 * r + 1); let s = 0;
  for (let i = -r; i <= r; i++) { k[i + r] = Math.exp(-(i * i) / (2 * sigma * sigma)); s += k[i + r]; }
  for (let i = 0; i < k.length; i++) k[i] /= s;
  const T = new Float32Array(n * n), O = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let a = 0; for (let q = -r; q <= r; q++) a += k[q + r] * Z[j * n + Math.min(n - 1, Math.max(0, i + q))]; T[j * n + i] = a; }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let a = 0; for (let q = -r; q <= r; q++) a += k[q + r] * T[Math.min(n - 1, Math.max(0, j + q)) * n + i]; O[j * n + i] = a; }
  return O;
}
const hash = (a, b, c) => { let v = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791)) >>> 0; v ^= v >>> 13; v = Math.imul(v, 0x5bd1e995) >>> 0; v = (v ^ (v >>> 15)) >>> 0; return v / 4294967296; };

// caratteri della forma grande in una finestra di raggio R attorno a (ci, cj): pendenza media (vettore), curvatura, pareti
function caratteri(L, Z, n, dx, ci, cj, R) {
  let gx = 0, gy = 0, cu = 0, par = 0, c = 0; const tan60 = Math.tan(Math.PI / 3);
  for (let j = cj - R; j <= cj + R; j += 2) for (let i = ci - R; i <= ci + R; i += 2) {
    if (i < 1 || j < 1 || i >= n - 1 || j >= n - 1) continue; const k = j * n + i;
    gx += (L[k + 1] - L[k - 1]) / (2 * dx); gy += (L[k + n] - L[k - n]) / (2 * dx);
    cu += (L[k + 1] + L[k - 1] + L[k + n] + L[k - n] - 4 * L[k]) / (dx * dx);
    if (Z) { const sx = (Z[k + 1] - Z[k - 1]) / (2 * dx), sy = (Z[k + n] - Z[k - n]) / (2 * dx); if (Math.hypot(sx, sy) > tan60) par++; }
    c++; }
  return { g: Math.hypot(gx, gy) / c, th: Math.atan2(gy, gx), cu: cu / c, par: par / c };
}

// esemplari: [{Z: Float32Array, M: Uint8Array (1 = valido), n}], tutti al passo dx del bersaglio.
// Due scale: fuori dai massicci il dettaglio sotto scalaBassa (valli, creste, canali); dove la simulazione ha pareti
// (frazione > sogliaMassiccio nella finestra) tutto sotto scalaMassiccio, cioè anche la forma del massiccio vero: pareti
// di 500–1000 m, circhi, torri. La forma grande sopra quella scala resta della simulazione. Soglie [DEBOLI].
export function amplifica({ Z, n, dx, esemplari, scalaBassa = 600, scalaMassiccio = 1500, sogliaMassiccio = 0.02, P = 256, seme = 1, migliori = 6, pesi = { g: 0.08, cu: 2e-4, par: 0.05 }, parT = null }) {
  const R = P >> 1, Rv = Math.ceil(0.72 * P), scale = [scalaBassa, scalaMassiccio];
  const LT = scale.map((sc) => sfoca(Z, n, sc / (2 * dx)));
  const cand = [[], []];
  esemplari.forEach((E, e) => {
    const ZM = new Float32Array(E.n * E.n), MM = new Float32Array(E.n * E.n); for (let k = 0; k < ZM.length; k++) { ZM[k] = E.Z[k] * E.M[k]; MM[k] = E.M[k]; }
    const S = new Float64Array((E.n + 1) * (E.n + 1)); for (let j = 0; j < E.n; j++) for (let i = 0; i < E.n; i++) S[(j + 1) * (E.n + 1) + i + 1] = E.M[j * E.n + i] + S[j * (E.n + 1) + i + 1] + S[(j + 1) * (E.n + 1) + i] - S[j * (E.n + 1) + i];
    const somma = (i0, j0, i1, j1) => S[j1 * (E.n + 1) + i1] - S[j0 * (E.n + 1) + i1] - S[j1 * (E.n + 1) + i0] + S[j0 * (E.n + 1) + i0];
    E.L = []; E.D = [];
    scale.forEach((sc, m) => {
      // sfocatura normalizzata sui soli dati validi: le zone riempite non contaminano la forma grande vicino ai bordi
      const sig = sc / (2 * dx), A = sfoca(ZM, E.n, sig), Bm = sfoca(MM, E.n, sig), L = new Float32Array(E.n * E.n), D = new Float32Array(E.n * E.n);
      for (let k = 0; k < L.length; k++) { L[k] = Bm[k] > 1e-3 ? A[k] / Bm[k] : E.Z[k]; D[k] = E.Z[k] - L[k]; }
      E.L[m] = L; E.D[m] = D;
      for (let cj = Rv; cj < E.n - Rv; cj += P >> 3) for (let ci = Rv; ci < E.n - Rv; ci += P >> 3) {
        if (somma(ci - Rv, cj - Rv, ci + Rv, cj + Rv) < (2 * Rv) * (2 * Rv)) continue;
        cand[m].push({ e, ci, cj, ...caratteri(L, E.Z, E.n, dx, ci, cj, R) }); }
    });
  });
  if (!cand[0].length) throw new Error('nessuna finestra valida negli esempi');
  const D = new Float32Array(n * n), B = new Float32Array(n * n), scelte = [];
  for (let cj = 0, bj = 0; cj <= n; cj += R, bj++) for (let ci = 0, bi = 0; ci <= n; ci += R, bi++) {
    let pv = 0;
    if (parT) { let s = 0, c = 0; for (let j = Math.max(0, cj - R); j < Math.min(n, cj + R); j += 2) for (let i = Math.max(0, ci - R); i < Math.min(n, ci + R); i += 2) { s += parT[j * n + i]; c++; } pv = c ? s / c : 0; }
    const m = pv > sogliaMassiccio && cand[1].length ? 1 : 0;
    const t = caratteri(LT[m], null, n, dx, Math.min(n - 2, Math.max(1, ci)), Math.min(n - 2, Math.max(1, cj)), R);
    if (!parT) pv = t.g > 0.6 ? 0.08 * (t.g - 0.6) / 0.4 : 0; // senza indicazione: pareti dove la forma grande è ripida (DEBOLE)
    // nel massiccio si vuole un massiccio vero: almeno il 5 % di pareti nella finestra d'esempio (DEBOLE)
    const pvol = m ? Math.max(pv, 0.05) : pv;
    const best = [], C = cand[m];
    for (let q = 0; q < C.length; q++) { const c = C[q];
      const d = ((c.g - t.g) / pesi.g) ** 2 + ((c.cu - t.cu) / pesi.cu) ** 2 + ((c.par - pvol) / pesi.par) ** 2;
      if (best.length < migliori || d < best[best.length - 1].d) { best.push({ d, q }); best.sort((a, b) => a.d - b.d); if (best.length > migliori) best.pop(); } }
    // il fine (sotto scalaBassa) si somma con peso a; la banda fra le due scale fa parte della forma grande e si sfuma con a²
    const c = C[best[Math.floor(hash(bi, bj, seme) * best.length)].q], E = esemplari[c.e], ED = E.D[0];
    const phi = (t.g > 0.03 && c.g > 0.03 ? t.th - c.th : 2 * Math.PI * hash(bj, bi, seme + 7)), co = Math.cos(phi), si = Math.sin(phi);
    scelte.push({ ci, cj, es: c.e, ei: c.ci, ej: c.cj, phi, scala: scale[m] });
    for (let v = -R; v < R; v++) for (let u = -R; u < R; u++) {
      const i = ci + u, j = cj + v; if (i < 0 || j < 0 || i >= n || j >= n) continue;
      const a = Math.sin(Math.PI * (u + R) / P) * Math.sin(Math.PI * (v + R) / P);
      // rotazione inversa: dal bersaglio all'esempio
      const x = c.ci + co * u + si * v, y = c.cj - si * u + co * v, i0 = Math.floor(x), j0 = Math.floor(y), fx = x - i0, fy = y - j0, k = j0 * E.n + i0;
      const bil = (F) => (F[k] * (1 - fx) + F[k + 1] * fx) * (1 - fy) + (F[k + E.n] * (1 - fx) + F[k + E.n + 1] * fx) * fy;
      D[j * n + i] += a * bil(ED);
      B[j * n + i] += a * a * (m ? LT[1][j * n + i] + bil(E.L[0]) - bil(E.L[1]) : LT[0][j * n + i]); }
  }
  const out = new Float32Array(n * n); for (let k = 0; k < out.length; k++) out[k] = B[k] + D[k];
  return { Z: out, bassa: B, dettaglio: D, scelte };
}
