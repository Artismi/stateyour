// anatomia.js — ANATOMIA DAL GENOMA: tessuti con forma, simmetrie, suddivisione (prototipo 20a). Dossier: research_notes/Vita/20_anatomia.md.
//
// Un animale non è fatto di sfere: è un albero di COMPONENTI (osso, muscolo, grasso) e una pelle che li avvolge.
// Ogni componente è un TUBO: una linea d'asse con stazioni, e in ogni stazione una sezione ellittica (semiassi a, b; a lungo
// il versore u). Fra due stazioni i semiassi variano linearmente: il volume è esatto, V = π·h/6·(2a₁b₁ + a₁b₂ + a₂b₁ + 2a₂b₂).
// La FORMA di ogni componente (profilo lungo l'asse, schiacciamento, spessore, curvatura, presenza) viene da una rete
// posizionale nel genoma, come i geni Hox: la rete legge DOVE si trova il pezzo (posizione lungo il tronco p, posizione dentro il
// segmento s, lato, posizione lungo l'arto q, livello) e restituisce i parametri. Nessuna forma è scritta: cambiano i pesi,
// cambiano i muscoli, le ossa, il grasso e la sagoma che la pelle avvolge.
// Operatori di simmetria del dossier 16, come geni: TRASLAZIONE (segmenti del tronco, segmenti degli arti) e SPECCHIO (coppie
// sinistra–destra). La rete riceve anche il lato con segno: la simmetria si può rompere (chela del granchio violinista).
// Regola 2: un componente si SUDDIVIDE in figli lungo l'asse (vertebre → metà, fascio → porzioni) con volume e massa esatti.
// Regola 5: il genoma iniziale viene da serie(indirizzo, 'vita/anatomia/…'); nessun Math.random.
// LIMITI DICHIARATI (20a): solo la forma e le proprietà di massa; il moto (muscoli che tirano le ossa nella fisica di corpi.js) è
// il 20b. Le scale delle mappe gene → parametro (bande) sono scelte del modello, dichiarate in BANDE; la selezione non le vede.
import { serie } from '../camera/eredita.js';
import { LEGGI } from './corpi.js';

// Densità dei tessuti (kg/m³): muscolo e osso da LEGGI (Mendez e Keys 1960; Currey 2002); grasso 900,7 (densità del grasso
// nel modello a due compartimenti di Brožek et al. 1963, Ann. N. Y. Acad. Sci. 110, 113 [R]); pelle come il tessuto molle.
export const RHO = Object.freeze({ osso: LEGGI.rhoOsso, muscolo: LEGGI.rhoMuscolo, grasso: 900.7, pelle: LEGGI.rhoMolle });
export const RHO_ACQUA = 997; // 25 °C

// Bande delle mappe gene → parametro (scelte del modello, dichiarate; un decennio circa attorno alla scala naturale, come nervi.js).
export const BANDE = Object.freeze({
  lunghezza: [0.01, 0.3], // m, lunghezza del tronco (log-uniforme)
  segmenti: [3, 14], // tetto di calcolo
  segmentiArto: [1, 5], // tetto di calcolo
  pelle: 0.04, // spessore della pelle in frazione del raggio locale (scelta, solo vista e massa della pelle)
});

const NI = 8, NH = 10, NO = 13; // ingressi, nascosti, uscite della rete posizionale
export const NGEN = NH * NI + NO * NH + 3; // pesi + 3 geni globali (lunghezza, segmenti, curvatura di base)
const sig = (x) => 1 / (1 + Math.exp(-x)), pos = (x) => Math.max(0, x);
const gauss = (u, k) => Math.sqrt(-2 * Math.log(1 - u(2 * k))) * Math.cos(2 * Math.PI * u(2 * k + 1));

/** Genoma casuale (fondatore) dall'indirizzo. */
export function genomaCasuale(indirizzo, nome = 'fondatore', lunghezza = NGEN) {
  const u = serie(indirizzo, `vita/anatomia/${nome}`);
  return Float64Array.from({ length: lunghezza }, (_, k) => gauss(u, k));
}

/** Rete posizionale: ingressi → uscite in (−1, 1). x = [p, s, |lato|, lato, q, livello, p·q, 1]. */
function rete(gen, x) {
  const h = new Float64Array(NH), y = new Float64Array(NO);
  for (let j = 0; j < NH; j++) { let t = 0; for (let i = 0; i < NI; i++) t += gen[j * NI + i] * x[i]; h[j] = Math.tanh(t); }
  const o = NH * NI;
  for (let r = 0; r < NO; r++) { let t = 0; for (let j = 0; j < NH; j++) t += gen[o + r * NH + j] * h[j]; y[r] = Math.tanh(t); }
  return y;
}
// Significato delle uscite (convenzione del modello, come i geni di evoluzione.js):
// 0 raggio (log)  1 schiacciamento (a/b)  2 curvatura  3 osso  4 muscolo  5 grasso  6 arto presente  7 lunghezza dell'arto
// 8 elevazione dell'arto / curvatura del segmento d'arto  9 direzione avanti–indietro  10 segmenti dell'arto  11 appiattimento
// (pinna)  12 rastremazione lungo l'arto

// --------------------------------------------------------------------- geometria
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const l = Math.hypot(...a) || 1; return sc(a, 1 / l); };
const lerp = (a, b, t) => add(a, sc(sub(b, a), t));

/** Volume esatto di un tubo (sezioni ellittiche, semiassi lineari fra le stazioni). */
export function volumeTubo(T) {
  let V = 0;
  for (let i = 1; i < T.st.length; i++) {
    const A = T.st[i - 1], B = T.st[i], h = Math.hypot(...sub(B.c, A.c));
    V += (Math.PI * h / 6) * (2 * A.a * A.b + A.a * B.b + B.a * A.b + 2 * B.a * B.b);
  }
  return V;
}
/** Baricentro del tubo (integrale esatto di π·a(t)·b(t)·c(t) per tratti lineari). */
export function baricentroTubo(T) {
  let V = 0, m = [0, 0, 0];
  for (let i = 1; i < T.st.length; i++) {
    const A = T.st[i - 1], B = T.st[i], h = Math.hypot(...sub(B.c, A.c));
    // area(t) = α + βt + γt², con α = a₁b₁, β = a₁(b₂−b₁) + b₁(a₂−a₁), γ = (a₂−a₁)(b₂−b₁)
    const al = A.a * A.b, be = A.a * (B.b - A.b) + A.b * (B.a - A.a), ga = (B.a - A.a) * (B.b - A.b);
    const I0 = al + be / 2 + ga / 3, I1 = al / 2 + be / 3 + ga / 4, v = Math.PI * h * I0;
    V += v; m = add(m, sc(add(sc(A.c, I0 - I1), sc(B.c, I1)), Math.PI * h));
  }
  return V > 0 ? sc(m, 1 / V) : T.st[0].c;
}
/** Suddivide un tubo in k figli lungo l'asse (lunghezze uguali): volumi additivi, esatti (regola 2). */
export function suddividi(T, k) {
  const L = [0]; for (let i = 1; i < T.st.length; i++) L.push(L[i - 1] + Math.hypot(...sub(T.st[i].c, T.st[i - 1].c)));
  const tot = L.at(-1), at = (d) => { let i = 1; while (i < L.length - 1 && L[i] < d) i++; const A = T.st[i - 1], B = T.st[i], t = (d - L[i - 1]) / (L[i] - L[i - 1] || 1);
    return { c: lerp(A.c, B.c, t), a: A.a + (B.a - A.a) * t, b: A.b + (B.b - A.b) * t, u: nrm(lerp(A.u, B.u, t)) }; };
  const figli = [];
  for (let j = 0; j < k; j++) {
    const d0 = (tot * j) / k, d1 = (tot * (j + 1)) / k, st = [at(d0)];
    for (let i = 1; i < L.length - 1; i++) if (L[i] > d0 && L[i] < d1) st.push({ ...T.st[i] });
    st.push(at(d1)); figli.push({ ...T, nome: `${T.nome}/${j}`, st, figli: undefined });
  }
  return figli;
}

// --------------------------------------------------------------------- costruzione del corpo
/**
 * Costruisce l'anatomia di un genoma. → { tubi: [{ nome, tessuto, livello, lato, st: [{ c, a, b, u }] }], L, N, massa, ... }
 * Asse del tronco lungo x (testa verso x > 0), z verso l'alto, y di lato.
 */
export function anatomia(gen) {
  const nG = NH * NI + NO * NH, L = Math.exp(Math.log(BANDE.lunghezza[0]) + (Math.log(BANDE.lunghezza[1] / BANDE.lunghezza[0])) * sig(gen[nG]));
  const N = Math.round(BANDE.segmenti[0] + (BANDE.segmenti[1] - BANDE.segmenti[0]) * sig(gen[nG + 1])), curv0 = 0.15 * Math.tanh(gen[nG + 2]);
  const ls = L / N, tubi = [], vertebre = [], arti = [];
  const R = (p, s, lato, q, liv) => rete(gen, [p, s, Math.abs(lato), lato, q, liv, p * q, 1]);

  // ---- linea d'asse del tronco: curvatura nel piano x–z (dorsoventrale) dalla rete, accumulata
  const S = 2 * N + 1, asse = [], tang = []; let c = [0, 0, 0], th = 0;
  for (let k = 0; k < S; k++) { const p = k / (S - 1); asse.push(c); const y = R(p, (k % 2) / 2, 0, 0, 0); th += curv0 / N + (0.25 / N) * y[2]; const d = [-Math.cos(th), 0, Math.sin(th)]; tang.push(d); c = add(c, sc(d, ls / 2)); }

  // sezione del tronco in ogni stazione: tessuti concentrici in coordinate «circolari», poi scalati dallo schiacciamento
  const sezione = (p, s, y, rs) => {
    const r = rs * Math.exp(0.9 * y[0]), asp = Math.exp(0.7 * y[1]); // asp > 1: alto e stretto; < 1: largo e piatto
    const rb = y[3] > 0 ? r * 0.45 * y[3] : 0, rm = r * (0.12 + 0.3 * sig(3 * y[4])), f = r * 0.35 * pos(y[5]);
    return { r, asp, rb, rm, f };
  };
  for (let seg = 0; seg < N; seg++) {
    const idx = [2 * seg, 2 * seg + 1, 2 * seg + 2], P = idx.map((k) => k / (S - 1)), Y = idx.map((k, j) => R(P[j], j / 2, 0, 0, 0));
    const X = idx.map((k, j) => sezione(P[j], j / 2, Y[j], ls * 0.55));
    const fr = idx.map((k) => { const t = tang[k], z = nrm(crs(crs(t, [0, 0, 1]), t)); return { t, z: dot(z, [0, 0, 1]) < 0 ? sc(z, -1) : z, y: nrm(crs([0, 0, 1], t)) }; });
    // osso assiale (vertebra), muscoli in quattro fasci (dorsali e ventrali, sinistra e destra: specchio), involucro di grasso
    vertebre.push({ idx, X, fr, asse: idx.map((k) => asse[k]), osso: X.some((x) => x.rb > 0) });
    if (X.some((x) => x.rb > 0)) tubi.push({ nome: `tronco/${seg}/osso`, tessuto: 'osso', livello: 0, lato: 0, st: idx.map((k, j) => ({ c: asse[k], a: Math.max(1e-6, X[j].rb * X[j].asp), b: Math.max(1e-6, X[j].rb), u: fr[j].z })) });
    for (const [dz, lato] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const st = idx.map((k, j) => { const x = X[j], off = x.rb + x.rm, ang = Math.PI / 4, ce = add(asse[k], add(sc(fr[j].z, dz * Math.sin(ang) * off * x.asp), sc(fr[j].y, lato * Math.cos(ang) * off)));
        return { c: ce, a: x.rm * x.asp, b: x.rm, u: fr[j].z }; });
      tubi.push({ nome: `tronco/${seg}/muscolo ${dz > 0 ? 'dorsale' : 'ventrale'} ${lato > 0 ? 'sinistro' : 'destro'}`, tessuto: 'muscolo', livello: 0, lato, st });
    }
    tubi.push({ nome: `tronco/${seg}/grasso`, tessuto: 'grasso', livello: 0, lato: 0, involucro: true, st: idx.map((k, j) => { const x = X[j], e = x.rb + 2 * x.rm + x.f; return { c: asse[k], a: e * x.asp, b: e, u: fr[j].z }; }) });

    // ---- arti: coppia per specchio, catena di segmenti per traslazione
    for (const lato of [1, -1]) {
      const ya = R(P[1], 0.5, lato, 0, 1); if (!(ya[6] > 0)) continue;
      const x = X[1], base = add(asse[idx[1]], sc(fr[1].y, lato * (x.rb + 2 * x.rm) * 0.9));
      const m = Math.round(BANDE.segmentiArto[0] + (BANDE.segmentiArto[1] - BANDE.segmentiArto[0]) * sig(2 * ya[10]));
      const lungh = x.r * (1.5 + 6 * sig(2 * ya[7])), lsa = lungh / m;
      let el = 1.1 * ya[8], sw = 1.2 * ya[9], pnt = base, rBase = x.rm * (0.6 + 0.6 * sig(2 * ya[4]));
      const arto = { seg, lato, giunti: [], segmenti: [] }; arti.push(arto);
      for (let a = 0; a < m; a++) {
        const q0 = a / m, q1 = (a + 1) / m, y0 = R(P[1], 0.5, lato, q0, 1), y1 = R(P[1], 0.5, lato, q1, 1);
        if (a > 0) el += 0.6 * y0[8]; // ogni segmento d'arto piega di nuovo: zampe che scendono, pinne che si incurvano
        const d = nrm([Math.cos(el) * Math.sin(sw) * -1 + 0.0, lato * Math.cos(el) * Math.cos(sw), Math.sin(el)]);
        const fine = add(pnt, sc(d, lsa)), ua = nrm(crs(d, [0, 0, 1])), uu = Math.hypot(...ua) > 0.1 ? ua : [1, 0, 0];
        const raggio = (yq, q) => rBase * Math.exp(-1.2 * q * sig(3 * yq[12])) * Math.exp(0.3 * yq[0]);
        const piatto = (yq) => Math.exp(1.6 * pos(yq[11])); // a/b della sezione dell'arto: pinna se ≫ 1
        const mk = (frac, tess, nome, off) => {
          const st = [[pnt, y0, q0], [fine, y1, q1]].map(([cc, yq, q]) => { const rr = raggio(yq, q), pl = piatto(yq);
            return { c: add(cc, sc([0, 0, 1], off * rr)), a: Math.max(1e-6, rr * frac * pl), b: Math.max(1e-6, rr * frac), u: uu }; });
          tubi.push({ nome: `arto ${seg} ${lato > 0 ? 'sinistro' : 'destro'}/${a}/${nome}`, tessuto: tess, livello: 1, lato, st });
        };
        arto.segmenti.push({ a: pnt, b: fine, d, uu, r0: raggio(y0, q0), r1: raggio(y1, q1), pl: (piatto(y0) + piatto(y1)) / 2, osso: y0[3] > 0 || y1[3] > 0, rm: raggio(y0, q0) * 0.45 * (0.5 + sig(3 * y0[4])) }); // rm: semiasse minore del fascio muscolare (= tubo «muscolo dorsale»)
        if (y0[3] > 0 || y1[3] > 0) mk(0.35 * Math.max(0.05, pos((y0[3] + y1[3]) / 2) + 0.3), 'osso', 'osso', 0);
        mk(0.45 * (0.5 + sig(3 * y0[4])), 'muscolo', 'muscolo dorsale', 0.35);
        mk(0.45 * (0.5 + sig(3 * y0[4])), 'muscolo', 'muscolo ventrale', -0.35);
        const fa = 1.15 + 0.4 * pos(y0[5]);
        tubi.push({ nome: `arto ${seg} ${lato > 0 ? 'sinistro' : 'destro'}/${a}/grasso`, tessuto: 'grasso', livello: 1, lato, involucro: true,
          st: [[pnt, y0, q0], [fine, y1, q1]].map(([cc, yq, q]) => { const rr = raggio(yq, q) * fa, pl = piatto(yq); return { c: cc, a: rr * pl, b: rr, u: uu }; }) });
        pnt = fine;
      }
    }
  }
  return { tubi, L, N, vertebre, arti, ...massa(tubi) };
}

/** Proprietà di massa. Il grasso è l'involucro meno ciò che contiene (connettivo e adipe fra i fasci: dichiarato). */
export function massa(tubi) {
  const per = { osso: 0, muscolo: 0, grasso: 0 }, V = { osso: 0, muscolo: 0, grasso: 0 }; let M = 0, cm = [0, 0, 0];
  const interni = new Map();
  for (const T of tubi) if (!T.involucro) { const k = T.nome.split('/').slice(0, -1).join('/'); interni.set(k, (interni.get(k) ?? 0) + volumeTubo(T)); }
  for (const T of tubi) {
    let v = volumeTubo(T);
    if (T.involucro) v = Math.max(0, v - (interni.get(T.nome.split('/').slice(0, -1).join('/')) ?? 0));
    const m = v * RHO[T.tessuto]; V[T.tessuto] += v; per[T.tessuto] += m; M += m; cm = add(cm, sc(baricentroTubo(T), m));
  }
  const Vt = V.osso + V.muscolo + V.grasso;
  return { massa: M, volume: Vt, densita: M / Vt, baricentro: sc(cm, 1 / M), perTessuto: per, volumi: V, galleggia: M / Vt < RHO_ACQUA };
}

/** Primitive per la vista: coni arrotondati (a, ra, b, rb, tessuto); le sezioni piatte diventano file di coni affiancati. */
export function primitive(an) {
  const T = { osso: 0, muscolo: 1, grasso: 2 }, out = [];
  for (const t of an.tubi) for (let i = 1; i < t.st.length; i++) {
    const A = t.st[i - 1], B = t.st[i], asp = Math.max(A.a / A.b, B.a / B.b), n = Math.min(5, Math.max(1, Math.round(asp)));
    for (let j = 0; j < n; j++) {
      const f = n === 1 ? 0 : (2 * j) / (n - 1) - 1;
      const pa = add(A.c, sc(A.u, f * (A.a - A.b))), pb = add(B.c, sc(B.u, f * (B.a - B.b)));
      out.push([...pa, A.b, ...pb, B.b, T[t.tessuto], t.livello]);
    }
  }
  return out;
}
