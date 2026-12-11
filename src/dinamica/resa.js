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
fn trasm(t: vec2<f32>) -> vec3<f32> { return exp(-(BR * t.x + vec3<f32>(1.1 * BM * t.y))); }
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
  return 20.0 * (r * BR * fr + m * BM * fm);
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
  return mix(mix(a0, vec3<f32>(0.08, 0.12, 0.05), v), vec3<f32>(0.03, 0.045, 0.025), b);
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
// distanza con segno (approssimata) dalla superficie spostata; lontano dalla superficie la sola quota
fn sdist(p: vec3<f32>, fp: f32) -> f32 {
  let h = max(alt(p), 0.0); let dz = p.z - h; if (dz > P.dMax || P.mA <= 0.0 || h <= 0.0) { return dz; }
  let e = P.lato / P.n; let gx = (quota(p.x + e, p.y) - quota(p.x - e, p.y)) / (2.0 * e); let gy = (quota(p.x, p.y + e) - quota(p.x, p.y - e)) / (2.0 * e);
  return dz / sqrt(1.0 + gx * gx + gy * gy) - dettaglio(p, fp).x;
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
    t0 = t; if (sd > P.dMax) { t += max(sd * 0.3, P.lato / P.n * 0.25); } else { t += max(sd * 0.5, 0.3 * fp + 0.01); }
  }
  // sulle pareti ripide il passo in quota scavalca il punto d'impatto e il raggio finisce dentro la roccia (ombre nere a
  // strisce): bisezione fra l'ultimo punto sopra e il primo sotto
  if (colpo == 1) { var a = t0; var b = t; for (var q = 0; q < 16; q++) { let m = 0.5 * (a + b); let pm = P.occhio + d * m; if (sdist(pm, m * kp) < 0.3 * m * kp + 0.01) { b = m; } else { a = m; } } t = b; p = P.occhio + d * t; }
  if (colpo == 0) {
    if (d.z > 0.0) { col = diffusa(P.occhio.z, d, -1.0); let s = dot(d, P.sole); if (s > 0.99996) { col += sole_su_terreno(P.occhio.z) * 50.0; } }
    else { // oltre il bordo: mare aperto
      let tt = -P.occhio.z / d.z; p = P.occhio + d * tt; colpo = 2; t = tt; }
  }
  if (colpo > 0) {
    let zt = alt(p); let Ls = sole_su_terreno(max(p.z, 0.0)); let cielo = diffusa(max(p.z, 0.0), vec3<f32>(0.0, 0.0, 1.0), -1.0) * PI;
    if (zt > 0.0 && colpo == 1) {
      var nn = normale(p.x, p.y); let pend = pendenzaVersante(p.x, p.y);
      var alb = vec3<f32>(0.128, 0.097, 0.063);                               // suolo (USGS)
      let fr = fraRoccia(p); alb = mix(alb, P.roccia, fr);                    // roccia nuda oltre Sc, a fascia (vedi fraRoccia)
      let gdv = campo(p.x, p.y);
      if (gdv.y > 0.0 && gdv.x <= 0.0) { alb = P.roccia * mix(1.0, 0.75, smoothstep(0.0, 3.0, gdv.y)); } // ghiaione: la stessa roccia in blocchi; più scura per le ombre fra i clasti (0,75, DEBOLE)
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
      if (gdv.x <= 0.0 && gdv.y <= 0.5) { alb = vegetazione(p, alb, fr); }
      if (zt < P.hs && pend < P.sc) { alb = vec3<f32>(0.271, 0.244, 0.181); } // battigia (sabbia secca, USGS)
      if (zt < 0.5 * P.hs && pend < P.sc) { alb = vec3<f32>(0.142, 0.123, 0.073); } // sabbia bagnata (USGS)
      // superficie spostata (§10): normale dal gradiente della distanza, luce nelle fessure, tinta del blocco
      var luceF = 1.0;
      if (P.mA > 0.0 && gdv.x <= 0.0) {
        let fp = t * kp; let e = max(0.5 * fp, 0.02); var sv = vec4<f32>(0.0);
        for (var c = 0; c < 4; c++) { var o = vec3<f32>(0.0); if (c < 3) { o[c] = e; } sv[c] = dettaglio(p + o, fp).x; }
        let gr = (sv.xyz - vec3<f32>(sv.w)) / e;                              // gradiente dello spostamento
        nn = normalize(nn - (gr - dot(gr, nn) * nn));                          // normale liscia meno la parte tangente
        let dv = dettaglio(p, fp); luceF = dv.y; alb = alb * dv.z;
      }
      let diretta = Ls * max(dot(nn, P.sole), 0.0) * ombra(p + normale(p.x, p.y) * (1.5 * P.lato / P.n)) * ombraVicina(p + nn * 0.05, t * kp) * luceF;
      col = alb / PI * (diretta + luceIndiretta(p + normale(p.x, p.y) * (1.5 * P.lato / P.n), nn, cielo) * luceF);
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
export async function rendi(device, { Z, n, lato, occhio, guarda, sole, fov = 0.9, W = 960, H = 540, esposizione = 1, sc = 1.25, onde = null, Lo = 1, Mo = 0, hs = 0, roccia = [0.145, 0.129, 0.103], scalaMat = 0, gd = null, ela = 1e9, hstella = 0.066, pila = null, periodo = 1, scost = null, suolo = 0.85, suoli = null, rocce = null, micro = null, vegeta = null }) {
  const norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
  const croce = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const av = norm(guarda.map((g, i) => g - occhio[i])), de = norm(croce(av, [0, 0, 1])), su = croce(de, av), so = norm(sole);
  const par = new Float32Array([...occhio, lato, ...av, n, ...de, fov, ...su, esposizione, ...so, sc, ...roccia, scalaMat, W, H, Lo, onde ? Mo : 0, hs, ela, hstella, gd ? 1 : 0, pila ? pila.length / 4 : 0, periodo, suolo, suoli ? 1 : 0, ...(micro ? [micro.A, micro.betaR, micro.betaS, micro.dir, micro.dMax, micro.sOmog] : [0, 3.5, 4.5, 0, 0, 1]), vegeta ? vegeta.bosco : 0, vegeta ? vegeta.prato : 0]);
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
  const pipe = device.createComputePipeline({ layout: 'auto', compute: { module: device.createShaderModule({ code: WGSL }), entryPoint: 'main' } });
  const bg = device.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: ub } }, { binding: 1, resource: { buffer: zb } }, { binding: 2, resource: { buffer: ib } }, { binding: 3, resource: { buffer: ob } }, { binding: 4, resource: { buffer: gb } }, { binding: 5, resource: { buffer: pb } }, { binding: 6, resource: { buffer: sb } }, { binding: 7, resource: { buffer: sub } }, { binding: 8, resource: { buffer: rb } }] });
  const enc = device.createCommandEncoder(), pass = enc.beginComputePass();
  pass.setPipeline(pipe); pass.setBindGroup(0, bg); pass.dispatchWorkgroups(Math.ceil(W / 8), Math.ceil(H / 8)); pass.end();
  enc.copyBufferToBuffer(ib, 0, lb, 0, W * H * 4); device.queue.submit([enc.finish()]);
  await lb.mapAsync(GPUMapMode.READ); const px = new Uint8Array(lb.getMappedRange().slice(0)); lb.unmap();
  return px;
}
