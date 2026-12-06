// vista_pieno.js — LA VISTA DEL MEZZO PIENO: l'occhio dentro il bagno molecolare (bagno_pieno.js), pieno in ogni direzione
// fino all'orizzonte della profondità, senza scatola. Sostituisce la vista dei nanometri di prima (camera/atomi3d.js).
//
// · LA CAMERA gira attorno a un punto (bersaglio, in nm) a una distanza (dist, in nm), come in tutte le viste (navigazione.js): rotella verso
//   il punto sotto il cursore, trascinamento (spostare), maiuscolo o tasto destro (girare), W A S D R F. Tutto ciò che sta davanti al piano a «taglio» dall'occhio (poco prima del
//   bersaglio) è tolto PER MOLECOLA (per atomo nei solidi), come negli spaccati di Goodsell: si vedono molecole intere e,
//   nei cristalli, le file e i piani degli ioni; chi passa il taglio si rimpicciolisce in 0,6 Å (niente salti).
// · L'ORIZZONTE: dietro il taglio si va fino alla profondità che fa stare gli atomi del tronco di vista nel TETTO dichiarato
//   (IMPOSTAZIONI.tettoAtomi, sfere impostore istanziate); la profondità sfuma nel colore del mezzo (la finestra di sopra), non
//   nel nero: (1 − t)·e^(−3t) di trasparenza, t da 0 al taglio a 1 all'orizzonte. Il fondo è lo stesso colore.
// · IL COLORE (bagno_pieno.js tavolozzaOttica): ogni elemento ha il suo tono e la sua chiarezza attorno al colore di sopra (O
//   scuro, H chiaro, gli ioni coi loro toni), e la media pesata è esattamente il colore di sopra; ogni molecola si scosta un
//   poco (±8 %), il guscio d'idratazione degli ioni prende il loro tono. Ogni atomo pesa nel pixel con pesoDiscreto
//   (eredita.js) della sua grandezza a schermo (sotto il pixel è il colore di sopra), in luce lineare.
// · LA LUCE: chiaroscuro con media 1 su ogni disco (1 + 0,75·(n·l − ⅔·l_z)); l'ombra ambientale dallo schermo, a campioni
//   fissi (stabile, senza grana) e normalizzata sulla sua media; contorni neri per molecola. Ombra e contorni crescono con la
//   grandezza degli atomi a schermo (da 4 a 14 pixel): da lontano luce e colore si conservano.
// · LA QUALITÀ: si disegna a 2 pixel interni per pixel della pagina (ai pixel del dispositivo, o più fitto), poi la media
//   per area in luce lineare (niente scintillio).
// · LE ETICHETTE solo a richiesta (tasto I): la specie sotto il cursore e la legenda dei colori.
// · LE CELLE le fanno i fili (bagno_pieno.worker.js), le più vicine prima; il moto termico un filo a parte, solo nelle vicine.
//
// LE SCALE (una catena sola, ogni passaggio una fusione per grandezza a schermo con la luce conservata):
// · IL SOLIDO COME CAMPO (da lontano fino ai nanometri). Il cristallo non è più solo sfere: nel punto del piano di taglio si
//   valuta la sua densità come somma di Fourier sul reticolo reciproco (densita_resa.js fourierCristallo: i fattori di forma
//   dalla densità di quanti.js), nel sistema del grano del punto (grani e pori di bagno_pieno.js, gli stessi delle sfere), e
//   ogni termine si attenua di exp(−|g⊥|²σ²/2) (σ: mezzo pixel nel piano di taglio, il filtro del pixel) e di 1/(1 − i g∥ℓ):
//   l'integrale della luce lungo il raggio con uno spessore guardato ℓ (e^(−s/ℓ) dietro il taglio). ℓ è l'8 % dell'altezza
//   del campo (A MANO, come la profondità di campo di un obiettivo, che cresce col campo; almeno 1,5 Å): così da lontano
//   resta solo g = 0, il colore medio; quando il passo del reticolo supera il pixel compaiono i piani di bassi indici che
//   stanno di taglio (le frange, come in HRTEM: mineralogia_materia_condensata.md §4 e §6, frange a 10–30 nm); più vicino
//   gli atomi. Il colore è la media dei colori degli elementi pesata coi loro campi (Σ cₑWₑPₑ / Σ WₑPₑ, pesi della sezione
//   come la tavolozza: la media è il colore della fase), la luce è √D (D = Σ WₑPₑ, media 1). Ai confini di grano il
//   reticolo cambia orientamento. Le sfere del solido prendono il posto del campo quando gli atomi sono grandi sullo
//   schermo: peso del campo 1 fino a un diametro di 20 pixel della pagina, 0 da 60 (A MANO: la banda «atomi singoli»
//   di §6, 1–3 nm, a schermo pieno).
// · I LEGAMI A BASTONCINO (attorno ai 2 nm di schermo): fra atomi della stessa molecola, e fra cationi e anioni del solido, a
//   meno di 1,2 volte la somma dei raggi covalenti (Cordero e altri 2008): le lunghezze sono quelle vere della scena. Da 6 a
//   2 nm (un’ottava e mezza: a ogni scatto di rotella il raggio delle sfere cambia al più del 12 %) i bastoncini crescono da 0 a 0,16 Å di raggio e le sfere scendono a 0,25 del loro raggio (palla e bastoncino).
// · LA DENSITÀ ELETTRONICA (sotto ~300 pm di schermo): da 400 a 250 pm le sfere diventano la densità vera, la somma delle
//   densità di quanti.js degli atomi vicini (densita_resa.js, la promolecola), nel piano del bersaglio, con la stessa luce
//   della scala quantistica (laboratorio.js densitaQuanti: fasce per decade di log ρ e la superficie a 0,001 u.a.), il
//   colore di ogni punto quello dell'atomo che vi pesa di più. Avvicinandosi la camera va verso l'atomo più vicino al
//   bersaglio (lo scarto si riduce col quadrato della distanza sotto 1 nm): la scala quantistica, sotto, si apre centrata
//   proprio su quell'atomo, e la sua densità è la stessa.
// · LA LUCE CONSERVATA: ogni passo scrive anche un'immagine di riferimento (il colore piatto di ciò che si vede, senza luce,
//   ombra, contorni, fasce; da lontano la media della fase); le due immagini si riducono a un pixel (mipmap, poi la media di un livello di 32–63 texel) e un guadagno
//   per canale riporta la media dello schermo a quella del riferimento: la luce, l'ombra, i contorni e i passaggi di scala
//   sono correzioni a media nulla (la regola del figlio, «Generatore multiscala», §4 d). Il peso della media di fase λ va
//   da 0 a 3 nm a 1 da 8 nm di schermo (A MANO: sopra, sullo schermo ci sono migliaia di atomi; sotto, pochi, e ognuno
//   tiene il suo colore).
// · LA PROFONDITÀ DI CAMPO (facoltativa, Impostazioni → «profondità di campo»): una sfocatura leggera dalla mipmap, a fuoco
//   il bersaglio, cerchio di confusione 6·|1 − z_f/z| pixel (A MANO).
import { IMPOSTAZIONI, geometriaLeggera, grano, poro } from './bagno_pieno.js';
import { creaOrologio } from '../dinamica/orologio_bagno.js';
import { ELEMENTI as EL } from '../camera/elementi.js';
import { densitaElemento, tabellaRadiale, TABELLA, raggioCovalente, numeroAtomico } from './densita_resa.js';
import { creaRotella, creaContatore, zoomVerso, scalaCon } from '../camera/navigazione.js'; // la rotella, la stessa in tutte le viste

const LIN_GLSL = `vec3 lin(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 enc(vec3 c) { c = max(c, vec3(0.0)); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }`;
const VS = `#version 300 es
layout(location=0) in vec2 angolo; layout(location=1) in vec3 centro; layout(location=2) in float raggio; layout(location=3) in vec4 colore; layout(location=4) in vec3 ancora; layout(location=5) in vec4 rif;
uniform mat4 vista, proiezione; uniform float fpx, taglio, palla, lambda, nascondiSolido; uniform vec3 fondo;
out vec3 vCentro, vPunto, vColore, vRif; out float vRaggio, vId;
${LIN_GLSL}
float peso(float r) { if (r <= 0.0) return 0.0; float t = clamp(log2(r) + 0.5, 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
void main() {
  if (rif.a > 0.5 && nascondiSolido > 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } // (il solido è tutto campo)
  vec4 c = vista * vec4(centro, 1.0); float z = -c.z, za = -(vista * vec4(centro + ancora, 1.0)).z;
  // il taglio per MOLECOLA (per atomo nei solidi): chi ha il centro davanti al taglio non c'è; entro 0,6 Å dietro la
  // molecola intera si rimpicciolisce attorno al suo centro (niente salti, niente sezioni piatte di mezze molecole)
  float f = smoothstep(taglio, taglio + 0.6, za), r = raggio * f * palla;
  if (f <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  c.xyz += (1.0 - f) * (vista * vec4(ancora, 0.0)).xyz; z = -c.z;
  float d = length(c.xyz), k = r * d / sqrt(max(d * d - r * r, 1e-4)) * 1.12;
  vec3 p = c.xyz + vec3(angolo * k, 0.0);
  float w = peso(2.0 * r * fpx / max(z, 1e-3));            // pesoDiscreto della grandezza a schermo (soglia 1 pixel, un'ottava)
  vCentro = c.xyz; vPunto = p; vRaggio = r; vColore = mix(lin(fondo), lin(colore.rgb), w); vId = colore.a;
  vRif = mix(vColore, mix(lin(fondo), lin(rif.rgb), w), lambda);
  gl_Position = proiezione * vec4(p, 1.0);
}`;
const FS = `#version 300 es
precision highp float;
in vec3 vCentro, vPunto, vColore, vRif; in float vRaggio, vId;
uniform mat4 proiezione; uniform vec3 luce, fondo; uniform float taglio, orizzonte;
layout(location=0) out vec4 frag; layout(location=1) out vec4 fragR;
${LIN_GLSL}
void main() {
  vec3 dir = normalize(vPunto);
  float b = dot(dir, vCentro), h = b * b - dot(vCentro, vCentro) + vRaggio * vRaggio;
  if (h < 0.0) discard;
  vec3 p = dir * (b - sqrt(h)), n = (p - vCentro) / vRaggio;
  if (p.z > -1e-3) discard; // (l'occhio dentro la sfera: niente)
  // la luce: chiaroscuro con media 1 su ogni disco (la media di n·l sul disco è ⅔·l_z)
  float s = max(0.08, 1.0 + 0.75 * (dot(n, luce) - 0.6667 * luce.z));
  vec4 clip = proiezione * vec4(p, 1.0); gl_FragDepth = clip.z / clip.w * 0.5 + 0.5;
  float t = clamp((-p.z - taglio) / max(orizzonte - taglio, 1e-3), 0.0, 1.0), trasp = (1.0 - t) * exp(-3.0 * t);
  frag = vec4(enc(mix(lin(fondo), vColore * s, trasp)), vId);
  fragR = vec4(enc(mix(lin(fondo), vRif, trasp)), 1.0);
}`;
// I BASTONCINI: cilindri impostore (il raggio contro il cilindro, profondità esatta), metà col colore di ciascun atomo
const VS_L = `#version 300 es
layout(location=0) in vec2 angolo; layout(location=1) in vec3 pa; layout(location=2) in vec3 pb; layout(location=3) in float raggio; layout(location=4) in vec4 ca; layout(location=5) in vec4 cb;
uniform mat4 vista, proiezione;
out vec3 vA, vB, vPunto; out float vR; flat out vec4 vCa, vCb;
void main() {
  vec3 A = (vista * vec4(pa, 1.0)).xyz, B = (vista * vec4(pb, 1.0)).xyz; float r = raggio;
  vec3 u = B - A; float L = length(u);
  if (r <= 0.0 || L < 1e-4) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  u /= L; vec3 M = 0.5 * (A + B), v = cross(u, M); if (dot(v, v) < 1e-10) v = cross(u, vec3(0.0, 1.0, 0.0)); v = normalize(v);
  vec3 p = M + u * angolo.x * (0.5 * L + r) + v * angolo.y * r * 1.6 - normalize(M) * r;
  vA = A; vB = B; vPunto = p; vR = r; vCa = ca; vCb = cb;
  gl_Position = proiezione * vec4(p, 1.0);
}`;
const FS_L = `#version 300 es
precision highp float;
in vec3 vA, vB, vPunto; in float vR; flat in vec4 vCa, vCb;
uniform mat4 proiezione; uniform vec3 luce, fondo; uniform float taglio, orizzonte;
layout(location=0) out vec4 frag; layout(location=1) out vec4 fragR;
${LIN_GLSL}
void main() {
  vec3 d = normalize(vPunto), u = vB - vA; float L = length(u); u /= L;
  vec3 w = -vA, dp = d - dot(d, u) * u, wp = w - dot(w, u) * u;
  float a = dot(dp, dp), b = 2.0 * dot(dp, wp), c = dot(wp, wp) - vR * vR, h = b * b - 4.0 * a * c;
  if (h < 0.0 || a < 1e-12) discard;
  float t = (-b - sqrt(h)) / (2.0 * a); vec3 p = t * d; float s = dot(p - vA, u);
  if (t <= 0.0 || s < 0.0 || s > L) discard;
  vec3 n = normalize((p - vA) - s * u);
  float sh = max(0.08, 1.0 + 0.75 * (dot(n, luce) - 0.6667 * luce.z));
  vec4 cc = s < 0.5 * L ? vCa : vCb;
  vec4 clip = proiezione * vec4(p, 1.0); gl_FragDepth = clip.z / clip.w * 0.5 + 0.5;
  float tt = clamp((-p.z - taglio) / max(orizzonte - taglio, 1e-3), 0.0, 1.0), trasp = (1.0 - tt) * exp(-3.0 * tt);
  frag = vec4(enc(mix(lin(fondo), lin(cc.rgb) * sh, trasp)), cc.a);
  fragR = vec4(enc(mix(lin(fondo), lin(cc.rgb), trasp)), 0.0);
}`;
const VS_PIENO = `#version 300 es
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
// IL SOLIDO COME CAMPO (vedi in cima): nel punto del piano di taglio, il grano (il seme più vicino fra i 27 della griglia
// dei grani), il poro (se il punto è nel poro, qui non c'è solido), la somma di Fourier nel sistema del grano.
const MAXG = 160;
const FS_FOURIER = `#version 300 es
precision highp float; precision highp sampler2D;
uniform vec2 schermo; uniform vec3 occhio, dx, su, ind; uniform float tx, ty, taglio, sigma, ell;
uniform sampler2D grani, pori, coeff; uniform ivec3 gOrig, gDim, pOrig, pDim; uniform float Lg, Lp, rp; uniform int nG;
uniform vec3 cEl[4]; uniform vec4 Wel; uniform int conPori;
out vec4 frag;
vec4 grano(int i, int t) { int q = 4 * i + t; return texelFetch(grani, ivec2(q % 1024, q / 1024), 0); }
void main() {
  vec2 ndc = gl_FragCoord.xy / schermo * 2.0 - 1.0;
  vec3 d = normalize(-ind + ndc.x * tx * dx + ndc.y * ty * su); float t = taglio / dot(d, -ind); vec3 x0 = occhio + t * d;
  if (conPori == 1) { ivec3 c = ivec3(floor(x0 / Lp)) - pOrig; float m = 1e30;
    for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) for (int e = -1; e <= 1; e++) { ivec3 q = c + ivec3(a, b, e); if (any(lessThan(q, ivec3(0))) || any(greaterThanEqual(q, pDim))) continue;
      int i = (q.z * pDim.y + q.y) * pDim.x + q.x; vec3 p = texelFetch(pori, ivec2(i % 1024, i / 1024), 0).xyz - x0; m = min(m, dot(p, p)); }
    if (m < rp * rp) { frag = vec4(0.0); return; } }
  ivec3 c = ivec3(floor(x0 / Lg)) - gOrig; float m = 1e30; int best = -1;
  for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) for (int e = -1; e <= 1; e++) { ivec3 q = c + ivec3(a, b, e); if (any(lessThan(q, ivec3(0))) || any(greaterThanEqual(q, gDim))) continue;
    int i = (q.z * gDim.y + q.y) * gDim.x + q.x; vec3 p = grano(i, 0).xyz - x0; float dd = dot(p, p); if (dd < m) { m = dd; best = i; } }
  if (best < 0) { frag = vec4(0.0); return; }
  vec3 seme = grano(best, 0).xyz; vec4 r0 = grano(best, 1), r1 = grano(best, 2), r2 = grano(best, 3);
  vec3 v = x0 - seme, u = r0.xyz * v.x + r1.xyz * v.y + r2.xyz * v.z + vec3(r0.w, r1.w, r2.w), dl = r0.xyz * d.x + r1.xyz * d.y + r2.xyz * d.z;
  vec4 P = Wel;
  for (int k = 0; k < ${MAXG}; k++) { if (k >= nG) break;
    vec3 g = texelFetch(coeff, ivec2(k, 0), 0).xyz; vec4 re = texelFetch(coeff, ivec2(k, 1), 0), im = texelFetch(coeff, ivec2(k, 2), 0);
    float gp = dot(g, dl), g2 = dot(g, g), att = exp(-0.5 * max(g2 - gp * gp, 0.0) * sigma * sigma); if (att < 1e-4) continue;
    float gam = gp * ell, den = 1.0 + gam * gam, kr = att / den, ki = att * gam / den, ph = dot(g, u), cs = cos(ph), sn = sin(ph);
    P += 2.0 * ((re * kr - im * ki) * cs - (re * ki + im * kr) * sn); }
  float D = P.x + P.y + P.z + P.w; vec4 Pp = max(P, vec4(0.0)); float Dp = Pp.x + Pp.y + Pp.z + Pp.w;
  vec3 C = Dp > 1e-6 ? (cEl[0] * Pp.x + cEl[1] * Pp.y + cEl[2] * Pp.z + cEl[3] * Pp.w) / Dp : (cEl[0] * Wel.x + cEl[1] * Wel.y + cEl[2] * Wel.z + cEl[3] * Wel.w);
  frag = vec4(C, clamp(sqrt(max(D, 0.0)), 0.06, 2.4));
}`;
// IL PASSO DOPO: la media per area (luce lineare); l'OMBRA AMBIENTALE dallo schermo (24 campioni fissi su una spirale di
// 5,5 Å: niente rumore, stabile da un fotogramma all'altro; occlude chi sta davanti da 0,3 a 8 Å); i CONTORNI neri per
// molecola (l'indice della molecola nell'alfa: la linea sta sul bordo della molecola davanti; il solido è una molecola sola)
// e ai salti di profondità di oltre 3 Å. Ombra e contorni crescono con la grandezza degli atomi a schermo (da 4 a 14 pixel)
// e sfumano con la nebbia. Poi il campo del solido (fusione wF) e la densità elettronica (fusione wRho). Due uscite: il
// colore e il riferimento (luce lineare), che il passo finale confronta sulle loro medie.
const MAXA = 48;
const FS_DOPO = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D colore, rifer, prof, campo, tab; uniform int k, conCampo, nAt, nTab, codifica; uniform float vicino, lontano, fpx, taglio, orizzonte, spessore, wF, lambda, wRho, zPiano, tx, ty, tl0, tl1;
uniform vec3 fondo, mediaSolido; uniform vec2 schermo; uniform vec3 atP[${MAXA}], atC[${MAXA}]; uniform float atT[${MAXA}];
layout(location=0) out vec4 fragC; layout(location=1) out vec4 fragR;
${LIN_GLSL}
float zDi(ivec2 q) { float d = texelFetch(prof, q, 0).r; if (d >= 1.0) return 1e9; float z = d * 2.0 - 1.0; return 2.0 * vicino * lontano / (lontano + vicino - z * (lontano - vicino)); }
float log10rho(int riga, float r) { float u = (log2(max(r, 1e-6)) - tl0) / (tl1 - tl0) * 255.0; if (u >= 255.0) return -40.0; u = max(u, 0.0); int i = int(floor(u)); float f = u - float(i);
  return mix(texelFetch(tab, ivec2(i, riga), 0).r, texelFetch(tab, ivec2(min(i + 1, 255), riga), 0).r, f); }
// la luce della scala quantistica (laboratorio.js densitaQuanti), ρ in e/Å³: fasce per decade e la superficie a 0,001 u.a.
float luceQ(float L) { float x = (L - 27.8292) / (44.2041 - 27.8292); if (x < -0.15) return 0.0; return clamp(0.12 + 0.5 * x, 0.0, 1.0) * (0.82 + 0.18 * cos(6.2831853 * L)); }
void main() {
  ivec2 o = ivec2(gl_FragCoord.xy) * k; vec3 m = vec3(0.0), mr = vec3(0.0); float zmin = 1e9;
  for (int y = 0; y < k; y++) for (int x = 0; x < k; x++) { ivec2 q = o + ivec2(x, y); m += lin(texelFetch(colore, q, 0).rgb); mr += lin(texelFetch(rifer, q, 0).rgb); zmin = min(zmin, zDi(q)); }
  m /= float(k * k); mr /= float(k * k);
  ivec2 c0 = o + ivec2(k / 2); float z0 = zDi(c0), id0 = texelFetch(colore, c0, 0).a;
  float apx = 3.0 * fpx / max(zmin, 1e-3), grande = smoothstep(4.0, 14.0, apx), t = clamp((zmin - taglio) / max(orizzonte - taglio, 1e-3), 0.0, 1.0), trasp = zmin > 1e8 ? 0.0 : (1.0 - t) * exp(-3.0 * t);
  // i contorni alla Illustrate (Goodsell, Autin e Olson 2019, Structure 27:1716; resa_da_vicino.md §3): si CONTANO i vicini
  // diversi, su due anelli di 8 (a 1 e 2 volte lo spessore), per salto di profondità (> 3 Å) o per molecola diversa (solo
  // dal lato davanti); fino a 2 il pixel resta, da 7 è nero, in mezzo grigio (le loro soglie ~3 e ~8, qui su 16 vicini).
  float conta = 0.0;
  for (int i = 0; i < 16; i++) { float a = float(i) * 0.785398 + (i < 8 ? 0.0 : 0.3927); ivec2 q = c0 + ivec2(round(vec2(cos(a), sin(a)) * spessore * (i < 8 ? 1.0 : 2.0))); float zq = zDi(q), idq = texelFetch(colore, q, 0).a;
    conta += max(step(3.0, zq - z0), (abs(idq - id0) > 0.002 && zq > z0 - 0.4) ? 1.0 : 0.0); }
  float linea = clamp((conta - 2.0) / 5.0, 0.0, 1.0);
  float occ = 0.0, R = clamp(5.5 * fpx / max(z0, 1e-3), 1.0, 90.0 * float(k));
  if (z0 < 1e8) for (int i = 0; i < 24; i++) { float u = (float(i) + 0.5) / 24.0, a = float(i) * 2.39996; ivec2 q = c0 + ivec2(round(vec2(cos(a), sin(a)) * sqrt(u) * R));
    float dz = z0 - zDi(q); occ += step(0.3, dz) * (1.0 - smoothstep(4.0, 8.0, dz)); }
  occ /= 24.0; float forza = grande * trasp, ao = (1.0 - forza * occ) / (1.0 - forza * 0.3);
  vec3 c = m * ao; c = mix(c, c * 0.12, 0.85 * linea * grande * trasp); vec3 r = mr;
  // il solido come campo, dove il punto del taglio è nel solido e davanti non c'è una molecola del fluido
  if (conCampo == 1 && wF > 0.0) { vec4 F = texelFetch(campo, ivec2(gl_FragCoord.xy), 0);
    if (F.a > 0.0) { bool fluido = id0 > 1.5 / 255.0 && z0 < 1e8; // (una molecola del fluido sul bordo di un poro)
      float a = fluido ? 0.0 : wF; c = mix(c, F.rgb * F.a, a); r = mix(r, mix(F.rgb, mediaSolido, lambda), a); } }
  // la densità elettronica nel piano del bersaglio
  if (wRho > 0.0 && nAt > 0) { vec2 ndc = gl_FragCoord.xy / schermo * 2.0 - 1.0; vec3 p = vec3(ndc.x * tx * zPiano, ndc.y * ty * zPiano, -zPiano);
    float rho = 0.0; vec3 cr = vec3(0.0);
    for (int i = 0; i < ${MAXA}; i++) { if (i >= nAt) break; float l = log10rho(int(atT[i]), length(p - atP[i])); if (l < -12.0) continue; float q = pow(10.0, l); rho += q; cr += atC[i] * q; }
    vec3 cd = rho > 0.0 ? cr / rho : fondo; float L = log2(max(rho, 1e-30)) * 0.30103 + 30.0, e = luceQ(L) + 0.35 * exp(-pow(rho / 0.0067483 - 1.0, 2.0) / 0.02);
    c = mix(c, 4.0 * cd * e, wRho); r = mix(r, cd, wRho); } // (×4: la luce media delle fasce è ~¼; la scala la rifà il guadagno, che così resta vicino a 1 e non tocca il suo limite di ×3)
  if (codifica == 1) { c = enc(c); r = enc(r); }
  fragC = vec4(c, zmin); fragR = vec4(r, 1.0);
}`;
// LA MEDIA dello schermo e del riferimento: la media di tutti i texel di un livello delle mipmap di 32–63 texel di lato
// (la cima 1×1 non basta: con i lati dispari ogni dimezzamento lascia fuori l'ultima riga o colonna, e da 3×3 a 1×1 la
// media copre solo i 4/9 dello schermo in alto a sinistra; a 32–63 texel quello che resta fuori è sotto il 2 %).
const FS_MEDIA = `#version 300 es
precision highp float;
uniform sampler2D fin, rif; uniform int liv, codifica;
layout(location=0) out vec4 fragF; layout(location=1) out vec4 fragR;
${LIN_GLSL}
void main() {
  ivec2 s = textureSize(fin, liv); vec3 mf = vec3(0.0), mr = vec3(0.0);
  for (int y = 0; y < 64; y++) { if (y >= s.y) break; for (int x = 0; x < 64; x++) { if (x >= s.x) break;
    vec3 f = texelFetch(fin, ivec2(x, y), liv).rgb, r = texelFetch(rif, ivec2(x, y), liv).rgb; if (codifica == 1) { f = lin(f); r = lin(r); } mf += f; mr += r; } }
  float n = float(s.x * s.y); mf /= n; mr /= n; if (codifica == 1) { mf = enc(mf); mr = enc(mr); }
  fragF = vec4(mf, 1.0); fragR = vec4(mr, 1.0);
}`;
// IL PASSO FINALE: il guadagno per canale (media del riferimento / media del colore, dal passo della media) e, se chiesta,
// la profondità di campo; poi sRGB.
const FS_FINE = `#version 300 es
precision highp float;
uniform sampler2D fin, medF, medR; uniform int codifica, dof; uniform vec2 schermo; uniform float zFuoco, cerchio;
out vec4 frag;
${LIN_GLSL}
vec3 dec(vec3 c) { return codifica == 1 ? lin(c) : c; }
void main() {
  ivec2 q = ivec2(gl_FragCoord.xy); vec3 mf = dec(texelFetch(medF, ivec2(0), 0).rgb), mr = dec(texelFetch(medR, ivec2(0), 0).rgb);
  vec3 g = clamp(mr / max(mf, vec3(1e-5)), vec3(1.0 / 3.0), vec3(3.0)); if (mf.r + mf.g + mf.b < 3e-5) g = vec3(1.0);
  vec4 c0 = texelFetch(fin, q, 0); vec3 c = dec(c0.rgb);
  if (dof == 1 && codifica == 0) { float z = c0.a, coc = cerchio * abs(1.0 - zFuoco / max(z, 1e-3)); if (z > 1e8) coc = cerchio;
    float lod = clamp(log2(max(coc, 1.0)), 0.0, 4.0); if (lod > 0.0) c = textureLod(fin, gl_FragCoord.xy / schermo, lod).rgb; }
  frag = vec4(enc(c * g), 1.0);
}`;
function programma(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error('vista_pieno: ' + gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const nome = gl.getActiveUniform(p, i).name; u[nome] = gl.getUniformLocation(p, nome); }
  return { p, u };
}
const ZDI = (e) => EL[e[0] + e.slice(1).toLowerCase()]?.Z ?? 0;

export function creaVistaPieno(tela, opzioni = {}) {
  const O = { ...IMPOSTAZIONI, ...opzioni }, gl = tela.getContext('webgl2', { antialias: false, alpha: false, depth: false, preserveDrawingBuffer: !!O.conserva });
  if (!gl) throw new Error('vista_pieno: WebGL2 non c\'è');
  // (i bersagli a virgola mobile servono alle medie esatte e al campo del solido; senza, i colori in 8 bit codificati sRGB e niente campo)
  const flot = !!gl.getExtension('EXT_color_buffer_float');
  const S = programma(gl, VS, FS), D = programma(gl, VS_PIENO, FS_DOPO), Fo = programma(gl, VS_PIENO, FS_FOURIER), Fi = programma(gl, VS_PIENO, FS_FINE), Le = programma(gl, VS_L, FS_L), Me = programma(gl, VS_PIENO, FS_MEDIA);
  const vao = gl.createVertexArray(), bufQ = gl.createBuffer(), bufP = gl.createBuffer(), bufR = gl.createBuffer(), bufC = gl.createBuffer(), bufA = gl.createBuffer(), bufRif = gl.createBuffer();
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, bufQ); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const ist = (l, b, n, t, nm, passo = 0, off = 0) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, nm, passo, off); gl.vertexAttribDivisor(l, 1); };
  ist(1, bufP, 3, gl.FLOAT, false); ist(2, bufR, 1, gl.FLOAT, false); ist(3, bufC, 4, gl.UNSIGNED_BYTE, true); ist(4, bufA, 3, gl.FLOAT, false); ist(5, bufRif, 4, gl.UNSIGNED_BYTE, true); gl.bindVertexArray(null);
  // i bastoncini: per istanza a (3), b (3), raggio (1) in Float32 e i due colori in byte
  const vaoL = gl.createVertexArray(), bufLf = gl.createBuffer(), bufLc = gl.createBuffer();
  gl.bindVertexArray(vaoL); gl.bindBuffer(gl.ARRAY_BUFFER, bufQ); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  ist(1, bufLf, 3, gl.FLOAT, false, 28, 0); ist(2, bufLf, 3, gl.FLOAT, false, 28, 12); ist(3, bufLf, 1, gl.FLOAT, false, 28, 24); ist(4, bufLc, 4, gl.UNSIGNED_BYTE, true, 8, 0); ist(5, bufLc, 4, gl.UNSIGNED_BYTE, true, 8, 4); gl.bindVertexArray(null);
  const cam = { yaw: 0, pitch: 0, dist: 10, bersaglio: [0, 0, 0], fov: 0.6 };
  let W = 0, H = 0, k = 1, fbo = null, texC = null, texR = null, texD = null, fboF = null, texF = null, fboP = null, texFin = null, texRif = null, fboM = null, texMF = null, texMR = null, livelli = 1, n = 0, M = null, fondo = [128, 128, 128], tav = null, gen = 0, sporco = true, ricostruisci = false, giro = 0, vivo = true;
  let fou = null, geo = null, texCoeff = null, texGrani = null, texPori = null, chiaveGeo = '', infoGeo = null, texTab = null, righeTab = new Map(), nLegami = 0, ultimiPesi = {};
  let dof = O.profondita ?? (() => { try { return localStorage.getItem('sy-profondita') === '1'; } catch { return false; } })();
  const celle = new Map(), richieste = new Set(), vicineMoto = new Set(); let volute = [], orizzonteVero = 0, ultimaScelta = 0, tempi = [], ascoltatore = null;
  const fili = [], nGen = Math.max(1, Math.min(4, (globalThis.navigator?.hardwareConcurrency || 4) - 2));
  // I FILI DEL MOTO: le celle del moto divise fra nMoto fili (bagno_pieno.worker.js, mia()); nMoto è un'impostazione di
  // calcolo (A MANO, dichiarata: quanti core usare), non cambia il risultato.
  let filiMoto = [], attesi = 0; const codaMoto = [], nMoto = Math.max(1, Math.min(4, (globalThis.navigator?.hardwareConcurrency || 4) - 2));

  const parametri = (t, filtro = gl.NEAREST) => { for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, filtro], [gl.TEXTURE_MAG_FILTER, filtro === gl.NEAREST ? gl.NEAREST : gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v); return t; };
  function dimensiona() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3), w = Math.max(1, Math.round(tela.clientWidth * dpr)), h = Math.max(1, Math.round(tela.clientHeight * dpr)), kk = Math.max(1, Math.round(2 / dpr));
    if (w === W && h === H && kk === k && fbo) return; W = w; H = h; k = kk; tela.width = w; tela.height = h;
    for (const t of [texC, texR, texD, texF, texFin, texRif, texMF, texMR]) if (t) gl.deleteTexture(t); for (const f of [fbo, fboF, fboP, fboM]) if (f) gl.deleteFramebuffer(f);
    const tex = (fi, f, t, ww, hh) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, fi, ww, hh, 0, f, t, null); return parametri(x); };
    texC = tex(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, w * k, h * k); texR = tex(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, w * k, h * k); texD = tex(gl.DEPTH_COMPONENT32F, gl.DEPTH_COMPONENT, gl.FLOAT, w * k, h * k);
    fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texC, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, texR, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, texD, 0);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    if (flot) { texF = tex(gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, w, h); fboF = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fboF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texF, 0); }
    // il colore e il riferimento a mipmap (per la media e la profondità di campo) e le loro medie 1×1
    livelli = Math.floor(Math.log2(Math.max(w, h))) + 1;
    const conMip = () => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, livelli, flot ? gl.RGBA16F : gl.RGBA8, w, h); return parametri(x, gl.LINEAR_MIPMAP_LINEAR); };
    texFin = conMip(); texRif = conMip();
    fboP = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fboP); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texFin, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, texRif, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    texMF = flot ? tex(gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, 1, 1) : tex(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, 1, 1); texMR = flot ? tex(gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, 1, 1) : tex(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, 1, 1);
    fboM = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fboM); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texMF, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, texMR, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); sporco = true;
  }
  // la base della camera: righe = destra, su, indietro (in Å); l'occhio
  function base() {
    const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    const dx = [cy, 0, -sy], su = [sy * sp, cp, cy * sp], ind = [sy * cp, -sp, cy * cp], b = cam.bersaglio.map((v) => v * 10), d = cam.dist * 10;
    return { dx, su, ind, occhio: [0, 1, 2].map((e) => b[e] + d * ind[e]), b, d };
  }
  // IL TAGLIO sta FERMO NELLA MATERIA mentre si cambia scala: 3 Å davanti al bersaglio (circa un diametro di molecola d'acqua,
  // O–O 2,8 Å: la molecola del bersaglio resta intera; A MANO, dichiarato), a ogni distanza. Prima era 8 % della distanza
  // (d − max(3, 0,08·d)): a ogni scatto di rotella il piano scivolava nel mezzo di 0,08·Δd (a 11,5 nm ≈ 1 Å, un terzo di
  // strato di molecole) e toglieva proprio le molecole davanti, le più grandi: nel mare il 20 % dello schermo cambiava a ogni
  // scatto fra 12 e 8 nm (prove/bagno_resa2/foto.mjs). Lo zoom cambia solo la scala, non ciò che si guarda.
  const taglioDi = (d) => Math.max(0.05, d - 3); // (Å)
  // ---------- quali celle: il tronco di vista tra il taglio e l'orizzonte, le vicine al bersaglio prima, fino al tetto
  function scegli() {
    if (!M) return; const B = base(), L = M.L, ty = Math.tan(cam.fov / 2), tx = ty * (W / Math.max(H, 1)), z0 = taglioDi(B.d), V1 = (4 / 3) * tx * ty;
    const z1 = Math.min(Math.cbrt(z0 ** 3 + O.tettoAtomi / Math.max(M.rho, 1e-12) / V1), Math.cbrt(z0 ** 3 + (O.celleMassime * L ** 3) / V1), z0 + 4000);
    const ang = []; for (const z of [Math.max(0, z0 - 2 * L), z1]) for (const sx of [-1, 1]) for (const sy of [-1, 1]) ang.push([0, 1, 2].map((e) => B.occhio[e] - z * B.ind[e] + sx * z * tx * B.dx[e] + sy * z * ty * B.su[e]));
    const lo = [0, 1, 2].map((e) => Math.floor(Math.min(...ang.map((p) => p[e])) / L)), hi = [0, 1, 2].map((e) => Math.floor(Math.max(...ang.map((p) => p[e])) / L)), rc = L * 0.8661, lista = [];
    if ((hi[0] - lo[0] + 1) * (hi[1] - lo[1] + 1) * (hi[2] - lo[2] + 1) > 2e6) return;
    for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let l = lo[2]; l <= hi[2]; l++) {
      const c = [(i + 0.5) * L - B.occhio[0], (j + 0.5) * L - B.occhio[1], (l + 0.5) * L - B.occhio[2]], z = -(c[0] * B.ind[0] + c[1] * B.ind[1] + c[2] * B.ind[2]);
      if (z + rc < z0 - 2 * L || z - rc > z1) continue; const x = c[0] * B.dx[0] + c[1] * B.dx[1] + c[2] * B.dx[2], y = c[0] * B.su[0] + c[1] * B.su[1] + c[2] * B.su[2];
      if (Math.abs(x) > Math.max(z, 0) * tx + rc * 1.2 || Math.abs(y) > Math.max(z, 0) * ty + rc * 1.2) continue;
      lista.push([i, j, l, Math.hypot(c[0] + B.occhio[0] - B.b[0], c[1] + B.occhio[1] - B.b[1], c[2] + B.occhio[2] - B.b[2]) + 0.25 * Math.max(0, z - z0)]); }
    lista.sort((a, b) => a[3] - b[3]); let atteso = 0; const per = M.rho * L ** 3; volute = [];
    for (const c of lista) { if (atteso > O.tettoAtomi || volute.length >= O.celleMassime) break; volute.push(c); atteso += per; }
    const vuole = new Set(volute.map((c) => `${c[0]},${c[1]},${c[2]}`));
    for (const ch of [...celle.keys()]) if (!vuole.has(ch)) { celle.delete(ch); ricostruisci = true; }
    for (const ch of [...richieste]) if (!vuole.has(ch)) richieste.delete(ch);
    const mancano = volute.filter((c) => { const ch = `${c[0]},${c[1]},${c[2]}`; return !celle.has(ch); }); gen++;
    const per_filo = fili.map(() => []); for (const c of mancano) { per_filo[Math.abs(((c[0] >> 2) * 73856093) ^ ((c[1] >> 2) * 19349663) ^ ((c[2] >> 2) * 83492791)) % fili.length].push(c.slice(0, 3)); richieste.add(`${c[0]},${c[1]},${c[2]}`); }
    fili.forEach((f, q) => f.postMessage({ tipo: 'celle', lista: per_filo[q], gen }));
    orizzonteVero = z1; B.z1 = z1;
    // il moto: le celle che toccano la sfera del moto attorno al bersaglio
    const R = O.raggioMoto, mo = []; for (const c of volute) { const d = Math.hypot((c[0] + 0.5) * L - B.b[0], (c[1] + 0.5) * L - B.b[1], (c[2] + 0.5) * L - B.b[2]); if (d < R + rc) mo.push(c.slice(0, 3)); }
    const nuove = new Set(mo.map((c) => c.join(','))); for (const ch of vicineMoto) if (!nuove.has(ch)) { const C = celle.get(ch); if (C) { C.pos = C.casa.slice(); ricostruisci = true; } } vicineMoto.clear(); for (const ch of nuove) vicineMoto.add(ch);
    for (const f of filiMoto) f.postMessage({ tipo: 'moto', lista: mo, centro: B.b, raggio: R });
  }
  // il colore di ogni atomo: la tavolozza (fase|elemento) con un piccolo scarto di chiarezza e di tono da molecola a molecola
  // (±8 % e ±3 %, media nulla: si colgono le singole molecole e la media non cambia); le molecole d'acqua del primo guscio di
  // uno ione sciolto (O entro 3,2 Å da un catione, H entro 3,0 Å da un anione: le distanze di prima coordinazione, Ohtaki e
  // Radnai 1993) prendono per il 35 % il colore dello ione: il guscio d'idratazione si vede. L'alfa porta l'indice della
  // molecola (per atomo nei solidi), per i contorni; «ancora» va dall'atomo al centro della sua molecola, per il taglio.
  const CATIONI = new Set(['NA', 'K', 'MG', 'CA', 'FE', 'MN', 'ZN', 'CU']), ANIONI = new Set(['CL', 'BR', 'F', 'I']);
  const mescola = (x) => { x = Math.imul(x ^ (x >>> 16), 0x45d9f3b); x = Math.imul(x ^ (x >>> 16), 0x45d9f3b); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
  function riceviCella(d) {
    if (!richieste.has(d.ch)) return; richieste.delete(d.ch);
    const N = d.n, nc = d.nomi.length, col = new Uint8Array(4 * N), rif = new Uint8Array(4 * N), anc = new Float32Array(3 * N), cx = new Float64Array(3 * nc), cn = new Uint32Array(nc), P = d.pos;
    for (let a = 0; a < N; a++) { const q = d.corpo[a]; if (q < 0) continue; cx[3 * q] += P[3 * a]; cx[3 * q + 1] += P[3 * a + 1]; cx[3 * q + 2] += P[3 * a + 2]; cn[q]++; }
    const guscio = new Map();
    for (let a = 0; a < N; a++) { const q = d.corpo[a], e = d.el[a]; if (q < 0 || cn[q] !== 1 || M?.fasi[d.fase[a]]?.stato !== 'liquido' || !(CATIONI.has(e) || ANIONI.has(e))) continue;
      const cat = CATIONI.has(e), cerca = cat ? 'O' : 'H', r2 = cat ? 3.2 ** 2 : 3.0 ** 2, ci = tav?.colori[`${d.fase[a]}|${e}`];
      for (let b = 0; b < N; b++) { const qb = d.corpo[b]; if (qb < 0 || qb === q || d.el[b] !== cerca || d.nomi[qb] !== 'H2O') continue;
        if ((P[3 * b] - P[3 * a]) ** 2 + (P[3 * b + 1] - P[3 * a + 1]) ** 2 + (P[3 * b + 2] - P[3 * a + 2]) ** 2 < r2 && ci) guscio.set(qb, ci); } }
    const sale = (d.i * 73856093) ^ (d.j * 19349663) ^ (d.k * 83492791);
    for (let a = 0; a < N; a++) { const q = d.corpo[a], base = tav?.colori[`${d.fase[a]}|${d.el[a]}`] || fondo, u = mescola(sale ^ (q >= 0 ? q * 2654435761 : (a + 1) * 40503)), v = mescola((u * 4294967296) ^ 0x9e3779b9);
      const g = guscio.get(q), f = q >= 0 ? 1 + 0.16 * (u - 0.5) : 1, tono = q >= 0 ? 0.06 * (v - 0.5) : 0;
      for (let e = 0; e < 3; e++) { const c = g ? 0.65 * base[e] + 0.35 * g[e] : base[e]; col[4 * a + e] = Math.max(0, Math.min(255, Math.round(c * f * (1 + (e === 0 ? tono : e === 2 ? -tono : 0))))); }
      // l'indice per i contorni: 1 per tutto il solido (una molecola sola: i contorni solo ai salti di profondità), 2–254 per le molecole
      col[4 * a + 3] = q >= 0 ? 2 + Math.floor(u * 253) : 1;
      // il riferimento: la media della fase (tavolozzaOttica medie), e se l'atomo è del reticolo (il campo del solido lo sostituisce)
      const mf = tav?.medie?.[d.fase[a]] || fondo; for (let e = 0; e < 3; e++) rif[4 * a + e] = mf[e]; rif[4 * a + 3] = q < 0 ? 255 : 0;
      if (q >= 0) for (let e = 0; e < 3; e++) anc[3 * a + e] = cx[3 * q + e] / cn[q] - P[3 * a + e]; }
    celle.set(d.ch, { ...d, casa: d.pos, pos: d.pos.slice(), col, rif, anc, nAtomi: cn }); ricostruisci = true; tempiCella.push(d.ms);
  }
  const tempiCella = [];
  let offset = new Map();
  function carica() { // i buffer delle istanze: tutte le celle in fila
    let N = 0; for (const c of celle.values()) N += c.n; const P = new Float32Array(3 * N), R = new Float32Array(N), C = new Uint8Array(4 * N), A = new Float32Array(3 * N), Rf = new Uint8Array(4 * N); let a = 0; offset = new Map();
    for (const [ch, c] of celle) { offset.set(ch, a); P.set(c.pos, 3 * a); R.set(c.raggio, a); C.set(c.col, 4 * a); A.set(c.anc, 3 * a); Rf.set(c.rif, 4 * a); a += c.n; }
    gl.bindBuffer(gl.ARRAY_BUFFER, bufP); gl.bufferData(gl.ARRAY_BUFFER, P, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, bufR); gl.bufferData(gl.ARRAY_BUFFER, R, gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, bufC); gl.bufferData(gl.ARRAY_BUFFER, C, gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, bufA); gl.bufferData(gl.ARRAY_BUFFER, A, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufRif); gl.bufferData(gl.ARRAY_BUFFER, Rf, gl.STATIC_DRAW);
    n = N; ricostruisci = false; sporco = true;
  }
  let ultimoMoto = 0;
  const orologio = creaOrologio(); // (AGGANCIO della dinamica: dinamica/orologio_bagno.js, il tempo (secondo, τ) del bagno)
  function moto(d) { codaMoto.push(d); attesi = Math.max(0, attesi - 1); sporco = true; }
  function applicaMoto() {
    if (!codaMoto.length) return; gl.bindBuffer(gl.ARRAY_BUFFER, bufP);
    for (const d of codaMoto.splice(0)) for (const m of d.celle) { const c = celle.get(m.ch); if (!c || !vicineMoto.has(m.ch) || m.pos.length !== c.pos.length) continue; c.pos = m.pos; const o = offset.get(m.ch); if (o != null && !ricostruisci) gl.bufferSubData(gl.ARRAY_BUFFER, 12 * o, m.pos); }
  }
  const liscio = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const tex32 = (dati, w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, dati); return parametri(t); };
  // ---------- il campo del solido: i coefficienti (una volta per luogo), i grani e i pori attorno al piano di taglio
  function preparaCampo(F) {
    if (texCoeff) gl.deleteTexture(texCoeff); texCoeff = null; fou = F; if (!F || !flot) return;
    const nG = Math.min(F.n, MAXG), d = new Float32Array(4 * nG * 3);
    for (let q = 0; q < nG; q++) { d.set([F.g[3 * q], F.g[3 * q + 1], F.g[3 * q + 2], 0], 4 * q); d.set(F.re.slice(4 * q, 4 * q + 4), 4 * (nG + q)); d.set(F.im.slice(4 * q, 4 * q + 4), 4 * (2 * nG + q)); }
    texCoeff = tex32(d, nG, 3); fou.nG = nG; fou.cLin = [0, 1, 2, 3].map((q) => (F.colori[q] || [0, 0, 0]).map((v) => lin8(v))); fou.mLin = F.media.map(lin8);
  }
  const lin8 = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  // la scatola delle celle (di lato L) attorno ai punti, più una cella: → { o (origine), n (dimensioni) }
  const scatola = (punti, L) => { const lo = [0, 1, 2].map((e) => Math.floor(Math.min(...punti.map((p) => p[e])) / L) - 1), hi = [0, 1, 2].map((e) => Math.floor(Math.max(...punti.map((p) => p[e])) / L) + 1); return { o: lo, n: hi.map((h, e) => h - lo[e] + 1) }; };
  function aggiornaGeometria(B, z0, tx, ty) {
    if (!fou || !geo) return false;
    const ang = []; for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const d = [0, 1, 2].map((e) => -B.ind[e] + sx * tx * B.dx[e] + sy * ty * B.su[e]), dn = Math.hypot(...d), t = z0 / (-(d[0] * B.ind[0] + d[1] * B.ind[1] + d[2] * B.ind[2]) / dn); ang.push([0, 1, 2].map((e) => B.occhio[e] + (t * d[e]) / dn)); }
    const sg = scatola(ang, geo.Lg), sp = geo.rp > 0 ? scatola(ang, geo.Lp) : null, ng = sg.n[0] * sg.n[1] * sg.n[2], np = sp ? sp.n[0] * sp.n[1] * sp.n[2] : 0;
    if (ng > 60000 || np > 60000) return false; // (troppe celle: il campo si spegne, restano le sfere)
    const ch = `${sg.o}|${sg.n}|${sp?.o}|${sp?.n}`; if (ch === chiaveGeo) return true; chiaveGeo = ch;
    const A = geo.A, righe = Math.ceil((4 * ng) / 1024), dg = new Float32Array(4 * 1024 * righe);
    for (let c = 0; c < sg.n[2]; c++) for (let b = 0; b < sg.n[1]; b++) for (let a = 0; a < sg.n[0]; a++) { const i = (c * sg.n[1] + b) * sg.n[0] + a, G = grano(geo, sg.o[0] + a, sg.o[1] + b, sg.o[2] + c), oc = [0, 1, 2].map((r) => A[r][0] * G.off[0] + A[r][1] * G.off[1] + A[r][2] * G.off[2]);
      dg.set([G.seme[0], G.seme[1], G.seme[2], 0, G.R[0][0], G.R[0][1], G.R[0][2], oc[0], G.R[1][0], G.R[1][1], G.R[1][2], oc[1], G.R[2][0], G.R[2][1], G.R[2][2], oc[2]], 16 * i); }
    if (texGrani) gl.deleteTexture(texGrani); texGrani = tex32(dg, 1024, righe);
    if (texPori) gl.deleteTexture(texPori); texPori = null;
    if (sp) { const rp = Math.max(1, Math.ceil(np / 1024)), dp = new Float32Array(4 * 1024 * rp);
      for (let c = 0; c < sp.n[2]; c++) for (let b = 0; b < sp.n[1]; b++) for (let a = 0; a < sp.n[0]; a++) { const i = (c * sp.n[1] + b) * sp.n[0] + a, P = poro(geo, sp.o[0] + a, sp.o[1] + b, sp.o[2] + c); dp.set([P[0], P[1], P[2], 0], 4 * i); }
      texPori = tex32(dp, 1024, rp); }
    infoGeo = { sg, sp }; return true;
  }
  // ---------- la densità: le righe della tabella radiale (una per elemento e carica) e gli atomi attorno al bersaglio
  const IONE = /^([A-Z][a-z]?)(\d*)([+-])$/;
  function rigaDi(E, q) {
    const ch = `${E}|${q}`; if (righeTab.has(ch)) return righeTab.get(ch);
    const r = righeTab.size; righeTab.set(ch, r); const tutte = [...righeTab.keys()], dati = new Float32Array(4 * TABELLA.n * tutte.length);
    tutte.forEach((x, i) => { const [e, c] = x.split('|'), T = tabellaRadiale(densitaElemento(numeroAtomico(e) || 8, +c)); for (let j = 0; j < TABELLA.n; j++) dati[4 * (i * TABELLA.n + j)] = T[j]; });
    if (texTab) gl.deleteTexture(texTab); gl.activeTexture(gl.TEXTURE7); texTab = tex32(dati, TABELLA.n, tutte.length); return r;
  }
  function atomiVicini(Bc, R, max) {
    const out = []; if (!M) return out; const L = M.L;
    for (const c of celle.values()) { const m = [(c.i + 0.5) * L - Bc[0], (c.j + 0.5) * L - Bc[1], (c.k + 0.5) * L - Bc[2]]; if (Math.hypot(...m) > R + 0.87 * L) continue;
      for (let a = 0; a < c.n; a++) { const d2 = (c.pos[3 * a] - Bc[0]) ** 2 + (c.pos[3 * a + 1] - Bc[1]) ** 2 + (c.pos[3 * a + 2] - Bc[2]) ** 2; if (d2 < R * R) out.push({ c, a, d2 }); } }
    return out.sort((u, v) => u.d2 - v.d2).slice(0, max);
  }
  // ---------- i legami: atomi della stessa molecola, e cationi–anioni del solido, a meno di 1,2·(r₁ + r₂) covalenti
  const NONMETALLI = new Set(['H', 'C', 'N', 'O', 'F', 'S', 'CL', 'BR', 'I', 'P', 'SE']);
  function legami(B, z0, peso, raggioZona) {
    const sel = []; const L = M.L, Bc = B.b;
    for (const c of celle.values()) { const m = [(c.i + 0.5) * L - Bc[0], (c.j + 0.5) * L - Bc[1], (c.k + 0.5) * L - Bc[2]]; if (Math.hypot(...m) > raggioZona + 0.87 * L) continue;
      for (let a = 0; a < c.n; a++) { const x = c.pos[3 * a], y = c.pos[3 * a + 1], z = c.pos[3 * a + 2]; if ((x - Bc[0]) ** 2 + (y - Bc[1]) ** 2 + (z - Bc[2]) ** 2 > raggioZona ** 2) continue; sel.push([c, a, x, y, z]); } }
    const h = 3.2, griglia = new Map(), chiave = (x, y, z) => `${Math.floor(x / h)},${Math.floor(y / h)},${Math.floor(z / h)}`;
    for (const p of sel) { const q = chiave(p[2], p[3], p[4]); if (!griglia.has(q)) griglia.set(q, []); griglia.get(q).push(p); }
    const fl = [], cl = [], prof = (x, y, z, c, a) => -((x + c.anc[3 * a] - B.occhio[0]) * B.ind[0] + (y + c.anc[3 * a + 1] - B.occhio[1]) * B.ind[1] + (z + c.anc[3 * a + 2] - B.occhio[2]) * B.ind[2]);
    for (const p of sel) { const [c, a, x, y, z] = p, q = c.corpo[a], Ea = c.el[a], [i0, j0, k0] = chiave(x, y, z).split(',').map(Number);
      if (q >= 0 && c.nAtomi[q] === 1) continue; // (gli ioni sciolti non hanno legami)
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) for (let dk = -1; dk <= 1; dk++) for (const r of griglia.get(`${i0 + di},${j0 + dj},${k0 + dk}`) || []) {
        const [c2, b] = r; if (c2 === c && b <= a) continue; if (c2 !== c && (c2.ch < c.ch)) continue;
        const q2 = c2.corpo[b], Eb = c2.el[b];
        if (q >= 0 ? !(c2 === c && q2 === q) : !(q2 < 0 && NONMETALLI.has(Ea) !== NONMETALLI.has(Eb))) continue;
        const dd = Math.hypot(r[2] - x, r[3] - y, r[4] - z); if (dd > 1.2 * (raggioCovalente(Ea) + raggioCovalente(Eb)) || dd < 0.3) continue;
        const f = Math.min(liscio(z0, z0 + 0.6, prof(x, y, z, c, a)), liscio(z0, z0 + 0.6, prof(r[2], r[3], r[4], c2, b))); if (f <= 0) continue;
        fl.push(x, y, z, r[2], r[3], r[4], 0.16 * peso * f); for (let e = 0; e < 4; e++) cl.push(c.col[4 * a + e]); for (let e = 0; e < 4; e++) cl.push(c2.col[4 * b + e]); } }
    gl.bindBuffer(gl.ARRAY_BUFFER, bufLf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(fl), gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, bufLc); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(cl), gl.DYNAMIC_DRAW);
    return fl.length / 7;
  }
  function disegna() {
    dimensiona(); if (ricostruisci) carica(); applicaMoto();
    const B = base(), z0 = taglioDi(B.d), z1 = Math.max(z0 + 1, orizzonteVero || z0 + 50), vicino = Math.max(0.02, z0 - 4), lontano = z1 + 20, f = 1 / Math.tan(cam.fov / 2), asp = W / H;
    const pr = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (lontano + vicino) / (vicino - lontano), -1, 0, 0, (2 * lontano * vicino) / (vicino - lontano), 0]);
    const t = [0, 1, 2].map((r) => -([B.dx, B.su, B.ind][r].reduce((a, v, e) => a + v * B.occhio[e], 0)));
    const vi = new Float32Array([B.dx[0], B.su[0], B.ind[0], 0, B.dx[1], B.su[1], B.ind[1], 0, B.dx[2], B.su[2], B.ind[2], 0, t[0], t[1], t[2], 1]);
    const fo = fondo.map((v) => v / 255), fpx = (H * k) / (2 * Math.tan(cam.fov / 2)), ty = Math.tan(cam.fov / 2), tx = ty * asp;
    // LE SCALE: la larghezza dello schermo al bersaglio (nm), e da lì i pesi di ogni passaggio (vedi in cima)
    const Wnm = (2 * B.d * ty * asp) / 10, lam = liscio(Math.log(3), Math.log(8), Math.log(Wnm)), wLeg = liscio(Math.log(6), Math.log(2), Math.log(Wnm)), wRho = liscio(Math.log(0.4), Math.log(0.25), Math.log(Wnm));
    let wF = 0; if (fou && texCoeff && M) { const apx = (2 * fou.rRif * (tela.clientHeight / (2 * ty))) / z0; wF = 1 - liscio(Math.log2(20), Math.log2(60), Math.log2(Math.max(apx, 1e-6))); if (wF > 0 && !aggiornaGeometria(B, z0, tx, ty)) wF = 0; }
    ultimiPesi = { Wnm, lambda: lam, campo: wF, legami: wLeg, densita: wRho };
    const l = [-0.4, 0.55, 0.73], ll = Math.hypot(...l);
    // 1. le sfere (e i bastoncini) a 2 pixel interni per pixel: il colore e il riferimento
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, W * k, H * k); gl.clearBufferfv(gl.COLOR, 0, [fo[0], fo[1], fo[2], 0]); gl.clearBufferfv(gl.COLOR, 1, [fo[0], fo[1], fo[2], 0]); gl.clearBufferfv(gl.DEPTH, 0, [1]); gl.enable(gl.DEPTH_TEST);
    gl.useProgram(S.p); gl.uniformMatrix4fv(S.u.vista, false, vi); gl.uniformMatrix4fv(S.u.proiezione, false, pr); gl.uniform1f(S.u.fpx, fpx); gl.uniform1f(S.u.taglio, z0); gl.uniform1f(S.u.orizzonte, z1);
    gl.uniform1f(S.u.palla, 1 - 0.75 * wLeg); gl.uniform1f(S.u.lambda, lam); gl.uniform1f(S.u.nascondiSolido, wF >= 0.999 ? 1 : 0);
    gl.uniform3f(S.u.fondo, fo[0], fo[1], fo[2]); gl.uniform3f(S.u.luce, l[0] / ll, l[1] / ll, l[2] / ll);
    if (n) { gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.bindVertexArray(null); }
    nLegami = 0; if (wLeg > 0 && M) { nLegami = legami(B, z0, wLeg, Math.min(60, 0.9 * Wnm * 10 + 8));
      if (nLegami) { gl.useProgram(Le.p); gl.uniformMatrix4fv(Le.u.vista, false, vi); gl.uniformMatrix4fv(Le.u.proiezione, false, pr); gl.uniform1f(Le.u.taglio, z0); gl.uniform1f(Le.u.orizzonte, z1); gl.uniform3f(Le.u.fondo, fo[0], fo[1], fo[2]); gl.uniform3f(Le.u.luce, l[0] / ll, l[1] / ll, l[2] / ll);
        gl.bindVertexArray(vaoL); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nLegami); gl.bindVertexArray(null); } }
    gl.disable(gl.DEPTH_TEST);
    // 2. il campo del solido, ai pixel della pagina
    if (wF > 0) { gl.bindFramebuffer(gl.FRAMEBUFFER, fboF); gl.viewport(0, 0, W, H); gl.useProgram(Fo.p); const u = Fo.u, G = infoGeo;
      gl.uniform2f(u.schermo, W, H); gl.uniform3f(u.occhio, ...B.occhio); gl.uniform3f(u.dx, ...B.dx); gl.uniform3f(u.su, ...B.su); gl.uniform3f(u.ind, ...B.ind); gl.uniform1f(u.tx, tx); gl.uniform1f(u.ty, ty); gl.uniform1f(u.taglio, z0);
      gl.uniform1f(u.sigma, 0.5 * (2 * ty * z0) / H); gl.uniform1f(u.ell, Math.max(1.5, 0.08 * 2 * ty * z0));
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texGrani); gl.uniform1i(u.grani, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texPori || texGrani); gl.uniform1i(u.pori, 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, texCoeff); gl.uniform1i(u.coeff, 2);
      gl.uniform3i(u.gOrig, ...G.sg.o); gl.uniform3i(u.gDim, ...G.sg.n); gl.uniform3i(u.pOrig, ...(G.sp?.o || [0, 0, 0])); gl.uniform3i(u.pDim, ...(G.sp?.n || [0, 0, 0])); gl.uniform1f(u.Lg, geo.Lg); gl.uniform1f(u.Lp, geo.Lp); gl.uniform1f(u.rp, geo.rp || 0); gl.uniform1i(u.conPori, G.sp ? 1 : 0);
      gl.uniform1i(u.nG, fou.nG); gl.uniform3fv(u['cEl[0]'], fou.cLin.flat()); gl.uniform4f(u.Wel, ...fou.W);
      gl.drawArrays(gl.TRIANGLES, 0, 3); }
    // 3. il passo dopo: media, ombra, contorni, campo, densità → colore e riferimento (a mipmap)
    gl.bindFramebuffer(gl.FRAMEBUFFER, fboP); gl.viewport(0, 0, W, H); gl.useProgram(D.p); const u = D.u;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texC); gl.uniform1i(u.colore, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texD); gl.uniform1i(u.prof, 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, texR); gl.uniform1i(u.rifer, 2); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, texF || texR); gl.uniform1i(u.campo, 3);
    gl.uniform1i(u.k, k); gl.uniform1f(u.spessore, Math.max(1.3 * k, 1.1 * k * (W / Math.max(1, tela.clientWidth)))); gl.uniform1f(u.vicino, vicino); gl.uniform1f(u.lontano, lontano); gl.uniform1f(u.fpx, fpx); gl.uniform1f(u.taglio, z0); gl.uniform1f(u.orizzonte, z1); gl.uniform3f(u.fondo, fo[0], fo[1], fo[2]);
    gl.uniform1i(u.conCampo, wF > 0 ? 1 : 0); gl.uniform1f(u.wF, wF); gl.uniform1f(u.lambda, lam); gl.uniform3f(u.mediaSolido, ...(fou?.mLin || [0, 0, 0])); gl.uniform2f(u.schermo, W, H); gl.uniform1i(u.codifica, flot ? 0 : 1);
    let nAt = 0;
    if (wRho > 0 && M) { const vic = atomiVicini(B.b, 7, MAXA), P = [], C = [], T = [];
      for (const { c, a } of vic) { const x = c.pos[3 * a] - B.occhio[0], y = c.pos[3 * a + 1] - B.occhio[1], z = c.pos[3 * a + 2] - B.occhio[2]; P.push(x * B.dx[0] + y * B.dx[1] + z * B.dx[2], x * B.su[0] + y * B.su[1] + z * B.su[2], x * B.ind[0] + y * B.ind[1] + z * B.ind[2]);
        for (let e = 0; e < 3; e++) C.push(lin8(c.col[4 * a + e]));
        const q = c.corpo[a], m = q >= 0 ? IONE.exec(c.nomi[q]) : null, carica = m ? (m[3] === '+' ? 1 : -1) * (+m[2] || 1) : 0; T.push(rigaDi(c.el[a], carica)); } // (gli ioni sciolti con la loro carica, come i loro raggi)
      nAt = vic.length; if (nAt) { gl.uniform3fv(u['atP[0]'], P); gl.uniform3fv(u['atC[0]'], C); gl.uniform1fv(u['atT[0]'], T); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, texTab); gl.uniform1i(u.tab, 4); } }
    if (!texTab) { gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, texR); gl.uniform1i(u.tab, 4); }
    ultimiPesi.atomiDensita = nAt; gl.uniform1i(u.nAt, nAt); gl.uniform1f(u.wRho, nAt ? wRho : 0); gl.uniform1f(u.zPiano, B.d); gl.uniform1f(u.tx, tx); gl.uniform1f(u.ty, ty); gl.uniform1f(u.tl0, TABELLA.l0); gl.uniform1f(u.tl1, TABELLA.l1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindTexture(gl.TEXTURE_2D, texFin); gl.generateMipmap(gl.TEXTURE_2D); gl.bindTexture(gl.TEXTURE_2D, texRif); gl.generateMipmap(gl.TEXTURE_2D);
    // 4. la media dello schermo e del riferimento (1×1)
    gl.bindFramebuffer(gl.FRAMEBUFFER, fboM); gl.viewport(0, 0, 1, 1); gl.useProgram(Me.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texFin); gl.uniform1i(Me.u.fin, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texRif); gl.uniform1i(Me.u.rif, 1);
    gl.uniform1i(Me.u.liv, Math.max(0, livelli - 6)); gl.uniform1i(Me.u.codifica, flot ? 0 : 1); gl.drawArrays(gl.TRIANGLES, 0, 3);
    // 5. il guadagno della luce conservata, la profondità di campo, sRGB
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(Fi.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texFin); gl.uniform1i(Fi.u.fin, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texMF); gl.uniform1i(Fi.u.medF, 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, texMR); gl.uniform1i(Fi.u.medR, 2);
    gl.uniform1i(Fi.u.codifica, flot ? 0 : 1); gl.uniform1i(Fi.u.dof, dof ? 1 : 0); gl.uniform2f(Fi.u.schermo, W, H); gl.uniform1f(Fi.u.zFuoco, B.d); gl.uniform1f(Fi.u.cerchio, 6 * (W / Math.max(1, tela.clientWidth)));
    gl.drawArrays(gl.TRIANGLES, 0, 3); sporco = false;
  }
  function passo(t) {
    giro = vivo ? requestAnimationFrame(passo) : 0; volaTasti(t); if (!M) return;
    if (t - ultimaScelta > 150 && camCambiata) { camCambiata = false; ultimaScelta = t; scegli(); }
    if (sporco || ricostruisci) { disegna(); tempi.push(t); if (tempi.length > 60) tempi.shift(); }
    if (O.moto !== false && filiMoto.length && !attesi && t - ultimoMoto > 33) { attesi = filiMoto.length; ultimoMoto = t; for (const f of filiMoto) f.postMessage({ tipo: 'passo', tau: orologio.tau, secondo: orologio.secondo }); }
    orologio.avanza(t);
  }
  let camCambiata = true; const cambia = () => { camCambiata = true; sporco = true; };
  // ---------- L'INTERAZIONE, come in tutte le viste (src/camera/navigazione.js): la rotella cambia solo la scala, verso il
  // punto sotto il cursore; trascinare col sinistro sposta, col destro (o col maiuscolo) si gira attorno al punto guardato;
  // W A S D volano (avanti, indietro, di lato), R e F su e giù. (Prima trascinare col sinistro girava, e la rotella sotto 1 nm
  // spostava da sé il bersaglio verso l'atomo più vicino: un bersaglio scelto dalla vista, che al ritorno non si disfaceva.)
  const via = []; const ascolta = (t, e, f, o) => { t.addEventListener(e, f, o); via.push(() => t.removeEventListener(e, f, o)); };
  let tr = null, sospesa = false; const tasti = new Set();
  // L'INIZIO DI UN GESTO in (cx, cy) (pixel del client): lo stato d'inizio e l'àncora A (nm): il centro dell'atomo sotto il
  // cursore, se ce n'è uno; se no il punto del piano del bersaglio sotto il cursore. Poi (zoomApplica) l'occhio va dritto verso
  // A: bersaglio(s) = b0 + (A − b0)·(1 − eˢ), dist(s) = d0·eˢ (l'occhio è b + dist·indietro, quindi occhio − A scala di eˢ e A
  // resta sullo stesso pixel). A s = 0 lo stato d'inizio esatto.
  function zoomInizio(cx, cy) {
    const stato0 = { dist: cam.dist, bersaglio: cam.bersaglio.slice(), yaw: cam.yaw, pitch: cam.pitch }; let A = null;
    if (M) { try { const h = sotto(cx, cy); if (h) A = [0, 1, 2].map((e) => h.c.pos[3 * h.a + e] / 10); } catch { A = null; } }
    if (!A) { const r = tela.getBoundingClientRect(), x = r.width > 0 ? ((cx - r.left) / r.width) * 2 - 1 : 0, y = r.height > 0 ? 1 - ((cy - r.top) / r.height) * 2 : 0, B = base(), ty = Math.tan(cam.fov / 2), tx = (ty * (r.width || 1)) / (r.height || 1);
      A = [0, 1, 2].map((e) => cam.bersaglio[e] + cam.dist * (x * tx * B.dx[e] + y * ty * B.su[e])); }
    return { stato0, A };
  }
  // (DIST_MIN, DIST_MAX: il più vicino e il più lontano a cui la camera va, in nm, come prima: 0,02 nm è dentro ogni atomo,
  // 10⁴ nm è dove il mezzo pieno, coi suoi atomi a schermo, smette di avere senso; oltre gli scatti non si contano)
  const DIST_MIN = 0.02, DIST_MAX = 1e4;
  function zoomApplica(g, s) {
    const z = g.stato0; if (s === 0) { cam.dist = z.dist; cam.bersaglio = z.bersaglio.slice(); cam.yaw = z.yaw; cam.pitch = z.pitch; cambia(); return; }
    const d = scalaCon(z.dist, s); if (d < DIST_MIN || d > DIST_MAX) { const lim = Math.log((d < DIST_MIN ? DIST_MIN : DIST_MAX) / z.dist); zoomApplica(g, lim); return lim; }
    cam.dist = d; cam.bersaglio = zoomVerso(z.bersaglio, g.A, s); cam.yaw = z.yaw; cam.pitch = z.pitch; cambia();
  }
  const rotellaV = creaRotella({ inizio: zoomInizio, passo: (s, g) => zoomApplica(g, s) }), scatti = creaContatore();
  // (per chi la usa da fuori, le prove e le foto: uno scatto subito, senza inerzia, come un gesto finito)
  function rotella(dy, cx = null, cy = null) { const r = tela.getBoundingClientRect(), n = scatti({ deltaY: dy, deltaMode: 0 }); if (n) { rotellaV.scatto(n, cx ?? r.left + r.width / 2, cy ?? r.top + r.height / 2); rotellaV.chiudi(); } }
  ascolta(tela, 'wheel', (e) => { e.preventDefault(); if (sospesa) return; const n = scatti(e); if (n) rotellaV.scatto(n, e.clientX, e.clientY); }, { passive: false });
  ascolta(window, 'sy-profondita', (e) => { dof = !!e.detail; cambia(); });
  ascolta(tela, 'pointerdown', (e) => { if (sospesa) return; rotellaV.chiudi(); tr = { x: e.clientX, y: e.clientY, gira: e.shiftKey || e.button !== 0 }; try { tela.setPointerCapture(e.pointerId); } catch { /* niente */ } });
  ascolta(tela, 'pointermove', (e) => { if (!tr) return; const dx = e.clientX - tr.x, dy = e.clientY - tr.y; tr.x = e.clientX; tr.y = e.clientY;
    if (!tr.gira) { const B = base(), m = (2 * cam.dist * Math.tan(cam.fov / 2)) / Math.max(1, tela.clientHeight); for (let i = 0; i < 3; i++) cam.bersaglio[i] += m * (-dx * B.dx[i] + dy * B.su[i]); }
    else { cam.yaw -= dx * 0.006; cam.pitch = Math.max(-1.55, Math.min(1.55, cam.pitch - dy * 0.006)); } cambia(); });
  ascolta(tela, 'pointerup', () => { tr = null; }); ascolta(tela, 'contextmenu', (e) => e.preventDefault());
  // i tasti del volo (come nucleo.js vola: ogni secondo 1,2 volte la distanza dal punto guardato; maiuscolo quattro volte tanto)
  const VOLO = ['w', 'a', 's', 'd', 'r', 'f'];
  ascolta(window, 'keydown', (e) => { if (!vivo || sospesa || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) return; const k = e.key.toLowerCase(); if (VOLO.includes(k)) { rotellaV.chiudi(); tasti.add(k); e.preventDefault(); } if (k === 'shift') tasti.add(k); });
  ascolta(window, 'keyup', (e) => tasti.delete(e.key.toLowerCase())); ascolta(window, 'blur', () => tasti.clear());
  let ultimoVolo = 0;
  function volaTasti(t) {
    const dt = ultimoVolo ? Math.min(0.1, (t - ultimoVolo) / 1000) : 0; ultimoVolo = t; if (!tasti.size || !(dt > 0)) return;
    const k = (c) => (tasti.has(c) ? 1 : 0), av = k('w') - k('s'), la = k('d') - k('a'), su = k('r') - k('f'); if (!av && !la && !su) return;
    const B = base(), v = 1.2 * (tasti.has('shift') ? 4 : 1) * cam.dist * dt; for (let i = 0; i < 3; i++) cam.bersaglio[i] += v * (-av * B.ind[i] + la * B.dx[i] + su * B.su[i]); cambia();
  }
  ascolta(window, 'keydown', (e) => { if (!vivo || e.target?.tagName === 'INPUT') return; orologio.tasto(e.key); }); // (AGGANCIO: i tasti dell'orologio)

  // ---------- il luogo
  function caricaLuogo(luogo) {
    orologio.parti(opzioni.tempoMondo?.()); // (l'istante del mondo da cui parte il bagno; 0 = adesso)
    for (const f of fili) f.terminate(); for (const f of filiMoto) f.terminate(); filiMoto = []; attesi = 0; codaMoto.length = 0; fili.length = 0; celle.clear(); richieste.clear(); M = null; n = 0; ricostruisci = true; preparaCampo(null); geo = null; chiaveGeo = '';
    fondo = (luogo.coloreSopra || [128, 128, 128]).map((v) => Math.round(v)); const nuovo = () => new Worker(new URL('./bagno_pieno.worker.js', import.meta.url), { type: 'module' });
    const opz = { tettoAtomi: O.tettoAtomi, atomiPerCella: O.atomiPerCella, poroA: O.poroA, granoA: O.granoA };
    for (let q = 0; q < nGen; q++) { const f = nuovo(); f.onmessage = ({ data }) => { if (data.tipo === 'pronto' && q === 0) { M = data.descr; tav = data.tavolozza; geo = M.geometria ? { ...geometriaLeggera(M.geometria), A: M.geometria.A } : null; chiaveGeo = ''; preparaCampo(data.fourier); cambia(); } else if (data.tipo === 'cella') riceviCella(data); }; f.onerror = (e) => console.warn('bagno_pieno.worker:', e.message); f.postMessage({ tipo: 'luogo', luogo, opz, coloreSopra: q === 0 ? fondo : null }); fili.push(f); }
    for (let q = 0; q < nMoto; q++) { const f = nuovo(); f.onmessage = ({ data }) => { if (data.tipo === 'moto') moto(data); }; f.postMessage({ tipo: 'luogo', luogo, opz, parte: [q, nMoto] }); filiMoto.push(f); }
    return new Promise((ok) => { const guarda = () => (M ? ok(M) : setTimeout(guarda, 50)); guarda(); });
  }
  if (opzioni.luogo) caricaLuogo(opzioni.luogo);
  dimensiona();

  // ---------- LE ETICHETTE, solo a richiesta (il tasto I, la scheda: visore.js manda «sy-scheda»): il nome della specie
  // sotto il cursore (un raggio dall'occhio contro le sfere caricate) e la legenda dei colori degli elementi che ci sono
  const strato = document.createElement('div'), punta = document.createElement('div'), legenda = document.createElement('div');
  Object.assign(strato.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: 5, font: '12px/1.35 system-ui, sans-serif', color: '#f4f1ea', display: 'none' });
  const pannello = { position: 'absolute', background: 'rgba(16,14,20,0.72)', borderRadius: '6px', padding: '5px 8px', whiteSpace: 'nowrap' };
  Object.assign(punta.style, pannello, { display: 'none' }); Object.assign(legenda.style, pannello, { right: '16px', top: '50%', transform: 'translateY(-50%)' });
  strato.append(punta, legenda); document.body.append(strato);
  let etichette = false, ultimoPick = 0;
  function sotto(cx, cy) {
    const r = tela.getBoundingClientRect(), x = ((cx - r.left) / r.width) * 2 - 1, y = 1 - ((cy - r.top) / r.height) * 2, B = base(), ty = Math.tan(cam.fov / 2), tx = (ty * r.width) / r.height;
    let dir = [0, 1, 2].map((e) => -B.ind[e] + x * tx * B.dx[e] + y * ty * B.su[e]); const l = Math.hypot(...dir); dir = dir.map((v) => v / l);
    const z0 = taglioDi(B.d), O = B.occhio; let tMin = Infinity, chi = null;
    for (const c of celle.values()) { const L = M.L, m = [(c.i + 0.5) * L - O[0], (c.j + 0.5) * L - O[1], (c.k + 0.5) * L - O[2]], tm = m[0] * dir[0] + m[1] * dir[1] + m[2] * dir[2];
      if (m[0] ** 2 + m[1] ** 2 + m[2] ** 2 - tm * tm > (0.87 * L + 3) ** 2 || tm < -L) continue;
      for (let a = 0; a < c.n; a++) { const o = [c.pos[3 * a] - O[0], c.pos[3 * a + 1] - O[1], c.pos[3 * a + 2] - O[2]], b = o[0] * dir[0] + o[1] * dir[1] + o[2] * dir[2], h = b * b - (o[0] ** 2 + o[1] ** 2 + o[2] ** 2) + c.raggio[a] ** 2;
        if (h < 0) continue; const t = b - Math.sqrt(h); if (t <= 0 || t >= tMin) continue;
        const za = -((o[0] + c.anc[3 * a]) * B.ind[0] + (o[1] + c.anc[3 * a + 1]) * B.ind[1] + (o[2] + c.anc[3 * a + 2]) * B.ind[2]); if (za < z0 + 0.75) continue;
        tMin = t; chi = { c, a }; } }
    return chi;
  }
  const NOMI = { H2O: ['H₂O', 'acqua'], 'Na+': ['Na⁺', 'ione sodio'], 'Cl-': ['Cl⁻', 'ione cloruro'], 'K+': ['K⁺', 'ione potassio'], 'Mg2+': ['Mg²⁺', 'ione magnesio'], 'Ca2+': ['Ca²⁺', 'ione calcio'], 'SO42-': ['SO₄²⁻', 'ione solfato'],
    'HCO3-': ['HCO₃⁻', 'ione bicarbonato'], 'CO32-': ['CO₃²⁻', 'ione carbonato'], 'Fe2+': ['Fe²⁺', 'ione ferro(II)'], H4SiO4: ['H₄SiO₄', 'acido silicico'], 'H3O+': ['H₃O⁺', 'idronio'], 'OH-': ['OH⁻', 'idrossido'], CO2: ['CO₂', 'anidride carbonica'],
    N2: ['N₂', 'azoto'], O2: ['O₂', 'ossigeno'], Ar: ['Ar', 'argon'], CH4: ['CH₄', 'metano'], H2S: ['H₂S', 'acido solfidrico'], NH3: ['NH₃', 'ammoniaca'], H2: ['H₂', 'idrogeno'], C2H6: ['C₂H₆', 'etano'], CO: ['CO', 'monossido di carbonio'] };
  const ELEM = { H: 'idrogeno', O: 'ossigeno', C: 'carbonio', N: 'azoto', NA: 'sodio', CL: 'cloro', FE: 'ferro', SI: 'silicio', S: 'zolfo', K: 'potassio', MG: 'magnesio', CA: 'calcio', AL: 'alluminio', AR: 'argon', F: 'fluoro', MN: 'manganese', TI: 'titanio' };
  const simbolo = (e) => e[0] + e.slice(1).toLowerCase(), pedici = (t) => t.replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[d]);
  const sw = (c) => `<span style="display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;vertical-align:-1px;border:1px solid #0008;background:rgb(${c.join(',')})"></span>`;
  function disegnaLegenda() {
    if (!tav || !M) { legenda.innerHTML = ''; return; } const ci = new Map();
    for (const c of celle.values()) for (let a = 0; a < c.n; a++) { const k = `${c.fase[a]}|${c.el[a]}`; ci.set(k, (ci.get(k) || 0) + 1); }
    const righe = [...ci.keys()].sort((u, v) => ci.get(v) - ci.get(u)).slice(0, 14).map((k) => { const [f, e] = k.split('|'); return `<div>${sw(tav.colori[k] || fondo)}<b>${simbolo(e)}</b> ${ELEM[e] || ''} <span style="opacity:.65">· ${M.fasi[f]?.nome || ''}</span></div>`; });
    legenda.innerHTML = `<div style="opacity:.7;margin-bottom:3px">i colori (media: il colore di sopra)</div>${righe.join('')}<div style="opacity:.65;margin-top:3px">acqua tinta dallo ione: il suo guscio</div>`;
  }
  function mostra(e) {
    if (!etichette || !M) return; const now = performance.now(); if (now - ultimoPick < 80) return; ultimoPick = now;
    const h = sotto(e.clientX, e.clientY); if (!h) { punta.style.display = 'none'; return; }
    const { c, a } = h, q = c.corpo[a], el = c.el[a], F = M.fasi[c.fase[a]];
    let testo; if (q >= 0) { const nm = c.nomi[q], [f, d] = NOMI[nm] || [pedici(nm), '']; testo = `<b>${f}</b> ${d} <span style="opacity:.65">· atomo ${simbolo(el)} · ${F?.nome || ''}</span>`; }
    else testo = `<b>${F?.nome || 'solido'}</b> <span style="opacity:.65">· ${simbolo(el)} ${ELEM[el] || ''} nel reticolo</span>`;
    punta.innerHTML = testo; Object.assign(punta.style, { display: 'block', left: `${e.clientX + 14}px`, top: `${e.clientY + 12}px` });
  }
  const accendiEtichette = (si) => { etichette = !!si; strato.style.display = etichette ? 'block' : 'none'; punta.style.display = 'none'; if (etichette) disegnaLegenda(); };
  ascolta(window, 'sy-scheda', (e) => accendiEtichette(e.detail)); ascolta(tela, 'pointermove', mostra); ascolta(tela, 'pointerleave', () => { punta.style.display = 'none'; });
  via.push(() => strato.remove());
  return {
    orologio,
    camera: cam, opzioni: O, gl,
    carica: caricaLuogo,
    avvia: () => { vivo = true; if (!giro) giro = requestAnimationFrame(passo); },
    ferma: () => { vivo = false; if (giro) cancelAnimationFrame(giro); giro = 0; },
    ridimensiona: () => { dimensiona(); cambia(); },
    cambia, rotella, zoomInizio, zoomApplica, rotellaV, sospendi: (si) => { sospesa = !!si; tasti.clear(); tr = null; if (si) rotellaV.chiudi(); },
    // (per le prove: le medie in luce lineare del colore e del riferimento, dal passo della media)
    medie() { if (!flot || !fboP) return null; const f = gl.createFramebuffer(), out = []; gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      for (const t of [texMF, texMR]) { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); const px = new Float32Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, px); out.push(Array.from(px.slice(0, 3))); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); return { colore: out[0], riferimento: out[1] }; },
    get pesi() { return { ...ultimiPesi, legamiDisegnati: nLegami, galleggianti: flot, campoPronto: !!texCoeff }; },
    profondita: (si) => { dof = !!si; cambia(); },
    etichette: accendiEtichette, sotto,
    suAtomo: (f) => { ascoltatore = f || null; },
    libera: () => { vivo = false; if (giro) cancelAnimationFrame(giro); for (const f of fili) f.terminate(); for (const f of filiMoto) f.terminate(); filiMoto = []; attesi = 0; codaMoto.length = 0; for (const v of via) v(); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
    // quanto si è pronti: celle chieste ancora in arrivo
    get inAttesa() { return richieste.size; }, get mezzo() { return M; }, get tavolozza() { return tav; }, get fondo() { return fondo; },
    statistiche: () => ({ atomi: n, celle: celle.size, inAttesa: richieste.size, orizzonteNm: orizzonteVero / 10, fps: tempi.length > 5 ? (1000 * (tempi.length - 1)) / (tempi[tempi.length - 1] - tempi[0]) : 0, msCella: tempiCella.length ? tempiCella.reduce((a, b) => a + b, 0) / tempiCella.length : 0, latoCellaNm: M ? M.L / 10 : 0 }),
    // la scena attorno al punto guardato, per la scala quantistica (quanti.js atomoDaScena): in nm, Z, raggio, molecola
    scena: (raggioNm = 1.2) => { const b = cam.bersaglio.map((v) => v * 10), r2 = (raggioNm * 10) ** 2, pos = [], el = [], rg = [], gr = []; let g = 0;
      for (const c of celle.values()) { for (let a = 0; a < c.n; a++) { const d = (c.pos[3 * a] - b[0]) ** 2 + (c.pos[3 * a + 1] - b[1]) ** 2 + (c.pos[3 * a + 2] - b[2]) ** 2; if (d > r2) continue; pos.push(c.pos[3 * a] / 10, c.pos[3 * a + 1] / 10, c.pos[3 * a + 2] / 10); el.push(ZDI(c.el[a])); rg.push(c.raggio[a] / 10); gr.push(c.corpo[a] >= 0 ? g + c.corpo[a] : -1 - a); } g += 100000; }
      return { nome: 'il mezzo pieno', unita: 'nm', atomi: { pos: Float64Array.from(pos), elemento: Uint8Array.from(el), raggio: Float32Array.from(rg), gruppo: Int32Array.from(gr) }, parti: [], etichette: [] }; },
  };
}
