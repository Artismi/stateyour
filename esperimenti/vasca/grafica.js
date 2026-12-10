// grafica.js — disegno in WebGL2: corpi come tubi levigati sui punti veri della fisica, ferite scavate, ombre, sabbia.
const cv = $('cv'), gl = cv.getContext('webgl2', { antialias: true, stencil: true, alpha: false });
if (!gl) { $('avviso').textContent = 'Questo browser non ha WebGL2: la vasca non si può disegnare.'; throw new Error('WebGL2 assente'); }
const CAM = { a: -1.2, e: 0.72, d: 66, x: 0, y: 0, z: 1 };
const VS = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 c;uniform mat4 P;uniform float ombra;out vec3 q,N,K;
void main(){vec3 w=p;if(ombra>.5){w.xy+=p.z*vec2(-.35,.25);w.z=.03;}q=w;N=n;K=c;gl_Position=P*vec4(w,1);}`;
const FS = `#version 300 es
precision highp float;in vec3 q,N,K;out vec4 o;uniform vec3 occhio;uniform float ombra,alfa,suolo,t;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float ca(vec2 p){float s=0.;for(int i=0;i<3;i++){float k=float(i);vec2 w=p*(.22+.1*k)+vec2(sin(t*.3+k*2.+p.y*.15),cos(t*.26+k+p.x*.13));s+=pow(1.-abs(2.*no(w)-1.),6.);}return s/3.;}
void main(){if(ombra>.5){o=vec4(0,.03,.05,.34);return;}
 vec3 L=normalize(vec3(.35,-.25,.9)),E=normalize(occhio-q);float d=length(occhio-q);vec3 c;
 if(suolo>.5){float r=length(q.xy);vec3 s=mix(vec3(.50,.45,.35),vec3(.64,.58,.45),no(q.xy*.35)*.6+no(q.xy*2.5)*.4);s*=.93+.12*no(q.xy*14.);
  vec2 g=abs(fract(q.xy/5.+.5)-.5);s*=1.-.07*(1.-smoothstep(0.,.012,min(g.x,g.y)));c=s*(.95+.22*ca(q.xy))*vec3(.74,.95,.98);c*=1.-.45*smoothstep(26.,34.,r);}
 else{vec3 n=normalize(N);if(dot(n,E)<0.)n=-n;float f=max(dot(n,L),0.),rim=pow(1.-max(dot(n,E),0.),3.);vec3 amb=mix(vec3(.16,.15,.13),vec3(.34,.44,.48),n.z*.5+.5);
  c=K*(amb+f*.8*(.95+.2*ca(q.xy+q.z)));c+=K*rim*.35+vec3(.5,.7,.75)*rim*.12;c+=pow(max(dot(reflect(-L,n),E),0.),34.)*.22;}
 c=mix(vec3(.035,.13,.17),c,exp(-max(0.,d-45.)*.009));o=vec4(pow(c,vec3(.9)),alfa);}`;
const ombreggia = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
const pg = gl.createProgram(); gl.attachShader(pg, ombreggia(gl.VERTEX_SHADER, VS)); gl.attachShader(pg, ombreggia(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pg); gl.useProgram(pg);
const U = Object.fromEntries(['P', 'ombra', 'alfa', 'suolo', 't', 'occhio'].map((n) => [n, gl.getUniformLocation(pg, n)]));

class Maglia {
  constructor(nv, ni) { this.v = new Float32Array(nv * 9); this.i = new Uint32Array(ni); this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao); this.b = gl.createBuffer(); this.e = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.e);
    for (let k = 0; k < 3; k++) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 3, gl.FLOAT, false, 36, 12 * k); } this.zero(); }
  zero() { this.nv = 0; this.ni = 0; }
  posto(nv, ni) { if ((this.nv + nv) * 9 > this.v.length) { const v = new Float32Array(Math.max(this.v.length * 2, (this.nv + nv) * 9)); v.set(this.v); this.v = v; } if (this.ni + ni > this.i.length) { const i = new Uint32Array(Math.max(this.i.length * 2, this.ni + ni)); i.set(this.i); this.i = i; } }
  vert(x, y, z, a, b, c, r, g, u) { const o = this.nv * 9, v = this.v; v[o] = x; v[o + 1] = y; v[o + 2] = z; v[o + 3] = a; v[o + 4] = b; v[o + 5] = c; v[o + 6] = r; v[o + 7] = g; v[o + 8] = u; return this.nv++; }
  tri(a, b, c) { this.i[this.ni++] = a; this.i[this.ni++] = b; this.i[this.ni++] = c; }
  cuci(p, z, n) { for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.tri(p + i, z + i, p + j); this.tri(p + j, z + i, z + j); } }
  su() { gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferData(gl.ARRAY_BUFFER, this.v.subarray(0, this.nv * 9), gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.i.subarray(0, this.ni), gl.DYNAMIC_DRAW); }
  disegna() { gl.bindVertexArray(this.vao); gl.drawElements(gl.TRIANGLES, this.ni, gl.UNSIGNED_INT, 0); }
}
const pelle = new Maglia(60000, 300000), dentro = new Maglia(20000, 90000), fondo = new Maglia(200, 600);
{ const c = fondo.vert(0, 0, 0, 0, 0, 1, 1, 1, 1); for (let i = 0; i <= 72; i++) { const a = (i / 72) * 6.28319; fondo.vert(RV * Math.cos(a), RV * Math.sin(a), 0, 0, 0, 1, 1, 1, 1); if (i) fondo.tri(c, c + i, c + i + 1); } fondo.su(); }

const MAT = { osso: [0.76, 0.7, 0.55], cartilagine: [0.55, 0.67, 0.73], chitina: [0.56, 0.31, 0.13], cheratina: [0.4, 0.31, 0.27], carbonato: [0.74, 0.68, 0.74] };
const TES = { molle: [0.76, 0.28, 0.25], grasso: [0.95, 0.85, 0.48], muscolo: [0.66, 0.09, 0.09], ...MAT };
const hsl = (h, s, l) => { h = ((h % 1) + 1) % 1; const f = (n) => { const k = (n + h * 12) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)]; };
const NA = 14, SUB = 4, CO = Array.from({ length: NA }, (_, i) => Math.cos((i / NA) * 6.28319)), SI = Array.from({ length: NA }, (_, i) => Math.sin((i / NA) * 6.28319));
const piu = (c, t, k) => [c[0] + t[0] * k, c[1] + t[1] * k, c[2] + t[2] * k];

/** Un anello di vertici: centro c, tangente t, semiassi A lungo u e B lungo t×u, nt = quanto la normale guarda lungo t. */
function anello(mg, c, t, u, A, B, nt, col, buco) {
  const w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], z = mg.nv, k = Math.sqrt(Math.max(0, 1 - nt * nt));
  for (let i = 0; i < NA; i++) { const co = CO[i], si = SI[i]; let ra = A, rb = B, cl = col, nx = co / Math.max(A, 1e-5), ny = si / Math.max(B, 1e-5); const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    const b = buco?.(co, si, u, w); if (b) { ra = Math.max(0.02 * A, ra - b.d); rb = Math.max(0.02 * B, rb - b.d); cl = b.col; }
    mg.vert(c[0] + u[0] * co * ra + w[0] * si * rb, c[1] + u[1] * co * ra + w[1] * si * rb, c[2] + u[2] * co * ra + w[2] * si * rb, (u[0] * nx + w[0] * ny) * k + t[0] * nt, (u[1] * nx + w[1] * ny) * k + t[1] * nt, (u[2] * nx + w[2] * ny) * k + t[2] * nt, cl[0], cl[1], cl[2]); }
  return z;
}
/** Ferita: cratere profondo quanto i morsi hanno tolto, colorato col tessuto che scopre. */
function cratere(a, g, s, fe, lung, r) {
  const si = a.p.siti.find((x) => x.gid === g.id && x.i === s); if (!si) return null;
  const Q = fe.quadro, o = [Q.d, Q.u, Q.w].map((e) => e[0] * fe.d[0] + e[1] * fe.d[1] + e[2] * fe.d[2]), R = rif(a.X, g, s), d = [0, 1, 2].map((k) => R.u[k] * o[1] + R.w[k] * o[2]), dl = Math.hypot(...d) || 1, rf = Math.max(fe.rho * CM, 0.5 * r);
  return (co, sn, u, w) => { const cs = [0, 1, 2].reduce((t, k) => t + (u[k] * co + w[k] * sn) * d[k], 0) / dl, di = Math.hypot(lung, Math.acos(Math.max(-1, Math.min(1, cs))) * r); if (di > rf) return null;
    const pr = fe.z * Math.sqrt(1 - (di / rf) ** 2); let z = 0, col = TES.molle; for (const x of si.strati) { if (pr <= z) break; col = TES[x.mat]; z += x.t; } return { d: pr * CM, col }; };
}
function tubo(mg, a, g, fine, colore, scala, ferite) {
  const X = a.X, ns = fine, reciso = fine < g.lato.length, P = (k) => { const i = 3 * g.asse[Math.max(0, Math.min(ns, k))]; return [X[i], X[i + 1], X[i + 2]]; }, us = []; for (let s = 0; s < ns; s++) us.push(rif(X, g, s).u);
  const nr = ns * SUB + 1; mg.posto((nr + 10) * NA + 4, (nr + 10) * NA * 6); let prima = -1; const metti = (...q) => { const z = anello(mg, ...q); if (prima >= 0) mg.cuci(prima, z, NA); prima = z; };
  const tappo = (c, t, s, col) => { const z = mg.vert(...c, t[0] * s, t[1] * s, t[2] * s, ...col); for (let i = 0; i < NA; i++) mg.tri(z, prima + i, prima + ((i + 1) % NA)); };
  for (let m = 0; m < nr; m++) {
    const s = Math.min(ns - 1, Math.floor(m / SUB)), q = m / SUB - s, p0 = P(s - 1), p1 = P(s), p2 = P(s + 1), p3 = P(s + 2);
    const c = [0, 1, 2].map((k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * q + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * q * q + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * q * q * q));
    let t = [0, 1, 2].map((k) => 0.5 * (p2[k] - p0[k] + 2 * (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * q + 3 * (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * q * q)), l = Math.hypot(...t) || 1; t = t.map((v) => v / l);
    const f = m / SUB - 0.5, i0 = Math.max(0, Math.min(ns - 1, Math.floor(f))), i1 = Math.min(ns - 1, i0 + 1), w = Math.max(0, Math.min(1, f - i0)); let u = us[i0].map((v, k) => v * (1 - w) + us[i1][k] * w); const d = u[0] * t[0] + u[1] * t[1] + u[2] * t[2];
    u = u.map((v, k) => v - d * t[k]); l = Math.hypot(...u); if (l < 1e-6) { u = Math.abs(t[2]) < 0.9 ? [-t[1], t[0], 0] : [0, -t[2], t[1]]; l = Math.hypot(...u); } u = u.map((v) => v / l);
    const interno = (s > 0 || q > 0.5) && (s < ns - 1 || q < 0.5), solco = g.duro && scala === 1 && interno ? 1 - 0.1 * Math.exp(-2 * (Math.min(q, 1 - q) * SUB) ** 2) : 1; // solco al giunto fra pezzi duri
    const A = (g.ab[s][0] + (g.ab[s + 1][0] - g.ab[s][0]) * q) * CM * scala * solco, B = (g.ab[s][1] + (g.ab[s + 1][1] - g.ab[s][1]) * q) * CM * scala * solco, r = Math.min(A, B);
    if (m === 0) { if (g.padre !== null) metti(piu(c, t, -0.6 * r), t, u, A * 1.12, B * 1.12, 0, colore);
      else { const e = piu(c, t, -1.0 * r); prima = anello(mg, piu(c, t, -0.93 * r), t, u, A * 0.36, B * 0.36, -0.93, colore); tappo(e, t, -1, colore); metti(piu(c, t, -0.6 * r), t, u, A * 0.8, B * 0.8, -0.6, colore); } }
    const fe = ferite?.get(chiave(g.id, s)); const buco = fe && fe.z > 0 ? cratere(a, g, s, fe, Math.hypot(p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]) * (q - 0.5), r) : null;
    metti(c, t, u, A, B, 0, colore, buco);
    if (m < nr - 1) continue;
    if (reciso) { // moncone: gli strati del punto reciso, dal bordo al centro
      const si = a.p0.siti.find((x) => x.gid === g.id && x.i === fine) ?? a.p0.siti.find((x) => x.gid === g.id), tot = si.strati.reduce((z, x) => z + x.t, 0); let giu = 0;
      for (const x of si.strati) { const k = 1 - giu / tot; prima = anello(mg, piu(c, t, 0.01), t, u, A * k, B * k, 0.95, TES[x.mat]); giu += x.t; const k1 = Math.max(0.01, 1 - giu / tot); metti(piu(c, t, 0.01), t, u, A * k1, B * k1, 0.95, TES[x.mat]); } }
    else { metti(piu(c, t, 0.6 * r), t, u, A * 0.8, B * 0.8, 0.6, colore); metti(piu(c, t, 0.93 * r), t, u, A * 0.36, B * 0.36, 0.93, colore); tappo(piu(c, t, r), t, 1, colore); }
  }
}
function palla(mg, x, y, z, r, col, nl = 5, na = 8) {
  mg.posto((nl + 1) * na, nl * na * 6); let p = -1;
  for (let i = 0; i <= nl; i++) { const f = (Math.PI * i) / nl, s = Math.sin(f), c = Math.cos(f), q = mg.nv; for (let j = 0; j < na; j++) { const t = (6.28319 * j) / na, nx = s * Math.cos(t), ny = s * Math.sin(t); mg.vert(x + nx * r, y + ny * r, z + c * r, nx, ny, c, ...col); } if (p >= 0) mg.cuci(p, q, na); p = q; }
}
/** Apertura: labbro e cavità scura, orientata dal fondo del lume verso fuori. */
function apertura(mg, w, r, col) {
  const d = [0, 1, 2].map((k) => w.c[k] - w.f[k]), l = Math.hypot(...d) || 1, t = d.map((v) => v / l); let u = Math.abs(t[2]) < 0.9 ? [-t[1], t[0], 0] : [0, -t[2], t[1]]; const lu = Math.hypot(...u); u = u.map((v) => v / lu);
  mg.posto(3 * NA + 1, NA * 15); let p = -1; for (const [k, h, c] of [[1.25, 0, col], [0.95, 0.14, col.map((x) => x * 0.8)], [0.7, 0.04, [0.1, 0.02, 0.03]]]) { const z = anello(mg, piu(w.c, t, h * r), t, u, r * k, r * k, 0.9, c); if (p >= 0) mg.cuci(p, z, NA); p = z; }
  const z = mg.vert(...w.c, ...t, 0.05, 0.01, 0.02); for (let i = 0; i < NA; i++) mg.tri(z, p + i, p + ((i + 1) % NA));
}
// ---- LA PELLE: una maglia per animale, legata ai segmenti (ossa) e mossa nella scheda grafica
const VP = `#version 300 es
precision highp float;layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 c;layout(location=3)in vec2 m;layout(location=4)in vec4 b;layout(location=5)in vec4 w;
uniform mat4 P;uniform float ombra;uniform vec4 O[123];uniform vec4 F[8];uniform vec4 G[8];out vec3 q,N,K,r,nr;out vec2 M2;out float via;out vec4 fer;
void main(){vec3 a=p;fer=vec4(0);for(int i=0;i<8;i++){if(F[i].w<=0.)break;float d=distance(p,F[i].xyz)/F[i].w;if(d<1.){float k=sqrt(1.-d*d);a-=n*G[i].w*k;fer=vec4(G[i].xyz,smoothstep(0.,.35,k));}}
 vec3 x=vec3(0),y=vec3(0);for(int i=0;i<4;i++){int k=int(b[i])*3;vec4 h=vec4(a,1);x+=w[i]*vec3(dot(O[k],h),dot(O[k+1],h),dot(O[k+2],h));y+=w[i]*vec3(dot(O[k].xyz,n),dot(O[k+1].xyz,n),dot(O[k+2].xyz,n));}
 int z=int(b.x);via=O[120+z/16][(z/4)%4];via=mod(floor(via/pow(2.,float(z%4))),2.);
 if(ombra>.5){x.xy+=x.z*vec2(-.35,.25);x.z=.03;}q=x;N=y;K=c;M2=m;r=p;nr=n;gl_Position=P*vec4(x,1);}`;
const FP = `#version 300 es
precision highp float;in vec3 q,N,K,r,nr;in vec2 M2;in float via;in vec4 fer;out vec4 o;uniform vec3 occhio,base;uniform float ombra,alfa,lampo,taglia,tagliato;
float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5);}
float no(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float s=0.;for(int k=0;k<8;k++){vec3 e=vec3(k&1,(k>>1)&1,k>>2);vec3 w=mix(1.-f,f,e);s+=w.x*w.y*w.z*h(i+e);}return s;}
void main(){if(via>.5)discard;if(ombra>.5){o=vec4(0,.03,.05,.34);return;}vec3 L=normalize(vec3(.35,-.25,.9)),E=normalize(occhio-q),n=normalize(N);float d=length(occhio-q);vec3 c;
 if(!gl_FrontFacing)n=-n;if(!gl_FrontFacing&&tagliato>.5){c=vec3(.55,.09,.08)*(.75+.25*no(r/taglia*40.));n=vec3(0,0,1);o=vec4(mix(vec3(.035,.13,.17),c,exp(-max(0.,d-45.)*.009)),alfa);return;}
 vec3 s=r/taglia;s.y=abs(s.y);float g=no(s*14.)*.6+no(s*34.)*.4;vec3 dorso=base*(.62+.5*g),ventre=mix(base,vec3(.86,.82,.72),.55);vec3 pelle=mix(ventre,dorso,smoothstep(-.35,.45,nr.z));
 vec3 duro=K*(.82+.3*no(s*vec3(50.,18.,18.)));c=mix(pelle,duro,smoothstep(.35,.65,M2.x));c=mix(c,vec3(.36,.07,.09),smoothstep(.25,.95,M2.y));c=mix(c,fer.rgb*(.8+.4*no(s*60.)),fer.a);c=mix(c,vec3(1.,.3,.22),lampo*.35);
 n=normalize(n+(vec3(no(s*55.),no(s*55.+7.),no(s*55.+13.))-.5)*mix(.22,.1,M2.x));
 float f=max(dot(n,L),0.),av=max(dot(n,L)*.5+.5,0.),rim=pow(1.-max(dot(n,E),0.),3.);vec3 amb=mix(vec3(.17,.17,.15),vec3(.34,.45,.49),n.z*.5+.5);float occ=1.-.75*smoothstep(.2,1.,M2.y);
 c=c*(amb+.75*f+.18*av*av*vec3(1.,.55,.45)*(1.-M2.x))*occ+c*rim*.3+vec3(.3,.45,.5)*rim*.12;float sp=max(dot(reflect(-L,n),E),0.);c+=(pow(sp,mix(26.,60.,M2.x))*mix(.2,.3,M2.x))*occ;
 c=mix(vec3(.035,.13,.17),c,exp(-max(0.,d-45.)*.009));o=vec4(pow(c,vec3(.9)),alfa);}`;
const pp = gl.createProgram(); gl.attachShader(pp, ombreggia(gl.VERTEX_SHADER, VP)); gl.attachShader(pp, ombreggia(gl.FRAGMENT_SHADER, FP)); gl.linkProgram(pp); if (!gl.getProgramParameter(pp, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pp));
const UP = Object.fromEntries(['P', 'ombra', 'alfa', 'occhio', 'base', 'lampo', 'taglia', 'tagliato', 'O', 'F', 'G'].map((n) => [n, gl.getUniformLocation(pp, n)]));
function vesti(m) { // maglia → scheda grafica; una sola copia per stirpe di corpi uguali
  const vao = gl.createVertexArray(), b = gl.createBuffer(), e = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, gl.STATIC_DRAW);
  let o = 0; [3, 3, 3, 2, 4, 4].forEach((n, k) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, gl.FLOAT, false, 76, o); o += 4 * n; }); gl.bindVertexArray(null); return { vao, b, e, n: m.i.length, usi: 0 };
}
const spoglia = (a) => { const v = a.veste; if (v && --v.usi <= 0 && !v.fissa) { gl.deleteBuffer(v.b); gl.deleteBuffer(v.e); gl.deleteVertexArray(v.vao); } };
/** Matrici dei segmenti dal riposo a ora (cm), segmenti persi, ferite nel riferimento a riposo. */
function scheletro(a) {
  const R0 = a.p0.riferimenti ??= ossa(a.p0).map(({ g, s }) => ({ ...rif(a.p0.riposo, g, s), id: g.id, s })), M3 = a.M3 ??= new Float32Array(123 * 4); M3.fill(0, 480);
  R0.forEach((r, i) => { const g = a.p.byId.get(r.id); if (!g || r.s >= g.lato.length || a.via.has(chiave(r.id, r.s))) { const k = 480 + (i >> 2); M3[k] += 2 ** (i % 4); // il segmento perso segue l'ultimo rimasto: il lembo di pelle resta sul moncone
      const at = a.p0.att.find((x) => x[0] === r.id), j = r.s ? R0.findIndex((x) => x.id === r.id && x.s === r.s - 1) : at ? R0.findIndex((x) => x.id === at[1] && x.s === at[2]) : -1; if (j >= 0 && j < i) M3.copyWithin(i * 12, j * 12, j * 12 + 12); return; } const q = rif(a.X, g, r.s);
    for (let x = 0; x < 3; x++) { let t = q.m[x]; for (let y = 0; y < 3; y++) { const v = CM * (q.d[x] * r.d[y] + q.u[x] * r.u[y] + q.w[x] * r.w[y]); M3[i * 12 + x * 4 + y] = v; t -= v * r.m[y]; } M3[i * 12 + x * 4 + 3] = t; } });
  const F = a.F4 ??= new Float32Array(32), G = a.G4 ??= new Float32Array(32); F.fill(0); let k = 0;
  for (const [c, f] of [...a.ferite].slice(-8)) { const [id, s] = c.split(':').map(Number), r = R0.find((x) => x.id === id && x.s === s), si = a.p0.siti.find((x) => x.gid === id && x.i === s); if (!r || !si || !(f.z > 0)) continue; const Q = f.quadro, o = [Q.d, Q.u, Q.w].map((e) => e[0] * f.d[0] + e[1] * f.d[1] + e[2] * f.d[2]), v = [0, 1, 2].map((x) => r.u[x] * o[1] + r.w[x] * o[2]), l = Math.hypot(...v) || 1;
    for (let x = 0; x < 3; x++) F[4 * k + x] = r.m[x] + (v[x] / l) * si.r; F[4 * k + 3] = Math.max(f.rho, 0.35 * si.r); let z = 0, col = TES.molle; for (const x of si.strati) { if (f.z <= z * 1.0001) break; col = TES[x.mat]; z += x.t; } G.set([...col, Math.min(f.z, 0.8 * si.r)], 4 * k); k++; }
}
function pelli(ombra, alfa) {
  gl.useProgram(pp); gl.uniformMatrix4fv(UP.P, false, MT.m); gl.uniform3fv(UP.occhio, MT.e); gl.uniform1f(UP.ombra, ombra); gl.uniform1f(UP.alfa, alfa);
  for (const a of V.animali) { if (!a.veste) continue; const fame = Math.max(0, Math.min(1, -a.E / (FAME * a.p0.C))); gl.uniform3fv(UP.base, hsl(a.hue, 0.42 * (1 - 0.6 * fame), 0.42)); gl.uniform1f(UP.lampo, a.lampo); gl.uniform1f(UP.tagliato, a.via.size ? 1 : 0); gl.uniform1f(UP.taglia, Math.max(0.01, a.p0.L)); gl.uniform4fv(UP.O, a.M3); gl.uniform4fv(UP.F, a.F4); gl.uniform4fv(UP.G, a.G4); gl.bindVertexArray(a.veste.vao); gl.drawElements(gl.TRIANGLES, a.veste.n, gl.UNSIGNED_INT, 0); }
  gl.bindVertexArray(null); gl.useProgram(pg);
}
function disegnaOcchi(a) { // a grandezza vera: cupola di faccette o bulbo con la pupilla, come dicono i geni
  const m = V.raggi ? dentro : pelle; for (const o of occhiMondo(a)) { const w = o.w * CM, c = o.p.map((v, k) => v - o.n[k] * w * (o.M > 1 ? 1 - o.b : 0.5));
    if (o.M > 1) { palla(m, ...c, w, [0.13, 0.06, 0.05], 6, 10); const N = Math.min(60, o.M), t = Math.abs(o.n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], u = [o.n[1] * t[2] - o.n[2] * t[1], o.n[2] * t[0] - o.n[0] * t[2], o.n[0] * t[1] - o.n[1] * t[0]], l = Math.hypot(...u), v = [o.n[1] * u[2] - o.n[2] * u[1], o.n[2] * u[0] - o.n[0] * u[2], o.n[0] * u[1] - o.n[1] * u[0]]; if (w > 0.03) for (let i = 0; i < N; i++) { const z = 1 - (0.95 * (i + 0.5)) / N, r = Math.sqrt(1 - z * z) / l, f = i * 2.39996; palla(m, ...c.map((x, k) => x + w * (z * o.n[k] + r * (Math.cos(f) * u[k] + Math.sin(f) * v[k]))), (w * 0.9) / Math.sqrt(N), [0.5, 0.16, 0.1], 3, 5); } }
    else { palla(m, ...c, w, [0.84, 0.8, 0.68], 6, 10); const r = (Math.min(o.D, 1.6 * o.w) / 2) * CM; palla(m, ...c.map((x, k) => x + o.n[k] * (w - 0.35 * r)), r, [0.02, 0.02, 0.03], 5, 9); } }
}
function corpoMaglia(a) { // solo per «Vedi dentro»: pezzi duri interni e cavità
  if (!V.raggi) return; for (const g of a.p.est) { let fine = g.lato.length; for (let i = 0; i < g.lato.length; i++) if (a.via.has(chiave(g.id, i))) { fine = i; break; } if (fine && g.duro && !g.duro.fuori) tubo(dentro, a, g, fine, MAT[g.duro.mat], Math.max(0.12, g.duro.frac), null); }
  const T = a.p.tubo; if (T && boccaDi(a)) { // il tubo digerente: dal rosa al bruno, più pieno dove c'è cibo
    const P = [bocca(a, boccaDi(a))?.c], f = uscitaDi(a) && bocca(a, uscitaDi(a)); for (const [g, k] of T.tratti) { const e = a.p.byId.get(g); if (e && k < e.lato.length) P.push(rif(a.X, e, k).m); } if (f) P.push(f.c); const Q = P.filter(Boolean), pieno = 0.6 + 0.4 * Math.min(1, pancia(a) / T.posto);
    for (let i = 1; i < Q.length; i++) { const N = Math.max(2, Math.min(14, Math.ceil(Math.hypot(...Q[i].map((v, k) => v - Q[i - 1][k])) / (T.r * CM * 0.7)))); for (let j = 0; j < N; j++) { const t = j / N, s = (i - 1 + t) / (Q.length - 1); palla(dentro, ...Q[i].map((v, k) => Q[i - 1][k] + (v - Q[i - 1][k]) * t), T.r * CM * pieno, [0.95 - 0.5 * s, 0.6 - 0.32 * s, 0.45 - 0.3 * s], 4, 7); } } }
  for (const m of a.p.lumi) { if (m.bocca || m.uscita) continue; const w = bocca(a, m); if (!w) continue; const r = Math.max(0.03, m.r * CM * 0.8); for (let i = 0; i <= 4; i++) palla(dentro, ...w.c.map((v, k) => v + ((w.f[k] - v) * i) / 4), r + ((Math.max(0.02, m.rf * CM * 0.8) - r) * i) / 4, [0.85, 0.35, 0.45], 4, 7); }
}
let MT = null;
function matrice() {
  const w = cv.width / cv.height, n = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, e = [CAM.x + CAM.d * Math.cos(CAM.e) * Math.cos(CAM.a), CAM.y + CAM.d * Math.cos(CAM.e) * Math.sin(CAM.a), CAM.z + CAM.d * Math.sin(CAM.e)];
  const z = n([e[0] - CAM.x, e[1] - CAM.y, e[2] - CAM.z]), x = n([-z[1], z[0], 0]), y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], k = Math.min(1, w * 1.08) * 1.9, a = 0.5, b = 400, D = (u) => -(u[0] * e[0] + u[1] * e[1] + u[2] * e[2]), A = (a + b) / (a - b), B = (2 * a * b) / (a - b), sx = k / w, sy = k;
  return { e, sy, m: [sx * x[0], sy * y[0], A * z[0], -z[0], sx * x[1], sy * y[1], A * z[1], -z[1], sx * x[2], sy * y[2], A * z[2], -z[2], sx * D(x), sy * D(y), A * D(z) + B, -D(z)] };
}
function proietta(p) { const m = MT.m, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return w > 0 ? [(((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w) * 0.5 + 0.5) * cv.clientWidth, (0.5 - ((m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w) * 0.5) * cv.clientHeight, w] : null; }
function disegna() {
  const r = Math.min(2, devicePixelRatio || 1), w = Math.max(1, Math.round(cv.clientWidth * r)), h = Math.max(1, Math.round(cv.clientHeight * r)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  if (V.segui && V.scelto) { CAM.x += (V.scelto.x - CAM.x) * 0.08; CAM.y += (V.scelto.y - CAM.y) * 0.08; }
  pelle.zero(); dentro.zero(); for (const a of V.animali) { if (a.veste) scheletro(a); corpoMaglia(a); disegnaOcchi(a); }
  const cose = V.raggi ? dentro : pelle; for (const c of V.cibo) palla(cose, c.x, c.y, c.z, [0.2, 0.42, 0.22][c.tipo] * Math.cbrt(Math.max(0.05, c.c / (c.tipo ? c.c0 : V.grano))), [[0.62, 0.78, 0.34], [0.72, 0.2, 0.18], [0.3, 0.22, 0.13]][c.tipo], 3, 6);
  for (const u of V.uova) palla(cose, u.x, u.y, u.r * 0.8, u.r * (1 + 0.03 * Math.sin(V.t * 4 + u.t)), hsl(u.hue, 0.35, 0.78), 7, 12);
  pelle.su(); dentro.su(); MT = matrice(); gl.viewport(0, 0, w, h); gl.depthMask(true); gl.clearColor(0.05, 0.16, 0.2, 1); gl.clearStencil(0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
  gl.uniformMatrix4fv(U.P, false, MT.m); gl.uniform3fv(U.occhio, MT.e); gl.uniform1f(U.t, (performance.now() / 1e3) % 1e4); gl.uniform1f(U.alfa, 1); gl.uniform1f(U.ombra, 0); gl.uniform1f(U.suolo, 1); fondo.disegna(); gl.uniform1f(U.suolo, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.depthMask(false); gl.uniform1f(U.ombra, 1); pelle.disegna(); gl.uniform1f(U.ombra, 0); pelli(1, 1); gl.disable(gl.STENCIL_TEST); gl.depthMask(true);
  if (V.raggi) { gl.disable(gl.BLEND); dentro.disegna(); gl.enable(gl.BLEND); gl.depthMask(false); pelli(0, 0.28); gl.depthMask(true); } else { gl.disable(gl.BLEND); pelle.disegna(); pelli(0, 1); }
  const s = V.scelto, q = s && !s.morto ? proietta([s.x, s.y, 0]) : null, m = $('mira'); if (!q) { m.style.display = 'none'; return; }
  const R = Math.max(16, (s.p.R * CM * MT.sy * cv.clientHeight) / 2 / q[2]); m.style.display = 'block'; m.style.transform = `translate(${q[0] - R}px,${q[1] - R * 0.75}px)`; m.style.width = 2 * R + 'px'; m.style.height = 1.5 * R + 'px';
}
