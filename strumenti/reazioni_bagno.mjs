// reazioni_bagno.mjs — misure R1 e R2 del dossier 6 §0 (unità nm, ns). Uso: node strumenti/nodo.cjs
// strumenti/reazioni_bagno.mjs R1|R2 [semi=10] [caso] [primo seme=1]. Una riga JSON per seme e caso, poi il riassunto con le soglie.
import { kDoi, kScatola, simulaDoi } from '../src/dinamica/reazioni_bagno.js';
const prova = process.argv[2] ?? 'R1', semi = Number(process.argv[3] ?? 10), soloCaso = process.argv[4] ?? null, primoSeme = Number(process.argv[5] ?? 1);
const rho = 0.5, DA = 0.5, DB = 0.5, D = DA + DB, s = rho / 32, dt = (s * s) / (2 * D), Vr = (4 / 3) * Math.PI * rho ** 3, kS = 4 * Math.PI * D * rho, BETA = 0.5826;
const media = (v) => v.reduce((a, b) => a + b, 0) / v.length, se = (v) => { const m = media(v); return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / (v.length - 1) / v.length); };
const casi = { 'reazione': kS / (10 * Vr), 'intermedio': D / rho ** 2, 'Smoluchowski': Infinity };
if (prova === 'R1') {
  const L = 40, V = L ** 3, N = 100;
  for (const [nome, lambda] of Object.entries(casi).filter(([n]) => !soloCaso || soloCaso.split(',').includes(n))) {
    const kL = kScatola(kDoi(lambda, rho, D), D, L), pPiu = isFinite(lambda) ? -Math.expm1(-lambda * dt) : 1;
    const T = 400 / ((kL * N * N) / V), passi = Math.ceil(T / dt), ks = [];
    for (let z = 1; z <= semi; z++) { const r = simulaDoi({ nA: N, nB: N, L, DA, DB, rho, pPiu, dt, passi, seme: z, reinserisci: true, ogni: 1e9 }); ks.push((r.eventi * V) / (passi * dt * N * N)); }
    const m = media(ks), e = se(ks), soglia = 2 * e + BETA * (s / rho) * kL;
    console.log(JSON.stringify({ prova, caso: nome, lambda, kTeoria: kL, kMisurato: m, errore: e, soglia, passa: Math.abs(m - kL) <= soglia, ks }));
  }
} else {
  const L = 10, V = L ** 3, N0 = 20;
  // K tale che ⟨n_C⟩ ≈ 10: dalla legge di massa (n/((N0−n)²)) = K/V → K = 10 V / 100
  const K = (10 * V) / ((N0 - 10) ** 2);
  const w = []; for (let n = 0; n <= N0; n++) { let lf = n * Math.log(K / V); for (let i = 2; i <= N0 - n; i++) lf -= 2 * Math.log(i); for (let i = 2; i <= n; i++) lf -= Math.log(i); w.push(lf); }
  const mx = Math.max(...w), p = w.map((x) => Math.exp(x - mx)), Z = p.reduce((a, b) => a + b), esatta = p.reduce((a, q, n) => a + n * q, 0) / Z;
  for (const nome of soloCaso ? [soloCaso] : ['intermedio', 'Smoluchowski']) {
    const lambda = casi[nome], pPiu = isFinite(lambda) ? -Math.expm1(-lambda * dt) : 1, pMeno = (Vr * pPiu) / K;
    // Tempo di rilassamento dalle velocità MACROSCOPICHE vicino all'equilibrio (correzione dichiarata nel dossier 6 §a.1):
    // r = k₁([A] + [B]) + k₋, con k₋ = k₁/K e [A] = [B] = (N0 − ⟨n_C⟩)/V. La prima versione usava p₋/Δt, che ignora la
    // ricombinazione geminata (una coppia appena sciolta si riunisce quasi sempre) e a λ = ∞ era 200 volte troppo corta.
    const k1 = kDoi(lambda, rho, D), tRel = 1 / ((k1 * 2 * (N0 - esatta)) / V + k1 / K), rilassa = Math.ceil((5 * tRel) / dt), misura = Math.ceil((40 * tRel) / dt), ns = [];
    for (let z = primoSeme; z < primoSeme + semi; z++) { const r = simulaDoi({ nA: N0, nB: N0, nC: 0, L, DA, DB, DC: 0.5, rho, pPiu, pMeno, dt, passi: rilassa + misura, seme: z, ogni: 50 });
      ns.push(media(r.serie.slice(Math.ceil(rilassa / 50)))); }
    const m = media(ns), e = se(ns);
    console.log(JSON.stringify({ prova, caso: nome, K, pMeno, esatta, misurata: m, errore: e, soglia: 2 * e, passa: Math.abs(m - esatta) <= 2 * e, ns }));
  }
}
