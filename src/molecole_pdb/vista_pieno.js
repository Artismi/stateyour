// vista_pieno.js — LA VISTA DEL MEZZO PIENO: l'occhio dentro il bagno molecolare (bagno_pieno.js), pieno in ogni direzione
// fino all'orizzonte della profondità, senza scatola. Sostituisce la vista dei nanometri di prima (camera/atomi3d.js).
//
// · LA CAMERA gira attorno a un punto (bersaglio, in nm) a una distanza (dist, in nm), come prima: rotella, trascinamento
//   (girare), maiuscolo o tasto destro (spostare). Tutto ciò che sta davanti al piano a «taglio» dall'occhio (poco prima del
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
import { IMPOSTAZIONI } from './bagno_pieno.js';
import { ELEMENTI as EL } from '../camera/elementi.js';

const VS = `#version 300 es
layout(location=0) in vec2 angolo; layout(location=1) in vec3 centro; layout(location=2) in float raggio; layout(location=3) in vec4 colore; layout(location=4) in vec3 ancora;
uniform mat4 vista, proiezione; uniform float fpx, taglio; uniform vec3 fondo;
out vec3 vCentro, vPunto, vColore; out float vRaggio, vId;
vec3 lin(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
float peso(float r) { if (r <= 0.0) return 0.0; float t = clamp(log2(r) + 0.5, 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
void main() {
  vec4 c = vista * vec4(centro, 1.0); float z = -c.z, za = -(vista * vec4(centro + ancora, 1.0)).z;
  // il taglio per MOLECOLA (per atomo nei solidi): chi ha il centro davanti al taglio non c'è; entro 0,6 Å dietro la
  // molecola intera si rimpicciolisce attorno al suo centro (niente salti, niente sezioni piatte di mezze molecole)
  float f = smoothstep(taglio, taglio + 0.6, za), r = raggio * f;
  if (f <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  c.xyz += (1.0 - f) * (vista * vec4(ancora, 0.0)).xyz; z = -c.z;
  float d = length(c.xyz), k = r * d / sqrt(max(d * d - r * r, 1e-4)) * 1.12;
  vec3 p = c.xyz + vec3(angolo * k, 0.0);
  float w = peso(2.0 * r * fpx / max(z, 1e-3));            // pesoDiscreto della grandezza a schermo (soglia 1 pixel, un'ottava)
  vCentro = c.xyz; vPunto = p; vRaggio = r; vColore = mix(lin(fondo), lin(colore.rgb), w); vId = colore.a;
  gl_Position = proiezione * vec4(p, 1.0);
}`;
const FS = `#version 300 es
precision highp float;
in vec3 vCentro, vPunto, vColore; in float vRaggio, vId;
uniform mat4 proiezione; uniform vec3 luce, fondo; uniform float taglio, orizzonte;
out vec4 frag;
vec3 lin(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 enc(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
void main() {
  vec3 dir = normalize(vPunto);
  float b = dot(dir, vCentro), h = b * b - dot(vCentro, vCentro) + vRaggio * vRaggio;
  if (h < 0.0) discard;
  vec3 p = dir * (b - sqrt(h)), n = (p - vCentro) / vRaggio;
  // la luce: chiaroscuro con media 1 su ogni disco (la media di n·l sul disco è ⅔·l_z), più forte di prima
  float s = max(0.08, 1.0 + 0.75 * (dot(n, luce) - 0.6667 * luce.z));
  vec4 clip = proiezione * vec4(p, 1.0); gl_FragDepth = clip.z / clip.w * 0.5 + 0.5;
  float t = clamp((-p.z - taglio) / max(orizzonte - taglio, 1e-3), 0.0, 1.0), trasp = (1.0 - t) * exp(-3.0 * t);
  frag = vec4(enc(mix(lin(fondo), vColore * s, trasp)), vId);
}`;
const VS_PIENO = `#version 300 es
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
// IL PASSO DOPO: la media per area (luce lineare); l'OMBRA AMBIENTALE dallo schermo (24 campioni fissi su una spirale di
// 5,5 Å: niente rumore, stabile da un fotogramma all'altro; occlude chi sta davanti da 0,3 a 8 Å), normalizzata perché la
// media resti quella (le parti esposte un po' più chiare, le tasche scure); i CONTORNI neri per molecola (l'indice della
// molecola nell'alfa: la linea sta sul bordo della molecola davanti) e ai salti di profondità di oltre 3 Å. Ombra e
// contorni crescono con la grandezza degli atomi a schermo (da 4 a 14 pixel) e sfumano con la nebbia: da lontano nulla cambia.
const FS_DOPO = `#version 300 es
precision highp float;
uniform sampler2D colore, prof; uniform int k; uniform float vicino, lontano, fpx, taglio, orizzonte, spessore; uniform vec3 fondo;
out vec4 frag;
vec3 lin(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 enc(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
float zDi(ivec2 q) { float d = texelFetch(prof, q, 0).r; if (d >= 1.0) return 1e9; float z = d * 2.0 - 1.0; return 2.0 * vicino * lontano / (lontano + vicino - z * (lontano - vicino)); }
void main() {
  ivec2 o = ivec2(gl_FragCoord.xy) * k; vec3 m = vec3(0.0); float zmin = 1e9;
  for (int y = 0; y < k; y++) for (int x = 0; x < k; x++) { ivec2 q = o + ivec2(x, y); m += lin(texelFetch(colore, q, 0).rgb); zmin = min(zmin, zDi(q)); }
  m /= float(k * k);
  ivec2 c0 = o + ivec2(k / 2); float z0 = zDi(c0), id0 = texelFetch(colore, c0, 0).a;
  float apx = 3.0 * fpx / max(zmin, 1e-3), grande = smoothstep(4.0, 14.0, apx), t = clamp((zmin - taglio) / max(orizzonte - taglio, 1e-3), 0.0, 1.0), trasp = zmin > 1e8 ? 0.0 : (1.0 - t) * exp(-3.0 * t);
  // i contorni alla Illustrate (Goodsell, Autin e Olson 2019, Structure 27:1716; resa_da_vicino.md §3): si CONTANO i vicini
  // diversi, su due anelli di 8 (a 1 e 2 volte lo spessore), per salto di profondità (> 3 Å) o per molecola diversa (solo
  // dal lato davanti); fino a 2 il pixel resta, da 7 è nero, in mezzo grigio (le loro soglie ~3 e ~8, qui su 16 vicini).
  float conta = 0.0;
  for (int i = 0; i < 16; i++) { float a = float(i) * 0.785398 + (i < 8 ? 0.0 : 0.3927); ivec2 q = c0 + ivec2(round(vec2(cos(a), sin(a)) * spessore * (i < 8 ? 1.0 : 2.0))); float zq = zDi(q), idq = texelFetch(colore, q, 0).a;
    conta += max(step(3.0, zq - z0), (abs(idq - id0) > 0.002 && zq > z0 - 0.4) ? 1.0 : 0.0); }
  float linea = clamp((conta - 2.0) / 5.0, 0.0, 1.0);
  // l'ombra ambientale
  float occ = 0.0, R = clamp(5.5 * fpx / max(z0, 1e-3), 1.0, 90.0 * float(k));
  if (z0 < 1e8) for (int i = 0; i < 24; i++) { float u = (float(i) + 0.5) / 24.0, a = float(i) * 2.39996; ivec2 q = c0 + ivec2(round(vec2(cos(a), sin(a)) * sqrt(u) * R));
    float dz = z0 - zDi(q); occ += step(0.3, dz) * (1.0 - smoothstep(4.0, 8.0, dz)); }
  occ /= 24.0; float forza = 1.0 * grande * trasp, ao = (1.0 - forza * occ) / (1.0 - forza * 0.3);
  vec3 c = m * ao;
  frag = vec4(enc(mix(c, c * 0.12, 0.85 * linea * grande * trasp)), 1.0);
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
  const S = programma(gl, VS, FS), D = programma(gl, VS_PIENO, FS_DOPO);
  const vao = gl.createVertexArray(), bufQ = gl.createBuffer(), bufP = gl.createBuffer(), bufR = gl.createBuffer(), bufC = gl.createBuffer(), bufA = gl.createBuffer();
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, bufQ); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const ist = (l, b, n, t, nm) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, nm, 0, 0); gl.vertexAttribDivisor(l, 1); };
  ist(1, bufP, 3, gl.FLOAT, false); ist(2, bufR, 1, gl.FLOAT, false); ist(3, bufC, 4, gl.UNSIGNED_BYTE, true); ist(4, bufA, 3, gl.FLOAT, false); gl.bindVertexArray(null);
  const cam = { yaw: 0, pitch: 0, dist: 10, bersaglio: [0, 0, 0], fov: 0.6 };
  let W = 0, H = 0, k = 1, fbo = null, texC = null, texD = null, n = 0, M = null, fondo = [128, 128, 128], tav = null, gen = 0, sporco = true, ricostruisci = false, giro = 0, vivo = true;
  const celle = new Map(), richieste = new Set(), vicineMoto = new Set(); let volute = [], orizzonteVero = 0, ultimaScelta = 0, tempi = [], ascoltatore = null;
  const fili = [], nGen = Math.max(1, Math.min(4, (globalThis.navigator?.hardwareConcurrency || 4) - 2));
  let filoMoto = null;

  function dimensiona() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3), w = Math.max(1, Math.round(tela.clientWidth * dpr)), h = Math.max(1, Math.round(tela.clientHeight * dpr)), kk = Math.max(1, Math.round(2 / dpr));
    if (w === W && h === H && kk === k && fbo) return; W = w; H = h; k = kk; tela.width = w; tela.height = h;
    if (fbo) { gl.deleteFramebuffer(fbo); gl.deleteTexture(texC); gl.deleteTexture(texD); }
    const tex = (fi, f, t) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, fi, w * k, h * k, 0, f, t, null); for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v); return x; };
    texC = tex(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE); texD = tex(gl.DEPTH_COMPONENT32F, gl.DEPTH_COMPONENT, gl.FLOAT);
    fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texC, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, texD, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); sporco = true;
  }
  // la base della camera: righe = destra, su, indietro (in Å); l'occhio
  function base() {
    const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    const dx = [cy, 0, -sy], su = [sy * sp, cp, cy * sp], ind = [sy * cp, -sp, cy * cp], b = cam.bersaglio.map((v) => v * 10), d = cam.dist * 10;
    return { dx, su, ind, occhio: [0, 1, 2].map((e) => b[e] + d * ind[e]), b, d };
  }
  const taglioDi = (d) => Math.max(0.05, d - Math.max(3, 0.08 * d)); // (Å: poco prima del bersaglio)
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
    filoMoto?.postMessage({ tipo: 'moto', lista: mo, centro: B.b, raggio: R });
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
    const N = d.n, nc = d.nomi.length, col = new Uint8Array(4 * N), anc = new Float32Array(3 * N), cx = new Float64Array(3 * nc), cn = new Uint32Array(nc), P = d.pos;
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
      col[4 * a + 3] = 1 + Math.floor(u * 254);
      if (q >= 0) for (let e = 0; e < 3; e++) anc[3 * a + e] = cx[3 * q + e] / cn[q] - P[3 * a + e]; }
    celle.set(d.ch, { ...d, casa: d.pos, pos: d.pos.slice(), col, anc }); ricostruisci = true; tempiCella.push(d.ms);
  }
  const tempiCella = [];
  let offset = new Map();
  function carica() { // i buffer delle istanze: tutte le celle in fila
    let N = 0; for (const c of celle.values()) N += c.n; const P = new Float32Array(3 * N), R = new Float32Array(N), C = new Uint8Array(4 * N), A = new Float32Array(3 * N); let a = 0; offset = new Map();
    for (const [ch, c] of celle) { offset.set(ch, a); P.set(c.pos, 3 * a); R.set(c.raggio, a); C.set(c.col, 4 * a); A.set(c.anc, 3 * a); a += c.n; }
    gl.bindBuffer(gl.ARRAY_BUFFER, bufP); gl.bufferData(gl.ARRAY_BUFFER, P, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, bufR); gl.bufferData(gl.ARRAY_BUFFER, R, gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, bufC); gl.bufferData(gl.ARRAY_BUFFER, C, gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, bufA); gl.bufferData(gl.ARRAY_BUFFER, A, gl.STATIC_DRAW);
    n = N; ricostruisci = false; sporco = true;
  }
  let motoPronto = null, motoInCorso = false, ultimoMoto = 0;
  function moto(d) { motoPronto = d; motoInCorso = false; sporco = true; }
  function applicaMoto() {
    const d = motoPronto; motoPronto = null; if (!d) return; gl.bindBuffer(gl.ARRAY_BUFFER, bufP);
    for (const m of d.celle) { const c = celle.get(m.ch); if (!c || !vicineMoto.has(m.ch) || m.pos.length !== c.pos.length) continue; c.pos = m.pos; const o = offset.get(m.ch); if (o != null && !ricostruisci) gl.bufferSubData(gl.ARRAY_BUFFER, 12 * o, m.pos); }
  }
  function disegna() {
    dimensiona(); if (ricostruisci) carica(); applicaMoto();
    const B = base(), z0 = taglioDi(B.d), z1 = Math.max(z0 + 1, orizzonteVero || z0 + 50), vicino = Math.max(0.02, z0 - 4), lontano = z1 + 20, f = 1 / Math.tan(cam.fov / 2), asp = W / H;
    const pr = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (lontano + vicino) / (vicino - lontano), -1, 0, 0, (2 * lontano * vicino) / (vicino - lontano), 0]);
    const t = [0, 1, 2].map((r) => -([B.dx, B.su, B.ind][r].reduce((a, v, e) => a + v * B.occhio[e], 0)));
    const vi = new Float32Array([B.dx[0], B.su[0], B.ind[0], 0, B.dx[1], B.su[1], B.ind[1], 0, B.dx[2], B.su[2], B.ind[2], 0, t[0], t[1], t[2], 1]);
    const fo = fondo.map((v) => v / 255), fpx = (H * k) / (2 * Math.tan(cam.fov / 2));
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, W * k, H * k); gl.clearColor(fo[0], fo[1], fo[2], 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
    gl.useProgram(S.p); gl.uniformMatrix4fv(S.u.vista, false, vi); gl.uniformMatrix4fv(S.u.proiezione, false, pr); gl.uniform1f(S.u.fpx, fpx); gl.uniform1f(S.u.taglio, z0); gl.uniform1f(S.u.orizzonte, z1);
    gl.uniform3f(S.u.fondo, fo[0], fo[1], fo[2]); const l = [-0.4, 0.55, 0.73], ll = Math.hypot(...l); gl.uniform3f(S.u.luce, l[0] / ll, l[1] / ll, l[2] / ll);
    if (n) { gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.bindVertexArray(null); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.DEPTH_TEST); gl.viewport(0, 0, W, H); gl.useProgram(D.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texC); gl.uniform1i(D.u.colore, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texD); gl.uniform1i(D.u.prof, 1);
    gl.uniform1i(D.u.k, k); gl.uniform1f(D.u.spessore, Math.max(1.3 * k, 1.1 * k * (W / Math.max(1, tela.clientWidth)))); gl.uniform1f(D.u.vicino, vicino); gl.uniform1f(D.u.lontano, lontano); gl.uniform1f(D.u.fpx, fpx); gl.uniform1f(D.u.taglio, z0); gl.uniform1f(D.u.orizzonte, z1); gl.uniform3f(D.u.fondo, fo[0], fo[1], fo[2]);
    gl.drawArrays(gl.TRIANGLES, 0, 3); sporco = false;
  }
  function passo(t) {
    giro = vivo ? requestAnimationFrame(passo) : 0; if (!M) return;
    if (t - ultimaScelta > 150 && camCambiata) { camCambiata = false; ultimaScelta = t; scegli(); }
    if (sporco || ricostruisci) { disegna(); tempi.push(t); if (tempi.length > 60) tempi.shift(); }
    if (O.moto !== false && filoMoto && !motoInCorso && t - ultimoMoto > 33) { motoInCorso = true; ultimoMoto = t; filoMoto.postMessage({ tipo: 'passo' }); }
  }
  let camCambiata = true; const cambia = () => { camCambiata = true; sporco = true; };
  // ---------- l'interazione: rotella, trascinamento (girare), maiuscolo o destro (spostare)
  const via = []; const ascolta = (t, e, f, o) => { t.addEventListener(e, f, o); via.push(() => t.removeEventListener(e, f, o)); };
  let tr = null;
  ascolta(tela, 'wheel', (e) => { e.preventDefault(); cam.dist = Math.max(0.02, Math.min(1e4, cam.dist * Math.exp(e.deltaY * 0.0012))); cambia(); }, { passive: false });
  ascolta(tela, 'pointerdown', (e) => { tr = { x: e.clientX, y: e.clientY, sposta: e.shiftKey || e.button !== 0 }; try { tela.setPointerCapture(e.pointerId); } catch { /* niente */ } });
  ascolta(tela, 'pointermove', (e) => { if (!tr) return; const dx = e.clientX - tr.x, dy = e.clientY - tr.y; tr.x = e.clientX; tr.y = e.clientY;
    if (tr.sposta) { const B = base(), m = (2 * cam.dist * Math.tan(cam.fov / 2)) / Math.max(1, tela.clientHeight); for (let i = 0; i < 3; i++) cam.bersaglio[i] += m * (-dx * B.dx[i] + dy * B.su[i]); }
    else { cam.yaw -= dx * 0.006; cam.pitch = Math.max(-1.55, Math.min(1.55, cam.pitch - dy * 0.006)); } cambia(); });
  ascolta(tela, 'pointerup', () => { tr = null; }); ascolta(tela, 'contextmenu', (e) => e.preventDefault());

  // ---------- il luogo
  function caricaLuogo(luogo) {
    for (const f of fili) f.terminate(); filoMoto?.terminate(); fili.length = 0; celle.clear(); richieste.clear(); M = null; n = 0; ricostruisci = true;
    fondo = (luogo.coloreSopra || [128, 128, 128]).map((v) => Math.round(v)); const nuovo = () => new Worker(new URL('./bagno_pieno.worker.js', import.meta.url), { type: 'module' });
    const opz = { tettoAtomi: O.tettoAtomi, atomiPerCella: O.atomiPerCella, poroA: O.poroA, granoA: O.granoA };
    for (let q = 0; q < nGen; q++) { const f = nuovo(); f.onmessage = ({ data }) => { if (data.tipo === 'pronto' && q === 0) { M = data.descr; tav = data.tavolozza; cambia(); } else if (data.tipo === 'cella') riceviCella(data); }; f.onerror = (e) => console.warn('bagno_pieno.worker:', e.message); f.postMessage({ tipo: 'luogo', luogo, opz, coloreSopra: q === 0 ? fondo : null }); fili.push(f); }
    filoMoto = nuovo(); filoMoto.onmessage = ({ data }) => { if (data.tipo === 'moto') moto(data); }; filoMoto.postMessage({ tipo: 'luogo', luogo, opz });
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
    camera: cam, opzioni: O, gl,
    carica: caricaLuogo,
    avvia: () => { vivo = true; if (!giro) giro = requestAnimationFrame(passo); },
    ferma: () => { vivo = false; if (giro) cancelAnimationFrame(giro); giro = 0; },
    ridimensiona: () => { dimensiona(); cambia(); },
    cambia,
    etichette: accendiEtichette, sotto,
    suAtomo: (f) => { ascoltatore = f || null; },
    libera: () => { vivo = false; if (giro) cancelAnimationFrame(giro); for (const f of fili) f.terminate(); filoMoto?.terminate(); for (const v of via) v(); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
    // quanto si è pronti: celle chieste ancora in arrivo
    get inAttesa() { return richieste.size; }, get mezzo() { return M; }, get tavolozza() { return tav; }, get fondo() { return fondo; },
    statistiche: () => ({ atomi: n, celle: celle.size, inAttesa: richieste.size, orizzonteNm: orizzonteVero / 10, fps: tempi.length > 5 ? (1000 * (tempi.length - 1)) / (tempi[tempi.length - 1] - tempi[0]) : 0, msCella: tempiCella.length ? tempiCella.reduce((a, b) => a + b, 0) / tempiCella.length : 0, latoCellaNm: M ? M.L / 10 : 0 }),
    // la scena attorno al punto guardato, per la scala quantistica (quanti.js atomoDaScena): in nm, Z, raggio, molecola
    scena: (raggioNm = 1.2) => { const b = cam.bersaglio.map((v) => v * 10), r2 = (raggioNm * 10) ** 2, pos = [], el = [], rg = [], gr = []; let g = 0;
      for (const c of celle.values()) { for (let a = 0; a < c.n; a++) { const d = (c.pos[3 * a] - b[0]) ** 2 + (c.pos[3 * a + 1] - b[1]) ** 2 + (c.pos[3 * a + 2] - b[2]) ** 2; if (d > r2) continue; pos.push(c.pos[3 * a] / 10, c.pos[3 * a + 1] / 10, c.pos[3 * a + 2] / 10); el.push(ZDI(c.el[a])); rg.push(c.raggio[a] / 10); gr.push(c.corpo[a] >= 0 ? g + c.corpo[a] : -1 - a); } g += 100000; }
      return { nome: 'il mezzo pieno', unita: 'nm', atomi: { pos: Float64Array.from(pos), elemento: Uint8Array.from(el), raggio: Float32Array.from(rg), gruppo: Int32Array.from(gr) }, parti: [], etichette: [] }; },
  };
}
