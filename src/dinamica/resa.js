// RESA FISICA DI UN TERRENO SIMULATO (prototipo del ramo R&S; la resa del pianeta è del coordinatore: dossier 16).
// Un raggio per pixel su GPU (WGSL, calcolo), contro la griglia delle quote:
//  · cielo e luce del sole da diffusione singola in un'atmosfera esponenziale, Rayleigh + Mie (Nishita e altri 1993;
//    costanti di Bruneton e Neyret 2008 [letto: articolo e codice]: R = 6360–6420 km, β_R = (5,8; 13,5; 33,1)·10⁻⁶ m⁻¹ a
//    680/550/440 nm, H_R = 8 km, β_M = 2·10⁻⁵ m⁻¹ con estinzione β_M/0,9, H_M = 1,2 km, g = 0,76 (il cielo sereno CIE)); la luce che arriva al terreno è attenuata lungo la stessa atmosfera
//    (tramonti rossi da sé); prospettiva aerea con lo stesso integrale lungo il raggio;
//  · ombre: un raggio verso il sole contro la griglia;
//  · materiali DAI CAMPI SIMULATI, non a mano: dove la pendenza supera Sc (Roering 1999) il suolo non sta e la roccia è
//    nuda; sotto Sc suolo; sabbia dove la quota è sotto l'altezza delle onde (la battigia), bagnata sotto metà di essa.
//    Riflettanze a 650/550/450 nm dalla USGS Spectral Library v7 (Kokaly e altri 2017) [letto]: basalto alterato
//    0,145/0,129/0,103; suolo da pascolo C03-013 0,128/0,097/0,063; sabbia di spiaggia secca 0,271/0,244/0,181, bagnata
//    0,142/0,123/0,073; chioma di bosco (pioppo, AVIRIS) 0,032/0,049/0,025 per la copertura vegetale in ingresso;
//  · acqua: Fresnel con n = 1,333 (Schlick), riflette il cielo; sotto, la luce del fondale attenuata secondo Beer–Lambert
//    con l'assorbimento dell'acqua pura (Pope e Fry 1997, tabella OMLC [letto]: 0,340 / 0,0565 / 0,00922 m⁻¹ a 650/550/450 nm);
//  · ghiaccio e detriti (glaciazione.js): neve sopra l'ELA (USGS, neve che fonde 0,82–0,83), ghiaccio scoperto 0,425 (centro
//    di 0,34–0,51), coperto di detrito 0,125 (0,10–0,15) con la tinta della roccia, misti secondo d/h* (Paterson 1994,
//    tabella riportata da AntarcticGlaciers.org [letto]); ghiaioni con la riflettanza della roccia;
//  · onde: pendenze del mare da onde.js (Pierson–Moskowitz, sintesi di Tessendorf), riquadro periodico;
//  · esposizione e curva ACES (adattamento di Narkowicz [a memoria]).

export const WGSL = /* wgsl */ `
struct Par {
  occhio: vec3<f32>, lato: f32,       // posizione della camera (m), lato del terreno (m)
  avanti: vec3<f32>, n: f32,          // direzione di vista, celle per lato
  destra: vec3<f32>, fov: f32,
  su: vec3<f32>, esposizione: f32,
  sole: vec3<f32>, sc: f32,           // direzione verso il sole, pendenza critica
  roccia: vec3<f32>, scalaMat: f32,   // riflettanza della roccia (650/550/450 nm); scala (m) della pendenza che decide suolo/roccia
  W: f32, H: f32, Lo: f32, Mo: f32,  // riquadro delle onde: lato (m) e modi per lato (0 = mare piatto)
  hs: f32, ela: f32, hstella: f32, campi: f32, // onde (m); linea di equilibrio (m); h* dei detriti (m); 1 = ghiaccio e detriti presenti
  npila: f32, periodo: f32, suolo: f32, r2: f32, // pila delle formazioni (dossier 18): unità, periodo (m), suolo = frazione del colore della roccia madre
  mA: f32, bR: f32, bS: f32, dirG: f32, // microrilievo (dossier 16 §9): ampiezza (m) dell'ottava sotto la cella fine, β roccia, β suolo, azimut dei giunti
  dMax: f32, sOmog: f32, bosco: f32, prato: f32, // spostamento massimo (m); lato dei blocchi senza banchi (m); limite del bosco e del prato (m, 0 = niente vegetazione)
  nuvole: f32, zNuvole: f32, foschia: f32, foto: f32, // copertura dei cumuli (0–1), quota della loro base (m), aerosol × β_M, 1 = tessiture fotografiche (dossier 24)
};
@group(0) @binding(0) var<uniform> P: Par;
@group(0) @binding(1) var<storage, read> Z: array<f32>;
@group(0) @binding(2) var<storage, read_write> img: array<u32>;
@group(0) @binding(3) var<storage, read> onde: array<vec2<f32>>; // pendenze del mare (onde.js)
@group(0) @binding(4) var<storage, read> gd: array<vec2<f32>>; // per cella fine: (spessore del ghiaccio, detrito) in m
@group(0) @binding(5) var<storage, read> pila: array<vec4<f32>>; // (tetto dell'unità nel periodo, r, g, b)
@group(0) @binding(6) var<storage, read> scost: array<f32>; // per cella: z_roccia − z
@group(0) @binding(7) var<storage, read> suoli: array<vec4<f32>>; // per cella: colore del suolo (rgb) e copertura (suoli.js)
@group(0) @binding(8) var<storage, read> rocce: array<vec4<f32>>; // per cella: colore della roccia in superficie (facies), w = 1 se vale
fn colorePila(x: f32, y: f32, z: f32) -> vec3<f32> {
  let n = i32(P.n); let d = P.lato / P.n; let i = clamp(i32(x / d), 0, n - 1); let j = clamp(i32(y / d), 0, n - 1);
  let zr = z + scost[j * n + i]; let t = zr - floor(zr / P.periodo) * P.periodo;
  for (var q = 0; q < i32(P.npila); q++) { if (t < pila[q].x) { return pila[q].yzw; } }
  return pila[i32(P.npila) - 1].yzw;
}
fn campo(x: f32, y: f32) -> vec2<f32> {
  if (P.campi < 0.5) { return vec2<f32>(0.0); }
  // bilineare tra i centri delle celle (nearest faceva quadretti)
  let n = i32(P.n); let d = P.lato / P.n; let fx = x / d - 0.5; let fy = y / d - 0.5; let i = clamp(i32(floor(fx)), 0, n - 2); let j = clamp(i32(floor(fy)), 0, n - 2);
  let tx = clamp(fx - f32(i), 0.0, 1.0); let ty = clamp(fy - f32(j), 0.0, 1.0);
  return mix(mix(gd[j * n + i], gd[j * n + i + 1], tx), mix(gd[(j + 1) * n + i], gd[(j + 1) * n + i + 1], tx), ty);
}
fn pendenzaMare(x: f32, y: f32) -> vec2<f32> {
  if (P.Mo < 1.0) { return vec2<f32>(0.0); }
  let m = i32(P.Mo); let u = fract(x / P.Lo) * P.Mo; let v = fract(y / P.Lo) * P.Mo; let i = i32(floor(u)); let j = i32(floor(v)); let fx = u - f32(i); let fy = v - f32(j);
  let i1 = (i + 1) % m; let j1 = (j + 1) % m;
  return mix(mix(onde[j * m + i], onde[j * m + i1], fx), mix(onde[j1 * m + i], onde[j1 * m + i1], fx), fy);
}

const RT = 6360000.0; const RA = 6420000.0;
const BR = vec3<f32>(5.8e-6, 13.5e-6, 33.1e-6); const HR = 8000.0;
const BM = 20e-6; const HM = 1200.0; const GM = 0.76;
const PI = 3.14159265;
const RUM_STD = 0.4004; // deviazione standard del rumore di valore 3D qui sotto (misurata in JS su 2·10⁶ punti: dossier 16 §9)

fn quota(x: f32, y: f32) -> f32 {
  let n = i32(P.n); let d = P.lato / P.n;
  let u = clamp(x / d - 0.5, 0.0, P.n - 1.001); let v = clamp(y / d - 0.5, 0.0, P.n - 1.001);
  let i = i32(floor(u)); let j = i32(floor(v)); let fx = u - f32(i); let fy = v - f32(j);
  let a = Z[j * n + i]; let b = Z[j * n + i + 1]; let c = Z[(j + 1) * n + i]; let e = Z[(j + 1) * n + i + 1];
  return mix(mix(a, b, fx), mix(c, e, fx), fy);
}
fn dentro(p: vec3<f32>) -> bool { return p.x >= 0.0 && p.y >= 0.0 && p.x <= P.lato && p.y <= P.lato; }
fn alt(p: vec3<f32>) -> f32 { if (dentro(p)) { return quota(p.x, p.y); } return -1000.0; }

// spessore ottico (Rayleigh, Mie) da un punto a quota z lungo d fino al bordo dell'atmosfera
fn sfera(o: vec3<f32>, d: vec3<f32>, r: f32) -> f32 { let b = dot(o, d); let c = dot(o, o) - r * r; let h = b * b - c; if (h < 0.0) { return -1.0; } return -b + sqrt(h); }
fn ottico(z: f32, d: vec3<f32>) -> vec2<f32> {
  let o = vec3<f32>(0.0, 0.0, RT + max(z, 0.0)); let L = sfera(o, d, RA); if (L < 0.0) { return vec2<f32>(0.0); }
  if (sfera(o, d, RT) > 0.0 && dot(o, d) < 0.0) { return vec2<f32>(1e9); }
  var s = vec2<f32>(0.0); let N = 12; let ds = L / f32(N);
  for (var k = 0; k < N; k++) { let p = o + d * (f32(k) + 0.5) * ds; let h = length(p) - RT; s += vec2<f32>(exp(-h / HR), exp(-h / HM)) * ds; }
  return s;
}
fn trasm(t: vec2<f32>) -> vec3<f32> { return exp(-(BR * t.x + vec3<f32>(1.1 * BM * P.foschia * t.y))); }
// luce diffusa lungo un raggio da quota z0, direzione d, per lunghezza L (L < 0: fino al bordo dell'atmosfera)
fn diffusa(z0: f32, d: vec3<f32>, Lmax: f32) -> vec3<f32> {
  let o = vec3<f32>(0.0, 0.0, RT + max(z0, 0.0)); var L = sfera(o, d, RA); if (Lmax > 0.0) { L = min(L, Lmax); }
  let mu = dot(d, P.sole); let fr = 3.0 / (16.0 * PI) * (1.0 + mu * mu);
  let fm = 3.0 / (8.0 * PI) * ((1.0 - GM * GM) * (1.0 + mu * mu)) / ((2.0 + GM * GM) * pow(1.0 + GM * GM - 2.0 * GM * mu, 1.5));
  var r = vec3<f32>(0.0); var m = vec3<f32>(0.0); var t = vec2<f32>(0.0); let N = 32; let ds = L / f32(N);
  for (var k = 0; k < N; k++) {
    let p = o + d * (f32(k) + 0.5) * ds; let h = length(p) - RT; let dr = exp(-h / HR) * ds; let dm = exp(-h / HM) * ds; t += vec2<f32>(dr, dm);
    let ts = ottico(h, P.sole); if (ts.x >= 1e9) { continue; }
    let T = trasm(t + ts); r += T * dr; m += T * dm;
  }
  // diffusione multipla approssimata come termine isotropo (fase 1/4π) proporzionale alla singola, più forte dove il cammino
  // è lungo: schiarisce e sbianca l'orizzonte e la foschia sui monti lontani (Bruneton e Neyret 2008, ordine 2 [a memoria];
  // coefficienti 1,6 e 1,2 tarati sulle foto di riferimento, DEBOLI)
  let iso = 1.0 / (4.0 * PI);
  if (P.foto > 0.5) { return 20.0 * (1.6 * r * BR * (fr + 0.6 * iso) + m * BM * P.foschia * (fm + 1.2 * iso)); }
  return 20.0 * (2.5 * r * BR * fr + m * BM * P.foschia * fm); // ×2,5 sul Rayleigh: la diffusione multipla che la singola non ha (Bruneton e Neyret) più quanto serve perché il cielo abbia in resa il tono delle foto di riferimento (tarato a occhio, DEBOLE)
}

fn normale(x: f32, y: f32) -> vec3<f32> { let e = P.lato / P.n; return normalize(vec3<f32>(quota(x - e, y) - quota(x + e, y), quota(x, y - e) - quota(x, y + e), 2.0 * e)); }
// pendenza alla scala del versante: il suolo sta o non sta su un versante (Roering), non su un granello del dettaglio
fn pendenzaVersante(x: f32, y: f32) -> f32 { let e = max(P.scalaMat, P.lato / P.n); let gx = (quota(x + e, y) - quota(x - e, y)) / (2.0 * e); let gy = (quota(x, y + e) - quota(x, y - e)) / (2.0 * e); return sqrt(gx * gx + gy * gy); }
// frazione di roccia nuda (0–1): non più un taglio netto a Sc, ma una fascia ±15 % di Sc spostata da un campo liscio
// a 40 m (la soglia vera varia con fratture e spessore del suolo: ampiezza e scala DEBOLI)
fn fraRoccia(p: vec3<f32>) -> f32 { let pend = pendenzaVersante(p.x, p.y); return smoothstep(0.85 * P.sc, 1.15 * P.sc, pend + 0.12 * P.sc * rum(vec3<f32>(p.x, p.y, 0.0) / 40.0)); }
// SEGNAPOSTO della vegetazione (della chat Vita, non nostra): copertura per quota, sfumata con un campo liscio a 60 m.
// prato fino a P.prato, bosco di conifere sotto P.bosco su pendenze < 40°. Riflettanze [a memoria, DEBOLI]:
// prato alpino di fine estate 0,08/0,12/0,05 (alzato nel dossier 23: al sole sembrava bosco); chioma di conifere 0,03/0,045/0,025.
fn vegetazione(p: vec3<f32>, alb: vec3<f32>, fr: f32) -> vec3<f32> {
  if (P.prato <= 0.0) { return alb; }
  let q = vec3<f32>(p.x, p.y, 5.0); let r = 60.0 * rum(q / 80.0) + 30.0 * rum(q / 40.0 + 3.1) + 15.0 * rum(q / 20.0 + 7.7); let pend = pendenzaVersante(p.x, p.y);
  let v = (1.0 - fr) * smoothstep(P.prato + 150.0, P.prato - 150.0, p.z + r);
  // sopra il prato il suolo non è terra bruna ma detrito della roccia madre (frazione P.suolo del suo colore, DEBOLE)
  let a0 = mix(alb, P.roccia * P.suolo, (1.0 - fr) * (1.0 - v));
  let b = (1.0 - fr) * smoothstep(P.bosco + 80.0, P.bosco - 80.0, p.z + r) * smoothstep(0.95, 0.75, pend);
  if (P.foto > 0.5) { let fp = max(0.01, length(p - P.occhio) * 2.0 * tan(P.fov * 0.5) / P.H); var pr = colorePrato(p, fp);
    // umidità del suolo dalla forma (dossier 24): conche e impluvi (curvatura concava a 30 m) verdi e grassi, dossi e versanti
    // a sud secchi, giallo-bruni a fine estate (nardeto, seslerieto) [a memoria, DEBOLE]
    let e = 30.0; let lap = (quota(p.x + e, p.y) + quota(p.x - e, p.y) + quota(p.x, p.y + e) + quota(p.x, p.y - e) - 4.0 * quota(p.x, p.y)) / (e * e);
    let nn = normale(p.x, p.y); let sud = max(0.0, -nn.y) / max(0.2, length(nn.xy)) * smoothstep(0.05, 0.3, length(nn.xy));
    let secco = clamp(0.5 - 25.0 * lap + 0.5 * sud + 0.3 * rum(vec3<f32>(p.xy / 70.0, 8.0)), 0.0, 1.0);
    pr = pr * mix(vec3<f32>(0.80, 1.05, 0.80), vec3<f32>(1.35, 1.05, 0.75), secco);
    // mughi (Pinus mugo): macchie scure di 3–15 m fra bosco e prato, su pendii ripidi e ghiaioni consolidati
    let mz = smoothstep(P.bosco - 150.0, P.bosco, p.z + r) * smoothstep(P.prato + 300.0, P.prato, p.z + r) * smoothstep(0.6, 0.9, pend);
    let mc = smoothstep(0.6, 0.85, rum(vec3<f32>(p.xy / 12.0, 9.0)) + 0.5 * rum(vec3<f32>(p.xy / 4.0, 10.0)) * vis(4.0, fp)) * mz;
    pr = mix(pr, vec3<f32>(0.022, 0.034, 0.018), mc);
    let dens = smoothstep(0.0, 0.6, b + 0.3 * rum(vec3<f32>(p.xy / 150.0, 6.0)) * b);
    return mix(mix(a0, pr, v), coloreBosco(p, dens, fp, pr), smoothstep(0.05, 0.3, b)); }
  return mix(mix(a0, vec3<f32>(0.08, 0.12, 0.05), v), vec3<f32>(0.03, 0.045, 0.025), b);
}
// ---------- TESSITURE FOTOGRAFICHE (dossier 24) ----------
// Confronto con foto di Sassolungo, Sella e Tre Cime: anche il terreno VERO (LiDAR 5 m) col vecchio shader sembrava finto.
// Ciò che le foto hanno e la resa no, ognuno filtrato sull'impronta del pixel (sotto 2 impronte resta la media):
//  · dolomia: grigio caldo con chiazze ocra (ossidi sulle superfici fresche), colature nere verticali lungo la linea di
//    massima pendenza (cianobatteri dove scorre l'acqua), bancate orizzontali di 1–5 m, scanalature verticali (canali e
//    costole di 4–20 m) nella normale;
//  · ghiaioni: falde chiare sotto le pareti (pendenza 0,45–Sc con una parete a monte entro ~400 m);
//  · prato giallo-verde e bruno a chiazze; bosco come chiome distinte di 3–4 m a densità variabile;
//  · cumuli con la loro ombra sul terreno, foschia estiva.
// Riflettanze e scale [a memoria, DEBOLI], tarate a occhio sulle foto (strumenti/misure/foto_riferimento.md).
fn h2(i: vec2<i32>) -> f32 { return h3(vec3<i32>(i, 77)); }
fn gradL(x: f32, y: f32, e: f32) -> vec2<f32> { return vec2<f32>(quota(x + e, y) - quota(x - e, y), quota(x, y + e) - quota(x, y - e)) / (2.0 * e); }
// peso di una scala s vista con impronta fp: 0 sotto 2 impronte, 1 sopra 4
fn vis(s: f32, fp: f32) -> f32 { return smoothstep(0.8 * fp, 2.0 * fp, s); } // fino al pixel: con 4 campioni per pixel il resto lo media l'antialias
// coordinata lungo le isoipse (per colature e scanalature che seguono la linea di massima pendenza)
fn lungoIso(p: vec3<f32>) -> f32 { let g = gradL(p.x, p.y, 15.0); let l = length(g); var t = vec2<f32>(1.0, 0.0); if (l > 1e-3) { t = vec2<f32>(-g.y, g.x) / l; } return dot(p.xy, t); }
// BLOCCHI DEI GIUNTI (dossier 24): la dolomia si rompe lungo i giunti di strato (orizzontali, ondulati, spessore medio s/2) e
// due famiglie verticali ortogonali (passi s e 1,7 s, orientate come P.dirG ± 10° da uno strato all'altro, sfalsate per strato:
// i giunti verticali si fermano ai giunti di strato). Spaziature irregolari; ~40 % dei tratti verticali chiusi (persistenza).
// Ritorna l'id del blocco, la posizione nel blocco (m) e la distanza dal giunto aperto più vicino (m). Valori [a memoria, DEBOLI].
struct Bl { id: vec3<i32>, r: vec3<f32>, dc: f32, h: vec3<f32> };
// CARATTERE DEL BANCO (dossier 24): la parete è una pila di banchi spessi 15–60 m, ognuno con la sua tessitura. Ritorna
// (scala dei blocchi, ampiezza del rilievo, rientro del banco in m): massiccio (blocchi ×2, rilievo ×0,5: lastre lisce),
// normale, fratturato (blocchi ×0,7, rilievo ×1,6) o a strati sottili (blocchi ×0,4, rientra di 2–4 m: la cengia nasce lì).
fn carattere(b: i32) -> vec3<f32> {
  let u = 0.5 + 0.5 * h2(vec2<i32>(b, 31));
  if (u < 0.3) { return vec3<f32>(2.0, 0.5, 0.0); } if (u < 0.55) { return vec3<f32>(1.0, 1.0, 0.0); } if (u < 0.8) { return vec3<f32>(0.7, 1.6, 0.0); }
  return vec3<f32>(0.4, 0.8, 3.0);
}
fn banco(p: vec3<f32>) -> vec3<f32> {
  // il carattere passa da un banco al successivo in modo graduale (ultimo 30 % del banco): prima il cambio netto disegnava
  // uno spigolo orizzontale lungo tutta la parete. Il rientro dei banchi sottili (cengia) c'è solo a tratti (~45 %, 60 m)
  let zb = p.z / 35.0 + 0.4 * rum(vec3<f32>(p.xy / 400.0, 11.0)); let b = i32(floor(zb)); let f = fract(zb);
  // scala dei blocchi: intera per banco, con confine frastagliato (±0,3 banchi, rumore a 15 e 5 m) invece che sfumata (la
  // scala sfumata comprimeva la rete di fratture in fasce puntinate); ampiezza e rientro sfumano
  let bs = i32(floor(zb + 0.3 * rum(p / 15.0 + vec3<f32>(13.0)) + 0.12 * rum(p / 5.0 + vec3<f32>(14.0))));
  var c = mix(carattere(b), carattere(b + 1), smoothstep(0.7, 1.0, f)); c.x = carattere(bs).x;
  let tratto = smoothstep(0.05, 0.45, rum(vec3<f32>(p.xy / 60.0, f32(b) * 3.1)));
  c.z = c.z * tratto * smoothstep(0.0, 0.15, f) * smoothstep(1.0, 0.85, f);
  return c;
}
fn bloccoGiunti(p: vec3<f32>, s: f32) -> Bl {
  var o: Bl;
  let zb = p.z / (0.5 * s) + 1.2 * rum(vec3<f32>(p.xy / (12.0 * s), 3.0)) + 0.4 * rum(vec3<f32>(p.xy / (3.0 * s), 4.0)); let b = i32(floor(zb)); let fb = fract(zb);
  let a = P.dirG + 0.17 * h2(vec2<i32>(b, 11)); let n1 = vec2<f32>(cos(a), sin(a)); let n2 = vec2<f32>(-n1.y, n1.x);
  let s1 = s * (0.7 + 0.3 * (h2(vec2<i32>(b, 12)) + 1.0)); let s2 = 1.7 * s1;
  let u = dot(p.xy, n1) / s1 + 0.3 * rum(vec3<f32>(p.xy / (4.0 * s), 5.0)) + 0.5 * h2(vec2<i32>(b, 13));
  let v = dot(p.xy, n2) / s2 + 0.3 * rum(vec3<f32>(p.xy / (4.0 * s), 6.0)) + 0.5 * h2(vec2<i32>(b, 14));
  let i1 = i32(floor(u)); let i2 = i32(floor(v)); let fu = fract(u); let fv = fract(v);
  o.h = vec3<f32>(0.5 * s1, 0.5 * s2, 0.25 * s);
  o.id = vec3<i32>(b, i1, i2); o.r = vec3<f32>((fu - 0.5) * s1, (fv - 0.5) * s2, (fb - 0.5) * 0.5 * s);
  let d1 = min(fu, 1.0 - fu) * s1; let d2 = min(fv, 1.0 - fv) * s2; let d3 = min(fb, 1.0 - fb) * 0.5 * s;
  let ap1 = h3(vec3<i32>(b, i1 + select(0, 1, fu > 0.5), 21)) > -0.2; let ap2 = h3(vec3<i32>(b, i2 + select(0, 1, fv > 0.5), 22)) > -0.2;
  let ap3 = h3(vec3<i32>(b + select(0, 1, fb > 0.5), i32(floor(dot(p.xy, n1) / (3.0 * s))), 23)) > -0.3; // giunti di strato persistenti ~65 %
  o.dc = min(min(select(1e3, d1, ap1), select(1e3, d2, ap2)), select(1e3, d3, ap3));
  return o;
}
fn coloreDolomia(p: vec3<f32>, base: vec3<f32>, fp: f32) -> vec3<f32> {
  if (P.foto < 0.5) { return base; }
  var c = base; let wv = smoothstep(P.sc, 1.8 * P.sc, pendenzaVersante(p.x, p.y)); // bancate, colature e cenge solo in parete
  // chiazze ocra e grigie a 120 e 35 m (rumore allungato in verticale: le macchie colano)
  // la parte grande resta a macchie (120 m); a scala di blocco (18 m) un blocco su cinque è una cicatrice di crollo recente,
  // ocra-arancio a spigoli vivi (ossidi non ancora coperti dalla patina grigia) [a memoria, DEBOLE]
  let cic = select(0.2 * (1.0 - vis(18.0, fp)) + select(0.0, 1.0, h3(bloccoGiunti(p, 18.0).id + vec3<i32>(4, 4, 4)) > 0.6) * vis(18.0, fp), 1.0 - eta(p), P.foto > 0.5);
  let o = 0.7 * rum(vec3<f32>(p.xy / 120.0, p.z / 300.0)) + 1.2 * cic - 0.3;
  // patina della dolomia esposta: grigio-bruna calda, con chiazze arancio (ossidi di ferro dove la roccia è caduta da poco)
  // e grigio-azzurre (superfici vecchie); escursione ±20 % come nelle foto di Sella e Sassolungo [misurato a occhio, DEBOLE]
  c = c * vec3<f32>(1.0, 0.94, 0.84) * mix(vec3<f32>(0.78, 0.80, 0.85), vec3<f32>(1.18, 0.98, 0.76), smoothstep(-0.6, 1.2, o));
  // bancate: spessore 2–6 m, ±8 %
  let zb = p.z / 4.0 + 0.8 * rum(p / 40.0); let hb = h2(vec2<i32>(i32(floor(zb)), 5));
  c = c * (1.0 + mix(0.08, 0.04 * smoothstep(0.0, 0.6, rum(vec3<f32>(p.xy / 50.0, zb))), P.foto) * wv * hb * vis(4.0, fp)); // con FOTO a tratti
  { let zt = p.z / 35.0 + 0.4 * rum(vec3<f32>(p.xy / 400.0, 11.0)); let bt = i32(floor(zt));                 // tinta del banco ±7 %, sfumata fra banchi
    c = c * (1.0 + 0.07 * wv * mix(h2(vec2<i32>(bt, 37)), h2(vec2<i32>(bt + 1, 37)), smoothstep(0.6, 1.0, fract(zt)))); }
  // colature nere: rumore 3D stirato × 40 in verticale, strette (3–12 m) e lunghe; ~20 % della parete
  let s1 = rum(vec3<f32>(p.xy / 3.0, p.z / 120.0) + 1.7); let s2 = rum(vec3<f32>(p.xy / 12.0, p.z / 300.0) + 9.1);
  let w1 = vis(3.0, fp); let w2 = vis(12.0, fp);
  let righe = smoothstep(1.0, 1.5, s1) * w1 + smoothstep(1.2, 1.7, s2) * w2;
  let media = 0.12 * (1.0 - w1) + 0.08 * (1.0 - w2);                        // sotto l'impronta: la copertura media
  // biologia ed esposizione (dossier 24): le colature nere sono cianobatteri (Gloeocapsa) dove l'acqua scorre a lungo:
  // più fitte sulle pareti a nord (ombra, umido) e nei 15–20 m sotto ogni cengia, che raccoglie l'acqua [a memoria, DEBOLE]
  let nn0 = normale(p.x, p.y); let nord = max(0.0, nn0.y / max(0.2, length(nn0.xy))); let sud = max(0.0, -nn0.y / max(0.2, length(nn0.xy)));
  let zc0 = p.z / 40.0 + 0.6 * rum(vec3<f32>(p.xy / 200.0, 3.0)); let sottoCengia = smoothstep(0.55, 0.95, fract(zc0));
  let bio = (0.6 + 0.7 * nord) * (0.7 + 0.6 * sottoCengia);
  c = c * (1.0 - 0.45 * wv * clamp(bio * (righe + media), 0.0, 1.0));
  // licheni: crostosi grigio-verdi a nord, giallo-arancio a chiazze di 1–3 m al sole (posatoi); patina più calda a sud
  let li = smoothstep(0.7, 1.3, rum(vec3<f32>(p / 2.0) + 7.7)) * vis(2.0, fp) + 0.15 * (1.0 - vis(2.0, fp));
  c = mix(c, c * mix(vec3<f32>(0.85, 0.90, 0.85), vec3<f32>(1.15, 0.95, 0.65), sud), 0.35 * li * (0.3 + 0.7 * max(nord, sud)));
  c = c * mix(vec3<f32>(1.0), vec3<f32>(1.04, 1.0, 0.93), 0.6 * sud);
  // blocchi dei giunti (strati + due famiglie verticali, bloccoGiunti) a 5 e 1,5 m: tinta del blocco ±10 %, fessura come
  // ombra larga almeno 0,6 pixel (non una riga nera). Prima era un Voronoi: mosaico di fango secco, non dolomia (dossier 24)
  for (var o = 0; o < 2; o++) { let sb = select(1.5, 5.0, o == 0); let w = vis(sb, fp) * (1.0 - P.foto); if (w <= 0.0) { continue; } // con FOTO le fessure le fa la geometria
    let bl = bloccoGiunti(p + vec3<f32>(f32(o) * 31.0), sb);
    let crk = 1.0 - smoothstep(0.0, max(0.04 * sb, 0.6 * fp), bl.dc);
    c = c * mix(1.0, (1.0 + 0.10 * h3(bl.id)) * (1.0 - 0.25 * crk), w * mix(0.3, 1.0, wv)); }
  // cenge: ogni 25–60 m una fascia di 2–4 m più chiara (detrito e neve sui ripiani)
  let zc = p.z / 40.0 + 0.6 * rum(vec3<f32>(p.xy / 200.0, 3.0)); let fc = fract(zc); let lc = smoothstep(0.0, 0.03, fc) * smoothstep(0.09, 0.05, fc);
  let tc = mix(1.0, smoothstep(0.1, 0.6, rum(vec3<f32>(p.xy / 80.0, floor(zc) * 2.3))), P.foto);   // con FOTO cenge a tratti
  c = c * (1.0 + wv * tc * (0.25 * lc * vis(3.0, fp) + 0.025 * (1.0 - vis(3.0, fp))));
  return c;
}
// scanalature verticali (canali e costole di 4–30 m): gradiente orizzontale di uno spostamento stirato in verticale
fn spostScan(p: vec3<f32>, fp: f32) -> f32 {
  var d = 0.0;
  for (var o = 0; o < 3; o++) { let s = 30.0 / pow(2.0, f32(o)); let w = vis(s, fp); if (w <= 0.0) { break; }
    d += w * 0.10 * s * rum(vec3<f32>(p.xy / s, p.z / (5.0 * s)) + f32(o) * 5.1); }
  return d;
}
fn scanalature(p: vec3<f32>, fp: f32) -> vec2<f32> {
  if (P.foto < 0.5) { return vec2<f32>(0.0); }
  let e = max(1.0, fp); let d0 = spostScan(p, fp);
  return vec2<f32>(spostScan(p + vec3<f32>(e, 0.0, 0.0), fp) - d0, spostScan(p + vec3<f32>(0.0, e, 0.0), fp) - d0) / e;
}
// falda di ghiaione: pendio fra 0,45 e Sc con una parete a monte entro ~400 m
fn ghiaione(p: vec3<f32>) -> f32 {
  if (P.foto < 0.5) { return 0.0; }
  let g0 = gradL(p.x, p.y, 10.0); let s0 = length(g0);
  let w0 = smoothstep(0.3, 0.55, s0) * smoothstep(1.2 * P.sc, 0.95 * P.sc, s0); if (w0 <= 0.0) { return 0.0; }
  var q = p.xy; var g = g0; var a = 0.0;
  for (var k = 0; k < 14; k++) { let l = max(length(g), 0.05); q += g / l * 30.0; g = gradL(q.x, q.y, 10.0);
    a = max(a, smoothstep(1.0 * P.sc, 1.3 * P.sc, length(g)) * (1.0 - 0.5 * f32(k) / 14.0)); }
  // conoidi sotto i canali: modulazione lungo le isoipse a ~90 m [DEBOLE]
  let cono = smoothstep(-0.4, 0.6, rum(vec3<f32>(p.xy / 90.0, 11.0)));
  return w0 * a * mix(0.35, 1.0, cono);
}
fn colorePrato(p: vec3<f32>, fp: f32) -> vec3<f32> {
  let a = rum(vec3<f32>(p.xy / 120.0, 1.0)) + 0.6 * rum(vec3<f32>(p.xy / 35.0, 2.0)) * vis(35.0, fp) + 0.4 * rum(vec3<f32>(p.xy / 8.0, 3.0)) * vis(8.0, fp);
  return mix(vec3<f32>(0.075, 0.105, 0.040), vec3<f32>(0.115, 0.105, 0.060), smoothstep(-0.8, 1.2, a));
}
// bosco: chiome di ~3,5 m su una griglia di Voronoi 2D, scure; fra le chiome sottobosco. Ritorna (albedo, frazione di chiome)
fn coloreBosco(p: vec3<f32>, densita: f32, fp: f32, sotto: vec3<f32>) -> vec3<f32> {
  let chioma = vec3<f32>(0.025, 0.038, 0.022); let r = 3.5;
  let dm = densita * (0.75 + 0.25 * rum(vec3<f32>(p.xy / 60.0, 4.0)));
  let mediaC = mix(sotto * 0.6, chioma, dm);
  let w = vis(r, fp); if (w <= 0.0) { return mediaC; }
  let q = p.xy / r; let i = vec2<i32>(floor(q)); var f1 = 9.0; var idv = i;
  for (var a = -1; a <= 1; a++) { for (var b = -1; b <= 1; b++) { let j = i + vec2<i32>(a, b); let c = vec2<f32>(j) + 0.5 + 0.4 * vec2<f32>(h2(j), h2(j + vec2<i32>(3, 7))); let d = length(q - c); if (d < f1) { f1 = d; idv = j; } } }
  let c = select(sotto * 0.6, chioma * (0.8 + 0.4 * (0.5 + 0.5 * h2(idv + vec2<i32>(9, 1)))), 0.5 + 0.5 * h2(idv) < dm && f1 < 0.55);
  return mix(mediaC, c, w);
}
// cumuli: copertura del cielo sopra il punto (x, y) alla quota della base
fn copertura(x: f32, y: f32) -> f32 {
  if (P.nuvole <= 0.0) { return 0.0; }
  let q = vec3<f32>(x, y, 0.0) / 1800.0; var f = 0.0; var a = 0.55; var k = 1.0;
  for (var o = 0; o < 6; o++) { f += a * rum(q * k + vec3<f32>(f32(o) * 1.7)); a *= 0.5; k *= 2.03; }
  return smoothstep(1.0 - 2.0 * P.nuvole, 1.5 - 2.0 * P.nuvole, f);
}
// densità dei cumuli (m⁻¹) in uno strato di 1500 m sopra la base: base piatta, cime a cavolfiore [a memoria, DEBOLE]
fn densNuvola(q: vec3<f32>) -> f32 {
  let h = (q.z - P.zNuvole) / 1500.0; if (h < 0.0 || h > 1.0) { return 0.0; }
  let c = copertura(q.x, q.y); if (c <= 0.0) { return 0.0; }
  let det = 0.5 * rum(q / 350.0) + 0.25 * rum(q / 150.0 + 3.0) + 0.12 * rum(q / 70.0 + 7.0);
  let v = c - 1.6 * h + 0.5 * det - 0.2;
  return 0.008 * smoothstep(0.0, 0.25, v) * smoothstep(0.0, 0.05, h);
}
// radianza dei cumuli lungo d dall'occhio (rgb) e trasmittanza (a)
fn nuvoleLungo(o: vec3<f32>, d: vec3<f32>, tmax: f32) -> vec4<f32> {
  if (P.nuvole <= 0.0 || d.z <= 0.01 || o.z > P.zNuvole) { return vec4<f32>(0.0, 0.0, 0.0, 1.0); }
  let ta = (P.zNuvole - o.z) / d.z; var tb = (P.zNuvole + 1500.0 - o.z) / d.z; tb = min(tb, ta + 5000.0);
  if (ta > min(tmax, 60000.0)) { return vec4<f32>(0.0, 0.0, 0.0, 1.0); }
  let Lsn = sole_su_terreno(P.zNuvole + 700.0); let amb = diffusa(P.zNuvole + 700.0, vec3<f32>(0.0, 0.0, 1.0), -1.0) * PI;
  let mu = dot(d, P.sole); let g = 0.6; let hg = (1.0 - g * g) / (4.0 * PI * pow(1.0 + g * g - 2.0 * g * mu, 1.5));
  let fase = 0.5 * hg + 0.5 / (4.0 * PI);
  var T = 1.0; var L = vec3<f32>(0.0); let N = 48; let ds = (tb - ta) / f32(N); let jit = 0.5 * (h3(vec3<i32>(d * 1.0e5)) + 1.0);
  for (var k = 0; k < N; k++) {
    let q = o + d * (ta + (f32(k) + jit) * ds); let sg = densNuvola(q); if (sg <= 0.0) { continue; }
    var od = 0.0; for (var j = 1; j <= 3; j++) { od += densNuvola(q + P.sole * f32(j) * 180.0) * 180.0; }
    let Ts = exp(-od) + 0.5 * exp(-0.15 * od);                               // diffusione multipla approssimata (DEBOLE)
    let hq = (q.z - P.zNuvole) / 1500.0;
    L += T * sg * ds * (Lsn * fase * Ts * 6.0 + amb / (4.0 * PI) * (0.5 + 0.5 * hq) * 4.0);
    T *= exp(-sg * ds); if (T < 0.02) { break; }
  }
  // prospettiva aerea fino alle nuvole
  let Tv = trasm(vec2<f32>(ta * exp(-0.5 * P.zNuvole / HR), ta * exp(-0.5 * P.zNuvole / HM)));
  return vec4<f32>(L * Tv, T);
}
fn ombraNuvole(p: vec3<f32>) -> f32 {
  if (P.nuvole <= 0.0 || P.sole.z <= 0.02) { return 1.0; }
  let t = (P.zNuvole - p.z) / P.sole.z; if (t < 0.0) { return 1.0; } let q = p + P.sole * t; let c = copertura(q.x, q.y); return 1.0 - 0.8 * smoothstep(0.1, 0.6, c); // solo la copertura liscia: il dettaglio a 70 m faceva macchie a leopardo
}
fn ombra(p: vec3<f32>) -> f32 {
  var t = P.lato / P.n; for (var k = 0; k < 400; k++) { let q = p + P.sole * t; if (!dentro(q) || q.z > 3000.0) { return 1.0; } let dz = q.z - quota(q.x, q.y); if (dz < 0.0) { return 0.0; } t += max(dz * 0.5, P.lato / P.n * 0.5); }
  return 1.0;
}
// ombra vicina: i blocchi si fanno ombra tra loro (marcia sulla superficie spostata per i primi P.dMax·8 metri)
fn ombraVicina(p: vec3<f32>, fp: f32) -> f32 {
  if (P.mA <= 0.0) { return 1.0; }
  var t = max(fp, 0.05); for (var k = 0; k < 48; k++) { let q = p + P.sole * t; let sd = sdist(q, fp); if (sd < 0.0) { return 0.0; } t += max(sd * 0.7, 0.5 * fp + 0.02); if (t > 8.0 * P.dMax) { break; } }
  return 1.0;
}
// visibilità del cielo (occlusione): frazione di 8 raggi distribuiti come cos θ sull'emisfero della normale che non
// toccano il terreno entro 2 km (oltre, l'orizzonte del riquadro). Pesata in coseno: è il fattore della luce diffusa.
// albedo approssimata nel punto di rimbalzo: neve sopra l'ELA, colore della roccia (formazioni o facies) altrove
fn albedoRimbalzo(q: vec3<f32>) -> vec3<f32> {
  let g = campo(q.x, q.y); if (g.x > 0.0 && q.z > P.ela) { return vec3<f32>(0.822, 0.832, 0.833); }
  if (P.npila > 0.0) { let n3 = i32(P.n); let d3 = P.lato / P.n; let rv = rocce[clamp(i32(q.y / d3), 0, n3 - 1) * n3 + clamp(i32(q.x / d3), 0, n3 - 1)]; if (rv.w > 0.5) { return rv.xyz; } return colorePila(q.x, q.y, q.z); }
  return P.roccia;
}
// LUCE DEL CIELO E UN RIMBALZO (dossier 16 §11): 8 raggi pesati in coseno sull'emisfero della normale. Il raggio che
// esce porta il cielo (frazione di visibilità × irradianza del cielo); quello che colpisce il terreno porta la radianza
// di quel punto, lambertiano: albedo/π · (sole · cos · ombra + cielo · (1 + n_z)/2), cioè il cielo uniforme visto da
// un piano inclinato (approssimazione dichiarata: niente occlusione del cielo al secondo punto). Ritorna l'irradianza.
fn luceIndiretta(p: vec3<f32>, nn: vec3<f32>, cielo: vec3<f32>) -> vec3<f32> {
  var t1 = normalize(cross(nn, vec3<f32>(0.0, 1.0, 0.0))); if (length(cross(nn, vec3<f32>(0.0, 1.0, 0.0))) < 1e-3) { t1 = vec3<f32>(1.0, 0.0, 0.0); }
  let t2 = cross(nn, t1); var E = vec3<f32>(0.0);
  for (var k = 0; k < 8; k++) {
    let u1 = (f32(k) + 0.5) / 8.0; let ph = f32(k) * 2.39996; let r = sqrt(u1); // spirale aurea, distribuzione coseno
    let d = normalize(t1 * r * cos(ph) + t2 * r * sin(ph) + nn * sqrt(1.0 - u1));
    var t = P.lato / P.n; var colpo = false; var q = p;
    for (var s = 0; s < 60; s++) { q = p + d * t; if (!dentro(q) || t > 3000.0) { break; } let dz = q.z - quota(q.x, q.y); if (dz < 0.0) { colpo = true; break; } t += max(dz * 0.5, P.lato / P.n * 0.5); }
    if (!colpo) { E += cielo / 8.0; }
    else {
      let nq = normale(q.x, q.y); let qs = vec3<f32>(q.x, q.y, quota(q.x, q.y)) + nq * (1.5 * P.lato / P.n);
      let Lq = albedoRimbalzo(q) / PI * (sole_su_terreno(max(q.z, 0.0)) * max(dot(nq, P.sole), 0.0) * ombra(qs) + cielo * 0.5 * (1.0 + nq.z));
      E += PI * Lq / 8.0;                                                   // stima di Monte Carlo pesata in coseno: E = π·⟨L⟩
    }
  }
  return E;
}
fn aces(x: vec3<f32>) -> vec3<f32> { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), vec3<f32>(0.0), vec3<f32>(1.0)); }

fn sole_su_terreno(z: f32) -> vec3<f32> { let t = ottico(z, P.sole); if (t.x >= 1e9) { return vec3<f32>(0.0); } return 20.0 * trasm(t); }

// SUPERFICIE SOTTO LA CELLA (dossier 16 §9–10): spostamento VERO lungo la normale, dentro la marcia del raggio.
//  · roccia: fratturazione in blocchi su una tassellatura di Voronoi 3D a ottave (lato s0 = spessore del banco, poi s/2…);
//    a ogni ottava si spezza solo la frazione 2^(−(3 − D)) dei blocchi, D = 2,5 la dimensione frattale della
//    frammentazione (Turcotte 1986 [a memoria]); ogni blocco è una faccia piana (scarto e inclinazione propri, DEBOLI),
//    tra i blocchi una fessura (larghezza 4 % del lato, profondità 15 %, DEBOLI) che resta in ombra;
//  · detrito: clasti a cupola (Voronoi, diametro 0,25·tb ≥ 0,3 m, DEBOLE);
//  · suolo e roccia: rugosità frattale che continua lo spettro misurato (P.mA, β).
// Ogni scala sotto 2 impronte di pixel (fp) svanisce. Deterministico (hash intero).
fn hu(x: u32) -> u32 { var v = x; v ^= v >> 16u; v *= 0x7feb352du; v ^= v >> 15u; v *= 0x846ca68bu; v ^= v >> 16u; return v; }
fn h3(i: vec3<i32>) -> f32 { return f32(hu(bitcast<u32>(i.x) ^ hu(bitcast<u32>(i.y) ^ hu(bitcast<u32>(i.z) + 0x9e3779b9u)))) / 4294967295.0 * 2.0 - 1.0; }
fn rum(p: vec3<f32>) -> f32 {
  let i = vec3<i32>(floor(p)); let f = fract(p); let u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  let a = mix(mix(h3(i), h3(i + vec3<i32>(1, 0, 0)), u.x), mix(h3(i + vec3<i32>(0, 1, 0)), h3(i + vec3<i32>(1, 1, 0)), u.x), u.y);
  let b = mix(mix(h3(i + vec3<i32>(0, 0, 1)), h3(i + vec3<i32>(1, 0, 1)), u.x), mix(h3(i + vec3<i32>(0, 1, 1)), h3(i + vec3<i32>(1, 1, 1)), u.x), u.y);
  return mix(a, b, u.z) / RUM_STD;
}
fn frattale(p: vec3<f32>, beta: f32, fp: f32) -> f32 {
  let g = pow(2.0, (2.0 - beta) / 2.0); var s = 0.0; var a = P.mA * g; var l = P.lato / P.n;
  for (var o = 0; o < 10; o++) { if (l < 2.0 * fp) { break; } s += a * smoothstep(2.0 * fp, 4.0 * fp, l) * rum(p / l + vec3<f32>(f32(o) * 17.3)); a *= g; l *= 0.5; }
  return s;
}
struct Vr { f1: f32, f2: f32, id: vec3<i32>, r: vec3<f32> };
fn voronoi(q: vec3<f32>) -> Vr {
  let i = vec3<i32>(floor(q)); var o: Vr; o.f1 = 9.0; o.f2 = 9.0;
  for (var a = -1; a <= 1; a++) { for (var b = -1; b <= 1; b++) { for (var c = -1; c <= 1; c++) {
    let j = i + vec3<i32>(a, b, c); let sd = vec3<f32>(j) + 0.5 + 0.45 * vec3<f32>(h3(j), h3(j + vec3<i32>(7, 0, 0)), h3(j + vec3<i32>(0, 7, 0)));
    let dd = length(q - sd); if (dd < o.f1) { o.f2 = o.f1; o.f1 = dd; o.id = j; o.r = q - sd; } else if (dd < o.f2) { o.f2 = dd; } } } }
  return o;
}
// ritorna (spostamento m, luce nelle fessure 0–1, tinta del blocco)
fn dettaglio(p: vec3<f32>, fp: f32) -> vec3<f32> {
  let gdv = campo(p.x, p.y); if (P.mA <= 0.0 || gdv.x > 0.0) { return vec3<f32>(0.0, 1.0, 1.0); }
  let pend = pendenzaVersante(p.x, p.y);
  var tb = 0.0; if (gdv.x < -0.5) { tb = floor((-gdv.x - 1.0) / 100.0); }
  if (gdv.y > 0.5 && pend <= P.sc) {                                       // detrito: clasti
    let r = max(0.3, 0.25 * max(tb, 2.0)); if (r < fp) { return vec3<f32>(frattale(p, P.bR, fp), 1.0, 1.0); }
    let v = voronoi(p / r); let lu = smoothstep(0.0, 0.15, 0.5 * (v.f2 - v.f1));
    return vec3<f32>(r * 0.6 * sqrt(max(0.0, 1.0 - v.f1 * v.f1)) - 0.2 * r, mix(1.0, 0.45 + 0.55 * lu, min(1.0, r / (4.0 * fp))), 0.85 + 0.3 * 0.5 * (h3(v.id) + 1.0));
  }
  if (fraRoccia(p) < 0.5) { return vec3<f32>(frattale(p, P.bS, fp), 1.0, 1.0); }  // suolo
  if (P.foto > 0.5) { // roccia: blocchi dei giunti a 6, 2,4 e 1 m, ognuno una faccia piana inclinata a sé; fessure in ombra
    // blocchi grandi (18 e 7 m): ognuno un piano a sé, sporgente o rientrante fino a ±3 m e inclinato: fra blocchi vicini
    // restano gradini, spigoli e tettini in ombra, cioè le facce piane a spigoli vivi delle pareti vere (prima: solo normali)
    let bc = banco(p); var D = 0.4 * bc.y * frattale(p, P.bR, fp) - bc.z; var luce = 1.0;
    for (var o = 0; o < 2; o++) { let sb = bc.x * select(7.0, 18.0, o == 0); if (sb < 2.0 * fp) { break; }
      let w = smoothstep(2.0 * fp, 4.0 * fp, sb); let bl = bloccoGiunti(p + vec3<f32>(f32(o) * 83.0), sb);
      let dir = normalize(vec3<f32>(h3(bl.id + vec3<i32>(2, 7, 1)), h3(bl.id + vec3<i32>(8, 1, 3)), 0.4 * h3(bl.id + vec3<i32>(6, 6, 2))) + vec3<f32>(0.001));
      D += w * bc.y * (0.17 * sb * h3(bl.id + vec3<i32>(1, 1, 1)) + 0.12 * dot(bl.r, dir));
      luce = min(luce, 1.0 - 0.5 * w * (1.0 - smoothstep(0.0, 0.04 * sb, bl.dc))); }
    var s = 6.0 * bc.x;
    for (var o = 0; o < 3; o++) { if (s < 2.0 * fp) { break; }
      let w = smoothstep(2.0 * fp, 4.0 * fp, s); let bl = bloccoGiunti(p + vec3<f32>(f32(o) * 31.0), s);
      let dir = normalize(vec3<f32>(h3(bl.id + vec3<i32>(3, 1, 4)), h3(bl.id + vec3<i32>(1, 5, 9)), 0.5 * h3(bl.id + vec3<i32>(2, 6, 5))) + vec3<f32>(0.001));
      let crk = 1.0 - smoothstep(0.0, 0.05 * s, bl.dc);
      D += w * bc.y * (0.06 * s * h3(bl.id) + 0.06 * dot(bl.r, dir) - 0.08 * s * crk);
      luce = min(luce, 1.0 - 0.6 * crk * w); s *= 0.4; }
    return vec3<f32>(D, luce, 1.0);
  }
  var D = frattale(p, P.bR, fp); var luce = 1.0; var tinta = 1.0; var s = select(P.sOmog, tb, tb > 0.0); var q = p;
  for (var o = 0; o < 5; o++) {
    if (s < 2.0 * fp) { break; }
    let w = smoothstep(2.0 * fp, 4.0 * fp, s); let v = voronoi(q / s);
    let dir = normalize(vec3<f32>(h3(v.id + vec3<i32>(3, 1, 4)), h3(v.id + vec3<i32>(1, 5, 9)), h3(v.id + vec3<i32>(2, 6, 5))) + vec3<f32>(0.001));
    let crk = 1.0 - smoothstep(0.0, 0.04, 0.5 * (v.f2 - v.f1));
    D += w * s * (0.10 * h3(v.id) + 0.12 * dot(v.r, dir) - 0.15 * crk);
    luce = min(luce, 1.0 - 0.75 * crk * w);
    if (o == 0) { tinta = 0.85 + 0.15 * (h3(v.id + vec3<i32>(9, 9, 9)) + 1.0); }
    // frammentazione frattale: si spezza solo la frazione 2^(−0,5) dei blocchi a ogni ottava
    if (0.5 * (h3(v.id + vec3<i32>(5, 5, 5)) + 1.0) > 0.7071) { break; }
    s *= 0.5; q = q + vec3<f32>(37.1, 11.7, 23.3) * s;
  }
  return vec3<f32>(D, luce, tinta);
}
// ROCCIA COME CAMPO DI DISTANZA DI PRIMITIVE (dossier 24; Quilez, "fBm detail in SDFs"; Paris, Galin et al. 2020, rocce a
// blocchi di frattura). Non più una superficie spostata: la roccia è l'unione di scatole, una per cella dei giunti (strato ×
// due famiglie verticali), ognuna tagliata dalla superficie del massiccio gonfiata di a (sporgenza del blocco, 0–3 m) e
// staccata dalle vicine da una fessura vuota di larghezza g; sotto, il nucleo (la superficie rientrata di 0,5 m). Due
// livelli: blocchi da 18 m e da 6 m (×carattere del banco). Ne vengono facce verticali, spigoli, fessure profonde, gradini e
// tettini con strapiombo, che una mappa di quote non può avere. Tre livelli: 45 m (pilastri, sporgenza fino a 10 m), 18, 6 m. Un blocco su sei manca (crollato): lì affiora il nucleo.
fn sdBox(q: vec3<f32>, b: vec3<f32>, r: f32) -> f32 { let d = abs(q) - b + vec3<f32>(r); return length(max(d, vec3<f32>(0.0))) + min(max(d.x, max(d.y, d.z)), 0.0) - r; }
// Rugosità misurata sulle pareti LiDAR 2,5 m di Sassolungo, Odle e Sella (strumenti/rugosita_pareti.py, [misurato]):
// RMS orizzontale del rilievo ≈ 0,17·L (L = 10 m: 1,3–1,7 m; 5 m: 0,5–0,9 m; 40 m: 7,2–7,8 m). La forma sopra 10 m la dà
// già il rilievo amplificato (2,2 m a 10 m, 8,5 a 40); lo shader aggiunge solo le scale 10, 4 e 1,6 m, con ampiezza scelta
// perché l'RMS di ogni livello sia ~0,16·L (A·u², u uniforme → RMS 0,45·A). Per sottrazione: in ogni cella dei giunti la
// faccia è un piano inclinato fino a ±14° che rientra nella roccia di A·u² (u² : quasi tutte poco, poche molto); una cella
// su dieci rientra del doppio (blocco caduto: sopra resta il tetto). Spigoli vivi, nessun arrotondamento: sono fratture.
// Fratture non a mattoni: (1) strati di spessore molto variabile (confini su griglia sfasata ±45 %: spessori 0,1–1,9 volte la
// media); (2) giunti verticali persistenti: la loro posizione cambia solo ogni 3–6 strati, quindi attraversano più strati
// di fila come nelle pareti vere; (3) il rientro di una cella è un campo liscio (scala 4 celle) letto al suo centro più una
// parte propria; i giunti chiusi (metà) non fanno gradino. Ne restano grandi superfici continue rotte da pochi gradini.
fn confine(k: i32, T: f32, seme: i32) -> f32 { return (f32(k) + 0.45 * h2(vec2<i32>(k, seme))) * T; }
fn livelloFratture(p: vec3<f32>, s: f32, A: f32, k: i32) -> f32 {
  let T = 0.5 * s;                                                               // spessore medio dello strato
  // strati: leggera immersione (fino a ~4°) e ondulazione su 6 s
  let zs = p.z + 0.07 * dot(p.xy, vec2<f32>(cos(P.dirG + 1.0), sin(P.dirG + 1.0))) + 0.15 * T * rum(vec3<f32>(p.xy / (6.0 * s), 12.0 + f32(k)));
  var b = i32(floor(zs / T)); if (zs < confine(b, T, 40 + k)) { b -= 1; } else if (zs >= confine(b + 1, T, 40 + k)) { b += 1; }
  let g = i32(floor(f32(b) / (3.0 + 3.0 * (0.5 + 0.5 * h2(vec2<i32>(b / 6, 50 + k))))));   // gruppo di strati con gli stessi giunti
  // giunti: direzione ±10° per gruppo di strati, pendenza 75–90° (normale con componente verticale fino a 0,27); terza
  // famiglia di taglio obliqua, immersa ~60°, a passo 2,5 s: spezza la griglia ortogonale
  let a = P.dirG + 0.17 * h2(vec2<i32>(g, 51 + k)); let n1 = vec2<f32>(cos(a), sin(a)); let n2 = vec2<f32>(-n1.y, n1.x);
  let N1 = normalize(vec3<f32>(n1, 0.27 * h2(vec2<i32>(g, 52 + k)))); let N2 = normalize(vec3<f32>(n2, 0.27 * h2(vec2<i32>(g, 53 + k))));
  let a3 = a + 0.6 + 0.3 * h2(vec2<i32>(g, 54 + k)); let N3 = vec3<f32>(0.87 * cos(a3), 0.87 * sin(a3), 0.5);
  let u = dot(p, N1) / s; let v = dot(p, N2) / (1.7 * s); let w3 = dot(p, N3) / (2.5 * s);
  var i3 = i32(floor(w3)); if (w3 < f32(i3) + 0.45 * h2(vec2<i32>(i3, 80 + g))) { i3 -= 1; }
  var i1 = i32(floor(u)); if (u < f32(i1) + 0.45 * h2(vec2<i32>(i1, 60 + g))) { i1 -= 1; }
  var i2 = i32(floor(v)); if (v < f32(i2) + 0.45 * h2(vec2<i32>(i2, 70 + g))) { i2 -= 1; }
  let id = vec3<i32>(b + 7919 * i3, i1, i2);
  // posizione nella cella in coordinate locali (m) e centro della cella ricavato da lì (il vecchio centro orizzontale,
  // con giunti inclinati, a 3000 m di quota cadeva a centinaia di metri: facce impazzite)
  let lr = vec3<f32>((u - f32(i1) - 0.5) * s, (v - f32(i2) - 0.5) * 1.7 * s, (zs / T - f32(b) - 0.5) * T);
  let cen = p - lr.x * N1 - lr.y * N2 - vec3<f32>(0.0, 0.0, lr.z);
  let liscio = 0.5 + 0.5 * rum(cen / (4.0 * s) + vec3<f32>(f32(k) * 7.0));       // rientro coerente fra celle vicine
  let aperta = h3(id + vec3<i32>(3, 3, k)) > 0.0;
  let u0 = 0.5 + 0.5 * h3(id + vec3<i32>(1, 1, k));
  var dr = A * liscio * liscio; if (aperta) { dr = A * (0.6 * liscio * liscio + 0.4 * u0 * u0); }
  if (h3(id + vec3<i32>(9, k, 2)) > 0.85) { dr += A * (0.8 + 0.6 * u0); }        // blocco caduto: sopra resta il tetto
  // faccia leggermente inclinata, solo verso l'interno (prima poteva sporgere fino a 2 m: pezzi in volo sulle creste)
  let dir = normalize(vec3<f32>(h3(id + vec3<i32>(2, 7, k)), h3(id + vec3<i32>(8, k, 3)), h3(id + vec3<i32>(k, 6, 2))) + vec3<f32>(0.001));
  let rr = clamp(lr, -vec3<f32>(s, 1.7 * s, T), vec3<f32>(s, 1.7 * s, T)); let rmax = length(vec3<f32>(s, 1.7 * s, T));
  return dr + select(0.0, 0.12 * (dot(rr, dir) + rmax), aperta);
}
// PLACCHE (dossier 24). La parete dolomitica è fatta di placche: superfici continue di decine di metri, rotte da poche
// fratture lunghe. Il rilievo sotto i 10 m sta in pochi elementi, non in ogni cella:
//  · placca: ondulazione continua (rumore a 25 e 8 m);
//  · fratture rade: due famiglie verticali (passo medio 28 e 45 m, irregolare ±45 %) e i giunti di strato principali
//    (passo 14 m); attraversandole la placca fa un piccolo gradino (passeggiata casuale di ±0,8 m: le placche vicine sono
//    quasi complanari) e lungo la traccia c'è la fessura (V larga 0,3–1,2 m, profonda 0,4–2 m, aperta a tratti);
//  · fessure minori: passo 7 m, solo intaglio, persistenza 40 %;
//  · nicchie di crollo: una cella su quindici fra le fratture rientra di 1–3,5 m (sopra resta il tetto).
// Ampiezze scelte per l'RMS misurato ≈ 0,17·L sotto 10 m [misurato su LiDAR]; spaziature [a memoria, DEBOLI].
// ETÀ DELLA SUPERFICIE (dossier 24): 0 = frattura fresca (crollo recente: spigoli vivi, colore ocra-arancio degli ossidi
// non ancora patinati), 1 = superficie vecchia (spigoli arrotondati e sbreccati dall'alterazione, patina grigia). I crolli
// recenti sono a chiazze (70 e 20 m), ~30 % della parete [a memoria, DEBOLE].
fn eta(p: vec3<f32>) -> f32 { return smoothstep(-0.35, 0.45, rum(p / 70.0 + vec3<f32>(91.0)) + 0.4 * rum(p / 20.0 + vec3<f32>(92.0))); }
fn famiglia(x: f32, passo: f32, seme: i32, et: f32) -> vec3<f32> {        // (indice del piano più vicino, distanza, distanza con segno)
  var i = i32(floor(x / passo)); let c0 = (f32(i) + 0.45 * h2(vec2<i32>(i, seme))) * passo; if (x < c0) { i -= 1; }
  let a = (f32(i) + 0.45 * h2(vec2<i32>(i, seme))) * passo; let b = (f32(i + 1) + 0.45 * h2(vec2<i32>(i + 1, seme))) * passo;
  if (x - a < b - x) { return vec3<f32>(f32(i), x - a, x - a); }
  return vec3<f32>(f32(i + 1), b - x, x - b);
}
// FRATTURE DI LUNGHEZZA FINITA (dossier 24): ogni piano è aperto solo a segmenti lunghi lseg (5–50 m, sfasati), aperti
// con probabilità pa; ai capi la frattura si assottiglia a punta (20 % del segmento). Ritorna l'apertura 0–1 nel punto.
fn apertura(id: i32, lungo: f32, lseg: f32, pa: f32, seme: i32) -> f32 {
  let l = lseg * (0.3 + 1.4 * (0.5 + 0.5 * h2(vec2<i32>(id, seme + 3))));
  let tt = lungo / l + h2(vec2<i32>(id, seme + 4)); let sg = i32(floor(tt)); let fr = fract(tt);
  if (0.5 + 0.5 * h3(vec3<i32>(id, sg, seme + 5)) > pa) { return 0.0; }
  return smoothstep(0.0, 0.2, fr) * smoothstep(1.0, 0.8, fr);
}
// gradino locale: le due labbra della frattura sono spostate di ±j/2 solo entro ~6 m, e lo spostamento segue l'apertura
// (zero ai capi): le placche restano complanari lontano dalle fratture, niente gradini che corrono per tutta la parete
fn gradino(sd: f32, id: i32, op: f32, w: f32, seme: i32) -> f32 {
  let j = 0.7 * h2(vec2<i32>(id, seme + 500)); return 0.5 * j * op * clamp(sd / max(w, 0.05), -1.0, 1.0) * exp(-abs(sd) / 6.0);
}
fn fessura(dist: f32, id: i32, seme: i32, op: f32) -> f32 {
  if (op <= 0.0) { return 0.0; }
  let w = 0.3 + 0.9 * (0.5 + 0.5 * h2(vec2<i32>(id, seme + 1))); let dp = 0.4 + 1.6 * (0.5 + 0.5 * h2(vec2<i32>(id, seme + 2)));
  return op * dp * pow(max(0.0, 1.0 - dist / (w * (0.4 + 0.6 * op))), 0.8);   // V viva   // profilo arrotondato al fondo, labbri smussati
}
fn sdRoccia(p: vec3<f32>, d0: f32, fp: f32) -> f32 {
  let bc = banco(p);
  let a = P.dirG; let n1 = vec2<f32>(cos(a), sin(a)); let n2 = vec2<f32>(-n1.y, n1.x);
  // tracce delle fratture irregolari: deformazione 3D a quattro ottave (40, 12, 4, 1,3 m; ampiezza ~8 % della scala), così
  // ondeggiano, si spezzano e cambiano lungo la verticale invece di essere piani dritti
  let wq = vec3<f32>(3.0 * rum(p / 40.0 + vec3<f32>(21.0)) + 1.0 * rum(p / 12.0 + vec3<f32>(31.0)), 3.0 * rum(p / 40.0 + vec3<f32>(22.0)) + 1.0 * rum(p / 12.0 + vec3<f32>(32.0)), 1.5 * rum(p / 40.0 + vec3<f32>(23.0)) + 0.6 * rum(p / 12.0 + vec3<f32>(33.0)))
         + (0.35 * rum(p / 4.0 + vec3<f32>(41.0)) + 0.12 * rum(p / 1.3 + vec3<f32>(51.0))) * vec3<f32>(1.0, 1.0, 0.6) * smoothstep(fp, 3.0 * fp, 1.3);
  // direzioni che cambiano fino a ±15° da un gruppo di strati (~40 m) all'altro, indipendenti per le due famiglie (non più
  // ortogonali), e tracce che curvano su 120 m (8 m di freccia)
  let gq = i32(floor((p.z + 20.0 * rum(vec3<f32>(p.xy / 300.0, 71.0))) / 40.0));
  let a1 = a + 0.26 * h2(vec2<i32>(gq, 72)); let a2 = a + 1.57 + 0.26 * h2(vec2<i32>(gq, 73));
  let curva = 8.0 * vec2<f32>(rum(p / 120.0 + vec3<f32>(74.0)), rum(p / 120.0 + vec3<f32>(75.0)));
  let x1 = dot(p.xy, vec2<f32>(cos(a1), sin(a1))) + wq.x + curva.x; let x2 = dot(p.xy, vec2<f32>(cos(a2), sin(a2))) + wq.y + curva.y;
  let zs = p.z + 0.06 * dot(p.xy, vec2<f32>(cos(a + 1.0), sin(a + 1.0))) + wq.z;
  let et = eta(p);
  // giunti di strato principali a spessore variabile (5–25 m): la quota si deforma con un rumore lento della quota stessa
  let zsw = zs + 9.0 * rum(vec3<f32>(p.xy / 500.0, zs / 45.0 + 17.0));
  let f1 = famiglia(x1, 28.0 * bc.x, 101, et); let f2 = famiglia(x2, 45.0 * bc.x, 202, et); let fb = famiglia(zsw, 14.0 * bc.x, 303, et);
  // aperture lungo la traccia: le verticali a segmenti lungo la quota (lseg 30 m) e lungo la direzione; i giunti di strato a
  // segmenti orizzontali (lseg 25 m, solo 30 %)
  let op1 = apertura(i32(f1.x), zs + 0.3 * x2, 30.0, 0.55, 101); let op2 = apertura(i32(f2.x), zs + 0.3 * x1, 30.0, 0.45, 202);
  let opb = apertura(i32(fb.x), x1 + 0.5 * x2, 18.0, 0.15, 303);   // giunti di strato: pochi e corti (righe orizzontali)
  let wg = 0.04 + 0.5 * et;   // gradini stretti: la dolomia si rompe a spigolo vivo
  var d = d0 + bc.z + gradino(f1.z, i32(f1.x), op1, wg, 101) + gradino(f2.z, i32(f2.x), op2, wg, 202) + 0.25 * gradino(fb.z, i32(fb.x), opb, wg, 303);
  // placca: ondulazione continua
  d += 0.9 * bc.y * rum(vec3<f32>(p.x / 25.0, p.y / 25.0, zs / 25.0)) * smoothstep(2.0 * fp, 6.0 * fp, 25.0)
     + 0.35 * bc.y * rum(vec3<f32>(p / 8.0) + vec3<f32>(5.0)) * smoothstep(2.0 * fp, 6.0 * fp, 8.0);
  // fessure lungo le fratture (sotto 2 pixel l'intaglio si sfuma nella media)
  let vf = smoothstep(0.5 * fp, 2.0 * fp, 1.0);
  d += vf * max(fessura(f1.y, i32(f1.x), 101, op1), max(fessura(f2.y, i32(f2.x), 202, op2), 0.35 * fessura(fb.y, i32(fb.x), 303, opb)));
  // fessure minori (passo 7 m, solo intaglio, persistenza 40 %)
  // rete di fratture minori (dossier 24), eterogenea: una DENSITÀ di fratturazione decide dove compaiono le quattro scale
  // (25, 9, 3,5, 1,4 m): zone massicce (densità bassa: solo placche) e zone fratturate (tutte le scale), più fitte entro ~6 m
  // dalle fratture grandi aperte (zona di danneggiamento). Celle Voronoi 3D con allungamento (1–2,2) e orientamento che
  // cambiano da zona a zona (150 m); ogni cella ha faccia propria e la fessura sui lati, aperta al 60 %. Il livello da 25 m
  // spezza le pieghe verticali lisce della forma di base (effetto tenda). Pesi e soglie [a memoria, DEBOLI].
  let dann = max(op1 * exp(-f1.y / 6.0), op2 * exp(-f2.y / 6.0));
  let dens = clamp(smoothstep(-0.5, 0.7, rum(p / 90.0 + vec3<f32>(81.0)) + 0.5 * rum(p / 30.0 + vec3<f32>(82.0))) + 0.6 * dann, 0.0, 1.0);
  // allungamento e orientamento costanti per zona (celle irregolari di ~150 m): variati con continuità comprimevano la rete
  // in rigature ondulate
  let zona = voronoi(p / vec3<f32>(150.0, 150.0, 110.0) + vec3<f32>(85.0)).id;
  let allung = 1.0 + 1.2 * (0.5 + 0.5 * h3(zona + vec3<i32>(1, 2, 3))); let rot = 0.5 * h3(zona + vec3<i32>(4, 5, 6));
  let tau = 0.6 * h3(zona + vec3<i32>(7, 8, 9)); let ct = cos(tau); let st2 = sin(tau);   // asse di allungamento inclinato ±35° per zona
  let cr = cos(rot); let sr = sin(rot); let xr = cr * x1 - sr * x2; let yr = sr * x1 + cr * x2;
  var sv = 25.0; var Av = 2.6;
  for (var o = 0; o < 4; o++) {
    let wv = smoothstep(1.5 * fp, 4.0 * fp, sv); if (wv <= 0.0) { break; }
    let soglia = select(select(select(0.6, 0.35, o == 2), 0.15, o == 1), 0.35, o == 0);
    let wd = smoothstep(soglia, soglia + 0.35, dens); if (wd <= 0.0) { sv *= 0.37; Av *= 0.37; continue; }
    let q = vec3<f32>((ct * xr - st2 * zs) / sv, yr / (1.2 * sv), (st2 * xr + ct * zs) / (allung * sv)) + vec3<f32>(f32(o) * 17.0);
    let v = voronoi(q); let u = 0.5 + 0.5 * h3(v.id + vec3<i32>(3, o, 1));
    let dir = normalize(vec3<f32>(h3(v.id + vec3<i32>(5, 1, o)), h3(v.id + vec3<i32>(o, 2, 6)), h3(v.id + vec3<i32>(7, o, 3))) + vec3<f32>(0.001));
    let lato = 0.5 * (v.f2 - v.f1) * sv;
    let apc = h3(v.id + vec3<i32>(8, 8, o)) > -0.2;
    let wc = (0.06 + 0.18 * et) * sv / 9.0;
    d += wv * wd * (Av * u * u + 0.25 * Av * (dot(v.r, dir) + 1.0) + select(0.0, (0.5 + 0.5 * u) * Av * 0.6 * pow(max(0.0, 1.0 - lato / wc), 0.8), apc));
    sv *= 0.37; Av *= 0.37; }
  // nicchie di crollo: celle fra fratture che rientrano (sopra resta il tetto)
  let cid = vec3<i32>(i32(f1.x), i32(f2.x), i32(fb.x));
  if (h3(cid + vec3<i32>(7, 7, 7)) > 0.87) { d += 1.0 + 2.5 * (0.5 + 0.5 * h3(cid + vec3<i32>(8, 8, 8))); }
  // bordi sbreccati: entro 1,5 m da una frattura aperta la roccia è scheggiata (rumore a 0,7 m, solo verso l'interno)
  let vic = 1.0 - smoothstep(0.0, 1.5, min(select(9.0, f1.y, op1 > 0.3), min(select(9.0, f2.y, op2 > 0.3), select(9.0, fb.y, opb > 0.3))));
  d += et * vic * 0.35 * (0.5 + 0.5 * rum(p / 0.7 + vec3<f32>(61.0))) * smoothstep(fp, 3.0 * fp, 0.7);   // solo sulla roccia vecchia
  // sfaccettatura fine (0,6 m): piani di frattura piccoli ovunque, per gli spigoli vivi sotto il metro
  { let wv = smoothstep(1.5 * fp, 4.0 * fp, 0.6); if (wv > 0.0) { let v = voronoi(p / 0.6 + vec3<f32>(97.0));
      let dir = normalize(vec3<f32>(h3(v.id + vec3<i32>(1, 9, 9)), h3(v.id + vec3<i32>(9, 1, 9)), h3(v.id + vec3<i32>(9, 9, 1))) + vec3<f32>(0.001));
      d += wv * 0.6 * (0.12 * (0.5 + 0.5 * h3(v.id)) + 0.1 * (dot(v.r, dir) + 1.0)); } }
  return d - 0.05 * frattale(p, P.bR, fp);
}
fn rocciaFoto(p: vec3<f32>) -> bool { if (P.foto < 0.5) { return false; } let g = campo(p.x, p.y); return g.x <= 0.0 && g.y <= 0.5 && fraRoccia(p) >= 0.5; }
// distanza con segno (approssimata) dalla superficie spostata; lontano dalla superficie la sola quota
fn sdist(p: vec3<f32>, fp: f32) -> f32 {
  let h = max(alt(p), 0.0); let dz = p.z - h;
  if (P.mA <= 0.0 || h <= 0.0) { return dz; }
  if (P.foto < 0.5 && dz > P.dMax) { return dz; }
  if (P.foto > 0.5 && dz > 900.0) { return dz; }
  let e = P.lato / P.n; let gx = (quota(p.x + e, p.y) - quota(p.x - e, p.y)) / (2.0 * e); let gy = (quota(p.x, p.y + e) - quota(p.x, p.y - e)) / (2.0 * e);
  var d0 = dz / sqrt(1.0 + gx * gx + gy * gy);
  if (P.foto > 0.5) {
    if (dz > P.dMax) { d0 = dz; }   // sopra il ciglio di una parete quota/pendenza dà distanze minuscole a centinaia di metri dalla roccia (blocchi in volo)
    // distanza orizzontale dalla parete (dossier 24): accanto a una parete verticale la quota sopra il terreno sottostante è
    // di centinaia di metri anche a 5 m dalla roccia; si cerca verso monte (gradiente su 2 celle) il punto in cui la
    // superficie supera la quota del punto, a passi di dMax/6, e si interpola. Senza, i blocchi non potevano sporgere
    let gx2 = quota(p.x + 2.0 * e, p.y) - quota(p.x - 2.0 * e, p.y); let gy2 = quota(p.x, p.y + 2.0 * e) - quota(p.x, p.y - 2.0 * e);
    let gl2 = length(vec2<f32>(gx2, gy2));
    if (gl2 > 1e-3 && dz > 0.0) { let u = vec2<f32>(gx2, gy2) / gl2; var rp = 0.0; var zp = dz;
      for (var k = 1; k <= 6; k++) { let r = f32(k) * P.dMax / 6.0; let z = p.z - quota(p.x + u.x * r, p.y + u.y * r);
        if (z <= 0.0) { d0 = min(d0, rp + (r - rp) * zp / max(zp - z, 1e-3)); break; } rp = r; zp = z; } }
    if (d0 > P.dMax) { return d0; }
    // roccia se lo è la cella sotto o quella 12 m verso monte (davanti a una parete la cella sotto è già il pendio)
    let gl = max(gl2, 1e-4);
    if (rocciaFoto(p) || rocciaFoto(p + vec3<f32>(gx2, gy2, 0.0) / gl * 12.0)) { return 0.5 * sdRoccia(p, d0, fp); } // 0,5: le scatole nei giunti deformati non sono distanze esatte
    return d0 - dettaglio(p, fp).x;
  }
  return d0 - dettaglio(p, fp).x;
}
fn raggio(d: vec3<f32>) -> vec3<f32> {
  var col = vec3<f32>(0.0);
  // marcia del raggio verso terreno o mare (quota 0)
  var t = 0.0; var colpo = 0; var p = P.occhio; var t0 = 0.0;
  let kp = 2.0 * tan(P.fov * 0.5) / P.H; // impronta del pixel per metro di distanza
  for (var k = 0; k < 3000; k++) {
    p = P.occhio + d * t; let fp = t * kp; let sd = sdist(p, fp);
    if (sd < 0.3 * fp + 0.01) { colpo = 1; break; }
    if (t > 60000.0) { break; }
    t0 = t; if (sd > P.dMax) { var st = max(sd * 0.3, P.lato / P.n * 0.25); if (P.foto > 0.5 && sd < 800.0) { st = min(st, max(2.0 * P.lato / P.n, 0.02 * t)); } t += st; } else { t += max(sd * 0.5, 0.3 * fp + 0.01); } // con FOTO il passo in quota è limitato: accanto a pareti verticali la quota sopra il terreno non è una distanza e scavalca le creste sottili
  }
  // sulle pareti ripide il passo in quota scavalca il punto d'impatto e il raggio finisce dentro la roccia (ombre nere a
  // strisce): bisezione fra l'ultimo punto sopra e il primo sotto
  if (colpo == 1) { var a = t0; var b = t; for (var q = 0; q < 16; q++) { let m = 0.5 * (a + b); let pm = P.occhio + d * m; if (sdist(pm, m * kp) < 0.3 * m * kp + 0.01) { b = m; } else { a = m; } } t = b; p = P.occhio + d * t; }
  if (colpo == 0) {
    if (d.z > 0.0) { col = diffusa(P.occhio.z, d, -1.0); let s = dot(d, P.sole); if (s > 0.99996) { col += sole_su_terreno(P.occhio.z) * 50.0; }
      // cirri (dossier 24): velo di cristalli a ~8,5 km, fibre stirate 10:1 lungo il vento, sottili (τ ≲ 0,3), bianchi in
      // controluce [a memoria, DEBOLE]. Solo con FOTO=2: la prova (dossier 24) dà righe dure, non fibre: da rifare
      if (P.foto > 1.5 && P.nuvole > 0.0) { let tc = (8500.0 - P.occhio.z) / max(d.z, 0.02); let qc = P.occhio.xy + d.xy * tc;
        let wv = vec2<f32>(0.8, 0.6); let u = dot(qc, wv); let v = dot(qc, vec2<f32>(-wv.y, wv.x));
        let fib = rum(vec3<f32>(u / 4000.0, v / 180.0, 1.0)) + 0.5 * rum(vec3<f32>(u / 1500.0, v / 60.0, 2.0)) + 0.25 * rum(vec3<f32>(u / 500.0, v / 20.0, 3.0));
        let banco = smoothstep(1.0, 1.6, rum(vec3<f32>(qc / 25000.0, 4.0)) + 0.5 * rum(vec3<f32>(qc / 8000.0, 5.0)));  // a banchi, non ovunque
        let cop = smoothstep(0.5, 1.4, fib) * banco * smoothstep(0.02, 0.12, d.z);
        let mu = dot(d, P.sole); let fase = 0.6 + 2.0 * pow(max(mu, 0.0), 8.0);
        col = col + (col * 0.6 + sole_su_terreno(8500.0) * 0.012 * fase) * 0.5 * cop; }
      let nv = nuvoleLungo(P.occhio, d, 1e9); col = col * nv.w + nv.xyz; }
    else { // oltre il bordo: mare aperto
      let tt = -P.occhio.z / d.z; p = P.occhio + d * tt; colpo = 2; t = tt; }
  }
  if (colpo > 0) {
    let zt = alt(p); let Ls = sole_su_terreno(max(p.z, 0.0)); let cielo = diffusa(max(p.z, 0.0), vec3<f32>(0.0, 0.0, 1.0), -1.0) * PI;
    if (zt > 0.0 && colpo == 1) {
      var nn = normale(p.x, p.y); let pend = pendenzaVersante(p.x, p.y);
      var alb = vec3<f32>(0.128, 0.097, 0.063);                               // suolo (USGS)
      let fr = fraRoccia(p); let fpx = t * kp; alb = mix(alb, coloreDolomia(p, P.roccia, fpx), fr); // roccia nuda oltre Sc, a fascia (vedi fraRoccia)
      if (P.foto > 0.5 && fr > 0.3) {
        // scanalature solo dove l'acqua scorre (~35 % della parete, chiazze di 300 m), non su tutta: la tenda a righe era finta
        let msc = smoothstep(0.2, 0.8, rum(vec3<f32>(p.xy / 300.0, p.z / 600.0) + 2.2));
        let gs = scanalature(p, fpx) * msc; let gh3 = vec3<f32>(gs, 0.0); nn = normalize(nn - fr * (gh3 - dot(gh3, nn) * nn));
        // faccette di frattura: ogni blocco di giunti da 25 e 9 m è un piano inclinato a sé (la parete dolomitica è a spigoli, non liscia)
        for (var o = 0; o < 2; o++) { let sb = select(9.0, 25.0, o == 0); let w = vis(sb, fpx); if (w <= 0.0) { continue; }
          let bl = bloccoGiunti(p + vec3<f32>(f32(o) * 57.0), sb);
          let dv = vec3<f32>(h3(bl.id + vec3<i32>(5, 2, 8)), h3(bl.id + vec3<i32>(7, 3, 1)), 0.6 * h3(bl.id + vec3<i32>(4, 9, 6)));
          nn = normalize(nn + w * fr * 0.35 * (dv - dot(dv, nn) * nn)); } }
      let gh = ghiaione(p); if (gh > 0.0) { let cl = rum(p / 6.0) * vis(6.0, fpx); alb = mix(alb, P.roccia * (1.05 + 0.08 * cl) * vec3<f32>(0.98, 1.0, 1.04), gh * (1.0 - fr)); }
      let gdv = campo(p.x, p.y);
      if (gdv.y > 0.0 && gdv.x <= 0.0) { alb = P.roccia * mix(0.85, 0.62, smoothstep(0.0, 3.0, gdv.y)) * (1.0 + 0.10 * rum(p / 12.0) * vis(12.0, fpx) + 0.08 * rum(p / 3.0) * vis(3.0, fpx)); } // ghiaione: la stessa roccia in blocchi; più scura per le ombre fra i clasti (0,75, DEBOLE)
      // formazioni (dossier 18): roccia e ghiaione col colore dell'unità alla quota del punto; il suolo arido eredita il colore
      // della roccia madre (frazione P.suolo, DEBOLE)
      if (P.npila > 0.0) { var cp = colorePila(p.x, p.y, p.z); { let n3 = i32(P.n); let d3 = P.lato / P.n; let rv = rocce[clamp(i32(p.y / d3), 0, n3 - 1) * n3 + clamp(i32(p.x / d3), 0, n3 - 1)]; if (rv.w > 0.5) { cp = rv.xyz; } } alb = mix(cp * P.suolo, cp, select(fr, 1.0, gdv.y > 0.0));
        if (P.r2 > 0.0) { let n2 = i32(P.n); let d2 = P.lato / P.n; let sv = suoli[clamp(i32(p.y / d2), 0, n2 - 1) * n2 + clamp(i32(p.x / d2), 0, n2 - 1)]; if (gdv.y <= 0.5) { alb = mix(cp, sv.xyz, sv.w); } } }
      // banchi (gradini.js, §14.4): gd.x < 0 codifica −(1 + φ + 100·tb). Alla quota vera del punto la tinta del banco
      // ± 10 % (resa, parametro DEBOLE; la riga scura del giunto, provata, faceva carta millimetrata: tolta)
      if (gdv.x < -0.5 && pend > P.sc && gdv.y <= 0.5) { let c = -gdv.x - 1.0; let tb = floor(c / 100.0); let q = (p.z + c - tb * 100.0) / tb; let hb = fract(sin(floor(q) * 12.9898) * 43758.5453); alb = alb * (0.9 + 0.2 * hb); }
      if (gdv.x > 0.0) {                                                      // ghiaccio
        if (zt > P.ela) { alb = vec3<f32>(0.822, 0.832, 0.833); }            // neve che fonde (USGS mSnw01a), sopra l'ELA
        else {
          let pulito = vec3<f32>(0.425); let sporco = vec3<f32>(0.125) * P.roccia / max(P.roccia.g, 1e-3); // Paterson: 0,34–0,51; 0,10–0,15
          alb = mix(pulito, sporco, clamp(gdv.y / P.hstella, 0.0, 1.0));
        }
      }
      if (gdv.x <= 0.0 && gdv.y <= 0.5) { alb = vegetazione(p, alb, max(fr, 0.85 * ghiaione(p))); }
      if (zt < P.hs && pend < P.sc) { alb = vec3<f32>(0.271, 0.244, 0.181); } // battigia (sabbia secca, USGS)
      if (zt < 0.5 * P.hs && pend < P.sc) { alb = vec3<f32>(0.142, 0.123, 0.073); } // sabbia bagnata (USGS)
      // superficie spostata (§10): normale dal gradiente della distanza, luce nelle fessure, tinta del blocco
      var luceF = 1.0;
      if (P.mA > 0.0 && rocciaFoto(p)) {
        // normale dal gradiente del campo di distanza (differenze centrali) e occlusione ambientale a 5 campioni (Quilez)
        let fp = t * kp; let e = max(0.5 * fp, 0.03);
        var gn = vec3<f32>(0.0);                                                // tetraedro in un ciclo: una sola copia di sdist
        for (var i = 0; i < 4; i++) { let kk = vec3<f32>(f32(((i + 3) >> 1) & 1), f32((i >> 1) & 1), f32(i & 1)) * 2.0 - vec3<f32>(1.0); gn += kk * sdist(p + kk * e, fp); }
        if (length(gn) > 1e-6) { nn = normalize(gn); }
        var occ = 0.0; var sc = 1.0;
        for (var i = 1; i <= 4; i++) { let hh = 0.5 * f32(i) * f32(i); occ += (hh - sdist(p + nn * hh, fp) / 0.5) * sc; sc *= 0.6; }
        luceF = clamp(1.0 - 0.12 * occ, 0.25, 1.0);
      } else if (P.mA > 0.0 && gdv.x <= 0.0) {
        let fp = t * kp; let e = max(0.5 * fp, 0.02); var sv = vec4<f32>(0.0);
        for (var c = 0; c < 4; c++) { var o = vec3<f32>(0.0); if (c < 3) { o[c] = e; } sv[c] = dettaglio(p + o, fp).x; }
        let gr = (sv.xyz - vec3<f32>(sv.w)) / e;                              // gradiente dello spostamento
        nn = normalize(nn - (gr - dot(gr, nn) * nn));                          // normale liscia meno la parte tangente
        let dv = dettaglio(p, fp); luceF = dv.y; alb = alb * dv.z;
      }
      let diretta = Ls * ombraNuvole(p) * max(dot(nn, P.sole), 0.0) * ombra(p + normale(p.x, p.y) * (1.5 * P.lato / P.n)) * ombraVicina(p + nn * 0.05, t * kp) * luceF;
      // rugosità sotto il pixel sulla roccia (dossier 24): ombre proprie dei blocchi che non si vedono una per una. A luce
      // radente la faccia illuminata si oscura prima (il terminatore diventa netto, come in foto); il cielo vede meno dentro
      // le fessure. Fattori [a memoria, DEBOLI]
      var mDir = 1.0; var mInd = 1.0;
      if (P.foto > 0.5) { let cs = max(dot(nn, P.sole), 0.0); mDir = mix(1.0, smoothstep(0.0, 0.45, cs), 0.8 * fr); mInd = mix(1.0, 0.65, fr); }
      col = alb / PI * (diretta * mDir + luceIndiretta(p + normale(p.x, p.y) * (1.5 * P.lato / P.n), nn, cielo) * luceF * mInd);
    } else { // acqua
      let sl = pendenzaMare(p.x, p.y); let nn = normalize(vec3<f32>(-sl.x, -sl.y, 1.0)); let c = max(dot(-d, nn), 0.0); let F = 0.02 + 0.98 * pow(1.0 - c, 5.0);
      var rd = reflect(d, nn); rd.z = abs(rd.z); let rifl = diffusa(0.0, rd, -1.0);
      let prof = max(-zt, 0.0); let cammino = prof * (1.0 + 1.0 / max(c, 0.2));
      let ass = exp(-vec3<f32>(0.340, 0.0565, 0.00922) * cammino);
      let fondo = vec3<f32>(0.142, 0.123, 0.073) / PI * (Ls * P.sole.z + cielo) * ass;
      // diffusione dell'acqua pura (Morel 1974 [a memoria]: b ≈ 0,0009 / 0,0019 / 0,0049 m⁻¹ a 650/550/450 nm): albedo di
      // diffusione singola b/(a+b), metà all'indietro, sulla colonna che non arriva al fondo
      let bw = vec3<f32>(0.0009, 0.0019, 0.0049); let aw = vec3<f32>(0.340, 0.0565, 0.00922);
      let volume = bw / (aw + bw) * 0.5 * (1.0 - ass) * (cielo + Ls * P.sole.z) / PI;
      col = F * rifl + (1.0 - F) * (fondo + volume);
      let s = pow(max(dot(rd, P.sole), 0.0), 800.0); col += F * Ls * s * 5.0;
    }
    // prospettiva aerea
    let Tv = trasm(vec2<f32>(t * exp(-p.z / HR), t * exp(-p.z / HM)));
    col = col * Tv + diffusa(P.occhio.z, d, t);
  }
  return col;
}

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) id: vec3<u32>) {
  let W = u32(P.W); let Hh = u32(P.H); if (id.x >= W || id.y >= Hh) { return; }
  // 4 campioni per pixel su una griglia ruotata (antialias)
  let off = array<vec2<f32>, 4>(vec2<f32>(0.125, 0.375), vec2<f32>(0.375, 0.875), vec2<f32>(0.625, 0.125), vec2<f32>(0.875, 0.625));
  var col = vec3<f32>(0.0);
  for (var q = 0; q < 4; q++) {
    let sx = (2.0 * (f32(id.x) + off[q].x) / P.W - 1.0) * tan(P.fov * 0.5) * P.W / P.H; let sy = (1.0 - 2.0 * (f32(id.y) + off[q].y) / P.H) * tan(P.fov * 0.5);
    col += 0.25 * raggio(normalize(P.avanti + sx * P.destra + sy * P.su));
  }
  let c = aces(col * P.esposizione);
  let g = pow(c, vec3<f32>(1.0 / 2.2));
  img[id.y * W + id.x] = u32(g.x * 255.0) | (u32(g.y * 255.0) << 8u) | (u32(g.z * 255.0) << 16u) | (255u << 24u);
}`;

// crea e lancia una resa; ritorna i pixel RGBA (Uint8Array) — da chiamare dove c'è un GPUDevice
export async function rendi(device, { Z, n, lato, occhio, guarda, sole, fov = 0.9, W = 960, H = 540, esposizione = 1, sc = 1.25, onde = null, Lo = 1, Mo = 0, hs = 0, roccia = [0.145, 0.129, 0.103], scalaMat = 0, gd = null, ela = 1e9, hstella = 0.066, pila = null, periodo = 1, scost = null, suolo = 0.85, suoli = null, rocce = null, micro = null, vegeta = null, nuvole = 0, zNuvole = 4000, foschia = 1, foto = 0 }) {
  const norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
  const croce = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const av = norm(guarda.map((g, i) => g - occhio[i])), de = norm(croce(av, [0, 0, 1])), su = croce(de, av), so = norm(sole);
  const par = new Float32Array([...occhio, lato, ...av, n, ...de, fov, ...su, esposizione, ...so, sc, ...roccia, scalaMat, W, H, Lo, onde ? Mo : 0, hs, ela, hstella, gd ? 1 : 0, pila ? pila.length / 4 : 0, periodo, suolo, suoli ? 1 : 0, ...(micro ? [micro.A, micro.betaR, micro.betaS, micro.dir, micro.dMax, micro.sOmog] : [0, 3.5, 4.5, 0, 0, 1]), vegeta ? vegeta.bosco : 0, vegeta ? vegeta.prato : 0, nuvole, zNuvole, foschia, foto]);
  const ub = device.createBuffer({ size: par.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(ub, 0, par);
  const zb = device.createBuffer({ size: Z.length * 4, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(zb, 0, Float32Array.from(Z));
  const ob = device.createBuffer({ size: Math.max(8, (onde ? onde.length : 2) * 4), usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  if (onde) device.queue.writeBuffer(ob, 0, Float32Array.from(onde));
  const gb = device.createBuffer({ size: Math.max(8, (gd ? gd.length : 2) * 4), usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  if (gd) device.queue.writeBuffer(gb, 0, Float32Array.from(gd));
  const pb = device.createBuffer({ size: Math.max(16, (pila ? pila.length : 4) * 4), usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST }); if (pila) device.queue.writeBuffer(pb, 0, Float32Array.from(pila));
  const sb = device.createBuffer({ size: Math.max(16, (scost ? scost.length : 4) * 4), usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST }); if (scost) device.queue.writeBuffer(sb, 0, Float32Array.from(scost));
  const sub = device.createBuffer({ size: Math.max(16, (suoli ? suoli.length : 4) * 4), usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST }); if (suoli) device.queue.writeBuffer(sub, 0, Float32Array.from(suoli));
  const rb = device.createBuffer({ size: Math.max(16, (rocce ? rocce.length : 4) * 4), usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST }); if (rocce) device.queue.writeBuffer(rb, 0, Float32Array.from(rocce));
  const ib = device.createBuffer({ size: W * H * 4, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC });
  const lb = device.createBuffer({ size: W * H * 4, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
  const modulo = device.createShaderModule({ code: WGSL });
  if (modulo.getCompilationInfo) { const ci = await modulo.getCompilationInfo(); const er = ci.messages.filter((m) => m.type === 'error'); if (er.length) throw new Error(er.map((m) => `WGSL ${m.lineNum}:${m.linePos} ${m.message}`).join('\n')); }
  const pipe = device.createComputePipeline({ layout: 'auto', compute: { module: modulo, entryPoint: 'main' } });
  const bg = device.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: ub } }, { binding: 1, resource: { buffer: zb } }, { binding: 2, resource: { buffer: ib } }, { binding: 3, resource: { buffer: ob } }, { binding: 4, resource: { buffer: gb } }, { binding: 5, resource: { buffer: pb } }, { binding: 6, resource: { buffer: sb } }, { binding: 7, resource: { buffer: sub } }, { binding: 8, resource: { buffer: rb } }] });
  const enc = device.createCommandEncoder(), pass = enc.beginComputePass();
  pass.setPipeline(pipe); pass.setBindGroup(0, bg); pass.dispatchWorkgroups(Math.ceil(W / 8), Math.ceil(H / 8)); pass.end();
  enc.copyBufferToBuffer(ib, 0, lb, 0, W * H * 4); device.queue.submit([enc.finish()]);
  await lb.mapAsync(GPUMapMode.READ); const px = new Uint8Array(lb.getMappedRange().slice(0)); lb.unmap();
  return px;
}
