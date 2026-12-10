// occhio.js — CHE COSA VEDE UN TESSUTO SENSIBILE ALLA LUCE, dalla sua forma e dal posto in cui sta. Dossier: 21_perche.md, passo 4.
//
// Non esistono «tipi» di occhio. C'è una toppa di pelle con fotorecettori, e due operazioni di sviluppo che valgono per ogni tessuto:
//  - la toppa può GONFIARSI (b: freccia/raggio, da piana a semisfera) e DIVIDERSI in M unità;
//  - ogni unità può AFFONDARE (h), chiudere la bocca (D) e riempirla di proteina trasparente (una palla di raggio a, indice nc al centro e ns al bordo;
//    se la palla è più larga dell'unità ne resta la calotta centrale: è la lente di una faccetta d'insetto).
// Macchia, coppa, foro stenopeico, camera con lente, occhio composto e occhi a grappolo sono zone dello stesso spazio continuo.
// Che cosa si vede lo calcolano: raggi tracciati nella palla, diffrazione, statistica dei fotoni, sfondo naturale, assorbimento dell'acqua.
// Perché la palla: ha il centro di simmetria, quindi il raggio per il centro non devia mai e l'immagine fuori asse è uguale a quella in asse.
//
// DOVE sta lo decide la stessa rete posizionale che fa nascere gli arti (sviluppo.strato); dove guarda è la normale della pelle in quel punto; il corpo può coprirgli la vista.
//
// FONTI. [Va] letto, [R] ricordato e da verificare.
import { strato, BANDE_SVILUPPO } from './sviluppo.js';
export const OTTICA = Object.freeze({
  lambda: 5e-7, // m, verde-blu
  nAcqua: 1.334, nAria: 1, nDentro: 1.337, // umor acqueo e vitreo [R]
  nMax: 1.52, // proteina di cristallino al centro della lente dei pesci; fonti lette: 1,52–1,57 al centro, 1,33–1,38 al bordo [Va, secondarie]
  kAss: 0.0067e6, // 1/m, assorbimento del rabdoma (Warrant e Nilsson 1998 [R]); luce bianca: quota kl/(2,3+kl)
  I: 1e20, // fotoni m⁻² s⁻¹ sr⁻¹, giorno [R]
  dt: 0.03, // s, tempo d'integrazione [R]
  resa: 0.5, // quota di fotoni assorbiti che dà segnale [R]
  saturo: 1e6, // conversioni/s al massimo per recettore [R]
  soglia: 1.96, // 95% di affidabilità (Land e Nilsson [R])
  attenua: 0.3, // 1/m, acqua costiera [R]
  sfondo: 0.3, // contrasto efficace dello sfondo naturale (circa invariante di scala, Ruderman e Bialek 1994 [R])
  atpBuio: 1.3e24, // ATP/s per m³ di fotorecettore: media geometrica fra Drosophila (1e8 ATP/s) e Calliphora (2e9 ATP/s), Niven et al. 2007 [Va]; volumi dei rabdomeri ~180 e ~700 µm³ [R]
  atpLuce: 4.7, // costo del segnale in piena luce / costo al buio, media di 4 specie, Niven et al. 2007 [Va]
  dMin: 1e-6, dMax: 1e-5, // m, diametro del recettore: sotto ~1 µm la guida d'onda perde luce [R]
});
const { PI, sqrt, atan, asin, sin, cos, min, max, exp, hypot, tan } = Math;

/** Raggi paralleli all'asse attraverso una palla (raggio 1) di indice n(r) = nc − (nc − ns) r². → [[y, pendenza, peso]] alla verticale del centro della palla prolungati all'indietro. */
const memoria = new Map();
export function raggi(nc, ns, n0, n1, apertura, N = 10) {
  const key = [nc, ns, n0, n1, apertura].map((x) => x.toFixed(3)).join(); let o = memoria.get(key); if (o) return o; o = [];
  const n = (r2) => nc - (nc - ns) * r2;
  for (let i = 0; i < N; i++) { const y0 = apertura * sqrt((i + 0.5) / N); // pesi uguali: anelli di area uguale
    if (y0 >= 1) continue; let x = -sqrt(1 - y0 * y0), y = y0, u = [1, 0];
    const rifrangi = (na, nb) => { const s = x * u[0] + y * u[1] < 0 ? -1 : 1, Nx = s * x, Ny = s * y, c = u[0] * Nx + u[1] * Ny, k = na / nb, q = 1 - k * k * (1 - c * c); if (q < 0) return false; const g = sqrt(q) - k * c; u = [k * u[0] + g * Nx, k * u[1] + g * Ny]; return true; };
    if (!rifrangi(n0, ns)) continue;
    // d/ds(n t) = ∇n, passo piccolo con punto medio
    const h = 0.02; let p = [u[0] * ns, u[1] * ns], k = 0; for (; k < 400; k++) { const m = n(x * x + y * y), xm = x + (0.5 * h * p[0]) / m, ym = y + (0.5 * h * p[1]) / m, g = -2 * (nc - ns), pm = [p[0] + 0.5 * h * g * x, p[1] + 0.5 * h * g * y], mm = n(min(1, xm * xm + ym * ym)), xn = x + (h * pm[0]) / mm, yn = y + (h * pm[1]) / mm;
      p = [p[0] + h * g * xm, p[1] + h * g * ym]; if (xn * xn + yn * yn >= 1) { const l = hypot(xn, yn); x = xn / l; y = yn / l; break; } x = xn; y = yn; }
    const l = hypot(...p); u = [p[0] / l, p[1] / l]; if (!rifrangi(ns, n1) || u[0] <= 0.05) continue; const t = u[1] / u[0]; o.push([y - x * t, t]); }
  if (memoria.size > 5000) memoria.clear(); memoria.set(key, o); return o;
}
/** Lunghezza focale parassiale in raggi della palla. */
export const focale = (nc, ns, n0, n1) => { const r = raggi(nc, ns, n0, n1, 0.1)[0]; return r && r[1] < 0 ? -r[0] / r[1] : Infinity; };

/**
 * Dalla forma alla vista. f = { w: raggio della toppa, b: rigonfiamento 0–1, M: unità, h: profondità, D: bocca, a: raggio della palla, nc, ns,
 *   c: quota di parete sensibile, d, l: diametro e lunghezza dei recettori } in metri. mezzo: { n0, I, attenua, sfondo }.
 * → { drho (rad), campo: semiangolo visto, unita: semiangolo di una unità, K: recettori per unità, pupilla: area, quante: unità che guardano lo stesso punto, … } oppure null se la forma non sta nello spazio.
 */
export function vede(f, mezzo = {}) {
  const O = OTTICA, n0 = mezzo.n0 ?? O.nAcqua, M = f.M, b = f.b, area = PI * f.w ** 2 * (1 + b * b), Re = b > 1e-3 ? (f.w * (1 + b * b)) / (2 * b) : Infinity, psi = 2 * atan(b);
  const W = M > 1 ? 2 * sqrt(area / M / PI) : 2 * f.w, h = max(f.h, 1e-7), D = min(f.D, W), a = max(f.a, D / 2);
  if (W < f.d || (M > 1 && h + f.l > 0.95 * Re)) return null; // le unità di una cupola convergono: oltre il centro non c'è posto
  const fondo = M > 1 ? W * (1 - h / Re) : W, unita = max(f.c * asin(min(1, fondo / (2 * h))), min(PI / 2, f.d / 2 / h));
  // sfocatura: i raggi dell'apertura arrivano sparsi sulla retina a distanza h dal centro della palla
  let s2 = 0, quota = 1; const lente = f.nc > O.nDentro + 0.002 || n0 < 1.3;
  if (lente && h > 0.9 * a) { const R = raggi(f.nc, f.ns, n0, O.nDentro, min(0.98, D / 2 / a)); quota = R.length / 10; if (!R.length) return null; for (const [y, t] of R) s2 += (y * a + t * h) ** 2 / R.length; } else s2 = (D / 2) ** 2 / 2;
  const sfoca = (4 * sqrt(s2 / 2)) / h, stretto = hypot(f.d / h, O.lambda / (n0 * D), sfoca), drho = min(PI, 2 * atan(stretto / 2)), dO = 2 * PI * (1 - cos(drho / 2));
  const Ou = 2 * PI * (1 - cos(unita)), campo = min(PI, M > 1 ? psi + unita : unita), Oc = 2 * PI * (1 - cos(campo)), quante = max(1, (M * Ou) / Oc), copre = min(1, (M * max(Ou, dO)) / Oc);
  const K = max(1, Ou * h * h > 0 ? (h > 1e-6 ? (Ou * h * h) / (0.785 * f.d ** 2) : area / M / (0.785 * f.d ** 2)) : 1), ass = (O.kAss * f.l) / (2.3 + O.kAss * f.l);
  const pupilla = 0.785 * D * D * quota, I = mezzo.I ?? O.I, perRec = min(O.saturo, I * pupilla * ass * O.resa * min(dO, (f.d / h) ** 2)), N = M * K;
  const ra = min(a, W / 2), Vl = lente ? M * (a <= W / 2 ? (4 * PI * a ** 3) / 3 : 2 * PI * ra * ra * a) : 0, Vr = N * 0.785 * f.d ** 2 * f.l, atp = O.atpBuio * Vr * (1 + O.atpLuce * (perRec / O.saturo)), volume = area * (h + f.l) + Vl;
  const proteina = lente ? Vl * max(0, (0.5 * (f.nc + f.ns) - 1.334) / 0.19e-3) : 0; // kg: n cresce di ~0,19 ml/g per g/ml di proteina [R]
  return { drho, dO, campo, unita, K, M, W, pupilla, quante, copre, ass, atp, volume, proteina, sfoca, diffra: O.lambda / (n0 * D), grana: f.d / h, perRec, N, area, Re, psi, lente: lente && f.nc > O.nDentro + 0.002 };
}
/** Distanza (m) a cui si accorge di un oggetto largo s con contrasto C: deve staccare dallo sfondo E dal rumore dei fotoni. */
export function distanza(e, s, C = 0.5, mezzo = {}) {
  const O = OTTICA, I = mezzo.I ?? O.I, c = mezzo.attenua ?? O.attenua, z = mezzo.sfondo ?? O.sfondo;
  const ok = (R) => { const Oo = 2 * PI * (1 - cos(atan(s / 2 / R))), Op = max(Oo, e.dO), rec = max(1, (Op / e.dO) * max(1, (e.drho / max(e.grana, 1e-9)) ** 2)) * e.quante, F = min(I * e.pupilla * e.ass * O.resa * Op * e.quante * O.dt, rec * O.saturo * O.dt), S = C * exp(-c * R) * (Oo / Op); return S > O.soglia * hypot(z * 0.25, 1 / sqrt(max(F, 1e-9))); };
  // sfondo × 0,25: quota del contrasto dello sfondo alla stessa scala dell'oggetto (il resto sta in scale più grandi e si scarta) — scelta del modello, dichiarata
  if (!ok(s / 2)) return 0; let lo = s / 2, hi = 200; for (let i = 0; i < 24; i++) { const m = sqrt(lo * hi); if (ok(m)) lo = m; else hi = m; } return lo;
}
/** Spesa in mol C/s: ATP dei recettori (5 ATP per C ossidato: 30 per glucosio [R]). */
export const spesaOcchio = (e) => e.atp / (6.022e23 * 5);

// ---- DAL GENOMA ALLA FORMA: 11 numeri reali per ogni toppa, nessuno dice «che occhio è»
export const NGEN_OCCHIO = 11;
const sig = (x) => 1 / (1 + exp(-x)), log = (a, b, t) => a * (b / a) ** t;
/** g: 11 geni; r: raggio del corpo dove sta la toppa (m): lo spazio che c'è. */
export function formaOcchio(g, r) {
  const O = OTTICA, d = log(O.dMin, O.dMax, sig(g[7])), w = log(5e-6, max(6e-6, 0.95 * r), sig(g[0])), b = sig(g[1]), M = max(1, Math.round(log(1, 2e4, max(0, 1.6 * sig(g[2]) - 0.6)))); // sotto la soglia: una sola unità
  const W = M > 1 ? 2 * w * sqrt((1 + b * b) / M) : 2 * w, h = 1.6 * r * 10 ** (-4 * (1 - sig(g[3]))), D = W * log(0.02, 1, sig(g[4])), a = max(D / 2, 0.5 * W * 10 ** (2 * sig(g[5]) - 1)), nc = 1.334 + (O.nMax - 1.334) * max(0, Math.tanh(g[6])), ns = 1.334 + (nc - 1.334) * sig(g[10]);
  return { w, b, M, h: min(h, r * 1.6), D, a: min(a, r), nc, ns, c: sig(g[9]), d, l: log(5e-6, 4e-4, sig(g[8])) };
}
/** La toppa da cui si parte: piana, aperta, una sola unità, senza lente. */
export const toppaPiatta = () => Float64Array.from([-1.5, -3, -2.5, -2.5, 4, 0, -0.7, 0, 0, 2, 0]);

/** Come lo chiamerebbe uno zoologo. SOLO per leggere i risultati: nessuna legge lo usa. */
export function nomeOcchio(e, f) {
  if (!e) return 'nessuno'; const cava = e.drho < PI / 3; if (e.M > 12) return !cava ? 'toppa di macchie' : e.K < 40 ? 'occhio composto' : 'occhi a grappolo'; const p = e.M > 1 ? `${e.M} ` : '';
  return p + (!cava ? 'macchia' : e.lente && e.sfoca < 0.5 * (f.D / f.h) ? 'occhio a camera con lente' : f.D < 0.4 * e.W ? 'foro stenopeico' : 'coppa');
}

/** Larghezze degli oggetti che contano, in raggi del corpo: massa uguale per ogni intervallo logaritmico di taglia (spettro di Sheldon 1972 [R]). */
export const TAGLIE = Object.freeze([0.1, 0.5, 2.5, 12, 60]);
// ---- QUANTO RENDE: un animale che nuota a velocità v esplora un tubo. Cieco, il tubo è largo quanto il corpo; chi vede raccoglie ciò che sta entro
// la distanza di avvistamento nelle direzioni che guarda. Le direzioni le decide il posto dell'occhio, non una regola.
/** Sezione esplorata (m²): ½∫ max_θ (R sin θ)² dφ, θ dall'avanzamento. assi: [[asse unitario, occhio]], sguardo(dir) → false se il corpo copre. */
export function sezioneVista(assi, avanti, s, C, mezzo, libero = null, NF = 24, NT = 16) {
  const t = Math.abs(avanti[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], k = t[0] * avanti[0] + t[1] * avanti[1] + t[2] * avanti[2], u0 = t.map((v, i) => v - k * avanti[i]), l = hypot(...u0), u = u0.map((v) => v / l), w = [avanti[1] * u[2] - avanti[2] * u[1], avanti[2] * u[0] - avanti[0] * u[2], avanti[0] * u[1] - avanti[1] * u[0]];
  const E = assi.filter((a) => a[1]).map(([x, e], i) => ({ x, i, R: e.R ?? distanza(e, s, C, mezzo) * sqrt(e.copre), cc: cos(e.campo) })); let A = 0;
  for (let i = 0; i < NF; i++) { const f = (2 * PI * (i + 0.5)) / NF; let m = 0; for (let j = 0; j < NT; j++) { const q = (PI * (j + 0.5)) / NT, d = [0, 1, 2].map((z) => cos(q) * avanti[z] + sin(q) * (cos(f) * u[z] + sin(f) * w[z])); for (const e of E) { const r = e.R * sin(q); if (r > m && d[0] * e.x[0] + d[1] * e.x[1] + d[2] * e.x[2] >= e.cc && (!libero || libero(e.i, d))) m = r; } } A += (0.5 * m * m * 2 * PI) / NF; }
  return A;
}

// ---- SUL CORPO
export const NSTRATO = 12, NGEN_VISTA = NSTRATO + NGEN_OCCHIO, MAX_OCCHI = 8; // MAX_OCCHI: tetto di calcolo
/** Punti della pelle dove può nascere un tessuto: gli stessi siti delle gemme (6 angoli per segmento) e le punte. */
export function sitiPelle(gen, sv) {
  const add = (a, b, k = 1) => a.map((v, i) => v + k * b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], nrm = (a) => { const l = hypot(...a) || 1; return a.map((v) => v / l); }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], P = BANDE_SVILUPPO.PROFONDITA, NA = BANDE_SVILUPPO.ANGOLI, out = [];
  for (const g of sv.gemme) { if (g.verso < 0 || g.interna) continue; const m = g.st.length - 1, liv = (g.livello + 1) / P, duro = g.duro ? 1 : 0;
    for (let s = 0; s < m; s++) { const A = g.st[s], B = g.st[s + 1], q = (s + 0.5) / m, c = A.c.map((v, i) => (v + B.c[i]) / 2), d = nrm(add(B.c, A.c, -1)), u = nrm(add(A.u, d, -dot(A.u, d))), w = crs(d, u).map((v) => v * (g.chir ?? 1)), ra = (A.a + B.a) / 2, rb = (A.b + B.b) / 2;
      for (let j = 0; j < NA; j++) { const t = (2 * PI * j) / NA, ct = cos(t), sn = sin(t); out.push({ gid: g.id, seg: s, r: min(ra, rb), p: c.map((v, i) => v + u[i] * ct * ra + w[i] * sn * rb), n: nrm(u.map((v, i) => (v * ct) / ra + (w[i] * sn) / rb)), h: strato(gen, [q, ct, Math.abs(sn) < 1e-12 ? 0 : Math.abs(sn), Math.abs(sn) < 1e-12 ? 0 : sn, liv, 1, duro, q * liv, 1]) }); } }
    const Z = g.st[m], d = nrm(add(Z.c, g.st[m - 1].c, -1)); out.push({ gid: g.id, seg: m - 1, r: min(Z.a, Z.b), p: Z.c.map((v, i) => v + d[i] * min(Z.a, Z.b)), n: d, h: strato(gen, [1, 0, 0, 0, liv, 1, duro, liv, 1]) }); }
  return out;
}
/** Occhi di un corpo. g: NGEN_VISTA geni (12 pesi di posto + 11 di forma). → [{ gid, seg, p, n, r, f, e }]; inibizione laterale fra toppe vicine, come fra le gemme. */
export function occhiCorpo(g, siti, mezzo = {}) {
  const c = siti.map((s, i) => ({ s, i, y: s.h.reduce((t, v, j) => t + v * g[j], 0) })).filter((q) => q.y > 0).sort((a, b) => b.y - a.y || a.i - b.i), o = [];
  for (const q of c) { if (o.length >= MAX_OCCHI) break; const f = formaOcchio(g.slice(NSTRATO), q.s.r); if (o.some((x) => hypot(...x.p.map((v, k) => v - q.s.p[k])) < 1.5 * (x.f.w + f.w) + 0.5 * (x.r + q.s.r))) continue; const e = vede(f, mezzo); if (e) o.push({ gid: q.s.gid, seg: q.s.seg, p: q.s.p, n: q.s.n, r: q.s.r, f, e }); }
  return o;
}
/** Il corpo copre la vista? corpo: [[ax, ay, az, bx, by, bz, r]]; p: punto, n: normale, d: direzione. */
export function coperto(p, n, r, d, corpo) {
  const o = [p[0] + 0.1 * r * n[0], p[1] + 0.1 * r * n[1], p[2] + 0.1 * r * n[2]];
  for (const q of corpo) { const ux = q[3] - q[0], uy = q[4] - q[1], uz = q[5] - q[2], wx = o[0] - q[0], wy = o[1] - q[1], wz = o[2] - q[2], a = ux * ux + uy * uy + uz * uz || 1e-18, b = d[0] * ux + d[1] * uy + d[2] * uz, e = wx * ux + wy * uy + wz * uz, f = wx * d[0] + wy * d[1] + wz * d[2], D = a - b * b; // semiretta contro segmento
    let t = D > 1e-12 * a ? max(0, (b * e - a * f) / D) : 0, s = min(1, max(0, (e + t * b) / a)); t = max(0, s * b - f); const x = wx + t * d[0] - s * ux, y = wy + t * d[1] - s * uy, z = wz + t * d[2] - s * uz; if (x * x + y * y + z * z < q[6] * q[6]) return true; }
  return false;
}
/** Quanto rende la vista di un corpo: sezione esplorata media sulle TAGLIE / quella del cieco. occhi come da occhiCorpo. */
export function rendeVista(occhi, avanti, Ri, corpo, mezzo = {}) {
  if (!occhi.length) return 1; let A = 0; const lib = (i, d) => !coperto(occhi[i].p, occhi[i].n, occhi[i].r, d, corpo);
  for (const q of TAGLIE) A += max(PI * Ri * Ri, sezioneVista(occhi.map((o) => [o.n, { ...o.e, R: distanza(o.e, q * Ri, 0.5, mezzo) * sqrt(o.e.copre) }]), avanti, 0, 0, mezzo, lib, 12, 8)) / TAGLIE.length;
  return A / (PI * Ri * Ri);
}
/** Sezione esplorata con la vista (m²) per ogni taglia di oggetto (m). */
export function sezioniViste(occhi, avanti, corpo, taglie, mezzo = {}) {
  if (!occhi.length) return taglie.map(() => 0); const lib = (i, d) => !coperto(occhi[i].p, occhi[i].n, occhi[i].r, d, corpo);
  return taglie.map((s) => { const R = occhi.map((o) => distanza(o.e, s, 0.5, mezzo) * sqrt(o.e.copre)); return max(...R) <= s ? 0 : sezioneVista(occhi.map((o, i) => [o.n, { ...o.e, R: R[i] }]), avanti, 0, 0, mezzo, lib, 12, 8); });
}
