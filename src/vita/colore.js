// colore.js — IL COLORE DELLA PELLE: un disegno che nasce da una legge chimica, e una legge di NECESSITÀ (farsi vedere da chi ti mangia) che lo giudica.
// Dossier: research_notes/Vita/28_colore.md. Pressioni di 21_perche.md: «specializzare la pelle: colorare»; «luce: occhi, colori, mimetismo»; «predatori: mimetismo».
//
// DUE LEGGI, NESSUN DISEGNO SCRITTO.
//  1. REAZIONE–DIFFUSIONE (Turing 1952; Murray, Mathematical Biology II, cap. 2–3): un attivatore u e un inibitore v sulla pelle,
//       u_t = a − u + u²v + ∇²u,   v_t = b − u²v + d ∇²v     (Schnakenberg 1979, come in Murray; tempo in 1/k, lunghezza in ℓ = √(D_u/k))
//     Il disegno (uniforme, macchie, bande) ne EMERGE: dipende da a, b, d (genoma) e dal rapporto taglia/ℓ. Nessuna forma imposta.
//     La teoria lineare dà la lunghezza d'onda più instabile λ* e la soglia di Turing d_c: le prove controllano che il disegno integrato le rispetti.
//     Perché Schnakenberg e non i pesci zebra: Nakamasu et al. 2009 (PNAS 106:8429) hanno MISURATO il segno delle interazioni fra melanofori e xantofori
//     (rete con le proprietà di Turing, xantofori che agiscono a distanza di almeno mezza striscia) ma non costanti cinetiche usabili; Kondo e Asai 1995
//     (Nature 376:765) mostrano in Pomacanthus le strisce che si inseriscono a spaziatura costante quando il pesce cresce, con un modello di Meinhardt i cui
//     numeri sono di modello. Nessuna delle due fonti dà D e k in unità fisiche: lo diciamo e usiamo l'attivatore–inibitore più semplice, con le
//     costanti di Murray come punto di partenza e il resto nel genoma, entro bande.
//  2. NECESSITÀ: la distanza R* a cui un predatore RILEVA il corpo, data la luce dall'alto attenuata con la profondità (Pope e Fry 1997), la forma
//     dell'occhio del predatore (occhio.js, non modificato), lo sfondo e la pigmentazione per cella di pelle, con la sua derivata rispetto al pigmento
//     di ogni cella. Il rischio cresce con R*² (il predatore esplora un tubo di raggio R*, come sezioneVista in occhio.js). Controombreggiatura e
//     colorazione disruptiva NON sono scritte: un ottimizzatore che minimizza R*² + costo del pigmento le trova o non le trova (prove in
//     test/test_vita_colore.mjs, dove Thayer, Kiltie e Cuthill sono CONTROLLI, non regole).
//
// FONTI. [Va] letto in questa sessione, [R] ricordato e da verificare. Ogni costante ha una banda; il valore usato è dentro la banda e non è tarato su una prova.
import { serie } from '../camera/eredita.js';
import { vede, OTTICA } from './occhio.js';
const { PI, sqrt, exp, log, abs, min, max, cos, sin, acos, tan, hypot, round, ceil, floor } = Math;

// =====================================================================================================================================
// 1. REAZIONE–DIFFUSIONE
// =====================================================================================================================================
export const TURING = Object.freeze({
  a: 0.1, b: 0.9, // Schnakenberg, valori degli esempi di Murray (Mathematical Biology II, §2.4 [R]); il genoma li muove in a ∈ [0, 0,3], b ∈ [0,5, 2] (dentro lo spazio di Turing [R])
  // d = D_v/D_u: nessuna misura per la pelle; banda [1, 100]: sotto d_c non c'è disegno (lo dice la teoria, lo controlla la prova).
  // ℓ = √(D_u/k) in metri: non misurato. Si ricava dai periodi misurati dei mantelli: λ_fisico = λ̂*·ℓ con λ̂* ≈ 12 (a, b sopra, d = 2 d_c).
  // Periodi dei mantelli: ~0,5–1 mm nel pesce zebra adulto [R]; strisce di Pomacanthus ~ mm–cm [R]; rosette del leopardo ~ 5–10 cm [R] → ℓ ∈ [3·10⁻⁵, 10⁻²] m.
  ellMin: 3e-5, ellMax: 1e-2,
  cellePerOnda: 12, // risoluzione dell'integrazione: errore del laplaciano discreto su k² ≈ (kh)²/12 = 2,3 % → 1,1 % su λ (scelta numerica, dichiarata)
  rumore: 0.01, // ampiezza relativa della condizione iniziale (fluttuazioni attorno all'equilibrio), da serie(indirizzo, 'vita/colore'); scelta
});

/** Teoria lineare attorno all'equilibrio omogeneo. → { u0, v0, J, dc, turing, k2m (k² più instabile), lambda (λ*, in ℓ), smax, k2lo, k2hi } */
export function lineare({ a = TURING.a, b = TURING.b, d }) {
  const u0 = a + b, v0 = b / (u0 * u0), fu = (b - a) / u0, fv = u0 * u0, gu = -2 * b / u0, gv = -u0 * u0, det = fu * gv - fv * gu, tr = fu + gv;
  // soglia di Turing: (d fu + gv)² = 4 d det, radice con d fu + gv > 0 (Murray II, eq. 2.27–2.29 [R])
  const A = fu * fu, B = 2 * fu * gv - 4 * det, C = gv * gv, q = B * B - 4 * A * C, dc = fu > 0 && q >= 0 ? (-B + sqrt(q)) / (2 * A) : Infinity;
  const s = (k2) => { const t = fu - k2 + gv - d * k2, D = (fu - k2) * (gv - d * k2) - fv * gu, w = t * t - 4 * D; return w >= 0 ? (t + sqrt(w)) / 2 : t / 2; };
  // banda instabile: d k⁴ − (d fu + gv) k² + det < 0
  const p = d * fu + gv, w = p * p - 4 * d * det, turing = tr < 0 && det > 0 && p > 0 && w > 0;
  const k2lo = turing ? (p - sqrt(w)) / (2 * d) : NaN, k2hi = turing ? (p + sqrt(w)) / (2 * d) : NaN;
  let k2m = NaN, smax = s(0);
  if (turing) { let lo = k2lo, hi = k2hi; for (let i = 0; i < 100; i++) { const m1 = lo + (hi - lo) * 0.382, m2 = lo + (hi - lo) * 0.618; if (s(m1) < s(m2)) lo = m1; else hi = m2; } k2m = (lo + hi) / 2; smax = s(k2m); }
  return { u0, v0, J: [fu, fv, gu, gv], dc, turing, k2m, lambda: turing ? (2 * PI) / sqrt(k2m) : Infinity, smax, k2lo, k2hi, sigma: s };
}

/** Modi permessi in un rettangolo L×W con flusso nullo ai bordi (cos(mπx/L) cos(nπy/W)) che crescono. → [[m, n, σ]] (Murray II, §3.1: «come si fanno le macchie»). */
export function modiInstabili(p, L, W) {
  const t = lineare(p), o = []; if (!t.turing) return o;
  for (let m = 0; (m * PI / L) ** 2 <= t.k2hi; m++) for (let n = 0; ((m * PI / L) ** 2 + (n * PI / W) ** 2) <= t.k2hi; n++) { const k2 = (m * PI / L) ** 2 + (n * PI / W) ** 2; if (k2 > 0 && t.sigma(k2) > 0) o.push([m, n, t.sigma(k2)]); }
  return o;
}

/**
 * Integra la reazione–diffusione. p: { a, b, d }. Griglia nx×ny di passo h (in ℓ), per un tempo t (in 1/k).
 * bordo: 'periodico' oppure 'riflesso' (flusso nullo); maschera: Uint8Array (1 = pelle) — fuori non c'è pelle e non passa flusso.
 * Eulero esplicito con dt = ½·h²/(4·max(1, d)): metà del limite di stabilità della diffusione 2D a 5 punti (dt ≤ h²/(4D)); la reazione ha autovalori
 * |J| ≲ 2 attorno all'equilibrio, ben dentro (dt·|J| < 0,05). Condizione iniziale: equilibrio · (1 + ε(2s − 1)), s da serie(indirizzo, nome). Niente Math.random.
 */
export function integra(p, { nx, ny, h, t, indirizzo, nome = 'vita/colore', bordo = 'periodico', maschera = null }) {
  const { a = TURING.a, b = TURING.b, d } = p, N = nx * ny, L = lineare(p), s = serie(indirizzo, nome), eps = TURING.rumore;
  let u = new Float64Array(N), v = new Float64Array(N), u2 = new Float64Array(N), v2 = new Float64Array(N);
  for (let i = 0; i < N; i++) { u[i] = L.u0 * (1 + eps * (2 * s(i) - 1)); v[i] = L.v0 * (1 + eps * (2 * s(N + i) - 1)); }
  const dt = (0.5 * h * h) / (4 * max(1, d)), passi = ceil(t / dt), k = dt / (h * h), per = bordo === 'periodico', M = maschera;
  // vicini: indice del vicino o il punto stesso (flusso nullo per riflessione)
  const vic = new Int32Array(4 * N);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const c = j * nx + i, q = [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]];
    for (let r = 0; r < 4; r++) { let [x, y] = q[r]; if (per) { x = (x + nx) % nx; y = (y + ny) % ny; } const e = x < 0 || y < 0 || x >= nx || y >= ny ? c : y * nx + x; vic[4 * c + r] = M && !M[e] ? c : e; } }
  for (let n = 0; n < passi; n++) {
    for (let c = 0; c < N; c++) { if (M && !M[c]) { u2[c] = u[c]; v2[c] = v[c]; continue; } const o = 4 * c, uc = u[c], vc = v[c], r = uc * uc * vc;
      const lu = u[vic[o]] + u[vic[o + 1]] + u[vic[o + 2]] + u[vic[o + 3]] - 4 * uc, lv = v[vic[o]] + v[vic[o + 1]] + v[vic[o + 2]] + v[vic[o + 3]] - 4 * vc;
      u2[c] = uc + dt * (a - uc + r) + k * lu; v2[c] = vc + dt * (b - r) + k * d * lv; }
    let x = u; u = u2; u2 = x; x = v; v = v2; v2 = x; }
  return { u, v, nx, ny, h, dt, passi, lin: L };
}

/** Periodo dominante di un campo periodico quadrato (nx = ny): spettro radiale da DFT separabile, picco e baricentro dei tre anelli attorno. In unità di h·nx. */
export function periodo(u, n, h) {
  const N = n * n; let m = 0; for (let i = 0; i < N; i++) m += u[i]; m /= N;
  const cs = Float64Array.from({ length: n * n }, (_, q) => cos((2 * PI * (q % n) * floor(q / n)) / n)), sn = Float64Array.from({ length: n * n }, (_, q) => sin((2 * PI * (q % n) * floor(q / n)) / n));
  // righe
  const Rr = new Float64Array(N), Ri = new Float64Array(N);
  for (let j = 0; j < n; j++) for (let kx = 0; kx < n; kx++) { let re = 0, im = 0; for (let i = 0; i < n; i++) { const x = u[j * n + i] - m, q = kx * n + i; re += x * cs[q]; im -= x * sn[q]; } Rr[j * n + kx] = re; Ri[j * n + kx] = im; }
  const P = new Float64Array(n); // potenza per anello |k| (indice intero arrotondato)
  for (let kx = 0; kx < n; kx++) for (let ky = 0; ky < n; ky++) { let re = 0, im = 0; for (let j = 0; j < n; j++) { const q = ky * n + j, c = cs[q], s = sn[q], a = Rr[j * n + kx], b = Ri[j * n + kx]; re += a * c + b * s; im += b * c - a * s; }
    const fx = kx <= n / 2 ? kx : kx - n, fy = ky <= n / 2 ? ky : ky - n, r = hypot(fx, fy), ir = round(r); if (ir > 0 && ir < n / 2) P[ir] += re * re + im * im; }
  let ip = 1; for (let i = 2; i < n / 2; i++) if (P[i] > P[ip]) ip = i;
  let sw = 0, sk = 0; for (let i = max(1, ip - 1); i <= min(n / 2 - 1, ip + 1); i++) { sw += P[i]; sk += P[i] * i; }
  const kc = sk / sw; return { periodo: (n * h) / kc, anello: kc, potenza: P };
}

/** Quota della varianza che resta DENTRO le colonne (lungo y) e dentro le righe (lungo x). Bande perpendicolari a x: dentro ≈ 0; bande lungo x:
 *  dentroRighe ≈ 0; disegno in due dimensioni (macchie, labirinto con molti periodi): entrambe alte, perché le medie di colonna e di riga si annullano. */
export function anisotropia(u, nx, ny, M = null) {
  let n = 0, m = 0; for (let c = 0; c < nx * ny; c++) if (!M || M[c]) { n++; m += u[c]; } m /= n; let tot = 0;
  for (let c = 0; c < nx * ny; c++) if (!M || M[c]) tot += (u[c] - m) ** 2;
  const dentro = (A, Bn, idx) => { let den = 0; for (let i = 0; i < A; i++) { let k = 0, s = 0; for (let j = 0; j < Bn; j++) { const c = idx(i, j); if (M && !M[c]) continue; k++; s += u[c]; } if (!k) continue; s /= k; for (let j = 0; j < Bn; j++) { const c = idx(i, j); if (M && !M[c]) continue; den += (u[c] - s) ** 2; } } return tot > 0 ? den / tot : 0; };
  return { dentro: dentro(nx, ny, (i, j) => j * nx + i), dentroRighe: dentro(ny, nx, (i, j) => i * nx + j), varianza: tot / n, media: m };
}

// =====================================================================================================================================
// 2. LA VISTA: pelle(indirizzo, parametri, zoom) — funzione pura. A zoom basso la MEDIA esatta del pigmento nel pixel, non un campione.
// =====================================================================================================================================
const memoPelle = new Map();
/**
 * par: { a, b, d, ell (m), L, W (m: lunghezza e altezza della toppa di pelle) }. zoom: lato del pixel in metri.
 * → { campiona(x, y): melanina media nel pixel di lato zoom centrato in (x, y) [m, origine nell'angolo], nx, ny, h (m), media, regime, lin }
 * Il pigmento: quota di melanofori m = (u − u_min)/(u_max − u_min) (rampa lineare dell'attivatore: SCELTA di vista, dichiarata).
 * Se servono più di 160×160 celle (taglia ≫ λ*) si integra una piastrella periodica di 8 λ* e la si ripete: il bordo conta solo quando la taglia è
 * vicina a λ* (regola di Murray), dove la griglia intera ci sta sempre. LIMITE dichiarato.
 */
export function pelle(indirizzo, par, zoom) {
  const key = JSON.stringify([String(indirizzo), par]); let P = memoPelle.get(key);
  if (!P) {
    const lin = lineare(par), ell = par.ell, lam = lin.turing ? lin.lambda : 12, h0 = lam / TURING.cellePerOnda, Lx = par.L / ell, Wy = par.W / ell;
    let nx = max(2, round(Lx / h0)), ny = max(2, round(Wy / h0)), h = h0, bordo = 'riflesso', piastrella = false;
    if (nx * ny > 160 * 160) { piastrella = true; bordo = 'periodico'; nx = ny = 8 * TURING.cellePerOnda; } else { h = Lx / nx; }
    const T = lin.turing ? 60 / lin.smax : 50, R = integra(par, { nx, ny, h, t: T, indirizzo, bordo });
    let lo = Infinity, hi = -Infinity; for (const x of R.u) { lo = min(lo, x); hi = max(hi, x); }
    const m = new Float64Array(nx * ny), sp = hi - lo > 1e-6 * lin.u0 ? hi - lo : 0; for (let i = 0; i < m.length; i++) m[i] = sp ? (R.u[i] - lo) / sp : 0.5;
    // tabella delle somme (nodi (nx+1)×(ny+1)): l'integrale su [0,X]×[0,Y] è bilineare in ogni cella, quindi l'interpolazione bilineare è esatta
    const S = new Float64Array((nx + 1) * (ny + 1)); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) S[(j + 1) * (nx + 1) + i + 1] = m[j * nx + i] + S[j * (nx + 1) + i + 1] + S[(j + 1) * (nx + 1) + i] - S[j * (nx + 1) + i];
    let media = 0; for (const x of m) media += x; media /= m.length;
    const an = anisotropia(R.u, nx, ny), regime = !sp || an.varianza < (1e-3 * lin.u0) ** 2 ? 'uniforme' : piastrella ? 'disegno su piastrella' : an.dentro < 0.1 ? 'bande attraverso l\'asse lungo' : an.dentroRighe < 0.1 ? 'bande lungo l\'asse' : 'disegno in due dimensioni';
    P = { m, S, nx, ny, hm: h * ell, piastrella, media, regime, lin, Lm: nx * h * ell, Wm: ny * h * ell };
    if (memoPelle.size > 64) memoPelle.clear(); memoPelle.set(key, P);
  }
  const { S, nx, ny, hm, piastrella } = P, W1 = nx + 1;
  const F = (X, Y) => { const x = min(nx, max(0, X / hm)), y = min(ny, max(0, Y / hm)), i = min(nx - 1, floor(x)), j = min(ny - 1, floor(y)), fx = x - i, fy = y - j, q = j * W1 + i;
    return S[q] * (1 - fx) * (1 - fy) + S[q + 1] * fx * (1 - fy) + S[q + W1] * (1 - fx) * fy + S[q + W1 + 1] * fx * fy; };
  const Lt = nx * hm, Wt = ny * hm, Ftot = S[S.length - 1];
  // integrale su un rettangolo, con ripetizione periodica se piastrella
  const I1 = (x0, x1, y0, y1) => F(x1, y1) - F(x0, y1) - F(x1, y0) + F(x0, y0);
  const Ip = (x0, x1, y0, y1) => { // scompone in piastrelle intere + resti
    const sx = (a, b, f) => { const ka = floor(a / Lt), kb = floor(b / Lt); if (ka === kb) return f(a - ka * Lt, b - ka * Lt); return f(a - ka * Lt, Lt) + (kb - ka - 1) * f(0, Lt) + f(0, b - kb * Lt); };
    return sx(x0, x1, (a, b) => { const ka = floor(y0 / Wt), kb = floor(y1 / Wt); if (ka === kb) return I1(a, b, y0 - ka * Wt, y1 - ka * Wt); return I1(a, b, y0 - ka * Wt, Wt) + (kb - ka - 1) * I1(a, b, 0, Wt) + I1(a, b, 0, y1 - kb * Wt); }); };
  // il pixel si ritaglia sul corpo (L × W); con la piastrella l'integrale passa per le ripetizioni
  const Lc = piastrella ? par.L : Lt, Wc = piastrella ? par.W : Wt, J = piastrella ? Ip : I1;
  const campiona = (x, y) => { const r = zoom / 2, x0 = max(0, x - r), x1 = min(Lc, x + r), y0 = max(0, y - r), y1 = min(Wc, y + r); if (x1 <= x0 || y1 <= y0) return NaN; return (J(x0, x1, y0, y1) * hm * hm) / ((x1 - x0) * (y1 - y0)); };
  void Ftot; return { campiona, nx, ny, h: hm, media: (J(0, Lc, 0, Wc) * hm * hm) / (Lc * Wc), regime: P.regime, lin: P.lin, piastrella, L: Lc, W: Wc, m: P.m };
}

// =====================================================================================================================================
// 3. LUCE E ACQUA
// =====================================================================================================================================
// Assorbimento dell'acqua pura, Pope e Fry 1997 (Appl. Opt. 36:8710), tabella OMLC letta in questa sessione [Va], 1/m. Incertezza degli autori:
// ±0,0006 m⁻¹ al minimo (0,0044 a 418 nm) [Va], qualche per cento nel rosso [R].
export const POPE_FRY = Object.freeze([[380, 0.01137], [400, 0.00663], [420, 0.00454], [440, 0.00635], [460, 0.00979], [480, 0.0127], [500, 0.0204], [520, 0.0409], [540, 0.0474], [560, 0.0619], [580, 0.0896], [600, 0.2224], [620, 0.2755], [640, 0.3108], [660, 0.41], [680, 0.465], [700, 0.624]]);
export const ACQUA = Object.freeze({
  bw500: 0.00288, esponenteBw: -4.32, // diffusione dell'acqua di mare pura a 500 nm (1/m) e sua legge in λ: Morel 1974 [R]; ±10 % [R]
  albedoParticelle: 0.8, retroParticelle: 0.015, // particelle: diffusione/attenuazione e quota diffusa all'indietro (Petzold 1972, ~1,5–2 %) [R]
  cpBanda: [0, 1], cp: 0.05, // attenuazione delle particelle (1/m): 0 acqua pura, ~0,02–0,1 oceano limpido, ~1 costa torbida [R]; il valore 0,05 è un oceano limpido
  mu: 0.75, muBanda: [0.65, 0.9], // coseno medio della luce discendente, K_d ≈ (a + b_b)/μ̄ (Kirk, Light and Photosynthesis in Aquatic Ecosystems [R])
  // Forma della radianza in profondità, relativa allo zenit (verso cui guardi in su): orizzonte 1/Qh, nadir 1/(Qh·Qn).
  // Banda [R]: misure del tipo di Tyler 1960 (Lake Pend Oreille) e dei lavori di Denton: zenit/orizzonte ~10–100, orizzonte/nadir ~2–10.
  Qh: 30, QhBanda: [10, 100], Qn: 4, QnBanda: [2, 10],
});
export function acqua(lnm = 500, cp = ACQUA.cp) {
  const T = POPE_FRY; let a = T[T.length - 1][1]; for (let i = 0; i < T.length - 1; i++) if (lnm >= T[i][0] && lnm <= T[i + 1][0]) { const f = (lnm - T[i][0]) / (T[i + 1][0] - T[i][0]); a = T[i][1] + f * (T[i + 1][1] - T[i][1]); break; }
  if (lnm < T[0][0]) a = T[0][1];
  const bw = ACQUA.bw500 * (lnm / 500) ** ACQUA.esponenteBw, bp = ACQUA.albedoParticelle * cp, ap = cp - bp, c = a + ap + bw + bp, bb = 0.5 * bw + ACQUA.retroParticelle * bp;
  return { a: a + ap, b: bw + bp, c, Kd: (a + ap + bb) / ACQUA.mu };
}
/** Radianza relativa allo zenit da una direzione di coseno μ (μ = 1: luce che scende dallo zenit; −1: che sale dal nadir). log L quadratico in μ per i tre punti. */
export function radianza(mu, Qh = ACQUA.Qh, Qn = ACQUA.Qn) {
  const y1 = 0, y0 = -log(Qh), ym = -log(Qh) - log(Qn), A = (y1 + ym) / 2 - y0, B = (y1 - ym) / 2; return exp(y0 + B * mu + A * mu * mu);
}
/** Irradianza su una faccia piana la cui normale fa l'angolo θ con la verticale in su (0 = dorso, π = ventre), in unità di radianza zenitale. */
const memoE = new Map();
export function irradianza(theta, Qh = ACQUA.Qh, Qn = ACQUA.Qn) {
  const key = `${theta.toFixed(6)},${Qh},${Qn}`; let E = memoE.get(key); if (E !== undefined) return E;
  const n = [sin(theta), 0, cos(theta)], NM = 200, NP = 200; E = 0;
  for (let i = 0; i < NM; i++) { const mu = -1 + (2 * (i + 0.5)) / NM, s = sqrt(1 - mu * mu), L = radianza(mu, Qh, Qn);
    for (let j = 0; j < NP; j++) { const f = (2 * PI * (j + 0.5)) / NP, c = n[0] * s * cos(f) + n[2] * mu; if (c > 0) E += L * c; } }
  E *= (2 / NM) * ((2 * PI) / NP); if (memoE.size > 5000) memoE.clear(); memoE.set(key, E); return E;
}
/** Riflettanza lambertiana che ANNULLA il contrasto di una faccia con normale θ vista di lato contro l'acqua orizzontale (Thayer 1896, in numeri: Kiltie 1988). */
export const riflettanzaNulla = (theta, Qh = ACQUA.Qh, Qn = ACQUA.Qn) => (PI * radianza(0, Qh, Qn)) / irradianza(theta, Qh, Qn);

// =====================================================================================================================================
// 4. LA NECESSITÀ: A CHE DISTANZA TI VEDE
// =====================================================================================================================================
export const VISTA = Object.freeze({
  weber: 0.02, weberBanda: [0.01, 0.05], // soglia di contrasto con molta luce: pesce rosso (Hester 1968, Vision Res. 8:1315 [R]); pesce luna 0,03 (citazione letta in un sommario [Va, secondaria])
  beta: 3.5, betaBanda: [2, 4], // somma di probabilità sulle zone del campo visivo: P = 1 − exp(−Σ (c/T)^β) (Quick 1974; Robson e Graham 1981, β ≈ 3–4 [R])
  mascheraK: 0.2, mascheraBanda: [0.1, 0.4], // mascheramento da trama: soglia = √(T0² + (k·contrasto dello sfondo)²) (Legge e Foley 1980, frazione di Weber del contrasto [R])
  finestraContorno: 2.5, finestraBanda: [1, 5], // integrazione del contorno lungo il bordo: deviazione standard della finestra, in elementi di risoluzione (Field, Hayes e Hess 1993: elementi allineati si sommano su alcune spaziature [R]); scelta
  rhoBianco: 0.8, rhoBiancoBanda: [0.5, 0.9], // pelle senza melanina, con iridofori (guanina) diffusi [R]
  rhoNero: 0.03, rhoNeroBanda: [0.02, 0.06], // pelle piena di melanina [R]
  lambda: 500, // nm: picco di sensibilità di molti pesci [R] (OTTICA.lambda di occhio.js)
});
/** Occhio di un pesce predatore: camera con lente (cristallino 1,52 → 1,38 [Va, secondarie, in occhio.js], raggio 2 mm, coni di 3 µm [R]), calcolato da occhio.vede. */
export function occhioPredatore(a = 2e-3) { // retina e bocca scelte come farebbe la selezione: la combinazione più nitida su una griglia fissa (come affina in test_vita_occhio)
  let best = null; for (let i = 0; i <= 12; i++) for (let j = 1; j <= 10; j++) { const e = vede({ w: 3 * a, b: 0, M: 1, h: (2.2 + 0.05 * i) * a, D: 0.2 * j * a, a, nc: 1.52, ns: 1.38, c: 1, d: 3e-6, l: 4e-5 }); if (e && (!best || e.drho < best.drho)) best = e; }
  return best; }

/** Ambiente visivo a profondità z (m): soglia T0 (Weber + rumore dei fotoni dell'occhio), attenuazione orizzontale c, sfumatura dell'occhio drho. */
export function ambiente({ z = 5, cp = ACQUA.cp, lnm = VISTA.lambda, occhio = occhioPredatore(), trama = 0, Qh = ACQUA.Qh, Qn = ACQUA.Qn, weber = VISTA.weber } = {}) {
  const w = acqua(lnm, cp), Lz = OTTICA.I * exp(-w.Kd * z), Lh = Lz * radianza(0, Qh, Qn), e = occhio;
  // fotoni per elemento di risoluzione nel tempo d'integrazione, come in occhio.vede (perRec) e occhio.distanza
  const N = min(OTTICA.saturo, Lh * e.pupilla * e.ass * OTTICA.resa * e.dO) * OTTICA.dt * e.quante, T0 = hypot(weber, OTTICA.soglia / sqrt(max(N, 1e-9)));
  return { c: w.c, Kd: w.Kd, Lz, Lh, N, T0, drho: e.drho, trama, Qh, Qn, beta: VISTA.beta, kM: VISTA.mascheraK, kw: VISTA.finestraContorno };
}

// sfocatura gaussiana separabile, nucleo normalizzato, zeri fuori dalla tela: la matrice è simmetrica, quindi è anche la sua trasposta
function sfoca(src, W, H, s, out, tmp) {
  if (s < 0.05) { out.set(src); return; } const r = ceil(4 * s), k = new Float64Array(2 * r + 1); let z = 0; for (let i = -r; i <= r; i++) { k[i + r] = exp(-(i * i) / (2 * s * s)); z += k[i + r]; } for (let i = 0; i <= 2 * r; i++) k[i] /= z;
  for (let y = 0; y < H; y++) { const o = y * W; for (let x = 0; x < W; x++) { let a = 0; const i0 = max(0, x - r), i1 = min(W - 1, x + r); for (let i = i0; i <= i1; i++) a += k[i - x + r] * src[o + i]; tmp[o + x] = a; } }
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) { let a = 0; const j0 = max(0, y - r), j1 = min(H - 1, y + r); for (let j = j0; j <= j1; j++) a += k[j - y + r] * tmp[j * W + x]; out[y * W + x] = a; }
}

/**
 * Un corpo visto da un predatore. nx×ny pixel di lato h (m); cella[p]: indice della cella di pelle (−1 = sfondo); guadagno[p]: luce che arriva sulla
 * faccia / (π · radianza dello sfondo), così che il contrasto del pixel è c = guadagno·ρ(m) − 1, ρ(m) = ρ_bianco − (ρ_bianco − ρ_nero)·m.
 * contorno: [{ x, y, nx, ny, ds }] in metri (pixel (i, j) centrato in ((i+½)h, (j+½)h)), normale verso fuori, ordinati lungo il bordo chiuso.
 */
export function corpo({ nx, ny, h, cella, guadagno, contorno, ncelle }) { return { nx, ny, h, cella, guadagno, contorno, ncelle: ncelle ?? max(...cella) + 1 }; }

/**
 * Rilevabilità a distanza R (m), vista di lato in orizzontale (C_R = C_0 e^{−cR}: Duntley; lo sfondo orizzontale non cambia con la distanza).
 *   D = Σ_pixel s·(|c̃|/T)^β                          contrasto di luminanza, sfocato dall'occhio (σ = R·tan Δρ / 2,355)
 *     + Σ_pixel s·(|a − a_sfondo|/T)^β                 energia di trama locale contro quella dello sfondo (solo se lo sfondo ha trama)
 *     + Σ_bordo ds/(√(2π)σ_w)·(|Ē|/T)^β                contrasto del contorno, mediato con segno lungo il bordo (integrazione del contorno)
 *   s = h²/(RΔρ)² (pixel per elemento di risoluzione); T = √(T0² + (k·a_sfondo)²). Rilevato con probabilità 1 − e^{−D}: R* è dove D = 1.
 * → { D, g (∂D/∂m per cella) } se grad.
 */
export function rilevabilita(B, m, R, amb, grad = false) {
  const { nx, ny, h, cella, guadagno, contorno } = B, { drho, T0, c, beta, kM, kw } = amb, rw = VISTA.rhoBianco, rb = VISTA.rhoNero;
  // quando la sfocatura copre molti pixel si lavora su una griglia più grossa di f×f pixel (media esatta dei pixel: la trasposta ridà g/f² a ciascuno)
  const sig = (R * tan(drho)) / 2.355, f = max(1, floor(sig / h / 3)), hc = h * f, sp = sig / hc, nxc = ceil(nx / f), nyc = ceil(ny / f), pad = ceil(4 * sp + (amb.trama > 0 ? 8 * max(sp, 1) : 0)) + 3, W = nxc + 2 * pad, H = nyc + 2 * pad, NN = W * H, tau = exp(-c * R), f2 = f * f;
  const abg = amb.trama * tau, T = hypot(T0, kM * abg), s1 = (hc / (R * tan(drho))) ** 2, Tb = T ** beta, ix = (p) => (floor(floor(p / nx) / f) + pad) * W + floor((p % nx) / f) + pad;
  const c0 = new Float64Array(NN), chi = new Float64Array(NN), ct = new Float64Array(NN), tmp = new Float64Array(NN);
  for (let p = 0; p < nx * ny; p++) { const k = cella[p]; if (k < 0) continue; const q = ix(p); c0[q] += (guadagno[p] * (rw - (rw - rb) * m[k]) - 1) / f2; chi[q] += 1 / f2; }
  sfoca(c0, W, H, sp, ct, tmp); for (let q = 0; q < NN; q++) ct[q] *= tau;
  let D = 0; const gct = grad ? new Float64Array(NN) : null;
  for (let q = 0; q < NN; q++) { const x = abs(ct[q]); if (x > 0) { D += s1 * x ** beta / Tb; if (grad) gct[q] += (s1 * beta * x ** (beta - 1) * Math.sign(ct[q])) / Tb; } }
  if (amb.trama > 0) { // energia locale in una finestra di 2 elementi di risoluzione
    const sw = 2 * max(sp, 1), E = new Float64Array(NN), Xb = new Float64Array(NN), sq = new Float64Array(NN);
    for (let q = 0; q < NN; q++) sq[q] = ct[q] * ct[q]; sfoca(sq, W, H, sw, E, tmp); sfoca(chi, W, H, sw, Xb, tmp); for (let q = 0; q < NN; q++) Xb[q] = 1 - Xb[q]; // 1 − G·χ: niente bordo finto della tela
    const ga = grad ? new Float64Array(NN) : null;
    for (let q = 0; q < NN; q++) { const a = sqrt(E[q] + abg * abg * Xb[q] + 1e-30), dlt = a - abg, x = abs(dlt); D += s1 * x ** beta / Tb; if (grad) ga[q] = (s1 * beta * x ** (beta - 1) * Math.sign(dlt)) / Tb / (2 * a); }
    if (grad) { sfoca(ga, W, H, sw, sq, tmp); for (let q = 0; q < NN; q++) gct[q] += 2 * ct[q] * sq[q]; }
  }
  if (contorno && contorno.length) { // contorno: differenza fra dentro e fuori a ±δ lungo la normale, mediata con segno nella finestra lungo il bordo
    const nb = contorno.length, dl = max(sig, hc), e = new Float64Array(nb), ds = contorno[0].ds, sw = max(kw * R * tan(drho), hc) / ds, rr = min(nb, ceil(4 * sw)), Eb = new Float64Array(nb);
    const at = (x, y) => { const X = x / hc - 0.5 + pad, Y = y / hc - 0.5 + pad, i = floor(X), j = floor(Y), fx = X - i, fy = Y - j; return [[i, j, (1 - fx) * (1 - fy)], [i + 1, j, fx * (1 - fy)], [i, j + 1, (1 - fx) * fy], [i + 1, j + 1, fx * fy]].filter(([a, b]) => a >= 0 && b >= 0 && a < W && b < H).map(([a, b, w]) => [b * W + a, w]); };
    const pesi = contorno.map((o) => [at(o.x - dl * o.nx, o.y - dl * o.ny), at(o.x + dl * o.nx, o.y + dl * o.ny)]), K = 0.6827; // salto gaussiano a ±σ: Φ(1) − Φ(−1)
    for (let j = 0; j < nb; j++) { let v = 0; for (const [q, w] of pesi[j][0]) v += w * ct[q]; for (const [q, w] of pesi[j][1]) v -= w * ct[q]; e[j] = v / K; }
    const kn = new Float64Array(2 * rr + 1); let z = 0; for (let i = -rr; i <= rr; i++) { kn[i + rr] = exp(-(i * i) / (2 * sw * sw)); z += kn[i + rr]; } for (let i = 0; i <= 2 * rr; i++) kn[i] /= z;
    const lis = (src, out) => { for (let j = 0; j < nb; j++) { let v = 0; for (let i = -rr; i <= rr; i++) v += kn[i + rr] * src[(((j + i) % nb) + nb) % nb]; out[j] = v; } }; lis(e, Eb);
    const wb = ds / (sqrt(2 * PI) * sw * ds), ge = grad ? new Float64Array(nb) : null;
    for (let j = 0; j < nb; j++) { const x = abs(Eb[j]); D += wb * x ** beta / Tb; if (grad) ge[j] = (wb * beta * x ** (beta - 1) * Math.sign(Eb[j])) / Tb; }
    if (grad) { const g2 = new Float64Array(nb); lis(ge, g2); for (let j = 0; j < nb; j++) { const v = g2[j] / K; for (const [q, w] of pesi[j][0]) gct[q] += w * v; for (const [q, w] of pesi[j][1]) gct[q] -= w * v; } }
  }
  if (!grad) return { D };
  for (let q = 0; q < NN; q++) gct[q] *= tau; const gc = new Float64Array(NN); sfoca(gct, W, H, sp, gc, tmp);
  const g = new Float64Array(B.ncelle); for (let p = 0; p < nx * ny; p++) { const k = cella[p]; if (k >= 0) g[k] -= (gc[ix(p)] / f2) * guadagno[p] * (rw - rb); }
  return { D, g };
}

/**
 * LA LEGGE LOCALE: distanza di rilevazione R* (D(R*) = 1) e dR* /dm per cella. Derivata: implicita, dR* /dm = −(∂D/∂m)/(∂D/∂R), con ∂D/∂m esatta
 * (aggiunta della sfocatura, della trama e del contorno) e ∂D/∂R, un solo numero, per differenze centrali (passo relativo 10⁻⁴: errore relativo ~10⁻⁸).
 * Rmin: sotto questa distanza (la taglia del corpo) non si cerca: R* = Rmin, derivata nulla (il corpo è «invisibile fino al contatto»).
 */
export function distanzaRilevazione(B, m, amb, { Rmin = null, Rmax = 500, R0 = null, grad = true } = {}) {
  const Dm = (R) => rilevabilita(B, m, R, amb).D, lmin = Rmin ?? max(B.nx, B.ny) * B.h; let lo = lmin, hi = Rmax;
  if (Dm(lo) <= 1) return { R: lo, g: new Float64Array(B.ncelle), sotto: true }; if (Dm(hi) >= 1) return { R: hi, g: new Float64Array(B.ncelle), sopra: true };
  let x = R0 && R0 > lo && R0 < hi ? R0 : sqrt(lo * hi);
  for (let it = 0; it < 60; it++) { // bisezione in log R protetta, con passi di secante quando possibile
    const D = Dm(x); if (D > 1) lo = x; else hi = x; if (hi / lo < 1 + 1e-12) break;
    const e = x * 1e-3, D2 = Dm(x * (1 + 1e-3)), dl = (log(D2) - log(D)) / log(1 + 1e-3); let y = x * exp(-log(D) / dl); if (!(y > lo && y < hi) || !isFinite(y)) y = sqrt(lo * hi); void e; x = y; }
  const R = sqrt(lo * hi); if (!grad) return { R };
  const { g } = rilevabilita(B, m, R, amb, true), e = R * 1e-4, dDdR = (Dm(R + e) - Dm(R - e)) / (2 * e), out = new Float64Array(g.length); for (let k = 0; k < g.length; k++) out[k] = -g[k] / dDdR;
  return { R, g: out, dDdR };
}

// ---- corpi pronti
/** Cilindro orizzontale di raggio r e lunghezza Lc visto di lato; NT celle lungo l'angolo θ dal dorso (0) al ventre (π); la luce su ogni faccia è irradianza(θ). */
export function cilindro({ r = 0.01, Lc = 0.06, NT = 24, npx = 48, amb }) {
  const h = (2 * r) / npx, nx = round(Lc / h), ny = npx, cella = new Int32Array(nx * ny), guadagno = new Float64Array(nx * ny), Lh = radianza(0, amb.Qh, amb.Qn);
  for (let j = 0; j < ny; j++) { const y = r - (j + 0.5) * h, th = acos(max(-1, min(1, y / r))), k = min(NT - 1, floor((th / PI) * NT)), g = irradianza(th, amb.Qh, amb.Qn) / (PI * Lh); for (let i = 0; i < nx; i++) { cella[j * nx + i] = k; guadagno[j * nx + i] = g; } }
  const contorno = [], ds = h; for (let i = 0; i < nx; i++) contorno.push({ x: (i + 0.5) * h, y: 0, nx: 0, ny: -1, ds }); for (let j = 0; j < ny; j++) contorno.push({ x: nx * h, y: (j + 0.5) * h, nx: 1, ny: 0, ds });
  for (let i = nx - 1; i >= 0; i--) contorno.push({ x: (i + 0.5) * h, y: ny * h, nx: 0, ny: 1, ds }); for (let j = ny - 1; j >= 0; j--) contorno.push({ x: 0, y: (j + 0.5) * h, nx: -1, ny: 0, ds });
  // le fasce di θ che non cadono su nessuna riga di pixel (vicino a dorso e ventre la proiezione è stretta) non sono celle: si rinumera
  const usata = new Int32Array(NT).fill(-1), theta = []; let n = 0; for (let p = 0; p < cella.length; p++) { const k = cella[p]; if (usata[k] < 0) { usata[k] = n++; theta.push(((k + 0.5) * PI) / NT); } cella[p] = usata[k]; }
  const ord = theta.map((t, i) => [t, i]).sort((a, b) => a[0] - b[0]), nuovo = new Int32Array(n); ord.forEach(([, i], j) => { nuovo[i] = j; }); for (let p = 0; p < cella.length; p++) cella[p] = nuovo[cella[p]];
  return { ...corpo({ nx, ny, h, cella, guadagno, contorno, ncelle: n }), theta: Float64Array.from(ord, (o) => o[0]) };
}
/** Ellisse di semiassi A, Bv vista di fianco su uno sfondo di riflettanza rhoSfondo, illuminata in modo uniforme; una cella per pixel dentro. */
export function ellisse({ A = 0.05, Bv = 0.025, h = 1e-3, rhoSfondo = 0.4, margine = 2 }) {
  const nx = round((2 * A) / h) + 2 * margine, ny = round((2 * Bv) / h) + 2 * margine, cella = new Int32Array(nx * ny).fill(-1), guadagno = new Float64Array(nx * ny), cx = (nx * h) / 2, cy = (ny * h) / 2; let k = 0; const pos = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = (i + 0.5) * h - cx, y = (j + 0.5) * h - cy; if ((x / A) ** 2 + (y / Bv) ** 2 <= 1) { cella[j * nx + i] = k++; guadagno[j * nx + i] = 1 / rhoSfondo; pos.push([x, y]); } }
  // contorno a passo d'arco uniforme
  const NB = 2000, t = [], s = [0]; for (let i = 0; i <= NB; i++) t.push((2 * PI * i) / NB); for (let i = 1; i <= NB; i++) s.push(s[i - 1] + hypot(A * (cos(t[i]) - cos(t[i - 1])), Bv * (sin(t[i]) - sin(t[i - 1]))));
  const P = s[NB], nb = max(16, round(P / h)), ds = P / nb, contorno = []; let q = 0;
  for (let j = 0; j < nb; j++) { const sj = (j + 0.5) * ds; while (s[q + 1] < sj) q++; const tt = t[q] + ((sj - s[q]) / (s[q + 1] - s[q])) * (t[q + 1] - t[q]), x = A * cos(tt), y = Bv * sin(tt), n0 = cos(tt) / A, n1 = sin(tt) / Bv, l = hypot(n0, n1); contorno.push({ x: x + cx, y: y + cy, nx: n0 / l, ny: n1 / l, ds }); }
  // distanza dal bordo di ogni cella (per i controlli): approssimata come (1 − ρ_ellittico)·min(A, Bv)
  const bordo = Float64Array.from(pos, ([x, y]) => (1 - hypot(x / A, y / Bv)) * min(A, Bv));
  return { ...corpo({ nx, ny, h, cella, guadagno, contorno, ncelle: k }), pos, bordo, rhoSfondo };
}

/**
 * Ottimizzatore della NECESSITÀ (per le prove e per chi vorrà usarlo nel corpo a celle): minimizza (R* /Rrif)² + κ·media(m) su m ∈ [0, 1]
 * con Adam sui logit (deterministico). κ: costo della melanina rispetto al rischio — NON misurato, banda dichiarata nel dossier.
 */
export function ottimizzaPigmento(B, amb, { m0, kappa = 0, passi = 200, eta = 0.08, Rrif = null, Rmin = null } = {}) {
  const n = B.ncelle, z = Float64Array.from(m0, (x) => log(max(1e-4, min(1 - 1e-4, x)) / (1 - max(1e-4, min(1 - 1e-4, x))))), m = new Float64Array(n), M1 = new Float64Array(n), M2 = new Float64Array(n);
  const set = () => { for (let k = 0; k < n; k++) m[k] = 1 / (1 + exp(-z[k])); }; set();
  let r = distanzaRilevazione(B, m, amb, { Rmin }); const Rr = Rrif ?? r.R, storia = [r.R];
  for (let it = 1; it <= passi; it++) {
    for (let k = 0; k < n; k++) { const gk = ((2 * r.R) / (Rr * Rr)) * r.g[k] + kappa / n, gz = gk * m[k] * (1 - m[k]); M1[k] = 0.9 * M1[k] + 0.1 * gz; M2[k] = 0.999 * M2[k] + 0.001 * gz * gz; z[k] -= (eta * M1[k] / (1 - 0.9 ** it)) / (sqrt(M2[k] / (1 - 0.999 ** it)) + 1e-12); }
    set(); r = distanzaRilevazione(B, m, amb, { R0: r.R, Rmin }); storia.push(r.R);
  }
  return { m: Float64Array.from(m), R: r.R, storia, Rrif: Rr };
}
