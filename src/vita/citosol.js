// citosol.js — IL CITOSOL COME LIQUIDO AFFOLLATO (prototipo 22h, secondo processo emergente).
// Le proteine solubili non stanno su una griglia: urtano e si spostano per agitazione termica. Si equilibra un liquido di
// sfere dure (raggio d'ingombro = raggio dell'oligomero dalla massa, Erickson) con il Monte Carlo di Metropolis: per sfere
// dure, la statistica d'equilibrio del moto browniano è la stessa (ogni spostamento senza sovrapposizioni è accettato).
// Struttura di liquido, vuoti e grappoli nascono dagli urti; frazione di volume dalla concentrazione (molecole.js).
// La regione è data da una funzione dentro(p, r) → vero se una sfera di raggio r in p sta tutta dentro (membrane, organelli).
import { hashU } from './istologia.js';

/** Riempie la scatola [x0,x1]×[y0,y1]×[z0,z1] (nm) di molecole delle specie date fino a φ, poi le agita.
 *  specie: [{ n (frazione in numero), R (raggio d'ingombro nm) }]; dentro(p, r). → { molecole: [{p, s, q}], phi, accettati } */
export function liquido({ seme, scatola, specie, phi, dentro = () => true, passate = 40, periodico = false, piano = false }) {
  // piano: liquido di dischi nel piano x–y (z fissa a metà scatola), per sezioni trasversali di fibre parallele
  const [x0, y0, z0, x1, y1, z1] = scatola, Lx = x1 - x0, Ly = y1 - y0, Lz = z1 - z0;
  let cnt = 0; const u = () => hashU(seme, cnt++, 11, 5);
  const Rmax = Math.max(...specie.map((s) => s.R)), nx = Math.max(1, Math.floor(Lx / (2 * Rmax))), ny = Math.max(1, Math.floor(Ly / (2 * Rmax))), nz = Math.max(1, Math.floor(Lz / (2 * Rmax))), griglia = new Map();
  const cx = Lx / nx, cy = Ly / ny, cz = Lz / nz; // celle ≥ 2·Rmax che dividono esattamente la scatola (necessario col periodico)
  const cella = (p) => [Math.floor((p[0] - x0) / cx), Math.floor((p[1] - y0) / cy), Math.floor((p[2] - z0) / cz)];
  const kc = (i, j, k) => (periodico ? `${((i % nx) + nx) % nx},${((j % ny) + ny) % ny},${((k % nz) + nz) % nz}` : `${i},${j},${k}`);
  const M = [];
  const sovrappone = (p, R, io = -1) => { const [a, b, c] = cella(p);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const l = griglia.get(kc(a + i, b + j, c + k)); if (!l) continue;
      for (const m of l) { if (m === io) continue; let dx = M[m].p[0] - p[0], dy = M[m].p[1] - p[1], dz = M[m].p[2] - p[2];
        if (periodico) { dx -= Lx * Math.round(dx / Lx); dy -= Ly * Math.round(dy / Ly); dz -= Lz * Math.round(dz / Lz); }
        const r = M[m].R + R; if (dx * dx + dy * dy + dz * dz < r * r) return true; } }
    return false; };
  const aggiungi = (m, i) => { const k = kc(...cella(M[i].p)); (griglia.get(k) ?? griglia.set(k, []).get(k)).push(i); };
  const togli = (i) => { const l = griglia.get(kc(...cella(M[i].p))); l.splice(l.indexOf(i), 1); };
  // volume disponibile: stimato a campione (la regione può essere una forma qualsiasi)
  let dentroN = 0; const NC = 4000; for (let t = 0; t < NC; t++) if (dentro([x0 + u() * Lx, y0 + u() * Ly, z0 + u() * Lz], 0)) dentroN++;
  const V = ((piano ? Lx * Ly : Lx * Ly * Lz) * dentroN) / NC, vm = specie.reduce((t, s) => t + s.n * (piano ? Math.PI * s.R ** 2 : (4 / 3) * Math.PI * s.R ** 3), 0) / specie.reduce((t, s) => t + s.n, 0), N = Math.round((phi * V) / vm); // piano: aree
  const cum = []; let a = 0; for (const s of specie) cum.push((a += s.n));
  // 1. inserimento a caso senza sovrapposizioni; chi non trova posto riprova dopo un'agitazione (il liquido si riassesta
  //    e apre vuoti: così si arriva oltre il limite dell'inserimento casuale, ≈0,38)
  let acc = 0, prov = 0;
  const agita = () => { for (let i = 0; i < M.length; i++) {
    const m = M[i], st = 0.5 * m.R, p = [m.p[0] + st * (2 * u() - 1), m.p[1] + st * (2 * u() - 1), piano ? m.p[2] : m.p[2] + st * (2 * u() - 1)]; prov++;
    if (periodico) { p[0] = x0 + ((((p[0] - x0) % Lx) + Lx) % Lx); p[1] = y0 + ((((p[1] - y0) % Ly) + Ly) % Ly); p[2] = z0 + ((((p[2] - z0) % Lz) + Lz) % Lz); }
    else if (!dentro(p, m.R)) continue;
    if (sovrappone(p, m.R, i)) continue;
    togli(i); m.p = p; m.q = [m.q[0] + 0.05 * (u() - 0.5), m.q[1] + 0.05 * (u() - 0.5), m.q[2] + 0.05 * (u() - 0.5)]; aggiungi(null, i); acc++; } };
  // tutte dentro a caso, poi le sovrapposizioni si sciolgono spingendo ogni coppia lungo la congiungente (rilassamento,
  // come in un sistema di sfere morbide che si irrigidisce [R]); infine l'agitazione di Metropolis cancella la memoria
  for (let n = 0; n < N; n++) { const hs = u() * a; let s = cum.findIndex((c) => hs <= c); if (s < 0) s = specie.length - 1; const R = specie[s].R;
    for (let t = 0; t < 200; t++) { const p = [x0 + u() * Lx, y0 + u() * Ly, piano ? z0 + Lz / 2 : z0 + u() * Lz]; if (!dentro(p, R)) continue; M.push({ p, R, s, q: [u(), u(), u()] }); aggiungi(null, M.length - 1); break; } }
  const avvolgi = (p) => { if (periodico) { p[0] = x0 + ((((p[0] - x0) % Lx) + Lx) % Lx); p[1] = y0 + ((((p[1] - y0) % Ly) + Ly) % Ly); p[2] = z0 + ((((p[2] - z0) % Lz) + Lz) % Lz); } return p; };
  let sovr = 1, giri = 0;
  for (; giri < 3000 && sovr > 1e-4; giri++) { sovr = 0; const sp = M.map(() => [0, 0, 0]);
    for (let i = 0; i < M.length; i++) { const [a1, b1, c1] = cella(M[i].p); const visti = new Set();
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) for (let dk = -1; dk <= 1; dk++) { const key = kc(a1 + di, b1 + dj, c1 + dk); if (visti.has(key)) continue; visti.add(key);
        for (const j of griglia.get(key) ?? []) { if (j <= i) continue;
          let dx = M[j].p[0] - M[i].p[0], dy = M[j].p[1] - M[i].p[1], dz = M[j].p[2] - M[i].p[2];
          if (periodico) { dx -= Lx * Math.round(dx / Lx); dy -= Ly * Math.round(dy / Ly); dz -= Lz * Math.round(dz / Lz); }
          const d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-9, o = M[i].R + M[j].R - d; if (o <= 0) continue; sovr = Math.max(sovr, o);
          const f = (0.5 * o + 1e-3) / d; if (piano) dz = 0; sp[i][0] -= f * dx; sp[i][1] -= f * dy; sp[i][2] -= f * dz; sp[j][0] += f * dx; sp[j][1] += f * dy; sp[j][2] += f * dz; } } }
    for (let i = 0; i < M.length; i++) { let p = avvolgi([M[i].p[0] + sp[i][0], M[i].p[1] + sp[i][1], M[i].p[2] + sp[i][2]]);
      if (!periodico && !dentro(p, M[i].R)) { // contro una parete: scivola lungo di essa (si tengono le componenti che restano dentro)
        for (const m of [[1, 1, 0], [1, 0, 1], [0, 1, 1], [1, 0, 0], [0, 1, 0], [0, 0, 1]]) { const t = [0, 1, 2].map((c) => M[i].p[c] + m[c] * sp[i][c]); if (dentro(t, M[i].R)) { p = t; break; } } }
      if (!periodico && !dentro(p, M[i].R)) continue; togli(i); M[i].p = p; aggiungi(null, i); } }
  if (sovr > 1e-4) { // incastri contro pareti concave: si tolgono le molecole ancora sovrapposte, se sono poche (≤0,1%; contate fra le mancate)
    const via = new Set(); for (let i = 0; i < M.length; i++) for (let j = i + 1; j < M.length; j++) { if (via.has(i) || via.has(j)) continue;
      let dx = M[j].p[0] - M[i].p[0], dy = M[j].p[1] - M[i].p[1], dz = M[j].p[2] - M[i].p[2]; if (periodico) { dx -= Lx * Math.round(dx / Lx); dy -= Ly * Math.round(dy / Ly); dz -= Lz * Math.round(dz / Lz); }
      if (Math.abs(dx) < 2 * Rmax && Math.abs(dy) < 2 * Rmax && Math.abs(dz) < 2 * Rmax && Math.hypot(dx, dy, dz) < M[i].R + M[j].R - 1e-4) via.add(j); }
    if (via.size <= Math.max(1, 1e-3 * M.length)) { const resta = M.filter((m, i) => !via.has(i)); M.length = 0; M.push(...resta); griglia.clear(); M.forEach((m, i) => aggiungi(null, i)); sovr = 0; } }
  if (sovr > 1e-4) throw new Error(`liquido: sovrapposizioni non sciolte (φ ${phi}, resta ${sovr.toFixed(4)} nm dopo ${giri} giri)`);
  const mancate = N - M.length, compressione = giri; // mancate: chi non ha trovato posto nella regione
  // 2. agitazione: spostamenti di Metropolis (accettati se nessun urto), passo ≈ metà del raggio
  acc = 0; prov = 0; for (let ps = 0; ps < passate; ps++) agita();
  const phiR = M.reduce((t, m) => t + (piano ? Math.PI * m.R ** 2 : (4 / 3) * Math.PI * m.R ** 3), 0) / V;
  return { molecole: M, phi: phiR, attese: N, mancate, compressione, accettati: acc / Math.max(1, prov), volume: V };
}

/** Funzione di distribuzione radiale g(r) di un liquido periodico monodisperso (per il test). */
export function gDiR(M, L, dr, rmax) {
  const nb = Math.ceil(rmax / dr), h = new Float64Array(nb), N = M.length, rho = N / (L[0] * L[1] * L[2]);
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { let d = 0; for (let c = 0; c < 3; c++) { let x = M[j].p[c] - M[i].p[c]; x -= L[c] * Math.round(x / L[c]); d += x * x; } d = Math.sqrt(d); if (d < rmax) h[Math.floor(d / dr)] += 2; }
  return Array.from(h, (v, k) => v / (N * rho * (4 / 3) * Math.PI * (((k + 1) * dr) ** 3 - (k * dr) ** 3)));
}

/** Catena semiflessibile (worm-like chain) di lunghezza L (nm) e persistenza P (nm), a passi b, in una scatola periodica.
 *  Ogni passo la direzione devia di un angolo gaussiano con <θ²> = 2b/P, così che <t(0)·t(s)> = exp(−s/P) (Kratky–Porod)
 *  [R]. → { punti: [[x,y,z]…] (coordinate non avvolte: la catena è continua), passo }. */
export function catena({ seme, L, P, b = 2.5, scatola, inizio = null, direzione = null }) {
  let cnt = 0; const u = () => hashU(seme, cnt++, 13, 7), g = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
  const [x0, y0, z0, x1, y1, z1] = scatola, s = Math.sqrt(b / P); // σ per componente perpendicolare: 2 componenti → <θ²> = 2b/P
  let t = direzione ?? [g(), g(), g()], n = Math.hypot(...t); t = t.map((x) => x / n); // direzione e inizio facoltativi (filamenti ancorati)
  const punti = [inizio ?? [x0 + u() * (x1 - x0), y0 + u() * (y1 - y0), z0 + u() * (z1 - z0)]];
  for (let k = 0; k < Math.round(L / b); k++) {
    const a = [g() * s, g() * s, g() * s], d = a[0] * t[0] + a[1] * t[1] + a[2] * t[2]; // perturbazione perpendicolare a t
    t = t.map((x, i) => x + a[i] - d * x); n = Math.hypot(...t); t = t.map((x) => x / n);
    const p = punti[punti.length - 1]; punti.push([p[0] + b * t[0], p[1] + b * t[1], p[2] + b * t[2]]);
  }
  return { punti, passo: b };
}
