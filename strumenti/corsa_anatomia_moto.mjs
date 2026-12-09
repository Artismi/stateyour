const A = await import('../src/vita/anatomia.js');
const M = await import('../src/vita/locomozione.js');
const fs = await import('node:fs');
for (const k of process.argv.slice(2).map(Number)) {
  const g = A.genomaCasuale(`cosmo 1/prova anatomia/${k}`, 'fondatore', M.NGEN_MOTO), an = A.anatomia(g), t0 = Date.now();
  const r = M.vivi(g, an, { T: 2, dt: 5e-5, iter: 10, ogniFrame: 1 / 15 }), r0 = M.vivi(g, an, { T: 2, dt: 5e-5, iter: 10, ogniFrame: 1 / 15, muscoli: false });
  // skinning: ogni estremità di primitiva segue il punto più vicino e una coppia di vicini (terna rigida)
  const P = A.primitive(an), x0 = r.x0, n = x0.length, d2 = (p, q) => (p[0]-q[0])**2 + (p[1]-q[1])**2 + (p[2]-q[2])**2;
  const sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]], dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2], crs = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]], nrm = (a) => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  const pelle = (p) => { const ord = [...Array(n).keys()].sort((a, b) => d2(x0[a], p) - d2(x0[b], p)).slice(0, 8); const i = ord[0]; let best = null, bs = -1;
    for (const j of ord.slice(1)) for (const kk of ord.slice(1)) { if (j >= kk) continue; const e1 = nrm(sub(x0[j], x0[i])), w = sub(x0[kk], x0[i]), s = Math.hypot(...crs(e1, nrm(w))); if (s > bs) { bs = s; best = [j, kk]; } }
    const [j, kk] = best, e1 = nrm(sub(x0[j], x0[i])), w = sub(x0[kk], x0[i]), e2 = nrm(sub(w, e1.map(v => v * dot(w, e1)))), e3 = crs(e1, e2), q = sub(p, x0[i]);
    return [i, j, kk, +dot(q, e1).toExponential(4), +dot(q, e2).toExponential(4), +dot(q, e3).toExponential(4)]; };
  const sk = P.map((p) => [pelle(p.slice(0, 3)), pelle(p.slice(4, 7)), +(p[3]*1e3).toFixed(4), +(p[7]*1e3).toFixed(4), p[8]]);
  const out = { k, v: r.v, v0: r0.v, f: r.f, n, L: an.L, N: an.N, massa: an.massa, osso: an.perTessuto.osso / an.massa, rho: an.densita, finito: r.finito, tinta: ((g[0] * 997) % 360 + 360) % 360,
    sk, F: r.frames.map((F) => Array.from(F, (v) => Math.round(v * 1e6))) };
  fs.writeFileSync(`moto_${k}.json`, JSON.stringify(out));
  console.log(k, 'v mm/s', (r.v * 1e3).toFixed(2), 'senza muscoli', (r0.v * 1e3).toFixed(2), 'L/s', (r.v / an.L).toFixed(3), 'finito', r.finito, ((Date.now() - t0) / 1e3).toFixed(0) + ' s');
}
