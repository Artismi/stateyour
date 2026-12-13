// mpm_sabbia.js — SABBIA CONTINUA CON MLS-MPM SU GPU (WebGPU), ATOMICI INTERI (compito 5, seconda parte; dossier
// research_notes/Ricerca e sviluppo/5_grani_frane.md §3).
// Leggi: MLS-MPM con trasferimento APIC (Hu, Fang, Ge, Qu, Zhu, Pradhana, Jiang 2018, ACM TOG 37(4) 150; Jiang et al.
// 2015 per APIC); sabbia elastoplastica di Drucker–Prager nella deformazione di Hencky con il ritorno sulla superficie di
// snervamento di Klár, Gast, Pradhana, Fu, Schroeder, Jiang, Teran 2016 (ACM TOG 35(4) 103, §5) [a memoria, controllato
// sull'esempio "sand" di Taichi]; attrito di Coulomb ai bordi della griglia.
// Determinismo: il trasferimento particelle → griglia somma con atomicAdd su i32 in virgola fissa. La somma intera è
// associativa: il risultato non dipende dall'ordine in cui i fili della GPU arrivano né dall'ordine delle particelle.
// Le scale della virgola fissa vengono dal limite CFL (|v| ≤ dx/dt) e dal numero massimo di particelle per nodo, così
// che nessuna somma possa traboccare 2³¹ (le saturazioni si contano e si riportano). Resta non garantita l'uguaglianza
// fra GPU diverse: WGSL non impone log/exp/sqrt arrotondati correttamente (dichiarato nel dossier).

export const WGSL = /* wgsl */ `
struct Par {
  n: u32, nx: u32, ny: u32, _p: u32,
  dx: f32, dt: f32, g: f32, vol: f32,
  massa: f32, mu: f32, lam: f32, alfa: f32,
  attrito: f32, scalaM: f32, scalaP: f32, vmax: f32,
  mus: f32, mu2: f32, xi: f32, _q: f32,
};
@group(0) @binding(0) var<uniform> P: Par;
@group(0) @binding(1) var<storage, read_write> part: array<f32>;      // 12 per particella: x y vx vy C(4) F(4)
@group(0) @binding(2) var<storage, read_write> gm: array<atomic<i32>>; // massa per nodo
@group(0) @binding(3) var<storage, read_write> gp: array<atomic<i32>>; // quantità di moto, 2 per nodo
@group(0) @binding(4) var<storage, read_write> gv: array<vec2<f32>>;   // velocità del nodo dopo l'aggiornamento
@group(0) @binding(5) var<storage, read_write> sat: array<atomic<u32>>; // saturazioni della virgola fissa

fn q(x: f32, s: f32) -> i32 {
  let y = x * s;
  if (abs(y) >= 2147483520.0) { atomicAdd(&sat[0], 1u); return select(-2147483520, 2147483520, y > 0.0); }
  return i32(round(y));
}

@compute @workgroup_size(64) fn azzera(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x; if (i >= P.nx * P.ny) { return; }
  atomicStore(&gm[i], 0); atomicStore(&gp[2u * i], 0); atomicStore(&gp[2u * i + 1u], 0);
}

// SVD 2×2: polare (rotazione R) poi Jacobi sulla parte simmetrica; F = U diag(s) Vᵀ.
struct Svd { U: mat2x2<f32>, s: vec2<f32>, V: mat2x2<f32> };
fn svd2(F: mat2x2<f32>) -> Svd {
  // mat2x2 di WGSL è per colonne: F[c][r].
  let a = F[0][0]; let b = F[1][0]; let c = F[0][1]; let d = F[1][1];
  let x = a + d; let y = c - b; let h = sqrt(x * x + y * y);
  var cr = 1.0; var sr = 0.0;
  if (h > 0.0) { cr = x / h; sr = y / h; }
  let R = mat2x2<f32>(vec2<f32>(cr, sr), vec2<f32>(-sr, cr));
  let S = transpose(R) * F;
  let s00 = S[0][0]; let s01 = S[1][0]; let s11 = S[1][1];
  var cj = 1.0; var sj = 0.0; var g0 = s00; var g1 = s11;
  if (abs(s01) > 1e-30) {
    let tao = 0.5 * (s00 - s11); let w = sqrt(tao * tao + s01 * s01);
    var t = 0.0; if (tao > 0.0) { t = s01 / (tao + w); } else { t = s01 / (tao - w); }
    cj = 1.0 / sqrt(t * t + 1.0); sj = -t * cj;
    g0 = cj * cj * s00 - 2.0 * cj * sj * s01 + sj * sj * s11;
    g1 = sj * sj * s00 + 2.0 * cj * sj * s01 + cj * cj * s11;
  }
  var V = mat2x2<f32>(vec2<f32>(cj, sj), vec2<f32>(-sj, cj));
  if (g0 < g1) { let t = g0; g0 = g1; g1 = t; V = mat2x2<f32>(vec2<f32>(-sj, cj), vec2<f32>(-cj, -sj)); }
  return Svd(R * V, vec2<f32>(g0, g1), V);
}

fn leggiP(i: u32) -> array<f32, 12> { var a: array<f32, 12>; for (var k = 0u; k < 12u; k++) { a[k] = part[12u * i + k]; } return a; }

@compute @workgroup_size(64) fn p2g(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x; if (i >= P.n) { return; }
  let a = leggiP(i);
  let xp = vec2<f32>(a[0], a[1]); let vp = vec2<f32>(a[2], a[3]);
  let C = mat2x2<f32>(vec2<f32>(a[4], a[6]), vec2<f32>(a[5], a[7]));
  let F = mat2x2<f32>(vec2<f32>(a[8], a[10]), vec2<f32>(a[9], a[11]));
  let inv = 1.0 / P.dx;
  let base = vec2<i32>(floor(xp * inv - 0.5));
  let fx = xp * inv - vec2<f32>(base);
  let w = array<vec2<f32>, 3>(0.5 * (1.5 - fx) * (1.5 - fx), 0.75 - (fx - 1.0) * (fx - 1.0), 0.5 * (fx - 0.5) * (fx - 0.5));
  // Sforzo di Kirchhoff τ = U (2μ ε + λ tr ε I) Uᵀ, ε = ln Σ (Hencky).
  let D = svd2(F);
  let e = log(max(D.s, vec2<f32>(1e-6)));
  let te = e.x + e.y;
  let tau = D.U * mat2x2<f32>(vec2<f32>(2.0 * P.mu * e.x + P.lam * te, 0.0), vec2<f32>(0.0, 2.0 * P.mu * e.y + P.lam * te)) * transpose(D.U);
  let aff = (-P.dt * P.vol * 4.0 * inv * inv) * tau + P.massa * C;
  for (var ii = 0; ii < 3; ii++) { for (var jj = 0; jj < 3; jj++) {
    let nodo = base + vec2<i32>(ii, jj);
    if (nodo.x < 0 || nodo.y < 0 || nodo.x >= i32(P.nx) || nodo.y >= i32(P.ny)) { continue; }
    let peso = w[ii].x * w[jj].y;
    let dpos = (vec2<f32>(f32(ii), f32(jj)) - fx) * P.dx;
    let mom = peso * (P.massa * vp + aff * dpos);
    let k = u32(nodo.y) * P.nx + u32(nodo.x);
    atomicAdd(&gm[k], q(peso * P.massa, P.scalaM));
    atomicAdd(&gp[2u * k], q(mom.x, P.scalaP));
    atomicAdd(&gp[2u * k + 1u], q(mom.y, P.scalaP));
  } }
}

// Coulomb su un bordo di normale n: la componente entrante si annulla, la tangente perde μ|vₙ| (o si ferma).
fn coulomb(v: vec2<f32>, n: vec2<f32>) -> vec2<f32> {
  let vn = dot(v, n); if (vn >= 0.0) { return v; }
  let vt = v - vn * n; let lt = length(vt);
  if (lt <= -P.attrito * vn) { return vec2<f32>(0.0); }
  return vt * (1.0 + P.attrito * vn / lt);
}

@compute @workgroup_size(64) fn griglia(@builtin(global_invocation_id) id: vec3<u32>) {
  let k = id.x; if (k >= P.nx * P.ny) { return; }
  let m = f32(atomicLoad(&gm[k])) / P.scalaM;
  var v = vec2<f32>(0.0);
  if (m > 0.0) {
    v = vec2<f32>(f32(atomicLoad(&gp[2u * k])), f32(atomicLoad(&gp[2u * k + 1u]))) / P.scalaP / m;
    v.y -= P.dt * P.g;
    let ix = k % P.nx; let iy = k / P.nx;
    if (iy < 3u) { v = coulomb(v, vec2<f32>(0.0, 1.0)); }
    if (ix < 3u) { v = coulomb(v, vec2<f32>(1.0, 0.0)); }
    if (ix >= P.nx - 3u) { v = coulomb(v, vec2<f32>(-1.0, 0.0)); }
    if (iy >= P.ny - 3u) { v = coulomb(v, vec2<f32>(0.0, -1.0)); }
    let l = length(v); if (l > P.vmax) { v = v * (P.vmax / l); atomicAdd(&sat[1], 1u); }
  }
  gv[k] = v;
}

@compute @workgroup_size(64) fn g2p(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x; if (i >= P.n) { return; }
  let a = leggiP(i);
  let xp = vec2<f32>(a[0], a[1]);
  var F = mat2x2<f32>(vec2<f32>(a[8], a[10]), vec2<f32>(a[9], a[11]));
  let inv = 1.0 / P.dx;
  let base = vec2<i32>(floor(xp * inv - 0.5));
  let fx = xp * inv - vec2<f32>(base);
  let w = array<vec2<f32>, 3>(0.5 * (1.5 - fx) * (1.5 - fx), 0.75 - (fx - 1.0) * (fx - 1.0), 0.5 * (fx - 0.5) * (fx - 0.5));
  var v = vec2<f32>(0.0); var B = mat2x2<f32>(vec2<f32>(0.0), vec2<f32>(0.0));
  for (var ii = 0; ii < 3; ii++) { for (var jj = 0; jj < 3; jj++) {
    let nodo = base + vec2<i32>(ii, jj);
    if (nodo.x < 0 || nodo.y < 0 || nodo.x >= i32(P.nx) || nodo.y >= i32(P.ny)) { continue; }
    let peso = w[ii].x * w[jj].y;
    let dpos = vec2<f32>(f32(ii), f32(jj)) - fx;
    let gvk = gv[u32(nodo.y) * P.nx + u32(nodo.x)];
    v += peso * gvk;
    B += 4.0 * inv * peso * mat2x2<f32>(gvk * dpos.x, gvk * dpos.y); // outer(gv, dpos)/dx
  } }
  let x2 = xp + P.dt * v;
  F = (mat2x2<f32>(vec2<f32>(1.0, 0.0), vec2<f32>(0.0, 1.0)) + P.dt * B) * F;
  // Ritorno di Drucker–Prager (Klár et al. 2016 §5): trazione → stato senza sforzo; dentro il cono → nulla;
  // fuori → proiezione della parte deviatorica sulla superficie.
  let D = svd2(F);
  var e = log(max(D.s, vec2<f32>(1e-6)));
  let te = e.x + e.y;
  let eh = e - vec2<f32>(0.5 * te);
  let nh = length(eh);
  if (nh <= 0.0 || te > 0.0) { e = vec2<f32>(0.0); }
  else if (P.xi > 0.0) {
    // μ(I) di Jop, Forterre & Pouliquen 2006 con la proiezione implicita in forma chiusa di Dunatunga & Kamrin 2015
    // (eq. 3.11–3.16), sul Kirchhoff di Hencky in 2D: τ̄ = |dev τ|/√2 = √2 μ |ê|, p = −(μ + λ) tr e.
    // x² − B x + H = 0, B = S₂ + τ̄ᵗʳ + α, H = S₂ τ̄ᵗʳ + S₀ α (H ricavata da τ̄ = p μ(I), γ̇ᵖ = (τ̄ᵗʳ − τ̄)/(GΔt)).
    let tt = 1.41421356 * P.mu * nh;
    let pp = -(P.mu + P.lam) * te;
    let S0 = P.mus * pp;
    if (tt > S0) {
      let S2 = P.mu2 * pp; let al = P.xi * P.mu * P.dt * sqrt(pp);
      let Bq = S2 + tt + al; let Hq = S2 * tt + S0 * al;
      let x = 2.0 * Hq / (Bq + sqrt(max(Bq * Bq - 4.0 * Hq, 0.0)));
      e = vec2<f32>(0.5 * te) + (x / tt) * eh;
    }
  } else {
    let dg = nh + (2.0 * P.lam + 2.0 * P.mu) / (2.0 * P.mu) * te * P.alfa;
    if (dg > 0.0) { e = e - dg / nh * eh; }
  }
  let s = exp(e);
  F = D.U * mat2x2<f32>(vec2<f32>(s.x, 0.0), vec2<f32>(0.0, s.y)) * transpose(D.V);
  let o = 12u * i;
  part[o] = x2.x; part[o + 1u] = x2.y; part[o + 2u] = v.x; part[o + 3u] = v.y;
  part[o + 4u] = B[0][0]; part[o + 5u] = B[1][0]; part[o + 6u] = B[0][1]; part[o + 7u] = B[1][1];
  part[o + 8u] = F[0][0]; part[o + 9u] = F[1][0]; part[o + 10u] = F[0][1]; part[o + 11u] = F[1][1];
}
`;

/** Parametri derivati. o: { dx, nx, ny, ppc (particelle per lato di cella), rho, E, nu, phiGradi, attrito, g }. */
export function parametriMPM(o) {
  const { dx, nx, ny, ppc = 2, rho = 1500, E, nu = 0.3, phiGradi, g = 9.81 } = o;
  const mu = E / (2 * (1 + nu)), lam = (E * nu) / ((1 + nu) * (1 - 2 * nu));
  const sp = Math.sin((phiGradi * Math.PI) / 180), alfa = Math.sqrt(2 / 3) * (2 * sp) / (3 - sp);
  // Passo: CFL elastico con la velocità delle onde P, c = √((λ + 2μ)/ρ), e un terzo di cella (Hu et al. 2018).
  const c = Math.sqrt((lam + 2 * mu) / rho), dt = o.dt ?? (dx / c) / 3;
  const vol = (dx / ppc) ** 2, massa = rho * vol, vmax = dx / dt;
  // Virgola fissa: un nodo riceve al più da (3·ppc)² particelle con peso ≤ 1; la quantità di moto di ognuna è ≤
  // massa·vmax più il termine affine, che a CFL resta dello stesso ordine: margine ×4. Così la somma resta < 2³¹.
  const nMax = (3 * ppc) ** 2, LIM = 2 ** 31;
  const scalaM = LIM / (4 * nMax * massa), scalaP = LIM / (4 * nMax * massa * vmax);
  // μ(I) (dossier 5 §8): se o.muI è dato, { mus, mu2, xi } di Dunatunga & Kamrin 2015 Tab. 1; altrimenti Drucker–Prager.
  const mI = o.muI ?? null;
  return { nx, ny, dx, dt, g, vol, massa, mu, lam, alfa, attrito: o.attrito ?? Math.tan((phiGradi * Math.PI) / 180), scalaM, scalaP, vmax, c,
    mus: mI ? mI.mus : 0, mu2: mI ? mI.mu2 : 0, xi: mI ? mI.xi : 0 };
}

/** Crea la simulazione su un GPUDevice. pos: Float32Array [x0, y0, …] delle particelle (m). */
export function creaMPM(device, par, pos) {
  const n = pos.length / 2, nn = par.nx * par.ny;
  const U = GPUBufferUsage;
  const buf = (size, usage) => device.createBuffer({ size, usage });
  const uni = buf(80, U.UNIFORM | U.COPY_DST);
  const ab = new ArrayBuffer(80), u32 = new Uint32Array(ab), f32 = new Float32Array(ab);
  u32.set([n, par.nx, par.ny, 0]);
  f32.set([par.dx, par.dt, par.g, par.vol, par.massa, par.mu, par.lam, par.alfa, par.attrito, par.scalaM, par.scalaP, par.vmax, par.mus, par.mu2, par.xi, 0], 4);
  device.queue.writeBuffer(uni, 0, ab);
  const part = buf(48 * n, U.STORAGE | U.COPY_SRC | U.COPY_DST);
  const iniz = new Float32Array(12 * n);
  for (let i = 0; i < n; i++) { iniz[12 * i] = pos[2 * i]; iniz[12 * i + 1] = pos[2 * i + 1]; iniz[12 * i + 8] = 1; iniz[12 * i + 11] = 1; }
  device.queue.writeBuffer(part, 0, iniz);
  const gm = buf(4 * nn, U.STORAGE), gp = buf(8 * nn, U.STORAGE), gv = buf(8 * nn, U.STORAGE), sat = buf(8, U.STORAGE | U.COPY_SRC | U.COPY_DST);
  device.queue.writeBuffer(sat, 0, new Uint32Array(2));
  const modulo = device.createShaderModule({ code: WGSL });
  const layout = device.createBindGroupLayout({ entries: [0, 1, 2, 3, 4, 5].map((b) => ({ binding: b, visibility: GPUShaderStage.COMPUTE, buffer: { type: b ? 'storage' : 'uniform' } })) });
  const pl = device.createPipelineLayout({ bindGroupLayouts: [layout] });
  const pipe = Object.fromEntries(['azzera', 'p2g', 'griglia', 'g2p'].map((e) => [e, device.createComputePipeline({ layout: pl, compute: { module: modulo, entryPoint: e } })]));
  const bg = device.createBindGroup({ layout, entries: [uni, part, gm, gp, gv, sat].map((b, i) => ({ binding: i, resource: { buffer: b } })) });
  const gruppi = { azzera: Math.ceil(nn / 64), p2g: Math.ceil(n / 64), griglia: Math.ceil(nn / 64), g2p: Math.ceil(n / 64) };
  const leggiBuffer = async (b, size) => {
    const st = buf(size, U.MAP_READ | U.COPY_DST), ce = device.createCommandEncoder();
    ce.copyBufferToBuffer(b, 0, st, 0, size); device.queue.submit([ce.finish()]);
    await st.mapAsync(GPUMapMode.READ); const r = st.getMappedRange().slice(0); st.unmap(); st.destroy(); return r;
  };
  return {
    n, par,
    passi(k) {
      const ce = device.createCommandEncoder();
      for (let s = 0; s < k; s++) for (const e of ['azzera', 'p2g', 'griglia', 'g2p']) {
        const p = ce.beginComputePass(); p.setPipeline(pipe[e]); p.setBindGroup(0, bg); p.dispatchWorkgroups(gruppi[e]); p.end();
      }
      device.queue.submit([ce.finish()]);
    },
    async leggi() { return new Float32Array(await leggiBuffer(part, 48 * n)); },
    async saturazioni() { return Array.from(new Uint32Array(await leggiBuffer(sat, 8))); },
  };
}
