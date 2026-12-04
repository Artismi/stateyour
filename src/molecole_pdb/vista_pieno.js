// vista_pieno.js — LA VISTA DEL MEZZO PIENO: l'occhio dentro il bagno molecolare (bagno_pieno.js), pieno in ogni direzione
// fino all'orizzonte della profondità, senza scatola. Sostituisce la vista dei nanometri di prima (camera/atomi3d.js).
//
// · LA CAMERA gira attorno a un punto (bersaglio, in nm) a una distanza (dist, in nm), come prima: rotella, trascinamento
//   (girare), maiuscolo o tasto destro (spostare). Tutto ciò che sta davanti al piano a «taglio» dall'occhio (poco prima del
//   bersaglio) è tolto, fragmento per fragmento: gli atomi tagliati mostrano la loro sezione piatta, e avvicinandosi il
//   taglio scorre liscio nel mezzo (niente atomi che spuntano).
// · L'ORIZZONTE: dietro il taglio si va fino alla profondità che fa stare gli atomi del tronco di vista nel TETTO dichiarato
//   (IMPOSTAZIONI.tettoAtomi, sfere impostore istanziate); la profondità sfuma nel colore del mezzo (la finestra di sopra), non
//   nel nero: (1 − t)·e^(−3t) di trasparenza, t da 0 al taglio a 1 all'orizzonte. Il fondo è lo stesso colore.
// · IL COLORE (bagno_pieno.js tavolozzaOttica): la media pesata degli atomi è il colore di sopra; ogni atomo pesa nel pixel
//   con pesoDiscreto (eredita.js) della sua grandezza a schermo (sotto il pixel è il colore di sopra), mescolato in luce
//   lineare; l'ombreggiatura ha media 1 su ogni disco (1 + 0,5·(n·l − ⅔·l_z)): da lontano luce e colore si conservano.
// · LA QUALITÀ: si disegna a 2 pixel interni per pixel della pagina (ai pixel del dispositivo, o più fitto), poi la media
//   per area in luce lineare (niente scintillio); nessuna ombra a rumore (niente grana in movimento); i contorni alla
//   Illustrate solo quando gli atomi sono grandi (≥ 6 px), sfumati con la profondità.
// · LE CELLE le fanno i fili (bagno_pieno.worker.js), le più vicine prima; il moto termico un filo a parte, solo nelle vicine.
import { IMPOSTAZIONI } from './bagno_pieno.js';
import { ELEMENTI as EL } from '../camera/elementi.js';

const VS = `#version 300 es
layout(location=0) in vec2 angolo; layout(location=1) in vec3 centro; layout(location=2) in float raggio; layout(location=3) in vec3 colore;
uniform mat4 vista, proiezione; uniform float fpx, taglio; uniform vec3 fondo;
out vec3 vCentro, vPunto, vColore; out float vRaggio;
vec3 lin(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
float peso(float r) { if (r <= 0.0) return 0.0; float t = clamp(log2(r) + 0.5, 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
void main() {
  vec4 c = vista * vec4(centro, 1.0); float z = -c.z;
  if (z + raggio < taglio) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float d = length(c.xyz), k = raggio * d / sqrt(max(d * d - raggio * raggio, 1e-4)) * 1.12;
  vec3 p = c.xyz + vec3(angolo * k, 0.0);
  float w = peso(2.0 * raggio * fpx / max(z, 1e-3));            // pesoDiscreto della grandezza a schermo (soglia 1 pixel, un'ottava)
  vCentro = c.xyz; vPunto = p; vRaggio = raggio; vColore = mix(lin(fondo), lin(colore), w);
  gl_Position = proiezione * vec4(p, 1.0);
}`;
const FS = `#version 300 es
precision highp float;
in vec3 vCentro, vPunto, vColore; in float vRaggio;
uniform mat4 proiezione; uniform vec3 luce, fondo; uniform float taglio, orizzonte;
out vec4 frag;
vec3 lin(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 enc(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
void main() {
  vec3 dir = normalize(vPunto);
  float b = dot(dir, vCentro), h = b * b - dot(vCentro, vCentro) + vRaggio * vRaggio;
  if (h < 0.0) discard;
  float q = sqrt(h), t1 = b - q, t2 = b + q; vec3 p = dir * t1; float s;
  if (-p.z < taglio) { float tc = taglio / max(-dir.z, 1e-4); if (tc > t2) discard; p = dir * tc; s = 1.0; }  // (la sezione)
  else { vec3 n = (p - vCentro) / vRaggio; s = 1.0 + 0.5 * (dot(n, luce) - 0.6667 * luce.z); }
  vec4 clip = proiezione * vec4(p, 1.0); gl_FragDepth = clip.z / clip.w * 0.5 + 0.5;
  float t = clamp((-p.z - taglio) / max(orizzonte - taglio, 1e-3), 0.0, 1.0), trasp = (1.0 - t) * exp(-3.0 * t);
  frag = vec4(enc(mix(lin(fondo), vColore * s, trasp)), 1.0);
}`;
const VS_PIENO = `#version 300 es
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
const FS_DOPO = `#version 300 es
precision highp float;
uniform sampler2D colore, prof; uniform int k; uniform float vicino, lontano, fpx, taglio, orizzonte; uniform vec3 fondo;
out vec4 frag;
vec3 lin(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 enc(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
float zDi(ivec2 q) { float d = texelFetch(prof, q, 0).r; if (d >= 1.0) return 1e9; float z = d * 2.0 - 1.0; return 2.0 * vicino * lontano / (lontano + vicino - z * (lontano - vicino)); }
void main() {
  ivec2 o = ivec2(gl_FragCoord.xy) * k; vec3 m = vec3(0.0); float zmin = 1e9;
  for (int y = 0; y < k; y++) for (int x = 0; x < k; x++) { ivec2 q = o + ivec2(x, y); m += lin(texelFetch(colore, q, 0).rgb); zmin = min(zmin, zDi(q)); }  // la media per area, in luce lineare
  m /= float(k * k);
  // i contorni: un salto di profondità di oltre 1,5 Å attorno, solo dove gli atomi sono grandi sullo schermo
  float salto = 0.0; ivec2 c0 = o + ivec2(k / 2);
  for (int i = 0; i < 8; i++) { float a = float(i) * 0.785398; ivec2 q = c0 + ivec2(round(vec2(cos(a), sin(a)) * 1.5 * float(k))); salto = max(salto, step(1.5, zDi(q) - zmin)); }
  float grande = smoothstep(6.0, 14.0, 3.0 * fpx / max(zmin, 1e-3)), t = clamp((zmin - taglio) / max(orizzonte - taglio, 1e-3), 0.0, 1.0), trasp = zmin > 1e8 ? 0.0 : (1.0 - t) * exp(-3.0 * t);
  frag = vec4(enc(mix(m, m * 0.45, 0.6 * salto * grande * trasp)), 1.0);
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
  const vao = gl.createVertexArray(), bufQ = gl.createBuffer(), bufP = gl.createBuffer(), bufR = gl.createBuffer(), bufC = gl.createBuffer();
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, bufQ); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const ist = (l, b, n, t, nm) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, nm, 0, 0); gl.vertexAttribDivisor(l, 1); };
  ist(1, bufP, 3, gl.FLOAT, false); ist(2, bufR, 1, gl.FLOAT, false); ist(3, bufC, 3, gl.UNSIGNED_BYTE, true); gl.bindVertexArray(null);
  const cam = { yaw: 0, pitch: 0, dist: 10, bersaglio: [0, 0, 0], fov: 0.6 };
  let W = 0, H = 0, k = 1, fbo = null, texC = null, texD = null, n = 0, M = null, fondo = [128, 128, 128], tav = null, gen = 0, sporco = true, ricostruisci = false, giro = 0, vivo = true;
  const celle = new Map(), richieste = new Set(), vicineMoto = new Set(); let volute = [], orizzonteVero = 0, ultimaScelta = 0, tempi = [], ascoltatore = null;
  const fili = [], nGen = Math.max(1, Math.min(4, (globalThis.navigator?.hardwareConcurrency || 4) - 2));
  // I FILI DEL MOTO: le celle del moto divise fra nMoto fili (bagno_pieno.worker.js, mia()); nMoto è un'impostazione di
  // calcolo (A MANO, dichiarata: quanti core usare), non cambia il risultato.
  let filiMoto = [], attesi = 0; const codaMoto = [], nMoto = Math.max(1, Math.min(4, (globalThis.navigator?.hardwareConcurrency || 4) - 2));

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
    for (const f of filiMoto) f.postMessage({ tipo: 'moto', lista: mo, centro: B.b, raggio: R });
  }
  function riceviCella(d) {
    if (!richieste.has(d.ch)) return; richieste.delete(d.ch);
    const col = new Uint8Array(3 * d.n); for (let a = 0; a < d.n; a++) { const c = tav?.colori[`${d.fase[a]}|${d.el[a]}`] || fondo; col[3 * a] = c[0]; col[3 * a + 1] = c[1]; col[3 * a + 2] = c[2]; }
    celle.set(d.ch, { ...d, casa: d.pos, pos: d.pos.slice(), col }); ricostruisci = true; tempiCella.push(d.ms);
  }
  const tempiCella = [];
  let offset = new Map();
  function carica() { // i buffer delle istanze: tutte le celle in fila
    let N = 0; for (const c of celle.values()) N += c.n; const P = new Float32Array(3 * N), R = new Float32Array(N), C = new Uint8Array(3 * N); let a = 0; offset = new Map();
    for (const [ch, c] of celle) { offset.set(ch, a); P.set(c.pos, 3 * a); R.set(c.raggio, a); C.set(c.col, 3 * a); a += c.n; }
    gl.bindBuffer(gl.ARRAY_BUFFER, bufP); gl.bufferData(gl.ARRAY_BUFFER, P, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, bufR); gl.bufferData(gl.ARRAY_BUFFER, R, gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, bufC); gl.bufferData(gl.ARRAY_BUFFER, C, gl.STATIC_DRAW);
    n = N; ricostruisci = false; sporco = true;
  }
  let ultimoMoto = 0, tOrologio = null;
  // L'OROLOGIO DEL BAGNO (dinamica/bagno_mw.js, PROGETTO_DINAMICA.md): il tempo fine τ in femtosecondi da quando si entra nel
  // luogo; lo stato delle molecole in dinamica è una funzione di τ. velocita: fs di bagno per secondo vero (300: 10 fs, un
  // passo, ogni fotogramma del moto); negativa: all'indietro, esattamente. Tasti: p pausa, «.» più veloce, «,» più lento
  // (oltre il più lento si passa all'indietro).
  // IL LEGAME COL MONDO: il bagno vive nel tempo assoluto del mondo, (secondo, τ): secondo è il secondo intero del mondo
  // (secondi da oggi, come N.tempo.t; opzioni.tempoMondo() lo dà, se chi monta il bagno ha un orologio del mondo, altrimenti
  // 0 = adesso, regola 11) e τ i femtosecondi dentro quel secondo. Entrando si parte dall'istante del mondo; orologio.t() lo
  // restituisce, per chi torna al mondo. Un secondo di mondo sono 10¹⁵ fs: il bagno lo scorre al rallentatore.
  const orologio = { secondo: 0, tau: 0, velocita: 300, pausa: false, t: () => orologio.secondo + orologio.tau * 1e-15 };
  const FS_SECONDO = 1e15, normalizza = () => { while (orologio.tau < 0) { orologio.tau += FS_SECONDO; orologio.secondo--; } while (orologio.tau >= FS_SECONDO) { orologio.tau -= FS_SECONDO; orologio.secondo++; } };
  const VELOCITA_BAGNO = [-3000, -300, -30, -3, 3, 30, 300, 3000];
  function moto(d) { codaMoto.push(d); attesi = Math.max(0, attesi - 1); sporco = true; }
  function applicaMoto() {
    if (!codaMoto.length) return; gl.bindBuffer(gl.ARRAY_BUFFER, bufP);
    for (const d of codaMoto.splice(0)) for (const m of d.celle) { const c = celle.get(m.ch); if (!c || !vicineMoto.has(m.ch) || m.pos.length !== c.pos.length) continue; c.pos = m.pos; const o = offset.get(m.ch); if (o != null && !ricostruisci) gl.bufferSubData(gl.ARRAY_BUFFER, 12 * o, m.pos); }
  }
  function disegna() {
    dimensiona(); if (ricostruisci) carica(); applicaMoto();
    const B = base(), z0 = taglioDi(B.d), z1 = Math.max(z0 + 1, orizzonteVero || z0 + 50), vicino = Math.max(0.02, z0 - 4), lontano = z1 + 20, f = 1 / Math.tan(cam.fov / 2), asp = W / H;
    const pr = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (lontano + vicino) / (vicino - lontano), -1, 0, 0, (2 * lontano * vicino) / (vicino - lontano), 0]);
    const t = [0, 1, 2].map((r) => -([B.dx, B.su, B.ind][r].reduce((a, v, e) => a + v * B.occhio[e], 0)));
    const vi = new Float32Array([B.dx[0], B.su[0], B.ind[0], 0, B.dx[1], B.su[1], B.ind[1], 0, B.dx[2], B.su[2], B.ind[2], 0, t[0], t[1], t[2], 1]);
    const fo = fondo.map((v) => v / 255), fpx = (H * k) / (2 * Math.tan(cam.fov / 2));
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, W * k, H * k); gl.clearColor(fo[0], fo[1], fo[2], 1); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
    gl.useProgram(S.p); gl.uniformMatrix4fv(S.u.vista, false, vi); gl.uniformMatrix4fv(S.u.proiezione, false, pr); gl.uniform1f(S.u.fpx, fpx); gl.uniform1f(S.u.taglio, z0); gl.uniform1f(S.u.orizzonte, z1);
    gl.uniform3f(S.u.fondo, fo[0], fo[1], fo[2]); const l = [-0.4, 0.55, 0.73], ll = Math.hypot(...l); gl.uniform3f(S.u.luce, l[0] / ll, l[1] / ll, l[2] / ll);
    if (n) { gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.bindVertexArray(null); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.DEPTH_TEST); gl.viewport(0, 0, W, H); gl.useProgram(D.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texC); gl.uniform1i(D.u.colore, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texD); gl.uniform1i(D.u.prof, 1);
    gl.uniform1i(D.u.k, k); gl.uniform1f(D.u.vicino, vicino); gl.uniform1f(D.u.lontano, lontano); gl.uniform1f(D.u.fpx, fpx); gl.uniform1f(D.u.taglio, z0); gl.uniform1f(D.u.orizzonte, z1); gl.uniform3f(D.u.fondo, fo[0], fo[1], fo[2]);
    gl.drawArrays(gl.TRIANGLES, 0, 3); sporco = false;
  }
  function passo(t) {
    giro = vivo ? requestAnimationFrame(passo) : 0; if (!M) return;
    if (t - ultimaScelta > 150 && camCambiata) { camCambiata = false; ultimaScelta = t; scegli(); }
    if (sporco || ricostruisci) { disegna(); tempi.push(t); if (tempi.length > 60) tempi.shift(); }
    if (O.moto !== false && filiMoto.length && !attesi && t - ultimoMoto > 33) { attesi = filiMoto.length; ultimoMoto = t; for (const f of filiMoto) f.postMessage({ tipo: 'passo', tau: orologio.tau, secondo: orologio.secondo }); }
    if (tOrologio !== null && !orologio.pausa) { orologio.tau += ((t - tOrologio) / 1000) * orologio.velocita; normalizza(); } tOrologio = t;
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
  ascolta(window, 'keydown', (e) => { if (!vivo || e.target?.tagName === 'INPUT') return;
    if (e.key === 'p') orologio.pausa = !orologio.pausa;
    else if (e.key === '.' || e.key === ',') { const q = VELOCITA_BAGNO.findIndex((v) => v >= orologio.velocita); orologio.velocita = VELOCITA_BAGNO[Math.max(0, Math.min(VELOCITA_BAGNO.length - 1, (q < 0 ? VELOCITA_BAGNO.length - 1 : q) + (e.key === '.' ? 1 : -1)))]; } });
  ascolta(tela, 'pointerup', () => { tr = null; }); ascolta(tela, 'contextmenu', (e) => e.preventDefault());

  // ---------- il luogo
  function caricaLuogo(luogo) {
    { const tm = Number(opzioni.tempoMondo?.() ?? 0) || 0; orologio.secondo = Math.floor(tm); orologio.tau = Math.round((tm - orologio.secondo) * FS_SECONDO / 10) * 10; normalizza(); }
    for (const f of fili) f.terminate(); for (const f of filiMoto) f.terminate(); filiMoto = []; attesi = 0; codaMoto.length = 0; fili.length = 0; celle.clear(); richieste.clear(); M = null; n = 0; ricostruisci = true;
    fondo = (luogo.coloreSopra || [128, 128, 128]).map((v) => Math.round(v)); const nuovo = () => new Worker(new URL('./bagno_pieno.worker.js', import.meta.url), { type: 'module' });
    const opz = { tettoAtomi: O.tettoAtomi, atomiPerCella: O.atomiPerCella, poroA: O.poroA, granoA: O.granoA };
    for (let q = 0; q < nGen; q++) { const f = nuovo(); f.onmessage = ({ data }) => { if (data.tipo === 'pronto' && q === 0) { M = data.descr; tav = data.tavolozza; cambia(); } else if (data.tipo === 'cella') riceviCella(data); }; f.onerror = (e) => console.warn('bagno_pieno.worker:', e.message); f.postMessage({ tipo: 'luogo', luogo, opz, coloreSopra: q === 0 ? fondo : null }); fili.push(f); }
    for (let q = 0; q < nMoto; q++) { const f = nuovo(); f.onmessage = ({ data }) => { if (data.tipo === 'moto') moto(data); }; f.postMessage({ tipo: 'luogo', luogo, opz, parte: [q, nMoto] }); filiMoto.push(f); }
    return new Promise((ok) => { const guarda = () => (M ? ok(M) : setTimeout(guarda, 50)); guarda(); });
  }
  if (opzioni.luogo) caricaLuogo(opzioni.luogo);
  dimensiona();
  return {
    orologio,
    camera: cam, opzioni: O, gl,
    carica: caricaLuogo,
    avvia: () => { vivo = true; if (!giro) giro = requestAnimationFrame(passo); },
    ferma: () => { vivo = false; if (giro) cancelAnimationFrame(giro); giro = 0; },
    ridimensiona: () => { dimensiona(); cambia(); },
    cambia,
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
