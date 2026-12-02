// resa.js — LA RESA DELLE MOLECOLE VERE, in WebGL2 senza librerie.
//
// · Ogni atomo è un IMPOSTORE: un quadrato (istanziato) che lo shader disegna come una sfera vera, intersecando il raggio
//   di vista con la sfera e scrivendo la profondità esatta (gl_FragDepth): le sfere si compenetrano giuste.
// · L'OMBRA AMBIENTALE è doppia: per atomo (quanti atomi ha intorno entro 10 Å: chi sta nelle tasche è più scuro), e sullo
//   schermo (SSAO: quanta profondità più vicina c'è intorno a ogni pixel, in Å).
// · Lo STILE è quello di Illustrate (Goodsell, Autin, Olson 2019, Structure 27:1716): colori piatti chiari, il carbonio più
//   chiaro degli altri atomi della stessa catena, contorni neri sulle sagome (salti di profondità) e tra catene diverse.
//   La tavolozza è quella di Okabe e Ito (2008), leggibile da chi non distingue i colori; i contorni tra catene dicono la
//   stessa cosa anche senza il colore.
// · Si disegna ai pixel del dispositivo (devicePixelRatio): nitido sugli schermi densi.
// Regge 100.000 atomi: un'istanza di 4 vertici per atomo, e il passo dopo è uno solo a schermo intero.
import { vdw, AMMINOACIDI, NUCLEOTIDI, ACQUA } from './pdb.js';

// Okabe–Ito: arancio, celeste, verde azzurro, porpora, blu, giallo; il vermiglio per i gruppi eteroatomici (l'eme, gli ioni)
export const TAVOLOZZA = ['#E69F00', '#56B4E9', '#009E73', '#CC79A7', '#0072B2', '#F0E442'];
// per elemento (le molecole piccole e i cristalli): toni Okabe–Ito vicini ai colori CPK abituali
const ELEMENTI = { C: '#B8B2A6', H: '#F4F1EA', O: '#D55E00', N: '#0072B2', S: '#F0E442', P: '#E69F00', CL: '#009E73', F: '#009E73', BR: '#8C510A', I: '#762A83', NA: '#56B4E9', K: '#56B4E9', MG: '#009E73', CA: '#009E73', FE: '#B8412B', SI: '#E69F00', ZN: '#56B4E9', CU: '#B8412B' };
export const coloreElemento = (e) => rgb(ELEMENTI[e] || '#CC79A7').map((v) => Math.round(255 * schiarisci([v], 0.15)[0]));
const ETERO = '#D55E00', SS = { 0: '#B8B2A6', 1: '#D55E00', 2: '#0072B2' };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const schiarisci = (c, t) => c.map((v) => v + (1 - v) * t);

const VS_SFERA = `#version 300 es
layout(location=0) in vec2 angolo;
layout(location=1) in vec3 centro;
layout(location=2) in float raggio;
layout(location=3) in vec4 colore;
layout(location=4) in float gruppo;
uniform mat4 vista, proiezione;
out vec3 vCentro, vPunto; out float vRaggio, vGruppo; out vec4 vColore;
void main() {
  vec4 c = vista * vec4(centro, 1.0);
  float d = length(c.xyz), k = raggio * d / sqrt(max(d * d - raggio * raggio, 1e-3)) * 1.12; // (la sagoma in prospettiva)
  vec3 p = c.xyz + vec3(angolo * k, 0.0);
  vCentro = c.xyz; vPunto = p; vRaggio = raggio; vColore = colore; vGruppo = gruppo;
  gl_Position = proiezione * vec4(p, 1.0);
}`;
const FS_SFERA = `#version 300 es
precision highp float;
in vec3 vCentro, vPunto; in float vRaggio, vGruppo; in vec4 vColore;
uniform mat4 proiezione; uniform vec3 luce;
out vec4 frag;
void main() {
  vec3 dir = normalize(vPunto);
  float b = dot(dir, vCentro), h = b * b - dot(vCentro, vCentro) + vRaggio * vRaggio;
  if (h < 0.0) discard;
  vec3 p = dir * (b - sqrt(h)), n = (p - vCentro) / vRaggio;
  vec4 clip = proiezione * vec4(p, 1.0);
  gl_FragDepth = clip.z / clip.w * 0.5 + 0.5;
  float diff = max(dot(n, luce), 0.0), orlo = smoothstep(0.25, 0.0, n.z);   // (un'ombra leggera sul bordo di ogni atomo)
  vec3 c = vColore.rgb * (0.82 + 0.18 * diff) * mix(0.68, 1.0, vColore.a) * (1.0 - 0.10 * orlo);
  frag = vec4(c, vGruppo);
}`;
const VS_PIENO = `#version 300 es
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
const FS_DOPO = `#version 300 es
precision highp float;
uniform sampler2D colore, prof; uniform vec2 px; uniform float vicino, lontano, pxA, spessore, ssao; uniform vec3 fondo;
out vec4 frag;
float lin(float d) { float z = d * 2.0 - 1.0; return 2.0 * vicino * lontano / (lontano + vicino - z * (lontano - vicino)); }
float zDi(vec2 uv) { float d = texture(prof, uv).r; return d >= 1.0 ? 1e6 : lin(d); }
void main() {
  vec2 uv = gl_FragCoord.xy * px;
  vec4 c = texture(colore, uv); float z0 = zDi(uv);
  // i contorni: salti di profondità (> 5 Å: la sagoma) e cambi di catena, guardando a una distanza di «spessore» pixel
  float sagoma = 0.0, catena = 0.0;
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.785398; vec2 o = vec2(cos(a), sin(a)) * spessore * px;
    float zn = zDi(uv + o); vec4 cn = texture(colore, uv + o);
    if (zn - z0 > 5.0) sagoma += 0.125 * 2.0;                        // (solo dal lato davanti: la linea sta sul bordo della cosa vicina)
    if (z0 < 1e5 && zn < 1e5 && abs(cn.a - c.a) > 0.002 && abs(zn - z0) < 5.0) catena += 0.125 * 2.0;
  }
  if (z0 > 1e5 && sagoma == 0.0) { frag = vec4(fondo, 1.0); return; }
  // SSAO: 16 campioni su una spirale di raggio 6 Å; occlude chi sta davanti da 0,5 a 10 Å
  float occ = 0.0, R = clamp(6.0 * pxA, 2.0, 60.0);
  for (int i = 0; i < 16; i++) {
    float t = (float(i) + 0.5) / 16.0, a = float(i) * 2.39996; vec2 o = vec2(cos(a), sin(a)) * sqrt(t) * R * px;
    float dz = z0 - zDi(uv + o); occ += step(0.5, dz) * (1.0 - smoothstep(4.0, 10.0, dz));
  }
  vec3 col = z0 > 1e5 ? fondo : c.rgb * (1.0 - ssao * occ / 16.0);
  float inchiostro = clamp(max(sagoma, 0.8 * catena), 0.0, 1.0);
  frag = vec4(mix(col, vec3(0.07, 0.065, 0.06), inchiostro), 1.0);
}`;

function programma(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const nome = gl.getActiveUniform(p, i).name; u[nome] = gl.getUniformLocation(p, nome); }
  return { p, u };
}

// l'ombra per atomo: quanti vicini entro 10 Å, portata in [0, 1] tra il 5° e il 95° percentile (1 = esposto)
export function ombraPerAtomo(x, y, z, scelti) {
  const L = 10, g = new Map(), k = (a, b, c) => (a * 73856093) ^ (b * 19349663) ^ (c * 83492791);
  for (const a of scelti) { const q = k(Math.floor(x[a] / L), Math.floor(y[a] / L), Math.floor(z[a] / L)); let c = g.get(q); if (!c) g.set(q, (c = [])); c.push(a); }
  const conta = new Float32Array(scelti.length);
  scelti.forEach((a, i) => {
    const gi = Math.floor(x[a] / L), gj = Math.floor(y[a] / L), gl = Math.floor(z[a] / L); let s = 0;
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) for (let dl = -1; dl <= 1; dl++) { const c = g.get(k(gi + di, gj + dj, gl + dl)); if (!c) continue;
      for (const b of c) { const dx = x[a] - x[b], dy = y[a] - y[b], dz = z[a] - z[b], d2 = dx * dx + dy * dy + dz * dz; if (d2 < 100) s += 1 - d2 / 100; } }
    conta[i] = s;
  });
  const o = Float32Array.from(conta).sort(), lo = o[Math.floor(o.length * 0.05)] ?? 0, hi = o[Math.floor(o.length * 0.95)] ?? 1;
  return conta.map((v) => 1 - Math.min(1, Math.max(0, (v - lo) / Math.max(hi - lo, 1e-6))));
}

export function creaResa(tela) {
  const gl = tela.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl) throw new Error('WebGL2 non c\'è');
  const S = programma(gl, VS_SFERA, FS_SFERA), D = programma(gl, VS_PIENO, FS_DOPO);
  const vao = gl.createVertexArray(), bufQ = gl.createBuffer(), bufP = gl.createBuffer(), bufR = gl.createBuffer(), bufC = gl.createBuffer(), bufG = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, bufQ); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const istanza = (loc, buf, n, tipo, norm) => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, tipo, norm, 0, 0); gl.vertexAttribDivisor(loc, 1); };
  istanza(1, bufP, 3, gl.FLOAT, false); istanza(2, bufR, 1, gl.FLOAT, false); istanza(3, bufC, 4, gl.UNSIGNED_BYTE, true); istanza(4, bufG, 1, gl.FLOAT, false);
  gl.bindVertexArray(null);
  let fbo = null, texC = null, texD = null, W = 0, H = 0, n = 0;
  const st = { scelti: [], centro: [0, 0, 0], raggio: 10, s: null };

  function dimensiona() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3), w = Math.max(1, Math.round(tela.clientWidth * dpr)), h = Math.max(1, Math.round(tela.clientHeight * dpr));
    if (w === W && h === H && fbo) return; W = w; H = h; tela.width = w; tela.height = h;
    if (fbo) { gl.deleteFramebuffer(fbo); gl.deleteTexture(texC); gl.deleteTexture(texD); }
    const tex = (fi, f, t) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, fi, w, h, 0, f, t, null); for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v); return x; };
    texC = tex(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE); texD = tex(gl.DEPTH_COMPONENT32F, gl.DEPTH_COMPONENT, gl.FLOAT);
    fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texC, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, texD, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  // la struttura: si tolgono le acque; i colori per catena (o per struttura secondaria)
  function carica(s, { colori = 'catene' } = {}) {
    st.s = s; st.scelti = []; for (let a = 0; a < s.n; a++) if (!ACQUA.has(s.residui[a])) st.scelti.push(a);
    n = st.scelti.length;
    const P = new Float32Array(3 * n), R = new Float32Array(n), G = new Float32Array(n);
    let cx = 0, cy = 0, cz = 0;
    st.scelti.forEach((a, i) => { P[3 * i] = s.x[a]; P[3 * i + 1] = s.y[a]; P[3 * i + 2] = s.z[a]; R[i] = vdw(s.elementi[a]); cx += s.x[a]; cy += s.y[a]; cz += s.z[a]; });
    st.centro = [cx / n, cy / n, cz / n]; let r2 = 0;
    for (let i = 0; i < n; i++) r2 = Math.max(r2, (P[3 * i] - st.centro[0]) ** 2 + (P[3 * i + 1] - st.centro[1]) ** 2 + (P[3 * i + 2] - st.centro[2]) ** 2);
    st.raggio = Math.sqrt(r2) + 2;
    st.ao = ombraPerAtomo(s.x, s.y, s.z, st.scelti);
    const catene = [...new Set(st.scelti.map((a) => s.catene[a]))]; let gruppi = new Map();
    st.scelti.forEach((a, i) => { const k = `${s.catene[a]}|${s.het[a] && !AMMINOACIDI.has(s.residui[a]) && !NUCLEOTIDI.has(s.residui[a]) ? s.seq[a] : ''}`; if (!gruppi.has(k)) gruppi.set(k, gruppi.size); G[i] = ((gruppi.get(k) % 250) + 1) / 255; });
    st.catene = catene;
    gl.bindBuffer(gl.ARRAY_BUFFER, bufP); gl.bufferData(gl.ARRAY_BUFFER, P, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufR); gl.bufferData(gl.ARRAY_BUFFER, R, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufG); gl.bufferData(gl.ARRAY_BUFFER, G, gl.STATIC_DRAW);
    colora(colori);
    return { atomi: n, centro: st.centro, raggio: st.raggio, catene };
  }
  function colora(modo) {
    const s = st.s, C = new Uint8Array(4 * n);
    if (modo instanceof Uint8Array) { // (colori dati, uno per atomo: il bagno molecolare, bagno.js coloriContinui)
      st.scelti.forEach((a, i) => { C[4 * i] = modo[4 * a]; C[4 * i + 1] = modo[4 * a + 1]; C[4 * i + 2] = modo[4 * a + 2]; C[4 * i + 3] = st.ao[i] * 255; });
      gl.bindBuffer(gl.ARRAY_BUFFER, bufC); gl.bufferData(gl.ARRAY_BUFFER, C, gl.STATIC_DRAW); return; }
    st.scelti.forEach((a, i) => {
      const etero = s.het[a] && !AMMINOACIDI.has(s.residui[a]) && !NUCLEOTIDI.has(s.residui[a]);
      let base;
      if (modo === 'elementi') base = rgb(ELEMENTI[s.elementi[a]] || '#CC79A7');
      else if (modo === 'struttura') base = rgb(etero ? ETERO : NUCLEOTIDI.has(s.residui[a]) ? '#F0E442' : SS[s.ss[a]]);
      else base = rgb(etero ? ETERO : TAVOLOZZA[st.catene.indexOf(s.catene[a]) % TAVOLOZZA.length]);
      const c = modo === 'elementi' ? schiarisci(base, 0.15) : s.elementi[a] === 'C' || s.elementi[a] === 'H' ? schiarisci(base, 0.45) : schiarisci(base, 0.12);
      C[4 * i] = c[0] * 255; C[4 * i + 1] = c[1] * 255; C[4 * i + 2] = c[2] * 255; C[4 * i + 3] = st.ao[i] * 255;
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, bufC); gl.bufferData(gl.ARRAY_BUFFER, C, gl.STATIC_DRAW);
  }
  // le posizioni nuove (i moti): un Float32Array 3n nello stesso ordine degli atomi scelti
  function posizioni(P) { gl.bindBuffer(gl.ARRAY_BUFFER, bufP); gl.bufferSubData(gl.ARRAY_BUFFER, 0, P); }

  // cam: { R (matrice 3×3 di rotazione, righe), dist, centro, fov }
  function disegna(cam, { fondo = [0.957, 0.945, 0.918] } = {}) {
    dimensiona();
    const f = 1 / Math.tan(cam.fov / 2), asp = W / H, vicino = Math.max(0.5, cam.dist - st.raggio * 1.3), lontano = cam.dist + st.raggio * 1.3;
    const pr = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (lontano + vicino) / (vicino - lontano), -1, 0, 0, 2 * lontano * vicino / (vicino - lontano), 0]);
    const R = cam.R, c = cam.centro, t = [0, 1, 2].map((i) => -(R[3 * i] * c[0] + R[3 * i + 1] * c[1] + R[3 * i + 2] * c[2]));
    const vi = new Float32Array([R[0], R[3], R[6], 0, R[1], R[4], R[7], 0, R[2], R[5], R[8], 0, t[0], t[1], t[2] - cam.dist, 1]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
    gl.useProgram(S.p); gl.uniformMatrix4fv(S.u.vista, false, vi); gl.uniformMatrix4fv(S.u.proiezione, false, pr);
    const l = [-0.4, 0.55, 0.73], ll = Math.hypot(...l); gl.uniform3f(S.u.luce, l[0] / ll, l[1] / ll, l[2] / ll);
    gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.bindVertexArray(null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.DEPTH_TEST);
    gl.useProgram(D.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texC); gl.uniform1i(D.u.colore, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texD); gl.uniform1i(D.u.prof, 1);
    const dpr = W / Math.max(1, tela.clientWidth);
    gl.uniform2f(D.u.px, 1 / W, 1 / H); gl.uniform1f(D.u.vicino, vicino); gl.uniform1f(D.u.lontano, lontano);
    gl.uniform1f(D.u.pxA, H / (2 * cam.dist * Math.tan(cam.fov / 2))); gl.uniform1f(D.u.spessore, 1.6 * dpr); gl.uniform1f(D.u.ssao, 0.4);
    gl.uniform3f(D.u.fondo, fondo[0], fondo[1], fondo[2]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  return { carica, colora, posizioni, disegna, dimensiona, stato: st, gl };
}
