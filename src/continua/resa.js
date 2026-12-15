// resa.js — LA RESA DELLA CAMERA CONTINUA: una tela, un contesto WebGL2, tutte le scale.
//
// GLI STRATI (ognuno disegnato da ciò che vistaDi, camera_continua.js, ricava dallo stato unico):
//  · IL PIANETA E IL PAESAGGIO in un frammento solo: un raggio per pixel contro la sfera del pianeta col rilievo delle tessere
//    di geologia.js (tessere.worker.js: dal pianeta intero, 256×128, a ~10 m, una tessera per livello attorno al punto
//    guardato, la più fine che contiene il punto del raggio). È la resa di src/dinamica/resa.js portata qui da WGSL a GLSL
//    (le stesse leggi e le stesse costanti, vedi là: cielo e luce da diffusione singola Rayleigh + Mie in un'atmosfera
//    esponenziale, la luce attenuata lungo l'aria, la prospettiva aerea con lo stesso integrale, l'ombra con un raggio verso
//    la stella, la ROCCIA NUDA dove la pendenza supera Sc (Roering 1999: le pareti), l'acqua con Fresnel (n = 1,333) sopra la
//    riflettanza dell'acqua, la curva ACES) sopra il rilievo vero del pianeta, non sopra una griglia inventata. Le costanti
//    dell'aria sono quelle della Terra di resa.js, scalate con la pressione al suolo del pianeta (β ∝ densità del gas); DA FARE:
//    l'altezza di scala dai gas del pianeta (come pianeta.js).
//    LA PRECISIONE: il frammento lavora nel riferimento (est, nord, su) del punto guardato, in metri; la quota sulla sfera è
//    la forma stabile (|p|² + 2R₀u)/(|p − C| + R₀) e la carta si legge con lo scarto in longitudine e latitudine stabile
//    (stato.js scartoLonLat), con la parte intera della posizione nella tessera separata dalla frazione: a 1 mm dal suolo non
//    trema niente. Le quote delle tessere entrano come differenze dalla quota del punto guardato.
//    La TINTA DEL SUOLO FINE (suolo.js immagineSuolo, la finestra del punto) sostituisce la riflettanza della tessera dentro la
//    finestra: le finestre si rifanno a ogni decade (200, 20, 2 m, 20, 2, 0,2 cm, come pianeta.js).
//  · I GRANELLI (suolo.js granelli3D, dalle finestre di 20 cm e meno), LA SCENA MICRO (micro3d.js: granelli, cellule) e IL
//    BAGNO (bagno_pieno.js: gli atomi): ellissoidi impostori istanziati, uno shader solo. Ognuno pesa con pesoDiscreto
//    (eredita.js) della sua grandezza a schermo in pixel: sotto il pixel è il continuo (il colore di sopra), sopra l'oggetto
//    (la regola 2 del progetto); il peso si fa a retino fisso (scarto per pixel e per oggetto, niente ordine di disegno).
//  · I QUANTI: la densità della promolecola dell'atomo guardato (quanti.js densitaAtomo) nel piano dell'atomo perpendicolare
//    allo sguardo, con la luce di laboratorio.js densitaQuanti (fasce per decade di log ρ e la superficie a 0,001 u.a.).
// LA FUSIONE: due strati vicini al più (le fasce non si sovrappongono), mescolati col peso del figlio; LA LUCE CONSERVATA: il
// figlio è moltiplicato per un guadagno per canale che porta la sua media sullo schermo a quella del padre, misurata (sulla
// scheda: mipmap fino a un pixel, niente letture sulla CPU) alla fine della fusione, nello stato in cui il figlio prende il
// posto del padre; lo stesso guadagno vale poi per tutta la scala del figlio, nei due versi (la regola del figlio: la luce,
// l'ombra e i passaggi sono correzioni a media nulla).
const VS_PIENO = `#version 300 es
in vec2 a_p; out vec2 v_uv; void main() { v_uv = a_p * 0.5 + 0.5; gl_Position = vec4(a_p, 0.0, 1.0); }`;
// la profondità logaritmica, in unità della distanza occhio–punto guardato (la stessa in tutti gli strati)
const GLSL_PROF = `
uniform float u_dist; // m: occhio–punto guardato
float profondita(float tm) { return clamp(log2(1.0 + tm / (u_dist * 1e-3)) / log2(1.0 + 1e10), 0.0, 1.0); }`;
const GLSL_CAMERA = `
uniform vec3 u_av, u_dx, u_su; uniform vec2 u_tan;
vec3 raggio(vec2 uv) { vec2 n = uv * 2.0 - 1.0; return normalize(u_av + n.x * u_tan.x * u_dx + n.y * u_tan.y * u_su); }`;
// LE LEGGI DELL'ARIA di src/dinamica/resa.js (Nishita 1993; costanti di Bruneton e Neyret 2008), col raggio del pianeta
const GLSL_ARIA = `
uniform float u_Rp, u_pres; uniform vec3 u_sole;
const vec3 BR = vec3(5.8e-6, 13.5e-6, 33.1e-6); const float HR = 8000.0; const float BM = 20e-6; const float HM = 1200.0; const float GM = 0.76;
const float PI = 3.14159265; const float SPESSORE = 60000.0;
float sferaR(vec3 o, vec3 d, float r) { float b = dot(o, d); float c = dot(o, o) - r * r; float h = b * b - c; if (h < 0.0) return -1.0; return -b + sqrt(h); }
vec2 ottico(float z, vec3 d) {
  vec3 o = vec3(0.0, 0.0, u_Rp + max(z, 0.0)); float L = sferaR(o, d, u_Rp + SPESSORE); if (L < 0.0) return vec2(0.0);
  if (sferaR(o, d, u_Rp) > 0.0 && dot(o, d) < 0.0) return vec2(1e9);
  vec2 s = vec2(0.0); float ds = L / 12.0;
  for (int k = 0; k < 12; k++) { vec3 p = o + d * (float(k) + 0.5) * ds; float h = length(p) - u_Rp; s += vec2(exp(-h / HR), exp(-h / HM)) * ds; }
  return s * u_pres;
}
vec3 trasm(vec2 t) { return exp(-(BR * t.x + vec3(1.1 * BM * t.y))); }
vec3 soleA(float z, float ms) { vec2 t = ottico(z, vec3(sqrt(max(0.0, 1.0 - ms * ms)), 0.0, ms)); if (t.x >= 1e8) return vec3(0.0); return 20.0 * trasm(t); }
// la luce diffusa lungo un raggio (o: dal centro del pianeta, m), fino a Lmax (< 0: al bordo dell'aria); in .w niente, in T la trasmissione
vec3 diffusa(vec3 o, vec3 d, float Lmax, out vec3 Tv) {
  Tv = vec3(1.0); float r0 = length(o); float L = sferaR(o, d, u_Rp + SPESSORE); float t0 = 0.0;
  if (r0 > u_Rp + SPESSORE) { float b = dot(o, d); float c = r0 * r0 - (u_Rp + SPESSORE) * (u_Rp + SPESSORE); float h = b * b - c; if (h < 0.0 || b > 0.0) return vec3(0.0); t0 = -b - sqrt(h); }
  if (L < 0.0) return vec3(0.0); if (Lmax > 0.0) L = min(L, Lmax); if (L <= t0) return vec3(0.0);
  float mu = dot(d, u_sole); float fr = 3.0 / (16.0 * PI) * (1.0 + mu * mu);
  float fm = 3.0 / (8.0 * PI) * ((1.0 - GM * GM) * (1.0 + mu * mu)) / ((2.0 + GM * GM) * pow(1.0 + GM * GM - 2.0 * GM * mu, 1.5));
  vec3 r = vec3(0.0); vec3 m = vec3(0.0); vec2 t = vec2(0.0); float ds = (L - t0) / 24.0;
  for (int k = 0; k < 24; k++) {
    vec3 p = o + d * (t0 + (float(k) + 0.5) * ds); float h = length(p) - u_Rp; float dr = exp(-h / HR) * ds * u_pres; float dm = exp(-h / HM) * ds * u_pres; t += vec2(dr, dm);
    float ms = dot(u_sole, normalize(p)); // (la stella vista da p: conta solo l'angolo con la verticale di p)
    vec2 ts = ottico(h, vec3(sqrt(max(0.0, 1.0 - ms * ms)), 0.0, ms)); if (ts.x >= 1e8) continue;
    vec3 T = trasm(t + ts); r += T * dr; m += T * dm;
  }
  Tv = trasm(t);
  return 20.0 * (2.5 * r * BR * fr + m * BM * fm); // (×2,5 sul Rayleigh: la scelta dichiarata in resa.js, DEBOLE)
}`;
const FS_TERRENO = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray;
in vec2 v_uv; out vec4 o_col;
${GLSL_CAMERA}${GLSL_PROF}${GLSL_ARIA}
uniform vec3 u_occ;            // occhio − O (m, nel riferimento est-nord-su di O, il punto guardato sul suolo)
uniform float u_R0;            // raggio della sfera per O (m)
uniform float u_hO;            // quota di O sul livello di riferimento (m)
uniform float u_hmax;          // la quota più alta delle tessere (m, sul livello di riferimento)
uniform float u_cO, u_sO;      // coseno e seno della latitudine di O
uniform int u_nl; uniform vec4 u_liv[10]; uniform vec2 u_livI[10]; uniform float u_giro[10];
uniform sampler2DArray u_alt, u_terra, u_acqua;
uniform vec4 u_fine; uniform vec3 u_fineMedia; uniform sampler2D u_tinta; // la finestra del suolo fine: xy O meno il centro (m), z mezzo lato, w 1 se c'è
uniform float u_sc; uniform vec3 u_roccia; uniform vec3 u_cielo; uniform float u_pixel; // (angolo di un pixel)
vec2 scarto(vec3 p) { float w = (u_R0 + p.z) * u_cO - p.y * u_sO; float b = length(vec2(w, p.x)); float e2 = p.x * p.x / (b + w);
  return vec2(atan(p.x, w), atan(p.y - u_sO * e2, u_R0 + p.z + u_cO * e2)); }
float quotaSf(vec3 p) { vec3 q = p + vec3(0.0, 0.0, u_R0); return (dot(p, p) + 2.0 * u_R0 * p.z) / (length(q) + u_R0); }
// il suolo sotto p: x la quota del suolo MENO quella di O, y 1 se è acqua, z il livello (indice), w la frazione d'acqua
vec4 suolo(vec3 p, out vec2 pt) {
  vec2 dl = scarto(p);
  for (int i = 9; i >= 0; i--) { if (i >= u_nl) continue;
    vec2 fr = u_liv[i].xy + vec2(dl.x * u_liv[i].z, -dl.y * u_liv[i].w); vec2 I = u_livI[i] + floor(fr); vec2 a = fract(fr);
    if (u_giro[i] < 0.0) continue; if (u_giro[i] > 0.0) I.x = mod(I.x, 256.0);
    vec2 px = I + a; if (u_giro[i] <= 0.0 && (px.x < 0.5 || px.x > 256.5)) continue; if (px.y < 0.5 || px.y > 128.5) continue;
    ivec2 i0 = ivec2(I); ivec2 i1 = i0 + 1; if (u_giro[i] > 0.0) { i1.x = i0.x + 1; }
    vec2 h00 = texelFetch(u_alt, ivec3(i0, i), 0).rg, h10 = texelFetch(u_alt, ivec3(i1.x, i0.y, i), 0).rg, h01 = texelFetch(u_alt, ivec3(i0.x, i1.y, i), 0).rg, h11 = texelFetch(u_alt, ivec3(i1, i), 0).rg;
    vec4 hh = vec4(h00.x, h10.x, h01.x, h11.x) - u_hO; vec4 ll = vec4(h00.y, h10.y, h01.y, h11.y) - u_hO;
    vec4 bag = step(hh, ll); vec4 wq = vec4((1.0 - a.x) * (1.0 - a.y), a.x * (1.0 - a.y), (1.0 - a.x) * a.y, a.x * a.y);
    float h = dot(hh, wq); float fb = dot(bag, wq); float lv = dot(ll * bag, wq) / max(1e-6, dot(bag, wq));
    pt = vec2(px.x - 0.5, px.y - 0.5) / vec2(256.0, 128.0); // (la riflettanza: 256×128 senza bordo)
    if (fb > 0.5) return vec4(max(h, lv), 1.0, float(i), fb);
    return vec4(h, 0.0, float(i), fb);
  }
  pt = vec2(0.0); return vec4(-u_hO, 0.0, -1.0, 0.0);
}
float sopra(vec3 p) { vec2 pt; return quotaSf(p) - suolo(p, pt).x; }
void main() {
  vec3 d = raggio(v_uv); vec3 C = vec3(0.0, 0.0, -u_R0);
  // dove il raggio entra nella sfera delle cime (stabile: c = (quota − cima)·(|oc| + Rcima))
  vec3 oc = u_occ - C; float qOcc = quotaSf(u_occ); float cima = u_hmax - u_hO + 1.0; float Rc = u_R0 + cima;
  float b = dot(oc, d); float c = (qOcc - cima) * (length(oc) + Rc); float hdis = b * b - c;
  float t = 0.0, tFine = 0.0; bool colpo = false;
  if (c > 0.0) { if (hdis < 0.0 || b > 0.0) { t = -1.0; } else { t = max(0.0, -b - sqrt(hdis)); } }
  if (t >= 0.0) { tFine = -b + sqrt(max(hdis, 0.0)); float tp = t; float fp = 1.0;
    for (int k = 0; k < 220; k++) { vec3 p = u_occ + d * t; float f = sopra(p); if (f < 0.0) { colpo = true; break; } tp = t; fp = f; t += max(0.45 * f, max(t, 1e-9) * u_pixel * 2.0); if (t > tFine) break; }
    if (colpo) { float a = tp, bb = t; for (int k = 0; k < 8; k++) { float m = 0.5 * (a + bb); if (sopra(u_occ + d * m) < 0.0) bb = m; else a = m; } t = bb; } }
  vec3 oPl = u_occ - C; vec3 col; vec3 Tv; // (l'occhio dal centro, per l'aria: la precisione del metro basta)
  if (!colpo) { col = diffusa(oPl, d, -1.0, Tv); if (dot(d, u_sole) > 0.99999) col += 2e4 * Tv; gl_FragDepth = 1.0; o_col = vec4(col, 1.0); return; } // (il disco della stella: 0,0045 rad)
  vec3 p = u_occ + d * t; vec2 pt; vec4 s = suolo(p, pt); int li = int(s.z);
  vec3 up = normalize(p - C); vec3 t1 = normalize(cross(abs(up.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0), up)); vec3 t2 = cross(up, t1);
  float e = max(max(t, 1e-9) * u_pixel, 1e-9); vec2 q;
  float gx = (suolo(p + t1 * e, q).x - suolo(p - t1 * e, q).x) / (2.0 * e), gy = (suolo(p + t2 * e, q).x - suolo(p - t2 * e, q).x) / (2.0 * e);
  vec3 n = normalize(up - gx * t1 - gy * t2); float pend = length(vec2(gx, gy));
  vec3 alb = li >= 0 ? pow(texture(u_terra, vec3(pt, float(li))).rgb, vec3(2.2)) : u_roccia;
  // la tinta fine moltiplica la riflettanza della tessera, divisa per la sua media (come pianeta.js); l'immagine ha il nord in alto
  if (u_fine.w > 0.5) { vec2 xy = p.xy + u_fine.xy; if (abs(xy.x) < u_fine.z && abs(xy.y) < u_fine.z) alb *= pow(texture(u_tinta, vec2(0.5, 0.5) + vec2(xy.x, -xy.y) / (2.0 * u_fine.z)).rgb, vec3(2.2)) / u_fineMedia; }
  alb = mix(alb, u_roccia, smoothstep(0.85 * u_sc, 1.15 * u_sc, pend)); // (le pareti: la roccia nuda oltre Sc, Roering 1999; resa.js fraRoccia senza il campo di rumore)
  float hq = quotaSf(p) + u_hO; vec3 Es = soleA(hq, dot(u_sole, up));
  // l'ombra: un raggio verso la stella contro il rilievo
  float om = 1.0; if (dot(n, u_sole) > 0.0) { float ts = e * 2.0; for (int k = 0; k < 40; k++) { vec3 r = p + n * e + u_sole * ts; float f = sopra(r); if (f < 0.0) { om = 0.0; break; } ts += max(0.5 * f, ts * 0.05); if (quotaSf(r) + u_hO > u_hmax) break; } }
  vec3 L = alb / PI * (Es * max(dot(n, u_sole), 0.0) * om + u_cielo * 0.5 * (1.0 + dot(n, up)));
  if (s.y > 0.5) { // l'acqua: Fresnel di Schlick (n = 1,333: F0 = 0,02) col cielo riflesso, sopra la riflettanza dell'acqua vista da sopra
    vec3 aq = li >= 0 ? pow(texture(u_acqua, vec3(pt, float(li))).rgb, vec3(2.2)) : vec3(0.02, 0.04, 0.06);
    float mu = max(dot(-d, up), 0.0); float F = 0.02 + 0.98 * pow(1.0 - mu, 5.0); vec3 rd = reflect(d, up); vec3 T2;
    vec3 sky = diffusa(p - C, rd, -1.0, T2);
    L = mix(aq / PI * (Es * max(dot(up, u_sole), 0.0) * om + u_cielo), sky, F);
  }
  vec3 ins = diffusa(oPl, d, t, Tv); col = L * Tv + ins;
  gl_FragDepth = profondita(t); o_col = vec4(col, 1.0);
}`;
// GLI ELLISSOIDI IMPOSTORI (granelli, scena micro, atomi): per istanza centro (unità dello strato, dall'origine dello strato),
// raggio, tre semiassi relativi, l'asse lungo, il colore (sRGB 0–1)
const VS_ELL = `#version 300 es
in vec2 a_q; in vec4 a_c; in vec3 a_assi; in vec3 a_or; in vec3 a_col;
uniform vec3 u_oc; uniform float u_unita; uniform vec3 u_av, u_dx, u_su; uniform vec2 u_tan; uniform float u_H; uniform float u_taglio; uniform float u_dU; // (u_H: i pixel dello schermo vero, anche nella tela piccola della media)
out vec3 v_c; flat out mat3 v_R; flat out vec3 v_ax; out vec3 v_w; flat out vec3 v_col; flat out float v_peso; flat out float v_id;
float peso(float r) { if (r <= 0.0) return 0.0; float x = log2(r) + 0.5; if (x <= 0.0) return 0.0; if (x >= 1.0) return 1.0; return x * x * (3.0 - 2.0 * x); } // (eredita.js pesoDiscreto, larghezza un'ottava, soglia un pixel)
void main() {
  vec3 c = u_oc + a_c.xyz; float r = a_c.w * max(a_assi.x, max(a_assi.y, a_assi.z)); float z = dot(c, u_av);
  vec3 a = normalize(a_or + vec3(1e-6)); vec3 tt = abs(a.z) < 0.9 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0); vec3 b = normalize(cross(a, tt)); v_R = mat3(a, b, cross(a, b));
  v_ax = a_c.w * a_assi; v_col = a_col * a_col; v_id = float(gl_InstanceID);
  float px = 2.0 * r / (z * 2.0 * u_tan.y / u_H); v_peso = peso(px);
  if (z + r < u_dU - u_taglio || v_peso <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } // (davanti al taglio o sotto il pixel)
  // l'occhio dentro la palla di raggio 1,5·r: il riquadro attorno alla sagoma passerebbe dietro l'occhio (k → ∞ quando z → r),
  // quindi l'ellissoide copre tutto lo schermo e il frammento lancia il suo raggio (1,5: il margine di 1,15 del riquadro, arrotondato in su)
  if (dot(c, c) < 2.25 * r * r) { v_c = c; v_w = u_av + a_q.x * u_tan.x * u_dx + a_q.y * u_tan.y * u_su; gl_Position = vec4(a_q, 0.0, 1.0); return; }
  if (z < 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } // (dietro l'occhio)
  float k = r * 1.15 * max(1.0, z / sqrt(max(z * z - r * r, 1e-30))); vec3 w = c + (a_q.x * u_dx + a_q.y * u_su) * k; v_w = w; v_c = c;
  gl_Position = vec4(dot(w, u_dx) / u_tan.x, dot(w, u_su) / u_tan.y, 0.0, dot(w, u_av));
}`;
const FS_ELL = `#version 300 es
precision highp float;
in vec3 v_c; flat in mat3 v_R; flat in vec3 v_ax; in vec3 v_w; flat in vec3 v_col; flat in float v_peso; flat in float v_id;
uniform float u_unita; uniform vec3 u_sole; uniform vec3 u_av; ${GLSL_PROF}
out vec4 o_col;
float h2(vec2 p, float s) { vec3 q = fract(vec3(p.xyx) * 0.1031 + s * 0.013); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  if (v_peso < 1.0 && h2(gl_FragCoord.xy, v_id) > v_peso) discard; // (il retino del peso)
  vec3 d = normalize(v_w); mat3 Rt = transpose(v_R); vec3 o = Rt * (-v_c) / v_ax; vec3 dd = Rt * d / v_ax;
  float A = dot(dd, dd), B = dot(o, dd), C = dot(o, o) - 1.0; float h = B * B - A * C; if (h < 0.0 || C < 0.0) discard;
  float t = (-B - sqrt(h)) / A; if (t <= 0.0) discard; vec3 pl = o + dd * t; vec3 n = normalize(v_R * (pl / v_ax));
  // il chiaroscuro a media 1 sul disco (vista_pieno.js: 1 + 0,75·(n·l − ⅔·l_z)), l_z la luce verso l'occhio
  float lz = dot(u_sole, -u_av); float f = 1.0 + 0.75 * (dot(n, u_sole) - 0.6667 * lz);
  gl_FragDepth = profondita(t * u_unita); o_col = vec4(v_col * max(f, 0.05), 1.0);
}`;
// I QUANTI: la densità della promolecola nel piano dell'atomo; ρ(r) in una tabella di log₁₀ρ su log r
const FS_QUANTI = `#version 300 es
precision highp float;
in vec2 v_uv; out vec4 o_col;
${GLSL_CAMERA}
uniform vec3 u_atomo; uniform float u_unita; uniform sampler2D u_rho; uniform vec2 u_logr; uniform vec3 u_colA; uniform float u_iso, u_alto, u_basso;
void main() {
  vec3 d = raggio(v_uv); float t = dot(u_atomo, u_av) / dot(d, u_av); float r = length(d * t - u_atomo) * u_unita;
  float x = clamp((log(max(r, 1e-16)) - u_logr.x) / (u_logr.y - u_logr.x), 0.0, 1.0); float L = texture(u_rho, vec2(x, 0.5)).r; // log₁₀ ρ (e/m³)
  float s = (L - u_basso) / (u_alto - u_basso); float luce = s < -0.15 ? 0.0 : clamp(0.12 + 0.5 * s, 0.0, 1.0) * (0.82 + 0.18 * cos(6.2831853 * L));
  float sup = exp(-pow(pow(10.0, L - u_iso) - 1.0, 2.0) / 0.02) * 0.35;
  o_col = vec4(u_colA * u_colA * (luce + sup) + 1e-4, 1.0);
}`;
// la fusione e la tonalità: X = mix(A·gA, B·gB, w); poi l'esposizione e ACES (resa.js), e sRGB
const FS_FINALE = `#version 300 es
precision highp float;
in vec2 v_uv; out vec4 o_col;
uniform sampler2D u_A, u_B, u_gA, u_gB; uniform float u_w, u_espo;
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
void main() {
  vec3 a = texture(u_A, v_uv).rgb * texture(u_gA, vec2(0.5)).rgb; vec3 c = a;
  if (u_w > 0.0) c = mix(a, texture(u_B, v_uv).rgb * texture(u_gB, vec2(0.5)).rgb, u_w);
  o_col = vec4(pow(aces(c * u_espo), vec3(1.0 / 2.2)), 1.0);
}`;
// il guadagno: g = gPadre · media(padre) / media(figlio), per canale (le medie dal pixel più alto delle mipmap)
const FS_GUADAGNO = `#version 300 es
precision highp float;
out vec4 o_col; uniform sampler2D u_P, u_F, u_gP; uniform float u_lP, u_lF;
void main() { vec3 mp = textureLod(u_P, vec2(0.5), u_lP).rgb * texture(u_gP, vec2(0.5)).rgb, mf = textureLod(u_F, vec2(0.5), u_lF).rgb;
  o_col = vec4(mix(vec3(1.0), mp / max(mf, vec3(1e-12)), step(vec3(1e-12), mf)), 1.0); }`;

export const STRATI = ['paesaggio', 'micro', 'bagno', 'quanti'];

export function creaResa(tela, { bassa = [64, 40] } = {}) {
  const gl = tela.getContext('webgl2', { antialias: false, depth: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  if (!gl) throw new Error('niente WebGL2');
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('niente EXT_color_buffer_float');
  const par = gl.getExtension('KHR_parallel_shader_compile');
  // ---- i programmi (compilati subito, in parallelo se il motore lo sa fare: il primo fotogramma non aspetta il collegamento)
  function programma(vs, fs, att = {}) {
    const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(p, sh); }
    for (const [n, i] of Object.entries(att)) gl.bindAttribLocation(p, i, n); gl.linkProgram(p); return { p, u: null };
  }
  const prg = { terreno: programma(VS_PIENO, FS_TERRENO, { a_p: 0 }), ell: programma(VS_ELL, FS_ELL, { a_q: 0, a_c: 1, a_assi: 2, a_or: 3, a_col: 4 }), quanti: programma(VS_PIENO, FS_QUANTI, { a_p: 0 }), finale: programma(VS_PIENO, FS_FINALE, { a_p: 0 }), guadagno: programma(VS_PIENO, FS_GUADAGNO, { a_p: 0 }) };
  const pronti = () => Object.values(prg).every((x) => !par || gl.getProgramParameter(x.p, par.COMPLETION_STATUS_KHR));
  function usa(x) {
    if (!x.u) { if (!gl.getProgramParameter(x.p, gl.LINK_STATUS)) throw new Error(`programma: ${gl.getProgramInfoLog(x.p)} ${gl.getShaderInfoLog(gl.getAttachedShaders(x.p)[1])} ${gl.getShaderInfoLog(gl.getAttachedShaders(x.p)[0])}`);
      x.u = {}; const n = gl.getProgramParameter(x.p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(x.p, i); x.u[a.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(x.p, a.name); } }
    gl.useProgram(x.p); return x.u;
  }
  // ---- la geometria: un triangolo che copre lo schermo; il quadrato degli impostori
  const pieno = gl.createVertexArray(); gl.bindVertexArray(pieno); { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); }
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  // ---- gli insiemi di istanze (13 float: x y z r, a1 a2 a3, o1 o2 o3, R G B)
  function insieme(capienza) {
    const vao = gl.createVertexArray(), vbo = gl.createBuffer(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, capienza * 52, gl.DYNAMIC_DRAW);
    for (const [i, n, o] of [[1, 4, 0], [2, 3, 16], [3, 3, 28], [4, 3, 40]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 52, o); gl.vertexAttribDivisor(i, 1); }
    gl.bindVertexArray(null); return { vao, vbo, n: 0, capienza, origine: [0, 0, 0], unita: 1 };
  }
  const insiemi = {};
  function metti(nome, dati, { origine = [0, 0, 0], unita = 1, aggiungi = false } = {}) {
    const n = dati.length / 13; let s = insiemi[nome];
    if (!s || (!aggiungi && s.capienza < n) || (aggiungi && s.n + n > s.capienza)) { if (aggiungi && s) return false; if (s) { gl.deleteBuffer(s.vbo); gl.deleteVertexArray(s.vao); } s = insiemi[nome] = insieme(Math.max(n, 1)); }
    gl.bindBuffer(gl.ARRAY_BUFFER, s.vbo); gl.bufferSubData(gl.ARRAY_BUFFER, (aggiungi ? s.n : 0) * 52, dati); s.n = (aggiungi ? s.n : 0) + n; s.origine = origine; s.unita = unita; return true;
  }
  function riserva(nome, capienza, { origine, unita }) { if (insiemi[nome]) { gl.deleteBuffer(insiemi[nome].vbo); gl.deleteVertexArray(insiemi[nome].vao); } insiemi[nome] = Object.assign(insieme(capienza), { origine, unita }); }
  function togli(nome) { const s = insiemi[nome]; if (!s) return; gl.deleteBuffer(s.vbo); gl.deleteVertexArray(s.vao); delete insiemi[nome]; }
  // ---- le tessere: tre schiere da 10 livelli
  const NL = 10, TWB = 258, THB = 130, TW = 256, TH = 128;
  const schiera = (fmt, w, h, tipo, formato) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, fmt, w, h, NL); for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, p, fmt === gl.RG32F ? gl.NEAREST : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return { t, tipo, formato, w, h }; };
  const tex = { alt: schiera(gl.RG32F, TWB, THB, gl.FLOAT, gl.RG), terra: schiera(gl.RGBA8, TW, TH, gl.UNSIGNED_BYTE, gl.RGBA), acqua: schiera(gl.RGBA8, TW, TH, gl.UNSIGNED_BYTE, gl.RGBA) };
  function tessera(i, d) {
    const su = (s, dati) => { gl.bindTexture(gl.TEXTURE_2D_ARRAY, s.t); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, s.w, s.h, 1, s.formato, s.tipo, dati); };
    su(tex.alt, d.altLiv); su(tex.terra, d.terra); su(tex.acqua, d.acqua || new Uint8Array(TW * TH * 4).fill(10));
  }
  const tinta = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tinta); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 110, 90, 255])); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  function mettiTinta(px, m) { gl.bindTexture(gl.TEXTURE_2D, tinta); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, m, m, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); }
  const rho = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, rho); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, 1, 1, 0, gl.RED, gl.HALF_FLOAT, new Uint16Array([0])); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  function mettiRho(tab) { gl.bindTexture(gl.TEXTURE_2D, rho); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, tab.length, 1, 0, gl.RED, gl.FLOAT, tab); }
  // ---- le tele interne (RGBA16F con mipmap: la media) e i guadagni (1×1)
  function bersaglio(w, h) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); const liv = Math.floor(Math.log2(Math.max(w, h))) + 1; gl.texStorage2D(gl.TEXTURE_2D, liv, gl.RGBA16F, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const z = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z);
    return { t, f, z, w, h, liv };
  }
  const liberaB = (b) => { if (!b) return; gl.deleteTexture(b.t); gl.deleteFramebuffer(b.f); gl.deleteRenderbuffer(b.z); };
  let A = null, Bt = null; const LA = bersaglio(bassa[0], bassa[1]), LB = bersaglio(bassa[0], bassa[1]);
  const guadagni = {}; const uno = (() => { const b = bersaglio(1, 1); gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT); return b; })();
  const guadagno = (nome) => (guadagni[nome] ||= (() => { const b = bersaglio(1, 1); gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT); return b; })());
  function dimensiona(W, H) { if (A && A.w === W && A.h === H) return; liberaB(A); liberaB(Bt); A = bersaglio(W, H); Bt = bersaglio(W, H); }
  const tx = (unita, t, tipo = gl.TEXTURE_2D) => { gl.activeTexture(gl.TEXTURE0 + unita); gl.bindTexture(tipo, t); };
  // ---- uno strato in una tela
  function camera(u, v) { gl.uniform3fv(u.u_av, v.av); gl.uniform3fv(u.u_dx, v.dx); gl.uniform3fv(u.u_su, v.su); gl.uniform2f(u.u_tan, v.tan[0], v.tan[1]); }
  function strato(nome, v, B) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, B.f); gl.viewport(0, 0, B.w, B.h); const f = v.fondo || [0, 0, 0]; gl.clearColor(f[0], f[1], f[2], 1); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    if (nome === 'paesaggio') {
      const T = v.terreno, u = usa(prg.terreno); gl.bindVertexArray(pieno); camera(u, v); gl.uniform1f(u.u_dist, v.dist);
      gl.uniform3fv(u.u_occ, T.occ); gl.uniform1f(u.u_R0, T.R0); gl.uniform1f(u.u_hO, T.hO); gl.uniform1f(u.u_hmax, T.hmax); gl.uniform1f(u.u_cO, T.cO); gl.uniform1f(u.u_sO, T.sO);
      gl.uniform1i(u.u_nl, 10); gl.uniform4fv(u.u_liv, T.liv); gl.uniform2fv(u.u_livI, T.livI); gl.uniform1fv(u.u_giro, T.giro);
      gl.uniform1f(u.u_Rp, T.Rp); gl.uniform1f(u.u_pres, T.pres); gl.uniform3fv(u.u_sole, v.sole); gl.uniform1f(u.u_sc, T.sc); gl.uniform3fv(u.u_roccia, T.roccia); gl.uniform3fv(u.u_cielo, T.cielo); gl.uniform1f(u.u_pixel, (2 * v.tan[1]) / B.h);
      gl.uniform4fv(u.u_fine, T.fine); gl.uniform3fv(u.u_fineMedia, T.fineMedia || [1, 1, 1]);
      tx(0, tex.alt.t, gl.TEXTURE_2D_ARRAY); gl.uniform1i(u.u_alt, 0); tx(1, tex.terra.t, gl.TEXTURE_2D_ARRAY); gl.uniform1i(u.u_terra, 1); tx(2, tex.acqua.t, gl.TEXTURE_2D_ARRAY); gl.uniform1i(u.u_acqua, 2); tx(3, tinta); gl.uniform1i(u.u_tinta, 3);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (nome === 'quanti' && v.quanti) {
      const Q = v.quanti, u = usa(prg.quanti); gl.bindVertexArray(pieno); camera(u, v); gl.disable(gl.DEPTH_TEST);
      gl.uniform3fv(u.u_atomo, Q.atomo); gl.uniform1f(u.u_unita, Q.unita); gl.uniform2fv(u.u_logr, Q.logr); gl.uniform3fv(u.u_colA, Q.colore); gl.uniform1f(u.u_iso, Q.iso); gl.uniform1f(u.u_alto, Q.alto); gl.uniform1f(u.u_basso, Q.basso);
      tx(0, rho); gl.uniform1i(u.u_rho, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    for (const [k, taglio, origine] of v.insiemi || []) { const s = insiemi[k]; if (!s || !s.n) continue;
      const u = usa(prg.ell); gl.bindVertexArray(s.vao); camera(u, v); gl.uniform1f(u.u_dist, v.dist); gl.uniform1f(u.u_unita, s.unita); gl.uniform1f(u.u_H, v.Hpx || B.h); gl.uniform3fv(u.u_sole, v.sole);
      gl.uniform3f(u.u_oc, (origine[0] - v.occhio[0]) / s.unita, (origine[1] - v.occhio[1]) / s.unita, (origine[2] - v.occhio[2]) / s.unita); // (in doppia, poi a 32 bit: l'origine mobile)
      gl.uniform1f(u.u_taglio, taglio == null ? 1e30 : taglio / s.unita); gl.uniform1f(u.u_dU, v.dist / s.unita); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, s.n); }
    gl.bindVertexArray(null); gl.disable(gl.DEPTH_TEST);
    gl.bindTexture(gl.TEXTURE_2D, B.t); gl.generateMipmap(gl.TEXTURE_2D);
  }
  function calcolaGuadagno(gF, P, F, gP) { const u = usa(prg.guadagno); gl.bindFramebuffer(gl.FRAMEBUFFER, gF.f); gl.viewport(0, 0, 1, 1); gl.bindVertexArray(pieno);
    tx(0, P.t); gl.uniform1i(u.u_P, 0); tx(1, F.t); gl.uniform1i(u.u_F, 1); tx(2, gP.t); gl.uniform1i(u.u_gP, 2); gl.uniform1f(u.u_lP, P.liv - 1); gl.uniform1f(u.u_lF, F.liv - 1); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  return {
    gl, pronti, tessera, mettiTinta, mettiRho, metti, riserva, togli, insiemi, NL,
    /** Il guadagno di uno strato misurato nello stato di passaggio (vP: la vista del padre, vF del figlio, a bassa risoluzione). */
    misuraGuadagno(nomeF, nomeP, vP, vF) { strato(nomeP, vP, LA); strato(nomeF, vF, LB); calcolaGuadagno(guadagno(nomeF), LA, LB, nomeP === 'paesaggio' ? uno : guadagno(nomeP)); },
    /** Il fotogramma: il padre e, se pesa, il figlio; la fusione; la tonalità. */
    disegna(vP, vF, w, espo = 1) {
      const W = tela.width, H = tela.height; dimensiona(W, H); strato(vP.strato, vP, A); if (w > 0 && vF) strato(vF.strato, vF, Bt);
      const u = usa(prg.finale); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.bindVertexArray(pieno);
      tx(0, A.t); gl.uniform1i(u.u_A, 0); tx(1, Bt.t); gl.uniform1i(u.u_B, 1); tx(2, (vP.strato === 'paesaggio' ? uno : guadagno(vP.strato)).t); gl.uniform1i(u.u_gA, 2); tx(3, (vF && w > 0 ? guadagno(vF.strato) : uno).t); gl.uniform1i(u.u_gB, 3);
      gl.uniform1f(u.u_w, w > 0 && vF ? w : 0); gl.uniform1f(u.u_espo, espo); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
    },
  };
}
