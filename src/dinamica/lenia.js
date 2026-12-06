// lenia.js — LENIA (Chan 2019, Complex Systems 28:251) dal codice di riferimento LeniaND.py (github.com/Chakazul/Lenia):
// A ← clip(A + (1/T)·G(K∗A), 0, 1); nucleo radiale K(r) = nucleo(r/R) per r < R, normalizzato a somma 1; con kn = gn = 1
// il codice usa il nucleo polinomiale (4r(1−r))⁴ e la crescita polinomiale 2·max(0, 1 − (u−μ)²/(9σ²))⁴ − 1.
// Due motori con la stessa regola: CPU in doppia precisione (riferimento) e WGSL in f32 (una cella per invocazione,
// somma dei tocchi in ordine fisso: deterministico). Dossier research_notes/Ricerca e sviluppo/11_lenia.md.

/** Orbium unicaudatus (O2u) da animals.json del codice di Chan. */
export const ORBIUM = Object.freeze({
  R: 13, T: 10, m: 0.15, s: 0.015,
  cells: '7.MD6.qL$6.pKqEqFURpApBRAqQ$5.VqTrSsBrOpXpWpTpWpUpCrQ$4.CQrQsTsWsApITNPpGqGvL$3.IpIpWrOsGsBqXpJ4.LsFrL$A.DpKpSpJpDqOqUqSqE5.ExD$qL.pBpTT2.qCrGrVrWqM5.sTpP$.pGpWpD3.qUsMtItQtJ6.tL$.uFqGH3.pXtOuR2vFsK5.sM$.tUqL4.GuNwAwVxBwNpC4.qXpA$2.uH5.vBxGyEyMyHtW4.qIpL$2.wV5.tIyG3yOxQqW2.FqHpJ$2.tUS4.rM2yOyJyOyHtVpPMpFqNV$2.HsR4.pUxAyOxLxDxEuVrMqBqGqKJ$3.sLpE3.pEuNxHwRwGvUuLsHrCqTpR$3.TrMS2.pFsLvDvPvEuPtNsGrGqIP$4.pRqRpNpFpTrNtGtVtStGsMrNqNpF$5.pMqKqLqRrIsCsLsIrTrFqJpHE$6.RpSqJqPqVqWqRqKpRXE$8.OpBpIpJpFTK!',
});

/** Decodifica RLE di Lenia 2D (Board.rle2arr e ch2val): righe separate da $, valori v/255, righe completate con zeri. */
export function daRLE(st) {
  const val = (c) => c === '.' || c === 'b' ? 0 : c === 'o' ? 255 : c.length === 1 ? c.charCodeAt(0) - 64 : (c.charCodeAt(0) - 112) * 24 + (c.charCodeAt(1) - 65 + 25);
  const righe = []; let riga = [], ultimo = '', conta = '';
  for (const ch of st.replace(/!$/, '') + '$') {
    if (ch >= '0' && ch <= '9') conta += ch;
    else if ('pqrstuvwxy@'.includes(ch)) ultimo = ch;
    else {
      const n = conta ? Number(conta) : 1;
      if (ch === '$') { righe.push(riga); for (let k = 1; k < n; k++) righe.push([]); riga = []; }
      else for (let k = 0; k < n; k++) riga.push(val(ultimo + ch) / 255);
      ultimo = ''; conta = '';
    }
  }
  const w = Math.max(...righe.map((r) => r.length));
  return { w, h: righe.length, a: righe.map((r) => [...r, ...new Array(w - r.length).fill(0)]) };
}

/** Tocchi del nucleo: [dx, dy, peso], pesi normalizzati a somma 1 (in doppia precisione). */
export function tocchi(R) {
  const t = []; let s = 0;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const r = Math.sqrt(dx * dx + dy * dy) / R; if (!(r < 1)) continue;
    const q = 4 * r * (1 - r), k = q * q * q * q; if (k > 0) { t.push([dx, dy, k]); s += k; }
  }
  return t.map(([dx, dy, k]) => [dx, dy, k / s]);
}
export const crescita = (u, m, s) => { const q = 1 - ((u - m) * (u - m)) / (9 * s * s); const p = q > 0 ? q * q * q * q : 0; return 2 * p - 1; };

/** Mondo N×N toroidale con l'animale al centro. */
export function mondo(N, animale = ORBIUM) {
  const { w, h, a } = daRLE(animale.cells), A = new Float64Array(N * N), x0 = (N - w) >> 1, y0 = (N - h) >> 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) A[(y0 + y) * N + x0 + x] = Math.fround(a[y][x]);
  return A;
}

/** Un passo su CPU in doppia precisione. */
export function passoCPU(A, N, T, par = ORBIUM) {
  const B = new Float64Array(N * N), dt = 1 / par.T;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let u = 0; for (const [dx, dy, k] of T) u += k * A[((y + dy + N) % N) * N + ((x + dx + N) % N)];
    const v = A[y * N + x] + dt * crescita(u, par.m, par.s); B[y * N + x] = v < 0 ? 0 : v > 1 ? 1 : v;
  }
  return B;
}

/** Massa e baricentro su toro (media circolare per asse). */
export function misura(A, N) {
  let m = 0, cx = 0, sx = 0, cy = 0, sy = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const a = A[y * N + x]; if (!a) continue; m += a;
    cx += a * Math.cos((2 * Math.PI * x) / N); sx += a * Math.sin((2 * Math.PI * x) / N);
    cy += a * Math.cos((2 * Math.PI * y) / N); sy += a * Math.sin((2 * Math.PI * y) / N);
  }
  const ang = (c, s) => { const t = Math.atan2(s, c); return ((t < 0 ? t + 2 * Math.PI : t) * N) / (2 * Math.PI); };
  return { massa: m, x: ang(cx, sx), y: ang(cy, sy) };
}

/** WGSL: una cella per invocazione; spostamenti (vec2<i32>) e pesi (f32) in due buffer separati. */
export const WGSL = /* wgsl */ `
struct P { n: u32, ntocchi: u32, dt: f32, m: f32, s: f32 };
@group(0) @binding(0) var<uniform> p: P;
@group(0) @binding(1) var<storage, read> a: array<f32>;
@group(0) @binding(2) var<storage, read_write> b: array<f32>;
@group(0) @binding(3) var<storage, read> off: array<vec2<i32>>;
@group(0) @binding(4) var<storage, read> w: array<f32>;
@compute @workgroup_size(8, 8)
fn passo(@builtin(global_invocation_id) g: vec3<u32>) {
  let n = i32(p.n); let x = i32(g.x); let y = i32(g.y);
  if (x >= n || y >= n) { return; }
  var u: f32 = 0.0;
  for (var i: u32 = 0u; i < p.ntocchi; i = i + 1u) {
    let o = off[i]; let xx = (x + o.x + n) % n; let yy = (y + o.y + n) % n;
    u = u + w[i] * a[yy * n + xx];
  }
  let d = u - p.m; var q = 1.0 - d * d / (9.0 * p.s * p.s); q = max(q, 0.0);
  let q2 = q * q; let gr = 2.0 * q2 * q2 - 1.0;
  b[y * n + x] = clamp(a[y * n + x] + p.dt * gr, 0.0, 1.0);
}`;

/** Motore WebGPU: crea(device, N, A0, par) → { passi(k), leggi() }. Da usare nella pagina (vedi strumenti/lenia_gpu.mjs). */
export function creaLenia(device, N, A0, par = ORBIUM) {
  const T = tocchi(par.R), u = GPUBufferUsage;
  const buf = (dati, uso) => { const b = device.createBuffer({ size: dati.byteLength, usage: uso, mappedAtCreation: true }); new dati.constructor(b.getMappedRange()).set(dati); b.unmap(); return b; };
  const pu = new ArrayBuffer(20); new Uint32Array(pu, 0, 2).set([N, T.length]); new Float32Array(pu, 8, 3).set([1 / par.T, par.m, par.s]);
  const P = buf(new Uint8Array(pu), u.UNIFORM), off = buf(new Int32Array(T.flatMap(([dx, dy]) => [dx, dy])), u.STORAGE), w = buf(new Float32Array(T.map((t) => t[2])), u.STORAGE);
  const S = [buf(Float32Array.from(A0), u.STORAGE | u.COPY_SRC), buf(new Float32Array(N * N), u.STORAGE | u.COPY_SRC)];
  const mod = device.createShaderModule({ code: WGSL }), pip = device.createComputePipeline({ layout: 'auto', compute: { module: mod, entryPoint: 'passo' } });
  const gruppi = [0, 1].map((i) => device.createBindGroup({ layout: pip.getBindGroupLayout(0), entries: [P, S[i], S[1 - i], off, w].map((b, k) => ({ binding: k, resource: { buffer: b } })) }));
  let cur = 0;
  return {
    passi(k) { const e = device.createCommandEncoder(); for (let i = 0; i < k; i++) { const c = e.beginComputePass(); c.setPipeline(pip); c.setBindGroup(0, gruppi[cur]); c.dispatchWorkgroups(Math.ceil(N / 8), Math.ceil(N / 8)); c.end(); cur = 1 - cur; } device.queue.submit([e.finish()]); },
    async leggi() { const r = device.createBuffer({ size: N * N * 4, usage: u.MAP_READ | u.COPY_DST }), e = device.createCommandEncoder(); e.copyBufferToBuffer(S[cur], 0, r, 0, N * N * 4); device.queue.submit([e.finish()]); await r.mapAsync(GPUMapMode.READ); const v = new Float32Array(r.getMappedRange().slice(0)); r.unmap(); return v; },
  };
}
