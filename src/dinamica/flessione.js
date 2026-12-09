// FLESSIONE DELLA LITOSFERA: una piastra elastica sottile che galleggia sul mantello (Turcotte e Schubert, Geodynamics,
// cap. 3; fonti nel dossier 15). Un carico q(x, y) (Pa, positivo verso il basso) piega la piastra di w (m, positivo verso il
// basso) secondo
//     D·∇⁴w + Δρ·g·w = q,      D = E·h³ / (12·(1 − ν²)),
// con Δρ = ρ_mantello − ρ_riempimento (ciò che riempie la conca: acqua, sedimento o aria). Su una griglia periodica
// l'equazione si risolve esatta nello spazio di Fourier: ŵ(k) = q̂(k) / (D·|k|⁴ + Δρ·g). Con D = 0 è l'isostasia locale di
// Airy (w = q/(Δρ·g)); con D grande il carico si spalma su una lunghezza α = (4D/(Δρ·g))^(1/4).
// La griglia è periodica: chi la usa su un pezzo di pianeta la vuole larga almeno ~10·α (l'immagine pesa e^(−L/2α)).

// FFT radice 2, in sito, su re/im (Float64Array) di lunghezza n potenza di 2, con passo e partenza (per righe e colonne).
export function fft(re, im, n, inizio, passo, inversa) {
  for (let i = 1, j = 0; i < n; i++) {
    let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b;
    if (i < j) { const a = inizio + i * passo, c = inizio + j * passo; let t = re[a]; re[a] = re[c]; re[c] = t; t = im[a]; im[a] = im[c]; im[c] = t; }
  }
  for (let l = 2; l <= n; l <<= 1) {
    const ang = ((inversa ? 2 : -2) * Math.PI) / l, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += l) {
      let cr = 1, ci = 0;
      for (let k = 0; k < l / 2; k++) {
        const a = inizio + (i + k) * passo, b = inizio + (i + k + l / 2) * passo;
        const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
      }
    }
  }
}

const potenza2 = (n) => n > 0 && (n & (n - 1)) === 0;

// rigidità flessurale (N·m) da modulo di Young E (Pa), spessore elastico h (m), Poisson ν
export const rigidita = (E, h, nu) => (E * h * h * h) / (12 * (1 - nu * nu));
// parametro flessurale α (m)
export const parametroFlessurale = (D, drho, g) => Math.pow((4 * D) / (drho * g), 0.25);

// q: carico (Pa) su nx·ny celle (riga per riga), dx (m) il lato della cella; nx, ny potenze di 2.
// Ritorna w (m, verso il basso), Float64Array.
export function flessione(q, nx, ny, dx, { D, drho, g }) {
  if (!potenza2(nx) || !potenza2(ny)) throw new Error('flessione: nx e ny devono essere potenze di 2');
  const re = Float64Array.from(q), im = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) fft(re, im, nx, j * nx, 1, false);
  for (let i = 0; i < nx; i++) fft(re, im, ny, i, nx, false);
  const dkx = (2 * Math.PI) / (nx * dx), dky = (2 * Math.PI) / (ny * dx), rg = drho * g;
  for (let j = 0; j < ny; j++) {
    const ky = (j <= ny / 2 ? j : j - ny) * dky;
    for (let i = 0; i < nx; i++) {
      const kx = (i <= nx / 2 ? i : i - nx) * dkx, k2 = kx * kx + ky * ky, f = 1 / (D * k2 * k2 + rg), c = j * nx + i;
      re[c] *= f; im[c] *= f;
    }
  }
  for (let i = 0; i < nx; i++) fft(re, im, ny, i, nx, true);
  for (let j = 0; j < ny; j++) fft(re, im, nx, j * nx, 1, true);
  const s = 1 / (nx * ny);
  for (let c = 0; c < re.length; c++) re[c] *= s;
  return re;
}

// soluzione chiusa per un carico lineare V0 (N/m) lungo una retta, a distanza x (Turcotte e Schubert, piastra infinita)
export function rettaAnalitica(x, V0, D, drho, g) {
  const a = parametroFlessurale(D, drho, g), u = Math.abs(x) / a;
  return ((V0 * a * a * a) / (8 * D)) * Math.exp(-u) * (Math.cos(u) + Math.sin(u));
}

// COSTANTI LETTE (dossier 15 §2): E = 70 GPa e ν = 0,25 per la crosta (Turcotte e Schubert §3.2; Jones, note GEOL5690);
// lo spessore elastico della litosfera oceanica è la profondità dell'isoterma di 450 ± 150 °C (Watts 1978, sommario).
export const PIASTRA = { E: 70e9, nu: 0.25, isotermaTe: 450 + 273.15, isotermaTeSigma: 150 };

// Spessore elastico della litosfera oceanica d'età t (anni): profondità dell'isoterma PIASTRA.isotermaTe nel semispazio
// di Turcotte e Schubert (conduzione.js OCEANO), con la superficie del fondale a 0 °C (assunto, dichiarato nel dossier).
import { profonditaIsoterma, OCEANO } from './conduzione.js';
export function spessoreElastico(etaAnni, T0 = 273.15) {
  return profonditaIsoterma(PIASTRA.isotermaTe, etaAnni * 3.15576e7, { Ts: T0, Tm: T0 + OCEANO.dT, kap: OCEANO.kap });
}
