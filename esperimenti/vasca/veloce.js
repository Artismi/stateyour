// veloce.js — passo() di corpi.js per UN corpo in acqua con suolo, senza contatti interni: stesse formule, stesso ordine, vettori piatti.
// Differenze: Math.sqrt al posto di Math.hypot (ultima cifra). Confronto con l'originale in confronto.mjs.
// LEGGI DEL MUSCOLO (o.liscio): 1) attivazione con i tempi del calcio, da/dt = (u − a)/τ, τ 15 ms in salita e 50 ms in discesa (Zajac 1989 [R]);
// 2) forza = σ·A·a·f_V(velocità)·f_L(lunghezza), risolta con Newton sulla curva di Hill (la forza cala mentre il muscolo si accorcia: niente
// rimbalzo fra iterazioni); f_L = 1 − ((l/L₀ − 1)/0,3)², nulla all'accorciamento massimo di corpi.js (parabola attorno all'ottimo, Gordon et al. 1966 [R]).
// CORPI SOLIDI (o.coppie): segmenti di gemme diverse non si attraversano (capsule).
export function veloce(M, A, B, dt, iter, o = {}) {
  const { LEGGI: L, schermo, forzaFaccia, resistenzaSfera } = M, n = B.n, F = A.F, N = 3 * n, nl = B.legami.length, x = B.x, v = B.v, s = B.s, m = o.aggiunta ? B.m.map((q, i) => q + o.aggiunta * F.rho * B.vol[i]) : B.m, // MASSA AGGIUNTA: l'acqua spostata si muove col corpo (cilindro di traverso 1, sfera 0,5: Lamb 1932)
    vol = B.vol, sq = Math.sqrt;
  const I = new Int32Array(nl), J = new Int32Array(nl), w1 = new Float64Array(nl), w2 = new Float64Array(nl), L0 = new Float64Array(nl), at = new Float64Array(nl), tipo = new Uint8Array(nl), lam = new Float64Array(nl), lamA = new Float64Array(nl), Lr = new Float64Array(nl), r0 = new Float64Array(nl), Fm = new Float64Array(nl), vis = new Float64Array(nl), att = new Float64Array(nl), iso = new Float64Array(nl), lmax = new Float64Array(nl);
  const mus = []; let Mt = 0; for (let i = 0; i < n; i++) Mt += m[i];
  B.legami.forEach((l, k) => { const i = l.i, j = l.j, Ar = l.A; I[k] = 3 * i; J[k] = 3 * j; w1[k] = 1 / m[i]; w2[k] = 1 / m[j]; L0[k] = l.L0; at[k] = l.L0 / (l.E * Ar) / (dt * dt); tipo[k] = l.legamento ? 2 : l.muscolo ? 1 : 0; Lr[k] = l.L0; Fm[k] = L.sigmaMuscolo * Ar * dt * dt;
    // SMORZAMENTO (o.perdita = tan δ, o.f): i tessuti molli perdono per ciclo una quota fissa, non una viscosità fissa: η = tan δ·E/(2πf) (Fung 1993 [R])
    const eta = o.perdita && !l.legamento ? Math.max(L.etaTessuto, (o.perdita * Math.min(l.E, 1e6)) / (2 * Math.PI * o.f)) : L.etaTessuto;
    const c = (eta * Ar) / l.L0, w = w1[k] + w2[k]; vis[k] = (dt * c * w) / (1 + dt * c * w) / w; iso[k] = L.costoIsometrico * L.rhoMuscolo * Ar * l.L0 * dt; if (l.muscolo) mus.push(k); });
  const f = new Float64Array(N), x0 = new Float64Array(N), vz = new Float64Array(n), sp = new Float64Array(n), nf = B.facce.length, FI = new Int32Array(3 * nf); B.facce.forEach((q, k) => { for (let a = 0; a < 3; a++) FI[3 * k + a] = 3 * q[a]; });
  const ac = new Float64Array(nl), vL = L.vMaxMuscolo * dt, kH = L.kHill, coppie = o.coppie ?? [], nc = coppie.length; let conta = 0, vicine = [];
  const mg = new Float64Array(n); for (let i = 0; i < n; i++) mg[i] = -B.m[i] * A.g + F.rho * vol[i] * A.g;
  // capsula contro capsula: punti più vicini fra due segmenti (Ericson 2005), spinta divisa sui quattro estremi secondo le masse
  function contatti() {
    if (conta++ % 50 === 0) { vicine = []; for (let c = 0; c < nc; c++) { const p = coppie[c], a = 3 * p.a0, b = 3 * p.a1, d = 3 * p.b0, e = 3 * p.b1; const mx = (x[a] + x[b] - x[d] - x[e]) / 2, my = (x[a + 1] + x[b + 1] - x[d + 1] - x[e + 1]) / 2, mz = (x[a + 2] + x[b + 2] - x[d + 2] - x[e + 2]) / 2; if (mx * mx + my * my + mz * mz < p.lim * p.lim) vicine.push(p); } }
    for (const p of vicine) { const a = 3 * p.a0, b = 3 * p.a1, d = 3 * p.b0, e = 3 * p.b1, ux = x[b] - x[a], uy = x[b + 1] - x[a + 1], uz = x[b + 2] - x[a + 2], vx = x[e] - x[d], vy = x[e + 1] - x[d + 1], vz = x[e + 2] - x[d + 2], wx = x[a] - x[d], wy = x[a + 1] - x[d + 1], wz = x[a + 2] - x[d + 2];
      const A1 = ux * ux + uy * uy + uz * uz, E1 = vx * vx + vy * vy + vz * vz, B1 = ux * vx + uy * vy + uz * vz, C1 = ux * wx + uy * wy + uz * wz, F1 = vx * wx + vy * wy + vz * wz, D = A1 * E1 - B1 * B1; let s1 = D > 1e-12 * A1 * E1 ? Math.max(0, Math.min(1, (B1 * F1 - C1 * E1) / D)) : 0.5, t1 = (B1 * s1 + F1) / E1; if (t1 < 0) { t1 = 0; s1 = Math.max(0, Math.min(1, -C1 / A1)); } else if (t1 > 1) { t1 = 1; s1 = Math.max(0, Math.min(1, (B1 - C1) / A1)); }
      const dx = wx + s1 * ux - t1 * vx, dy = wy + s1 * uy - t1 * vy, dz = wz + s1 * uz - t1 * vz, r = sq(dx * dx + dy * dy + dz * dz); if (!(r < p.r && r > 0)) continue;
      const w0 = (1 - s1) / m[p.a0], w1_ = s1 / m[p.a1], w2_ = (1 - t1) / m[p.b0], w3 = t1 / m[p.b1], W = (1 - s1) * w0 + s1 * w1_ + (1 - t1) * w2_ + t1 * w3, q = Math.min(p.r - r, 2e-2 * p.r) / W / r; // rientro graduale: al più 2% del raggio a passo
      const gx = dx * q, gy = dy * q, gz = dz * q; x[a] += w0 * gx; x[a + 1] += w0 * gy; x[a + 2] += w0 * gz; x[b] += w1_ * gx; x[b + 1] += w1_ * gy; x[b + 2] += w1_ * gz; x[d] -= w2_ * gx; x[d + 1] -= w2_ * gy; x[d + 2] -= w2_ * gz; x[e] -= w3 * gx; x[e + 1] -= w3 * gy; x[e + 2] -= w3 * gz; }
  }
  return function passo() {
    f.fill(0); sp.fill(0);
    for (let q = 0; q < nf; q++) { const i = FI[3 * q], j = FI[3 * q + 1], k = FI[3 * q + 2], a0 = x[j] - x[i], a1 = x[j + 1] - x[i + 1], a2 = x[j + 2] - x[i + 2], b0 = x[k] - x[i], b1 = x[k + 1] - x[i + 1], b2 = x[k + 2] - x[i + 2];
      let n0 = a1 * b2 - a2 * b1, n1 = a2 * b0 - a0 * b2, n2 = a0 * b1 - a1 * b0; const aa = sq(n0 * n0 + n1 * n1 + n2 * n2); if (!(aa > 0)) continue; n0 /= aa; n1 /= aa; n2 /= aa;
      const vn = ((v[i] + v[j] + v[k]) / 3) * n0 + ((v[i + 1] + v[j + 1] + v[k + 1]) / 3) * n1 + ((v[i + 2] + v[j + 2] + v[k + 2]) / 3) * n2, Fn = forzaFaccia(F, aa / 2, vn) / 3;
      f[i] += Fn * n0; f[i + 1] += Fn * n1; f[i + 2] += Fn * n2; f[j] += Fn * n0; f[j + 1] += Fn * n1; f[j + 2] += Fn * n2; f[k] += Fn * n0; f[k + 1] += Fn * n1; f[k + 2] += Fn * n2; }
    if (!B.lamIdro || (B.passiIdro = (B.passiIdro ?? 0) + 1) % B.ogniIdro === 0) { const la = schermo(B, F.mu); let a = 0, b = 0; for (let i = 0; i < n; i++) { a += la[i] * s[i]; b += s[i]; } B.lamIdro = Math.min(1, Math.max(0, a / b)); }
    const li = B.lamIdro;
    for (let i = 0; i < n; i++) { const q = 3 * i, vi = sq(v[q] * v[q] + v[q + 1] * v[q + 1] + v[q + 2] * v[q + 2]), c = resistenzaSfera(F, s[i], vi) * li, d = 1 + (dt * c) / m[i], k = dt / m[i]; f[q + 2] += mg[i];
      v[q] = (v[q] + k * f[q]) / d; v[q + 1] = (v[q + 1] + k * f[q + 1]) / d; v[q + 2] = (v[q + 2] + k * f[q + 2]) / d; if (!o.fondo && x[q + 2] <= s[i] * (1 + 1e-9) && v[q + 2] < 0) v[q + 2] = 0; }
    let c0 = 0, c1 = 0, c2 = 0, p0 = 0, p1 = 0, p2 = 0, es = 0;
    for (let i = 0; i < n; i++) { const q = 3 * i, mi = m[i]; vz[i] = v[q + 2]; c0 += mi * x[q]; c1 += mi * x[q + 1]; c2 += mi * x[q + 2]; p0 += mi * v[q]; p1 += mi * v[q + 1]; p2 += mi * v[q + 2]; }
    c0 += dt * p0; c1 += dt * p1; c2 += dt * p2; for (let q = 0; q < N; q++) { x0[q] = x[q]; x[q] += dt * v[q]; }
    for (const k of mus) { const l = B.legami[k]; let a = Math.max(0, Math.min(1, l.att));
      // RIFLESSO DA STIRAMENTO (o.riflesso = banda): il comando u ∈ [0,1] è una lunghezza voluta L₀(1 − 0,3·u) (punto d'equilibrio, Feldman 1966 [R]); il fuso
      // neuromuscolare attiva il muscolo quanto lo scarto, pieno a uno scarto pari alla banda
      if (o.riflesso) { const i = I[k], j = J[k], d0 = x0[i] - x0[j], d1 = x0[i + 1] - x0[j + 1], d2 = x0[i + 2] - x0[j + 2]; a = Math.max(0, Math.min(1, (sq(d0 * d0 + d1 * d1 + d2 * d2) / L0[k] - 1 + L.contrazione * a) / o.riflesso)); }
      if (o.liscio) { ac[k] += (a - ac[k]) * Math.min(1, dt / (a > ac[k] ? 0.015 : 0.05)); a = ac[k]; } const mx = L.vMaxMuscolo * L0[k] * dt; att[k] = a; Lr[k] += Math.max(-mx, Math.min(mx, L0[k] * (1 - L.contrazione * a) - Lr[k])); lmax[k] = Fm[k] * a;
      const i = I[k], j = J[k], d0 = x0[i] - x0[j], d1 = x0[i + 1] - x0[j + 1], d2 = x0[i + 2] - x0[j + 2]; r0[k] = sq(d0 * d0 + d1 * d1 + d2 * d2); if (o.liscio) { const e = (r0[k] / L0[k] - 1) / L.contrazione; lmax[k] *= Math.max(0, 1 - e * e); } }
    lam.fill(0); lamA.fill(0);
    for (let it = 0; it < iter; it++) {
      for (let k = 0; k < nl; k++) { const i = I[k], j = J[k], a = w1[k], b = w2[k]; let d0 = x[i] - x[j], d1 = x[i + 1] - x[j + 1], d2 = x[i + 2] - x[j + 2], r = sq(d0 * d0 + d1 * d1 + d2 * d2); if (!(r > 0)) continue; const t = tipo[k];
        let dl = (L0[k] - r - at[k] * lam[k]) / (a + b + at[k]); if (t === 2) { const z = Math.min(0, lam[k] + dl); dl = z - lam[k]; if (dl === 0) continue; } lam[k] += dl;
        let g = dl / r, ga = a * g, gb = b * g; x[i] += ga * d0; x[j] -= gb * d0; x[i + 1] += ga * d1; x[j + 1] -= gb * d1; x[i + 2] += ga * d2; x[j + 2] -= gb * d2;
        if (t !== 1) continue; d0 = x[i] - x[j]; d1 = x[i + 1] - x[j + 1]; d2 = x[i + 2] - x[j + 2]; r = sq(d0 * d0 + d1 * d1 + d2 * d2); if (!(r > 0)) continue;
        if (o.liscio) { const w = vL * L0[k], u = Math.min(1, Math.max(0, (r0[k] - r) / w)), den = 1 + u / kH, fv = (1 - u) / den, dfv = u > 0 && u < 1 ? (1 + 1 / kH) / (den * den) : 0, la = lamA[k], z = Math.max(-lmax[k], Math.min(0, la - (la + lmax[k] * fv) / (1 + (lmax[k] * dfv * (a + b)) / w)));
          const dz = z - la; lamA[k] = z; const g2 = dz / r, a2 = a * g2, b2 = b * g2; x[i] += a2 * d0; x[j] -= b2 * d0; x[i + 1] += a2 * d1; x[j + 1] -= b2 * d1; x[i + 2] += a2 * d2; x[j + 2] -= b2 * d2; continue; }
        const u = Math.min(1, Math.max(0, (r0[k] - r) / dt / (L.vMaxMuscolo * L0[k]))), lm = (lmax[k] * (1 - u)) / (1 + u / L.kHill), la = lamA[k], z = Math.max(-lm, Math.min(0, la - (r - Lr[k]) / (a + b)));
        dl = z - la; lamA[k] = z; g = dl / r; ga = a * g; gb = b * g; x[i] += ga * d0; x[j] -= gb * d0; x[i + 1] += ga * d1; x[j + 1] -= gb * d1; x[i + 2] += ga * d2; x[j + 2] -= gb * d2; }
      if (nc && it === iter - 1) contatti();
      for (let i = 0; i < n; i++) { const pen = s[i] - x[3 * i + 2]; if (pen > 0 && o.fondo) { if (it) continue; const q = pen * Math.min(1, dt / o.fondo); es += m[i] * q; x[3 * i + 2] += q; sp[i] = q; } else if (pen > 0) { es += m[i] * pen; x[3 * i + 2] = s[i]; if (pen > sp[i]) sp[i] = pen; } }
    }
    let a0 = 0, a1 = 0, a2 = 0; for (let i = 0; i < n; i++) { a0 += m[i] * x[3 * i]; a1 += m[i] * x[3 * i + 1]; a2 += m[i] * x[3 * i + 2]; } a0 = (a0 - c0) / Mt; a1 = (a1 - c1) / Mt; a2 = (a2 - c2 - es) / Mt;
    for (let q = 0; q < N; q += 3) { x[q] -= a0; x[q + 1] -= a1; x[q + 2] -= a2; } for (let q = 0; q < N; q++) v[q] = (x[q] - x0[q]) / dt;
    a0 = a1 = a2 = 0; for (let i = 0; i < n; i++) { a0 += m[i] * v[3 * i]; a1 += m[i] * v[3 * i + 1]; a2 += m[i] * v[3 * i + 2]; } a0 = (a0 - p0) / Mt; a1 = (a1 - p1) / Mt; a2 = (a2 - p2 - es / dt) / Mt;
    for (let q = 0; q < N; q += 3) { v[q] -= a0; v[q + 1] -= a1; v[q + 2] -= a2; }
    for (let i = 0; i < n; i++) if (sp[i] > 0) { const q = 3 * i, vt = sq(v[q] * v[q] + v[q + 1] * v[q + 1]); if (vt > 0) { const k = Math.max(0, 1 - (A.attrito * sp[i]) / dt / vt); v[q] *= k; v[q + 1] *= k; } }
    p0 = p1 = p2 = 0; for (let i = 0; i < n; i++) { p0 += m[i] * v[3 * i]; p1 += m[i] * v[3 * i + 1]; p2 += m[i] * v[3 * i + 2]; }
    for (let k = 0; k < nl; k++) { const i = I[k], j = J[k], d0 = x[i] - x[j], d1 = x[i + 1] - x[j + 1], d2 = x[i + 2] - x[j + 2], r = sq(d0 * d0 + d1 * d1 + d2 * d2); if (!(r > 0) || (tipo[k] === 2 && r < L0[k])) continue;
      const D = (((v[i] - v[j]) * d0 + (v[i + 1] - v[j + 1]) * d1 + (v[i + 2] - v[j + 2]) * d2) * vis[k]) / (r * r), a = w1[k] * D, b = w2[k] * D; v[i] -= a * d0; v[j] += b * d0; v[i + 1] -= a * d1; v[j + 1] += b * d1; v[i + 2] -= a * d2; v[j + 2] += b * d2; }
    a0 = a1 = a2 = 0; for (let i = 0; i < n; i++) { a0 += m[i] * v[3 * i]; a1 += m[i] * v[3 * i + 1]; a2 += m[i] * v[3 * i + 2]; } a0 = (a0 - p0) / Mt; a1 = (a1 - p1) / Mt; a2 = (a2 - p2) / Mt; for (let q = 0; q < N; q += 3) { v[q] -= a0; v[q + 1] -= a1; v[q + 2] -= a2; }
    for (const k of mus) { B.lavoro += iso[k] * att[k]; const fm = -lamA[k] / (dt * dt); if (!(fm > 0)) continue; const i = I[k], j = J[k], d0 = x[i] - x[j], d1 = x[i + 1] - x[j + 1], d2 = x[i + 2] - x[j + 2], r1 = sq(d0 * d0 + d1 * d1 + d2 * d2); if (r1 < r0[k]) B.lavoro += (fm * (r0[k] - r1)) / L.rendimentoMuscolo; }
  };
}
/** viviSviluppo() con il passo veloce (stesso ciclo, stessi campi usati da prepara()). */
export function viviVeloce(M, gen, sv, { dt = 5e-5, iter = 10, cicli = 2, quadri = 20, posa = 0, spenti = false, ...o } = {}) { // posa: secondi a muscoli spenti prima del primo battito
  const K = M.corpoSviluppo(gen, sv), T = (1 + cicli) / K.f, A = M.ambiente({ fluido: 'acqua' }), B = M.corpo(K.c); B.ogniIdro = Math.round(0.5 / dt);
  let z = Infinity; for (let i = 0; i < B.n; i++) z = Math.min(z, B.x[3 * i + 2] - B.s[i]); for (let i = 0; i < B.n; i++) B.x[3 * i + 2] += -z + 1e-4;
  const frames = [], cs = [], passi = Math.round(T / dt), ogni = Math.max(1, Math.round(1 / (quadri * K.f) / dt)), passo = veloce(M, A, B, dt, iter, { ...o, f: K.f, coppie: o.solidi ? coppieDi(sv) : [] }); let ok = true; const np = Math.round(posa / dt); for (let k = 0; k < np; k++) passo(); B.lavoro = 0;
  for (let k = 0; k <= passi && ok; k++) { for (const m of K.muscoli) { const w = Math.sin(2 * Math.PI * K.f * k * dt + m.fase); B.legami[m.legame].att = spenti ? 0 : m.amp * (o.riflesso ? ((o.sforzo ?? 0.3) / 0.3) * (1 + w) / 2 : Math.max(0, w)); }
    if (k % ogni === 0) { frames.push(Float32Array.from(B.x)); cs.push(M.baricentro(B)); } if (k < passi) passo();
    if (k % 200 === 0) { let vm = 0; for (let q = 0; q < 3 * B.n; q++) vm = Math.max(vm, Math.abs(B.v[q])); if (!(vm < 10)) ok = false; } }
  const i0 = Math.max(0, cs.length - 1 - quadri * cicli), c0 = cs[i0], c1 = cs.at(-1), tt = (cs.length - 1 - i0) * ogni * dt; ok &&= frames.every((F) => F.every(Number.isFinite));
  return { v: ok ? Math.hypot(c1[0] - c0[0], c1[1] - c0[1]) / tt : NaN, frames, cs, n: B.n, f: K.f, x0: K.c.x, T, dtFrame: ogni * dt, lavoro: B.lavoro, finito: ok, segmenti: K.segmenti };
}

/** Coppie di segmenti che non possono attraversarsi: di gemme diverse, non attaccati fra loro (nello stesso ramo si toccano al giunto). Indici come
 *  corpoSviluppo. Raggio: il semiasse minore. Se due segmenti si sovrappongono già alla nascita, vale la distanza di nascita. */
export function coppieDi(sv) {
  const seg = []; let k = 0; for (const g of sv.gemme) { if (g.verso < 0 || g.interna) continue; let j = k++; for (let s = 1; s < g.st.length; s++) { const A = g.st[s - 1], B = g.st[s]; seg.push({ g: g.id, p: g.padre, s, n: g.st.length - 1, a0: j, a1: k, A: A.c, B: B.c, r: (Math.min(A.a, A.b) + Math.min(B.a, B.b)) / 2, L: Math.hypot(...A.c.map((v, q) => v - B.c[q])) }); j = k; k += 5; } }
  const out = []; for (let i = 0; i < seg.length; i++) for (let j = i + 1; j < seg.length; j++) { const P = seg[i], Q = seg[j]; if (P.g === Q.g && Q.s - P.s < 2) continue; if ((Q.p === P.g && Q.s === 1) || (P.p === Q.g && P.s === 1)) continue;
    const d = distSeg(P.A, P.B, Q.A, Q.B), r = Math.min(P.r + Q.r, d); if (r > 1e-6) out.push({ a0: P.a0, a1: P.a1, b0: Q.a0, b1: Q.a1, r, pieno: P.r + Q.r, lim: (P.L + Q.L) / 2 + r + 0.3 * (P.L + Q.L) }); }
  return out;
}
export function distSeg(a, b, c, d) { let m = Infinity; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) m = Math.min(m, Math.hypot(...[0, 1, 2].map((k) => a[k] + ((b[k] - a[k]) * i) / 6 - c[k] - ((d[k] - c[k]) * j) / 6))); return m; }
