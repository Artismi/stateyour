// Mini vasca: i corpi calcolati (dossier 24, passo 7) nuotano insieme, ognuno con la sua onda e la sua velocità, dove sta il suo cibo.
const S64 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_', $ = (i) => document.getElementById(i), COL = [[0.85, 0.54, 0.45], [0.94, 0.82, 0.33], [0.55, 0.25, 0.5], [0.87, 0.9, 0.92], [0.86, 0.1, 0.1]];
const VASCA = [180, 90, 80]; // mm: lunghezza, larghezza, altezza
const POSTO = { preda: { z: 40, a: 60, b: 28 }, acqua: { z: 52, a: 50, b: 22 }, sciolto: { z: 30, a: 30, b: 14 }, fondo: { z: 0, a: 55, b: 26 }, luce: { z: 68, a: 20, b: 10 } };
const NOTE_F = { acqua: 'Non nuota: la corrente sul fondo porta il plancton (puntini verdi), le ciglia lo spingono dentro.', sciolto: 'Non nuota: il cibo sciolto entra dalla pelle, la corrente lo rinnova.', luce: 'Non nuota: la luce arriva dall’alto e le alghe ospiti nel tessuto che assorbe fanno il cibo.' };
const NOMI = { preda: 'Prede che scappano', acqua: 'Cibo portato dall’acqua', sciolto: 'Cibo sciolto', fondo: 'Cibo sul fondo', luce: 'Alghe ospiti e luce' };
const NOTE = { preda: 'Insegue i copepodi (punti chiari che scattano) e li prende davanti.', acqua: 'Il plancton (puntini verdi) arriva con l’acqua: le ciglia la spingono attraverso il corpo.', sciolto: 'Il cibo sciolto non si vede: entra dalla pelle.', fondo: 'Mangia lo strato sul fondo, passandoci sopra.', luce: 'Sta vicino alla luce: le alghe ospiti nel tessuto che assorbe fanno il cibo.' };
const leggi = (t, X, y, Z, intero) => { const s = t.replace(/~(\d+)~/g, (_, n) => '0'.repeat(+n)), Y = intero ? y : 2 * y, a = new Float32Array(X * Y * Z); for (let k = 0; k < Z; k++) for (let j = 0; j < y; j++) for (let i = 0; i < X; i++) { const v = S64.indexOf(s[(k * y + j) * X + i]) / 63; if (intero) a[(k * Y + j) * X + i] = v; else a[(k * Y + y + j) * X + i] = a[(k * Y + y - 1 - j) * X + i] = v; } return a; }; // mezzo corpo → corpo intero; chi sta fermo è già intero

/** pelle: superficie (surface nets) del corpo intero, in mm, con colore dei tessuti e onda laterale in ogni vertice */
function pelle(b) {
  const [X, y, Z] = b.n, Y = b.intero ? y : 2 * y, mm = b.h * 1e3, d = leggi(b.d, X, y, Z, b.intero), P = b.P.map((p) => leggi(p, X, y, Z, b.intero)), at = (i, j, k) => (i < 0 || j < 0 || k < 0 || i >= X || j >= Y || k >= Z ? 0 : d[(k * Y + j) * X + i]);
  const onda = (x) => { if (!b.onda) return [0, 0]; const i = Math.max(0, Math.min(X - 1, x)), a = Math.floor(i), c = Math.min(X - 1, a + 1), t = i - a; return [0, 1].map((z) => ((1 - t) * b.onda[z][a] + t * b.onda[z][c]) * 1e-4); }; // ×1e7 m → mm
  const colore = (x, yy, z) => { const o = [0, 0, 0, 0, 0], i = Math.floor(x), j = Math.floor(yy), k = Math.floor(z); let w = 1e-6; for (let q = 0; q < 8; q++) { const a = i + (q & 1), e = j + ((q >> 1) & 1), c = k + (q >> 2); if (a < 0 || e < 0 || c < 0 || a >= X || e >= Y || c >= Z) continue; const u = (c * Y + e) * X + a, v = (1 - Math.abs(x - a)) * (1 - Math.abs(yy - e)) * (1 - Math.abs(z - c)); for (let r = 0; r < 5; r++) o[r] += v * P[r][u]; w += v * d[u]; } const t = o.reduce((s, x) => s + x, 1e-6); return [0, 1, 2].map((c) => o.reduce((s, x, q) => s + x * COL[q][c], 0) / t); };
  const id = new Map(), Pp = [], N = [], K = [], W = [], I = [], ky = (i, j, k) => ((k + 2) * (Y + 4) + j + 2) * (X + 4) + i + 2; let zmin = 1e9;
  for (let k = -1; k < Z; k++) for (let j = -1; j < Y; j++) for (let i = -1; i < X; i++) { const v = []; let m = 0; for (let q = 0; q < 8; q++) { v[q] = at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2)); if (v[q] >= 0.5) m |= 1 << q; } if (!m || m === 255) continue;
    let x = 0, yy = 0, z = 0, n = 0; for (let q = 0; q < 8; q++) for (const e of [1, 2, 4]) { if (q & e) continue; const r = q | e; if (v[q] >= 0.5 === v[r] >= 0.5) continue; const u = (0.5 - v[q]) / (v[r] - v[q]); x += (q & 1) + (e === 1 ? u : 0); yy += ((q >> 1) & 1) + (e === 2 ? u : 0); z += (q >> 2) + (e === 4 ? u : 0); n++; } x = i + x / n; yy = j + yy / n; z = k + z / n;
    id.set(ky(i, j, k), Pp.length / 3); const pz = (z - Z / 2 + 0.5) * mm; zmin = Math.min(zmin, pz); Pp.push((x - X / 2 + 0.5) * mm, (yy - Y / 2 + 0.5) * mm, pz);
    const G = [v[0] + v[2] + v[4] + v[6] - v[1] - v[3] - v[5] - v[7], v[0] + v[1] + v[4] + v[5] - v[2] - v[3] - v[6] - v[7], v[0] + v[1] + v[2] + v[3] - v[4] - v[5] - v[6] - v[7]], l = Math.hypot(...G) || 1; N.push(...G.map((g) => g / l)); K.push(...colore(x, yy, z)); W.push(...onda(x + 0.5)); }
  for (let k = 0; k < Z; k++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) { const a = at(i, j, k) >= 0.5; for (const [b1, c] of [[at(i + 1, j, k) >= 0.5, [[0, -1, -1], [0, 0, -1], [0, 0, 0], [0, -1, 0]]], [at(i, j + 1, k) >= 0.5, [[-1, 0, -1], [-1, 0, 0], [0, 0, 0], [0, 0, -1]]], [at(i, j, k + 1) >= 0.5, [[-1, -1, 0], [0, -1, 0], [0, 0, 0], [-1, 0, 0]]]]) { if (a === b1) continue; const q = c.map((e) => id.get(ky(i + e[0], j + e[1], k + e[2]))); if (q.some((e) => e === undefined)) continue; if (a) I.push(q[0], q[1], q[2], q[0], q[2], q[3]); else I.push(q[0], q[2], q[1], q[0], q[3], q[2]); } }
  return { p: new Float32Array(Pp), n: new Float32Array(N), k: new Float32Array(K), w: new Float32Array(W), I: new Uint32Array(I), zmin };
}

const cv = $('c'), gl = cv.getContext('webgl2', { antialias: true }), cam = { a: -1.9, e: 0.3, d: 45, t: [90, 45, 35] };
const prog = (v, f) => { const pr = gl.createProgram(); for (const [t, s] of [[35633, v], [35632, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, 35713)) throw Error(gl.getShaderInfoLog(x)); gl.attachShader(pr, x); } gl.linkProgram(pr); return pr; };
const PROI = `uniform mat4 V;uniform float asp;vec4 proietta(vec3 P){vec4 q=V*vec4(P,1.);float n=2.,f=3000.;return vec4(q.x*2.*asp,q.y*2.,-q.z*(f+n)/(f-n)-2.*f*n/(f-n),-q.z);}`;
const NEBBIA = `vec3 acqua(vec3 c,vec3 P,vec3 o){float d=length(P-o);float luce=.55+.45*clamp(P.z/${VASCA[2]}.,0.,1.);return mix(c*luce,vec3(.03,.11,.14),clamp((d-120.)/700.,0.,.75));}`;
const pc = prog(`#version 300 es
in vec3 p,n,k;in vec2 w;uniform vec4 T;uniform float ph;${PROI}out vec3 N,K,P;void main(){vec3 q=p;q.y+=w.x*cos(ph)-w.y*sin(ph);float c=cos(T.w),s=sin(T.w);P=vec3(c*q.x-s*q.y,s*q.x+c*q.y,q.z)+T.xyz;N=vec3(c*n.x-s*n.y,s*n.x+c*n.y,n.z);K=k;gl_Position=proietta(P);}`, `#version 300 es
precision highp float;in vec3 N,K,P;uniform vec3 o;uniform float sel;${NEBBIA}out vec4 f;void main(){vec3 n=normalize(N),v=normalize(o-P);if(dot(n,v)<0.)n=-n;vec3 L=normalize(vec3(.2,.3,1.));vec3 c=K*(.3+.62*max(dot(n,L),0.))+.12*pow(1.-max(dot(n,v),0.),3.)+.12*pow(max(dot(n,normalize(L+v)),0.),40.)+sel*.18*pow(1.-max(dot(n,v),0.),2.)*vec3(1.,.8,.4);f=vec4(acqua(c,P,o),1.);}`);
const pp = prog(`#version 300 es
in vec3 p;in vec3 k;${PROI}out vec3 K,P;void main(){P=p;K=k;vec4 q=proietta(p);gl_Position=q;gl_PointSize=clamp(500./q.w,1.5,7.);}`, `#version 300 es
precision highp float;in vec3 K,P;uniform vec3 o;${NEBBIA}out vec4 f;void main(){vec2 u=gl_PointCoord*2.-1.;if(dot(u,u)>1.)discard;f=vec4(acqua(K,P,o),1.);}`);
const pf = prog(`#version 300 es
in vec3 p;${PROI}out vec3 P;void main(){P=p;gl_Position=proietta(p);}`, `#version 300 es
precision highp float;in vec3 P;uniform vec3 o;${NEBBIA}out vec4 f;void main(){float g=.5+.5*sin(P.x*.7)*sin(P.y*.9);vec3 c=mix(vec3(.55,.48,.33),vec3(.62,.55,.38),g);if(P.z>.5)c=vec3(.25,.45,.5);f=vec4(acqua(c,P,o),P.z>.5?.25:1.);}`);
gl.enable(2929);

// fondo sabbioso e vetri della vasca
const [VL, VW, VH] = VASCA, fondo = new Float32Array([0, 0, 0, VL, 0, 0, VL, VW, 0, 0, 0, 0, VL, VW, 0, 0, VW, 0]), vetri = new Float32Array([0, 0, 0, VL, 0, 0, VL, 0, VH, VL, 0, VH, 0, 0, VH, 0, 0, 0, 0, VW, 0, VL, VW, 0, VL, VW, VH, VL, VW, VH, 0, VW, VH, 0, VW, 0, 0, 0, 0, 0, VW, 0, 0, VW, VH, 0, VW, VH, 0, 0, VH, 0, 0, 0, VL, 0, 0, VL, VW, 0, VL, VW, VH, VL, VW, VH, VL, 0, VH, VL, 0, 0]);
const bfF = gl.createBuffer(); gl.bindBuffer(34962, bfF); gl.bufferData(34962, fondo, 35044); const bfV = gl.createBuffer(); gl.bindBuffer(34962, bfV); gl.bufferData(34962, vetri, 35044);
// particelle: plancton (va con l'acqua), copepodi (scattano), strato sul fondo
let seme = 11; const caso = () => ((seme = (seme * 16807) % 2147483647) / 2147483647); // solo per la scena, non per la vita
const nP = 1500, nC = 50, nF = 2200, punti = new Float32Array((nP + nC + nF) * 3), colori = new Float32Array((nP + nC + nF) * 3), cop = [];
for (let i = 0; i < nP; i++) { punti.set([caso() * VL, caso() * VW, 8 + caso() * (VH - 8)], 3 * i); colori.set([0.35, 0.6, 0.38], 3 * i); }
for (let i = 0; i < nC; i++) { const q = { x: caso() * VL, y: caso() * VW, z: 15 + caso() * 50, v: [0, 0, 0], t: caso() * 3 }; cop.push(q); colori.set([0.92, 0.9, 0.78], 3 * (nP + i)); }
for (let i = 0; i < nF; i++) { punti.set([caso() * VL, caso() * VW, 0.15], 3 * (nP + nC + i)); colori.set([0.32, 0.4, 0.18], 3 * (nP + nC + i)); }
const bfP = gl.createBuffer(), bfC = gl.createBuffer(); gl.bindBuffer(34962, bfC); gl.bufferData(34962, colori, 35044);

// i corpi
let corpi = [], scelto = 0, tempo = 0, ult = 0, segui = true;
function prepara(s) {
  corpi = D.filter((b) => +b.s === s).sort((a, b) => Object.keys(NOMI).indexOf(a.nome) - Object.keys(NOMI).indexOf(b.nome)).map((b, i) => { const M = pelle(b), vao = gl.createVertexArray(); gl.bindVertexArray(vao); for (const [q, n] of [['p', 3], ['n', 3], ['k', 3], ['w', 2]]) { const f = gl.createBuffer(); gl.bindBuffer(34962, f); gl.bufferData(34962, M[q], 35044); const a = gl.getAttribLocation(pc, q); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, n, 5126, false, 0, 0); } const e = gl.createBuffer(); gl.bindBuffer(34963, e); gl.bufferData(34963, M.I, 35044); gl.bindVertexArray(null);
    const P = POSTO[b.nome], z = b.nome === 'fondo' || b.modo === 'fermo' ? -M.zmin + 0.4 : P.z; return { b, vao, n: M.I.length, P, z, giro: i * 1.3, fase: 0, pos: [VL / 2, VW / 2, z], dir: 0 }; });
  $('chi').innerHTML = corpi.map((c, i) => `<button data-i="${i}" aria-pressed="${i === scelto}">${NOMI[c.b.nome]}${c.b.modo === 'fermo' ? ', fermo' : ''}</button>`).join(' '); $('chi').querySelectorAll('button').forEach((x) => (x.onclick = () => { scelto = +x.dataset.i; info(); }));
  info();
}
const v = (x, c = 3) => (typeof x === 'number' ? (+x.toPrecision(c)).toLocaleString('it-IT') : x);
function info() { const c = corpi[scelto], b = c.b; $('chi').querySelectorAll('button').forEach((x, i) => x.setAttribute('aria-pressed', i === scelto)); $('t').textContent = `${NOMI[b.nome]}${b.modo === 'fermo' ? ', attaccato al fondo' : ''}, stirpe ${b.s}`; $('nota').textContent = (b.modo === 'fermo' ? NOTE_F[b.nome] : NOTE[b.nome]) + (b.pronto ? '' : ' Corpo ancora in crescita: anteprima.'); $('m').innerHTML = [['Crociera', v(b.U) + ' mm/s'], ['Scatto', v(b.fuga) + ' mm/s'], ['Battiti', b.Hz ? v(b.Hz) + ' al secondo' : 'nessuno'], ['Misure', b.mm.map((x) => v(x, 2)).join(' × ') + ' mm'], ['Cibo minimo', v(b.R) + (b.nome === 'fondo' ? ' mol C/m²' : b.nome === 'luce' ? ' (spesa / produzione)' : ' mol C/m³')], ['Muscolo', Math.round(b.quote[2] * 100) + '%'], ['Assorbe', Math.round(b.quote[0] * 100) + '%'], ['Digerisce', Math.round(b.quote[1] * 100) + '%']].map((r) => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join(''); }
$('st').innerHTML = [...new Set(D.map((b) => +b.s))].sort().map((s) => `<option>${s}</option>`).join(''); $('st').onchange = () => { scelto = Math.min(scelto, 4); prepara(+$('st').value); }; $('segui').onclick = () => { segui = !segui; $('segui').setAttribute('aria-pressed', segui); };

function muovi(dt) {
  tempo += dt;
  for (const c of corpi) { const b = c.b, P = c.P, U = Math.max(0, b.U), per = 2 * Math.PI * Math.sqrt((P.a * P.a + P.b * P.b) / 2); c.giro += (dt * U) / per * 2 * Math.PI; c.fase += dt * (b.Hz || 0) * 2 * Math.PI; const t = c.giro, x = VL / 2 + P.a * Math.cos(t), y = VW / 2 + P.b * Math.sin(t), dx = -P.a * Math.sin(t), dy = P.b * Math.cos(t), z = b.nome === 'fondo' || b.modo === 'fermo' ? c.z : c.z + 3 * Math.sin(t * 2 + c.giro * 0); c.pos = [x, y, z]; c.dir = Math.atan2(dy, dx) + Math.PI; }
  for (let i = 0; i < nP; i++) { const q = 3 * i; punti[q] += dt * 2 * Math.sin(tempo * 0.3 + i); punti[q + 2] += dt * 0.4 * Math.cos(tempo * 0.2 + i * 1.7); if (punti[q] > VL) punti[q] -= VL; if (punti[q] < 0) punti[q] += VL; }
  for (let i = 0; i < nC; i++) { const c = cop[i]; c.t -= dt; if (c.t < 0) { const a = caso() * 6.283, e = (caso() - 0.5) * 1.2, s = 40 + caso() * 80; c.v = [Math.cos(a) * Math.cos(e) * s, Math.sin(a) * Math.cos(e) * s, Math.sin(e) * s]; c.t = 0.5 + caso() * 2.5; } const sm = Math.exp(-dt * 12); c.v = c.v.map((x) => x * sm); c.x = (c.x + c.v[0] * dt + VL) % VL; c.y = Math.max(1, Math.min(VW - 1, c.y + c.v[1] * dt)); c.z = Math.max(5, Math.min(VH - 5, c.z + c.v[2] * dt)); punti.set([c.x, c.y, c.z], 3 * (nP + i)); }
}
function disegna(t) {
  requestAnimationFrame(disegna); const dt = (Math.min(0.05, (t - ult) / 1e3 || 0)) * +$('tempo').value; ult = t; if (corpi.length) muovi(dt);
  const r = Math.min(2, devicePixelRatio || 1), w = (cv.clientWidth * r) | 0, h = (cv.clientHeight * r) | 0; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h); gl.clearColor(0.03, 0.11, 0.14, 1); gl.clear(16640);
  if (segui && corpi[scelto]) cam.t = cam.t.map((x, i) => x + (corpi[scelto].pos[i] - x) * Math.min(1, dt * 0 + 0.08));
  const ca = Math.cos(cam.a), sa = Math.sin(cam.a), ce = Math.cos(cam.e), se = Math.sin(cam.e), o = [cam.t[0] + ca * ce * cam.d, cam.t[1] + sa * ce * cam.d, cam.t[2] + se * cam.d], R = [-sa, ca, 0], U = [-ca * se, -sa * se, ce], F = [ca * ce, sa * ce, se], g = (v) => -(v[0] * o[0] + v[1] * o[1] + v[2] * o[2]), V = [R[0], U[0], F[0], 0, R[1], U[1], F[1], 0, R[2], U[2], F[2], 0, g(R), g(U), g(F), 1], u = (p, n) => gl.getUniformLocation(p, n), comuni = (p) => { gl.useProgram(p); gl.uniformMatrix4fv(u(p, 'V'), false, V); gl.uniform1f(u(p, 'asp'), h / w); gl.uniform3fv(u(p, 'o'), o); };
  comuni(pf); const af = gl.getAttribLocation(pf, 'p'); gl.bindBuffer(34962, bfF); gl.enableVertexAttribArray(af); gl.vertexAttribPointer(af, 3, 5126, false, 0, 0); gl.drawArrays(4, 0, 6);
  comuni(pp); gl.bindBuffer(34962, bfP); gl.bufferData(34962, punti, 35048); const ap = gl.getAttribLocation(pp, 'p'); gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 3, 5126, false, 0, 0); gl.bindBuffer(34962, bfC); const ak = gl.getAttribLocation(pp, 'k'); gl.enableVertexAttribArray(ak); gl.vertexAttribPointer(ak, 3, 5126, false, 0, 0); gl.drawArrays(0, 0, nP + nC + nF); gl.disableVertexAttribArray(ak);
  comuni(pc); corpi.forEach((c, i) => { gl.bindVertexArray(c.vao); gl.uniform4f(u(pc, 'T'), ...c.pos, c.dir); gl.uniform1f(u(pc, 'ph'), c.fase); gl.uniform1f(u(pc, 'sel'), i === scelto ? 1 : 0); gl.drawElements(4, c.n, 5125, 0); }); gl.bindVertexArray(null);
  comuni(pf); gl.enable(3042); gl.blendFunc(770, 771); gl.depthMask(false); gl.bindBuffer(34962, bfV); gl.enableVertexAttribArray(af); gl.vertexAttribPointer(af, 3, 5126, false, 0, 0); gl.drawArrays(1, 0, vetri.length / 3); gl.depthMask(true); gl.disable(3042);
}
let giu = null; cv.onpointerdown = (e) => { giu = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); }; cv.onpointermove = (e) => { if (!giu) return; cam.a -= (e.clientX - giu[0]) * 0.008; cam.e = Math.max(-0.2, Math.min(1.5, cam.e + (e.clientY - giu[1]) * 0.008)); giu = [e.clientX, e.clientY]; }; cv.onpointerup = cv.onpointercancel = () => (giu = null);
cv.addEventListener('wheel', (e) => { e.preventDefault(); cam.d = Math.max(15, Math.min(600, cam.d * Math.exp(e.deltaY * 0.001))); }, { passive: false });
$('st').value = [...new Set(D.map((b) => +b.s))].sort()[0]; prepara(+$('st').value); requestAnimationFrame(disegna);
