// Parete in 3D a voxel: roccia divisa in blocchi dalle fratture, scalzamento al piede, crolli di blocchi interi.
// Motivo (dossier 24): il campo di quote 2,5D non può avere strapiombi, grotte, archi né massi; le foto di riferimento
// (scoglio con arco, isolotto) li mostrano tutti. Qui ogni voxel è aria, roccia dura, roccia tenera, detrito o masso.
//
// Leggi:
// - fratture: strati orizzontali (spessore lognormale) e due famiglie verticali a ±disp gradi, discontinue
//   (persistenza: ogni piano esiste solo in un disco di raggio lognormale) [a memoria per spaziature e persistenza, DEBOLE].
//   Un blocco = regione connessa di voxel con lo stesso lato rispetto a tutti i piani che la attraversano.
// - alterazione: un blocco esposto accumula danno ∝ facce all'aria / durezza dello strato (× faglia); oltre Θ·V^(2/3)
//   si sfalda in detrito sul posto [a memoria, DEBOLE]. La roccia tenera perde voxel all'aria con probabilità ∝ facce.
// - stabilità: le fratture non reggono trazione. Un blocco sta se almeno fAppoggio del suo fondo poggia su qualcosa di
//   stabile e il baricentro cade nel rettangolo degli appoggi. Altrimenti cade in verticale: grande → masso, piccolo o
//   caduto da più di hFrantuma → detrito. Il detrito è granulare (pendio di 45° a voxel, dichiarato: il vero è 32–38°).
// Volume: i crolli lo conservano; l'alterazione della roccia tenera e il lavaggio del detrito lo tolgono (dichiarato).

export const ARIA = 0, DURA = 1, TENERA = 2, DETRITO = 3, MASSO = 4;

function rng(seme) { let s = seme >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const gauss = (r) => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r());

export function creaParete({ nx, ny, nz, dx = 1, materiale, seme = 7, strati = 2, famiglie = [[6, 20], [9, 110]], disp = 15,
  persistenza = 20, faglie = 40, durezzaSigma = 0.5 }) {
  const N = nx * ny * nz, mat = new Uint8Array(N), r = rng(seme);
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) mat[(z * ny + y) * nx + x] = materiale(x * dx, y * dx, z * dx);
  // strati: quote dei giunti di strato e durezza per strato
  const lettoDi = new Int32Array(nz), durStrato = [];
  { let zc = 0, l = 0; durStrato.push(Math.exp(durezzaSigma * gauss(r)));
    let prossimo = strati * Math.exp(0.4 * gauss(r));
    for (let z = 0; z < nz; z++) { if (z * dx >= zc + prossimo) { zc += prossimo; l++; durStrato.push(Math.exp(durezzaSigma * gauss(r))); prossimo = strati * Math.exp(0.4 * gauss(r)); } lettoDi[z] = l; } }
  // piani verticali discontinui
  const piani = [], L = Math.hypot(nx, ny) * dx, cx = nx * dx / 2, cy = ny * dx / 2;
  for (const [passo, az] of famiglie) {
    let d = -L / 2;
    while (d < L / 2) {
      d += passo * Math.exp(0.4 * gauss(r));
      const a = (az + disp * (2 * r() - 1)) * Math.PI / 180, n = [Math.cos(a), Math.sin(a)];
      const t = (2 * r() - 1) * L / 2, c = [cx + n[0] * d - n[1] * t, cy + n[1] * d + n[0] * t, nz * dx * r()];
      piani.push({ n, c, o: n[0] * c[0] + n[1] * c[1], R: persistenza * Math.exp(0.6 * gauss(r)), faglia: false });
    }
  }
  // faglie: piani verticali persistenti, con fascia di danno
  for (let d = -L / 2 + faglie * r(); d < L / 2; d += faglie * Math.exp(0.3 * gauss(r))) {
    const a = (famiglie[0][1] + disp * (2 * r() - 1)) * Math.PI / 180, n = [Math.cos(a), Math.sin(a)];
    piani.push({ n, c: [cx + n[0] * d, cy + n[1] * d, 0], o: n[0] * (cx + n[0] * d) + n[1] * (cy + n[1] * d), R: Infinity, faglia: true });
  }
  // impronta per voxel (hash dei lati) e vicinanza a faglia
  const imp = new Int32Array(N), faglia = new Uint8Array(N);
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    const v = (z * ny + y) * nx + x; if (mat[v] !== DURA) continue;
    const px = (x + 0.5) * dx, py = (y + 0.5) * dx, pz = (z + 0.5) * dx; let h = 2166136261 ^ lettoDi[z];
    for (let p = 0; p < piani.length; p++) { const P = piani[p], s = P.n[0] * px + P.n[1] * py - P.o;
      if (P.faglia && Math.abs(s) < 1.5 * dx) faglia[v] = 1;
      if (P.R !== Infinity) { const ex = px - P.c[0] - s * P.n[0], ey = py - P.c[1] - s * P.n[1], ez = pz - P.c[2]; if (ex * ex + ey * ey + ez * ez > P.R * P.R) continue; }
      h = Math.imul(h ^ (s > 0 ? p * 2 + 1 : p * 2 + 2), 16777619); }
    imp[v] = h; }
  // etichette: componenti connesse a impronta uguale
  const blk = new Int32Array(N).fill(-1), blocchi = []; const pila = new Int32Array(N);
  for (let v0 = 0; v0 < N; v0++) { if (mat[v0] !== DURA || blk[v0] >= 0) continue;
    const id = blocchi.length, lista = []; let sp = 0; pila[sp++] = v0; blk[v0] = id;
    while (sp) { const v = pila[--sp]; lista.push(v); const x = v % nx, y = ((v / nx) | 0) % ny, z = (v / (nx * ny)) | 0;
      const vic = [x > 0 ? v - 1 : -1, x < nx - 1 ? v + 1 : -1, y > 0 ? v - nx : -1, y < ny - 1 ? v + nx : -1, z > 0 ? v - nx * ny : -1, z < nz - 1 ? v + nx * ny : -1];
      for (const q of vic) if (q >= 0 && mat[q] === DURA && blk[q] < 0 && imp[q] === imp[v0]) { blk[q] = id; pila[sp++] = q; } }
    const z0 = (lista[0] / (nx * ny)) | 0;
    blocchi.push({ vox: Int32Array.from(lista), danno: 0, D: durStrato[lettoDi[z0]], vivo: true }); }
  return { nx, ny, nz, dx, mat, blk, blocchi, faglia, piani, t: 0, persoTenera: 0, persoDetrito: 0 };
}

const zDi = (P, v) => (v / (P.nx * P.ny)) | 0;

// stabilità dei blocchi duri e dei massi; restituisce gli id instabili
export function instabili(P, { fAppoggio = 0.2 } = {}) {
  const { nx, ny, mat, blk, blocchi } = P, S = nx * ny, stab = new Uint8Array(blocchi.length);
  const ordine = []; for (let b = 0; b < blocchi.length; b++) if (blocchi[b].vivo) ordine.push(b);
  const zmin = new Int32Array(blocchi.length); for (const b of ordine) { let m = 1e9; for (const v of blocchi[b].vox) { const z = (v / S) | 0; if (z < m) m = z; } zmin[b] = m; }
  ordine.sort((a, b) => zmin[a] - zmin[b]);
  const regge = (q) => { const m = mat[q]; if (m === ARIA) return false; if (m === DURA || m === MASSO) return stab[blk[q]] === 1; return true; };
  for (let giro = 0, cambiato = true; cambiato && giro < 200; giro++) { cambiato = false;
    for (const b of ordine) { if (stab[b]) continue; const B = blocchi[b]; let fondo = 0, su = 0, gx = 0, gy = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const v of B.vox) { const x = v % nx, y = ((v / nx) | 0) % ny; gx += x; gy += y; const z = (v / S) | 0;
        if (z === 0) { fondo++; su++; } else { const q = v - S; if (blk[q] === b && (mat[q] === DURA || mat[q] === MASSO)) continue; fondo++; if (!regge(q)) continue; su++; }
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      gx /= B.vox.length; gy /= B.vox.length;
      if (su >= fAppoggio * fondo && su > 0 && gx >= x0 - 0.5 && gx <= x1 + 0.5 && gy >= y0 - 0.5 && gy <= y1 + 0.5) { stab[b] = 1; cambiato = true; } } }
  return ordine.filter((b) => !stab[b]);
}

// caduta verticale di un blocco; ritorna il salto in voxel
function cadi(P, b, { vMasso = 30, hFrantuma = 40 }) {
  const { nx, ny, mat, blk, blocchi } = P, S = nx * ny, B = blocchi[b]; let salto = 1e9;
  for (const v of B.vox) { const z = (v / S) | 0; let s = 0, q = v - S, zz = z - 1;
    while (zz >= 0 && (mat[q] === ARIA || blk[q] === b)) { if (blk[q] === b) { s = 1e9; break; } s++; q -= S; zz--; }
    if (s < salto) salto = s; }
  if (salto === 1e9) salto = 0;
  for (const v of B.vox) { mat[v] = ARIA; blk[v] = -1; }
  const nuovo = B.vox.map((v) => v - salto * S);
  const frantuma = B.vox.length < vMasso || salto * P.dx > hFrantuma || salto === 0;
  for (const v of nuovo) { mat[v] = frantuma ? DETRITO : MASSO; blk[v] = frantuma ? -1 : b; }
  B.vox = Int32Array.from(nuovo); if (frantuma) B.vivo = false; B.caduto = true;
  return salto;
}

// detrito granulare (e roccia tenera senza appoggio) a riposo a 45°
export function assestaDetrito(P, passi = 60) {
  const { nx, ny, nz, mat } = P, S = nx * ny; let mosse = 0;
  for (let p = 0; p < passi; p++) { let m = 0; const dirs = p & 1 ? [1, -1, nx, -nx] : [-nx, nx, -1, 1];
    for (let z = 1; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const v = z * S + y * nx + x;
      if (mat[v] === TENERA && mat[v - S] === ARIA) mat[v] = DETRITO;
      if (mat[v] !== DETRITO) continue;
      if (mat[v - S] === ARIA) { let q = v - S; while (q - S >= 0 && mat[q - S] === ARIA) q -= S; mat[q] = DETRITO; mat[v] = ARIA; m++; continue; }
      for (const d of dirs) { const xx = x + (d === 1 ? 1 : d === -1 ? -1 : 0), yy = y + (d === nx ? 1 : d === -nx ? -1 : 0);
        if (xx < 0 || yy < 0 || xx >= nx || yy >= ny) continue; const q = v + d;
        if (mat[q] === ARIA && mat[q - S] === ARIA) { mat[q - S] = DETRITO; mat[v] = ARIA; m++; break; } } }
    mosse += m; if (!m) break; }
  return mosse;
}

// crolli a cascata finché tutto sta
export function crolla(P, opz = {}) {
  let caduti = 0, vol = 0;
  for (let giro = 0; giro < 30; giro++) { const ins = instabili(P, opz); if (!ins.length) break;
    for (const b of ins) { if (!P.blocchi[b].vivo) continue; vol += P.blocchi[b].vox.length; cadi(P, b, opz); caduti++; }
    assestaDetrito(P); }
  return { caduti, vol };
}

// un passo d'alterazione
export function altera(P, { dt = 1, rDura = 0.02, theta = 1, fFaglia = 4, rTenera = 0.01, rDetrito = 0.0005, seme = 1 } = {}) {
  const { nx, ny, nz, mat, blk, blocchi, faglia } = P, S = nx * ny, r = rng(seme + P.t * 7919);
  const aria = (v, x, y, z) => { let n = 0; if (x > 0 && mat[v - 1] === ARIA) n++; if (x < nx - 1 && mat[v + 1] === ARIA) n++; if (y > 0 && mat[v - nx] === ARIA) n++; if (y < ny - 1 && mat[v + nx] === ARIA) n++; if (z < nz - 1 && mat[v + S] === ARIA) n++; if (z > 0 && mat[v - S] === ARIA) n++; return n; };
  for (const B of blocchi) { if (!B.vivo) continue; let e = 0;
    for (const v of B.vox) { const x = v % nx, y = ((v / nx) | 0) % ny, z = (v / S) | 0, a = aria(v, x, y, z); if (a) e += a * (faglia[v] ? fFaglia : 1); }
    if (!e) continue; B.danno += dt * rDura * e / B.D;
    if (B.danno >= theta * Math.pow(B.vox.length, 2 / 3)) { for (const v of B.vox) { mat[v] = DETRITO; blk[v] = -1; } B.vivo = false; } }
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const v = z * S + y * nx + x;
    if (mat[v] === TENERA) { const a = aria(v, x, y, z); if (a && r() < 1 - Math.pow(1 - rTenera * dt, a)) { mat[v] = ARIA; P.persoTenera++; } }
    else if (mat[v] === DETRITO && z < nz - 1 && mat[v + S] === ARIA && r() < rDetrito * dt) { mat[v] = ARIA; P.persoDetrito++; } }
  P.t += dt;
}

export function volumi(P) { const c = [0, 0, 0, 0, 0]; for (let i = 0; i < P.mat.length; i++) c[P.mat[i]]++; return c; }
