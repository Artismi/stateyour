// bagno_moto.js — CORPI RIGIDI CHE NON SI COMPENETRANO, e il loro moto termico.
//
// Un corpo è una molecola (o uno ione, o un atomo di un gas nobile): atomi in coordinate proprie attorno al baricentro, un
// centro c e un quaternione q. Gli atomi dei solidi (cristallo o rete) sono OSTACOLI: posizioni di sito fisse, che col moto
// vibrano attorno al sito.
//
// 1. L'IMPACCHETTAMENTO alla Packmol (Martínez, Andrade, Birgin e Martínez 2009, J. Comput. Chem. 30:2157): si cerca la
//    disposizione in cui ogni coppia di atomi di corpi diversi sta almeno a una distanza bersaglio d₀ (Packmol: una
//    tolleranza di 2 Å). Packmol minimizza Σ max(0, d₀² − d²)² con GENCAN; qui la stessa funzione si scende a passi di
//    corpo rigido: ogni coppia troppo vicina chiede uno spostamento (d₀ − d)/2 a ciascuno dei due atomi, e il corpo prende
//    il moto rigido (traslazione + piccola rotazione) che meglio approssima, ai minimi quadrati, gli spostamenti chiesti ai
//    suoi atomi. Si ripete finché nessuna coppia è sotto d₀ (o per «passi» volte).
// 2. IL MOTO TERMICO (agita): velocità di traslazione e di rotazione dalla distribuzione di Maxwell–Boltzmann alla
//    temperatura del luogo, un termostato di Langevin (nei liquidi l'attrito delle vicine, γ = 1/ps; nei gas niente: il
//    cammino libero medio è più lungo della scatola), urti come al punto 1 e pareti che riflettono. Gli atomi dei solidi
//    oscillano attorno al sito come oscillatori di Einstein: ⟨u²⟩ = kT/(m ω²) per asse, ω = k_B θ_E/ħ, θ_E = 0,8 θ_D
//    (la relazione fra i due modelli dove le capacità termiche coincidono ad alta T; θ_D 500 K se il minerale non lo dice
//    [a memoria: 400–1000 K per i silicati e gli ossidi]).
// Il caso: solo serie(indirizzo, nome) di eredita.js.
import { serie } from '../camera/eredita.js';

export const KB = 1.380649e-23, UMA = 1.66053907e-27, HBAR = 1.054571817e-34;

// ---------- quaternioni
export function ruota(q, x, y, z) { // q = [w, x, y, z] unitario: R·v
  const [w, a, b, c] = q, tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x);
  return [x + w * tx + (b * tz - c * ty), y + w * ty + (c * tx - a * tz), z + w * tz + (a * ty - b * tx)];
}
export function perVettore(q, wx, wy, wz) { // q ← exp(ω/2)·q, ω piccolo (radianti)
  const th = Math.hypot(wx, wy, wz); if (th < 1e-12) return q;
  const s = Math.sin(th / 2) / th, d = [Math.cos(th / 2), wx * s, wy * s, wz * s];
  const r = [d[0] * q[0] - d[1] * q[1] - d[2] * q[2] - d[3] * q[3], d[0] * q[1] + d[1] * q[0] + d[2] * q[3] - d[3] * q[2], d[0] * q[2] - d[1] * q[3] + d[2] * q[0] + d[3] * q[1], d[0] * q[3] + d[1] * q[2] - d[2] * q[1] + d[3] * q[0]];
  const n = Math.hypot(...r); return r.map((v) => v / n);
}
// la rotazione uniforme di Shoemake (1992) da tre numeri uniformi
export function quaternioneCaso(u1, u2, u3) { const a = Math.sqrt(1 - u1), b = Math.sqrt(u1); return [a * Math.sin(2 * Math.PI * u2), a * Math.cos(2 * Math.PI * u2), b * Math.sin(2 * Math.PI * u3), b * Math.cos(2 * Math.PI * u3)]; }

// ---------- le coordinate di tutti: corpi (ruotati e traslati) e poi ostacoli
export function coordinate(S) {
  const N = S.nCorpi + S.nFissi, X = S.X || (S.X = new Float64Array(3 * N));
  for (const k of S.corpi) for (let i = 0; i < k.n; i++) { const p = ruota(k.q, k.b[3 * i], k.b[3 * i + 1], k.b[3 * i + 2]), a = k.primo + i; X[3 * a] = k.c[0] + p[0]; X[3 * a + 1] = k.c[1] + p[1]; X[3 * a + 2] = k.c[2] + p[2]; }
  const F = S.fissi; for (let a = 0; a < S.nFissi; a++) { const j = S.nCorpi + a; X[3 * j] = F.x[a] + (F.u ? F.u[3 * a] : 0); X[3 * j + 1] = F.y[a] + (F.u ? F.u[3 * a + 1] : 0); X[3 * j + 2] = F.z[a] + (F.u ? F.u[3 * a + 2] : 0); }
  return X;
}
// ---------- le coppie troppo vicine (griglia a celle, liste concatenate)
function coppie(S, X, f) {
  const N = S.nCorpi + S.nFissi, h = S.passoGriglia, L = S.scatola, nx = Math.max(1, Math.ceil(L[0] / h)), ny = Math.max(1, Math.ceil(L[1] / h)), nz = Math.max(1, Math.ceil(L[2] / h));
  const testa = new Int32Array(nx * ny * nz).fill(-1), dopo = new Int32Array(N), cel = new Int32Array(N);
  const ci = (v, n) => Math.min(n - 1, Math.max(0, Math.floor(v / h)));
  for (let a = 0; a < N; a++) { const c = ci(X[3 * a], nx) + nx * (ci(X[3 * a + 1], ny) + ny * ci(X[3 * a + 2], nz)); cel[a] = c; dopo[a] = testa[c]; testa[c] = a; }
  const pr = S.proprietario, r = S.raggio, k0 = S.fattore;
  for (let a = 0; a < N; a++) {
    if (a >= S.nCorpi) continue; // (gli ostacoli non si spingono tra loro: sono un solo solido)
    const c = cel[a], i0 = c % nx, j0 = ((c / nx) | 0) % ny, l0 = (c / (nx * ny)) | 0;
    for (let dl = -1; dl <= 1; dl++) { const l = l0 + dl; if (l < 0 || l >= nz) continue;
      for (let dj = -1; dj <= 1; dj++) { const j = j0 + dj; if (j < 0 || j >= ny) continue;
        for (let di = -1; di <= 1; di++) { const i = i0 + di; if (i < 0 || i >= nx) continue;
          for (let b = testa[i + nx * (j + ny * l)]; b >= 0; b = dopo[b]) {
            if (b < S.nCorpi && b <= a) continue; if (pr[a] === pr[b]) continue;
            const dx = X[3 * b] - X[3 * a], dy = X[3 * b + 1] - X[3 * a + 1], dz = X[3 * b + 2] - X[3 * a + 2], d0 = k0 * (r[a] + r[b]), d2 = dx * dx + dy * dy + dz * dz;
            if (d2 < d0 * d0) f(a, b, Math.sqrt(d2), d0, dx, dy, dz);
          } } } }
  }
}
// la distanza più piccola fra atomi di corpi diversi, in unità di (rᵢ + rⱼ) → per le prove
export function minimoRelativo(S) {
  const X = coordinate(S), k = S.fattore; S.fattore = 1; let m = Infinity, n = 0;
  coppie(S, X, (a, b, d) => { m = Math.min(m, d / (S.raggio[a] + S.raggio[b])); n++; }); S.fattore = k; return { minimo: m, coppieSottoContatto: n };
}

// un passo di separazione: spostamenti chiesti → moto rigido di ogni corpo (minimi quadrati)
function separa(S, X, { velocita = false } = {}) {
  const nc = S.corpi.length, T = new Float64Array(3 * nc), W = new Float64Array(3 * nc), conta = new Float64Array(nc); let sotto = 0;
  const pr = S.proprietario;
  const chiedi = (a, s, dx, dy, dz) => { const o = pr[a]; if (o < 0) return; const k = S.corpi[o]; T[3 * o] += s * dx; T[3 * o + 1] += s * dy; T[3 * o + 2] += s * dz; conta[o]++;
    const rx = X[3 * a] - k.c[0], ry = X[3 * a + 1] - k.c[1], rz = X[3 * a + 2] - k.c[2]; W[3 * o] += ry * s * dz - rz * s * dy; W[3 * o + 1] += rz * s * dx - rx * s * dz; W[3 * o + 2] += rx * s * dy - ry * s * dx; };
  coppie(S, X, (a, b, d, d0, dx, dy, dz) => { if (d < 0.97 * d0) sotto++; /* (si conta chi sta sotto il 97 % del bersaglio: gli altri sono già a contatto) */ const u = 1 / Math.max(d, 1e-6), m = (d0 - d) * 0.5 * 1.05, ux = dx * u, uy = dy * u, uz = dz * u, fisso = b >= S.nCorpi;
    chiedi(a, fisso ? -2 * m : -m, ux, uy, uz); if (!fisso) chiedi(b, m, ux, uy, uz);
    if (velocita) { const o = pr[a], q = pr[b], ka = S.corpi[o], kb = fisso ? null : S.corpi[q]; // urto elastico lungo la congiungente (masse dei corpi)
      const va = ka.v, vb = kb ? kb.v : [0, 0, 0], vr = (vb[0] - va[0]) * ux + (vb[1] - va[1]) * uy + (vb[2] - va[2]) * uz;
      if (vr < 0) { const mu = kb ? (2 * kb.m) / (ka.m + kb.m) : 2; for (let e = 0; e < 3; e++) va[e] += mu * vr * [ux, uy, uz][e]; if (kb) { const mb = (2 * ka.m) / (ka.m + kb.m); for (let e = 0; e < 3; e++) vb[e] -= mb * vr * [ux, uy, uz][e]; } } } });
  for (let o = 0; o < nc; o++) { if (!conta[o]) continue; const k = S.corpi[o];
    k.c[0] += T[3 * o] / conta[o]; k.c[1] += T[3 * o + 1] / conta[o]; k.c[2] += T[3 * o + 2] / conta[o];
    if (k.n > 1) { const s = 1 / (conta[o] * k.r2); k.q = perVettore(k.q, W[3 * o] * s, W[3 * o + 1] * s, W[3 * o + 2] * s); }
    dentro(S, k); }
  return sotto;
}
// il centro resta nella sua regione (le pareti)
function dentro(S, k, rimbalza = false) {
  for (let e = 0; e < 3; e++) { const lo = k.regione[0][e] + k.rag, hi = Math.max(lo, k.regione[1][e] - k.rag);
    if (k.c[e] < lo) { k.c[e] = lo; if (rimbalza && k.v[e] < 0) k.v[e] = -k.v[e]; } else if (k.c[e] > hi) { k.c[e] = hi; if (rimbalza && k.v[e] > 0) k.v[e] = -k.v[e]; } }
}
export function impacchetta(S, { passi = 400 } = {}) {
  let sotto = 0, p = 0;
  for (p = 0; p < passi; p++) { sotto = separa(S, coordinate(S)); if (!sotto) break; }
  return { passi: p, coppieRimaste: sotto };
}

// ---------- il moto termico
const normale = (s, k) => { const a = Math.max(1e-12, s(2 * k)), b = s(2 * k + 1); return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * b); };
export function avviaMoto(S, { indirizzo, T }) {
  const s = serie(indirizzo, 'moto/velocità iniziali'); let j = 0;
  for (const k of S.corpi) { const sv = Math.sqrt((KB * T) / (k.m * UMA)) * 1e-5; // m/s → Å/fs
    k.v = [0, 1, 2].map(() => sv * normale(s, j++)); const sw = k.n > 1 ? Math.sqrt((KB * T) / (k.m * UMA * k.r2 * 1e-20)) * 1e-15 : 0; k.w = [0, 1, 2].map(() => sw * normale(s, j++)); }
  const F = S.fissi; if (F && S.nFissi) { F.u = new Float64Array(3 * S.nFissi); F.su = new Float64Array(S.nFissi);
    for (let a = 0; a < S.nFissi; a++) { const om = (KB * 0.8 * (F.thetaD || 500)) / HBAR; F.su[a] = Math.sqrt((KB * T) / (F.m[a] * UMA * om * om)) * 1e10; for (let e = 0; e < 3; e++) F.u[3 * a + e] = F.su[a] * normale(s, j++); } }
  S.moto = { T, passo: 0, indirizzo };
}
// dt in femtosecondi; gamma in 1/fs (0: niente attrito, il gas)
export function agita(S, dt = 2) {
  const M = S.moto, s = serie(M.indirizzo, `moto/passo ${M.passo++}`); let j = 0;
  for (const k of S.corpi) { const g = k.gamma || 0, e1 = Math.exp(-g * dt), e2 = Math.sqrt(1 - e1 * e1), sv = Math.sqrt((KB * M.T) / (k.m * UMA)) * 1e-5;
    for (let e = 0; e < 3; e++) { k.v[e] = k.v[e] * e1 + (g ? e2 * sv * normale(s, j++) : 0); k.c[e] += k.v[e] * dt; }
    if (k.n > 1) { if (g) { const sw = Math.sqrt((KB * M.T) / (k.m * UMA * k.r2 * 1e-20)) * 1e-15; for (let e = 0; e < 3; e++) k.w[e] = k.w[e] * e1 + e2 * sw * normale(s, j++); } k.q = perVettore(k.q, k.w[0] * dt, k.w[1] * dt, k.w[2] * dt); }
    dentro(S, k, true); }
  const F = S.fissi; if (F?.u) { const e1 = Math.exp(-dt / 100), e2 = Math.sqrt(1 - e1 * e1); for (let a = 0; a < S.nFissi; a++) for (let e = 0; e < 3; e++) F.u[3 * a + e] = F.u[3 * a + e] * e1 + e2 * F.su[a] * normale(s, j++); }
  for (let r = 0; r < 3; r++) if (!separa(S, coordinate(S), { velocita: r === 0 })) break;
  return coordinate(S);
}
