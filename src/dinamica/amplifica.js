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

// MASSICCI A PARETI VERTICALI (dossier 24). La simulazione dice dove affiora la roccia dura (dolomia, a blocchi): il suo
// bordo è una parete. A 100 m la simulazione lo tratta come una rampa di qualche cella; qui si separano due superfici lisce,
// - dura: l'altopiano, esteso oltre il bordo con la sola media delle celle dure (convoluzione normalizzata);
// - tenera: il basamento, esteso sotto il massiccio con la media delle celle tenere;
// le si amplifica a parte, e il bordo (contorno 0,5 dell'indicatore di roccia dura, frastagliato da un rumore stirato lungo le
// due famiglie di giunti: torri, speroni, canali) diventa un salto verticale. Al piede una falda di ghiaione a 35° alta una
// frazione della parete, più alta sotto i canali [a memoria: falde dolomitiche 30–38°, alte 1/4–1/2 della parete; DEBOLE].
export function separaMassiccio({ Z, duro, n, dx, sigma = 150 }) {
  const s = sigma / dx, M = Float32Array.from(duro), ZM = new Float32Array(n * n), ZT = new Float32Array(n * n), T = new Float32Array(n * n);
  for (let k = 0; k < n * n; k++) { ZM[k] = Z[k] * M[k]; T[k] = 1 - M[k]; ZT[k] = Z[k] * T[k]; }
  const a = sfoca(ZM, n, s), b = sfoca(M, n, s), c = sfoca(ZT, n, 2 * s), d = sfoca(T, n, 2 * s), e = sfoca(T, n, 6 * s), f = sfoca(ZT, n, 6 * s);
  const Zd = new Float32Array(n * n), Zt = new Float32Array(n * n), ind = sfoca(M, n, 0.5 * s);
  for (let k = 0; k < n * n; k++) {
    Zd[k] = b[k] > 1e-3 ? a[k] / b[k] : Z[k];
    // sotto il centro di un massiccio largo il basamento vicino non c'è: si prende quello su 6σ
    Zt[k] = d[k] > 0.02 ? c[k] / d[k] : (e[k] > 1e-3 ? f[k] / e[k] : Z[k]);
    if (M[k] < 0.5 && Zd[k] < Zt[k]) Zd[k] = Zt[k];
  }
  return { Zd, Zt, ind };
}
const rumore2 = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const h = (a, b) => hash(a, b, s) * 2 - 1; return (h(i, j) * (1 - ux) + h(i + 1, j) * ux) * (1 - uy) + (h(i, j + 1) * (1 - ux) + h(i + 1, j + 1) * ux) * uy; };
export function componiMassiccio({ Zd, Zt, ind, n, dx, seme = 1, giunti = 0.35, frastaglio = 120, falda = 0.35, tanFalda = Math.tan(35 * Math.PI / 180) }) {
  // indicatore → distanza con segno approssimata (m) dal contorno 0,5: (ind − 0,5) · larghezza della rampa
  const sd = new Float32Array(n * n), c1 = Math.cos(giunti), s1 = Math.sin(giunti), c2 = Math.cos(giunti + Math.PI / 2), s2 = Math.sin(giunti + Math.PI / 2);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i, x = i * dx, y = j * dx;
    // rumore frattale stirato lungo i giunti: lungo una famiglia varia lento, attraverso veloce (lame e canali)
    let r = 0, A = 1, L = 400;
    for (let o = 0; o < 5; o++) { const u1 = (x * c1 + y * s1) / L, v1 = (x * c2 + y * s2) / L;
      r += A * (0.6 * rumore2(u1 * 0.35, v1 * 1.6, seme + o) + 0.4 * rumore2(u1 * 1.6, v1 * 0.35, seme + 17 + o)); A *= 0.55; L *= 0.5; }
    sd[k] = (ind[k] - 0.5) * 600 + frastaglio * r; }
  const Zo = new Float32Array(n * n), dentro = new Uint8Array(n * n);
  for (let k = 0; k < n * n; k++) dentro[k] = sd[k] > 0 && Zd[k] > Zt[k] + 20 ? 1 : 0;
  // distanza (m) dalla parete per la falda: trasformata a due passate (chamfer 3-4)
  const D = new Float32Array(n * n).fill(1e9), H = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i; if (!dentro[k]) continue;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = (j + b) * n + i + a; if (i + a < 0 || j + b < 0 || i + a >= n || j + b >= n || dentro[q]) continue; D[q] = 0; H[q] = Math.max(H[q], Zd[k] - Zt[q]); } }
  const passa = (dir) => { const [j0, j1, st] = dir > 0 ? [0, n, 1] : [n - 1, -1, -1];
    for (let j = j0; j !== j1; j += st) for (let i = dir > 0 ? 0 : n - 1; dir > 0 ? i < n : i >= 0; i += st) { const k = j * n + i; if (dentro[k]) continue;
      for (const [a, b, w] of [[-st, 0, 1], [0, -st, 1], [-st, -st, 1.414], [st, -st, 1.414]]) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= n || jj >= n) continue; const q = jj * n + ii;
        if (D[q] + w * dx < D[k]) { D[k] = D[q] + w * dx; H[k] = H[q]; } } } };
  passa(1); passa(-1);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i;
    if (dentro[k]) { Zo[k] = Zd[k]; continue; }
    // falda: alta falda·H al piede, più alta sotto i canali (modulazione lungo la parete a ~150 m), giù a 35°
    const cono = 0.6 + 0.8 * Math.max(0, rumore2(i * dx / 150, j * dx / 150, seme + 99));
    const top = Zt[k] + falda * H[k] * cono - tanFalda * D[k];
    Zo[k] = Math.max(Zt[k], top); }
  return { Z: Zo, dentro };
}

// STRATI A GRADONI (dossier 24): nella piattaforma gli strati sono orizzontali e alternano roccia dura (dolomia, a blocchi)
// e tenera (argilliti, marne). Il profilo vero (Sella, Sassolungo) è a gradoni: pendii dolci nel tenero, pareti quasi
// verticali nel duro, cenge dove uno strato tenero sottile separa due dure. A 100 m la simulazione non risolve le pareti;
// qui la quota liscia (sopra scalaFine) passa per una funzione monotona F(z) che per ogni banda dura [zb, zt] comprime
// l'intervallo [zm − δ, zm + δ] (zm = metà banda, δ = frazione·spessore) sull'intera banda: la superficie attraversa lo
// strato duro in poca distanza (parete), il tenero si distende. La banda più alta presente si ferma al massimo locale (la
// cima non viene appiattita sullo strato sotto). Il dettaglio fine (sotto scalaFine) si risomma, ridotto di «fine».
// La quota media e le quote dei confini fra strati restano quelle della simulazione: cambia solo dove la si raggiunge.
export function gradoniStrati({ Z, n, dx, bande, piattaforma, delta = 0.08, scalaFine = 150, fine = 1, raggioMax = 600, giunti = 0.35, ampDente = 25, passi = [150, 90], seme = 1 }) {
  const L = sfoca(Z, n, scalaFine / (2 * dx));
  // bordo spezzato lungo i giunti: la quota d'ingresso è L letta in un punto spostato in orizzontale da onde triangolari
  // orientate come le due famiglie di giunti (tratti dritti, angoli vivi), fase mossa da un rumore lento; pendenza dello
  // spostamento < 1 perché le isoipse non si ripieghino. (Provati e tolti, dossier 24: rumore stirato nella quota → tratteggio;
  // quota per blocchi di giunti → gradini su tutti i pendii.)
  const tri = (t) => 2 * Math.abs(t - Math.floor(t + 0.5)) - 0.5, Lj = new Float32Array(n * n);
  const bil = (x, y) => { const fx0 = Math.min(n - 1.001, Math.max(0, x / dx)), fy0 = Math.min(n - 1.001, Math.max(0, y / dx)), i0 = Math.floor(fx0), j0 = Math.floor(fy0), fx = fx0 - i0, fy = fy0 - j0, k = j0 * n + i0;
    return (L[k] * (1 - fx) + L[k + 1] * fx) * (1 - fy) + (L[k + n] * (1 - fx) + L[k + n + 1] * fx) * fy; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i * dx, y = j * dx; let wx = 0, wy = 0;
    passi.forEach((lam, f) => { const a = giunti + f * Math.PI / 2, cx = Math.cos(a), cy = Math.sin(a), u = x * cx + y * cy, v = -x * cy + y * cx;
      const t = tri(v / (2.7 * lam) + 0.6 * rumore2(u / 400, v / 400, seme + f)); // dente lungo la famiglia f, spostamento lungo la sua normale
      const w = ampDente * tri(u / lam + 0.5 * rumore2(v / 300, u / 300, seme + 7 + f)) * (0.6 + 0.4 * t);
      wx += w * cx; wy += w * cy; });
    Lj[j * n + i] = bil(x + wx, y + wy); }
  // massimo locale della quota liscia (dilatazione separabile su raggioMax)
  const r = Math.round(raggioMax / dx), T = new Float32Array(n * n), Mx = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let m = -1e9; for (let q = Math.max(0, i - r); q <= Math.min(n - 1, i + r); q += 2) m = Math.max(m, L[j * n + q]); T[j * n + i] = m; }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let m = -1e9; for (let q = Math.max(0, j - r); q <= Math.min(n - 1, j + r); q += 2) m = Math.max(m, T[q * n + i]); Mx[j * n + i] = m; }
  const bs = bande.slice().sort((a, b) => a[0] - b[0]), out = new Float32Array(n * n);
  for (let k = 0; k < n * n; k++) {
    const z = Lj[k], w = piattaforma ? piattaforma[k] : 1; if (w <= 0) { out[k] = Z[k]; continue; }
    // nodi (ingresso → uscita): identità a metà di ogni intervallo tenero fra due bande dure (e 150 m fuori dalle estreme);
    // ogni banda dura [zb, zt] riceve l'ingresso [zm − δ, zm + δ]
    const nodi = []; let prec = null;
    for (const [zb, zt0] of bs) { const zt = Math.min(zt0, Mx[k]); if (zt <= zb + 5) continue;
      const mid = prec === null ? zb - 150 : 0.5 * (prec + zb); nodi.push([mid, mid]);
      const zm = 0.5 * (zb + zt), d = delta * (zt - zb); nodi.push([zm - d, zb], [zm + d, zt]); prec = zt; }
    if (prec !== null) nodi.push([prec + 150, prec + 150]);
    let F = z;
    if (nodi.length && z > nodi[0][0] && z < nodi[nodi.length - 1][0]) for (let q = 1; q < nodi.length; q++) if (z <= nodi[q][0]) { const [x0, y0] = nodi[q - 1], [x1, y1] = nodi[q]; F = y0 + (z - x0) * (y1 - y0) / Math.max(1e-3, x1 - x0); break; }
    out[k] = Z[k] + w * (F - L[k]) - w * (1 - fine) * (Z[k] - L[k]);
  }
  return out;
}
// CANALONI E SPERONI (dossier 24). Nelle pareti dolomitiche le fratture verticali aperte, allargate da gelo e crolli,
// diventano camini e canaloni; fra l'uno e l'altro restano speroni e torri (spaziature 50–200 m [a memoria, DEBOLE]).
// Su una mappa di quote il canalone è un arretramento orizzontale del bordo della parete: vicino a un giunto aperto la quota
// diventa min(Z(x), Z(x + r·valle)), cioè il punto prende la quota di quello che sta r metri più a valle; r cala a V
// allontanandosi dal giunto (larghezza ~larg). Solo entro raggio m da una parete (> 60°), così i pendii dolci non cambiano.
// Giunti: due famiglie (giunti, giunti + 90°), tracce a passo irregolare (passo·(0,5–1,5)), aperte con probabilità aperti.
export function incisioniGiunti({ Z, n, dx, giunti = 0.35, passo = 120, larg = 30, arretra = 120, aperti = 0.55, raggio = 200, seme = 3 }) {
  const t60 = Math.tan(Math.PI / 3), M = new Uint8Array(n * n);
  for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i;
    if (Math.max(Math.abs(Z[k + 1] - Z[k - 1]), Math.abs(Z[k + n] - Z[k - n])) / (2 * dx) > t60) M[k] = 1; }
  // vicinanza a una parete: media mobile della maschera (due passate a scatola), > 0 entro ~raggio
  let V = Float32Array.from(M); V = sfoca(V, n, raggio / (2 * dx));
  const L = sfoca(Z, n, 75 / dx), out = Float32Array.from(Z);
  const bil = (x, y) => { const fx0 = Math.min(n - 1.001, Math.max(0, x / dx)), fy0 = Math.min(n - 1.001, Math.max(0, y / dx)), i0 = Math.floor(fx0), j0 = Math.floor(fy0), fx = fx0 - i0, fy = fy0 - j0, k = j0 * n + i0;
    return (Z[k] * (1 - fx) + Z[k + 1] * fx) * (1 - fy) + (Z[k + n] * (1 - fx) + Z[k + n + 1] * fx) * fy; };
  // tracce di una famiglia: posizioni cumulate a passo irregolare lungo la normale v, con rumore di forma lungo u
  const tracce = [0, 1].map((f) => { const xs = []; let v = -n * dx * 1.5, c = 0;
    while (v < n * dx * 1.5) { v += passo * (0.5 + hash(c, f, seme)); c++; if (hash(c, f + 9, seme) < aperti) xs.push(v); }
    return xs; });
  for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i; const vic = Math.min(1, V[k] * 8); if (vic <= 0.01) continue;
    const x = i * dx, y = j * dx; let g = 0;
    for (let f = 0; f < 2; f++) { const a = giunti + f * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), u = x * ca + y * sa;
      const v = -x * sa + y * ca + 25 * rumore2(u / 250, 0, seme + f), xs = tracce[f];
      let lo = 0, hi = xs.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (xs[m] < v) lo = m; else hi = m; }
      const d = Math.min(Math.abs(v - xs[lo]), Math.abs(v - xs[hi]));
      const lw = larg * (0.6 + 0.8 * (0.5 + 0.5 * rumore2(u / 150, f, seme + 4)));          // larghezza che cambia lungo il canalone
      g = Math.max(g, Math.max(0, 1 - d / lw)); }
    if (g <= 0) continue;
    const gx = L[k + 1] - L[k - 1], gy = L[k + n] - L[k - n], gl = Math.hypot(gx, gy); if (gl < 1e-6) continue;
    const r = arretra * g * vic; out[k] = Math.min(Z[k], bil(x - r * gx / gl, y - r * gy / gl)); }
  return out;
}
// FALDE DI DETRITO AL PIEDE DELLE PARETI (dossier 24). Ogni cella di parete (pendenza > 60°) cede un volume di roccia
// proporzionale al suo salto (crollo: c·salto·dx², c [DEBOLE] tarato perché la falda arrivi a ~1/4–1/3 della parete, come
// nelle falde dolomitiche [a memoria]); la roccia si toglie dalla parete (massa conservata) e il detrito si assesta all'angolo
// di riposo con rilassa() di pareti.js (lo stesso della simulazione). Ritorna quote e spessore del detrito.
export function faldeDetrito({ Z, n, dx, c = 0.25, riposo = Math.tan(34 * Math.PI / 180), rilassa }) {
  const h = Float64Array.from(Z), d = new Float64Array(n * n), t60 = Math.tan(Math.PI / 3);
  for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i; let sm = 0, salto = 0;
    for (const q of [k - 1, k + 1, k - n, k + n]) { const s = (Z[k] - Z[q]) / dx; if (s > sm) { sm = s; salto = Z[k] - Z[q]; } }
    if (sm > t60) { const v = c * salto; h[k] -= v; d[k] += v; } }
  for (let k = 0; k < n * n; k++) h[k] += d[k];       // il detrito parte sopra la cella che l'ha ceduto, poi scivola
  rilassa(h, d, n, n, dx, riposo);
  return { Z: h, D: d };
}
