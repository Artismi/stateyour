// SCENOGRAFIA DELLA ROCCIA (dossier 24): componenti procedurali che rompono il bordo delle pareti come lo rompe la dolomia.
// Il massiccio lo decide la simulazione (forma grande) e l'amplificazione LiDAR (dettaglio); qui si aggiungono i pezzi che
// rendono riconoscibile una parete dolomitica: canaloni, torri staccate da una forcella, guglie sottili. Ogni componente è
// un "timbro" locale orientato sulle famiglie di giunti (giunti, giunti + 90°): i tagli seguono fratture verticali, quindi
// sono dritti e verticali, a gradini, non curve morbide. Si piazzano solo sul ciglio di una parete (salto ≥ altezzaMin
// davanti, quasi piano dietro), a distanza minima l'uno dall'altro; il tipo si sceglie con pesi. Ogni timbro scava soltanto
// (min con la quota attuale): la roccia tolta finisce poi nelle falde (faldeDetrito). Proporzioni [a memoria, DEBOLI]:
// canaloni larghi 15–40 m e lunghi 0,3–0,8 dell'altezza; torri 25–70 m di lato con forcella profonda 0,3–0,7 dell'altezza;
// guglie 10–25 m con forcella 0,6–0,9.

const hash = (a, b, c) => { let v = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791)) >>> 0; v ^= v >>> 13; v = Math.imul(v, 0x5bd1e995) >>> 0; v = (v ^ (v >>> 15)) >>> 0; return v / 4294967296; };
function sfoca(Z, n, sigma) {
  const r = Math.max(1, Math.ceil(3 * sigma)), w = []; let sw = 0; for (let q = -r; q <= r; q++) { const x = Math.exp(-(q * q) / (2 * sigma * sigma)); w.push(x); sw += x; }
  const T = new Float32Array(n * n), O = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let s = 0; for (let q = -r; q <= r; q++) s += w[q + r] * Z[j * n + Math.min(n - 1, Math.max(0, i + q))]; T[j * n + i] = s / sw; }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let s = 0; for (let q = -r; q <= r; q++) s += w[q + r] * T[Math.min(n - 1, Math.max(0, j + q)) * n + i]; O[j * n + i] = s / sw; }
  return O;
}

// --- componenti: ognuno riceve il sito (centro, assi, quote) e ritorna per ogni punto locale (s lungo il ciglio, t verso
// l'interno, m) la quota massima consentita, o Infinity dove non tocca. Il bordo dei tagli è mosso di ±3 m (rug).
export const componenti = {
  canalone(S, r) { const L = Math.min(250, Math.max(50, S.H * (0.3 + 0.5 * r()))), w0 = 15 + 25 * r(), pend = Math.tan((50 + 15 * r()) * Math.PI / 180);
    return { box: [w0 + 10, S.H / pend + 20, L + 10], f(s, t, rug) { if (t > L || t < -S.d) return Infinity; const hw = w0 * (1 - 0.6 * Math.max(0, t) / L) + rug;
      if (Math.abs(s) > hw) return Infinity; return S.ze - (L - t) * pend + 0.8 * Math.abs(s); } }; },          // fondo a 50–65°, sponde a V larga
  // nicchia: il fronte arretra per 80–220 m di larghezza e 40–120 m di profondità fra due pilastri (crollo di un pacco di
  // strati lungo giunti, gelo); fondo a 65–75°: il fronte della parete diventa una sequenza di pilastri e anfiteatri
  nicchia(S, r) { const w0 = 40 + 70 * r(), L = 40 + 80 * r(), pend = Math.tan((65 + 10 * r()) * Math.PI / 180);
    return { box: [w0 + 10, S.d, L + 10], f(s, t, rug) { if (t > L || t < -S.d) return Infinity; const hw = w0 * Math.sqrt(Math.max(0, 1 - Math.max(0, t) / L)) + 2 * rug;
      if (Math.abs(s) > hw) return Infinity; return S.ze - (L - t) * pend; } }; },
  torre(S, r) { const a = 25 + 45 * r(), b = 25 + 45 * r(), g = 8 + 14 * r(), fondo = S.ze - S.H * (0.3 + 0.4 * r()); return forcella(S, a, b, g, fondo); },
  guglia(S, r) { const a = 10 + 15 * r(), g = 6 + 10 * r(), fondo = S.ze - S.H * (0.6 + 0.3 * r()); return forcella(S, a, a * (0.8 + 0.5 * r()), g, fondo); },
};
// pezzo di a × b metri (a lungo il ciglio, b verso l'interno, col lato esterno sul ciglio) staccato da una fessura larga g:
// dietro (t ∈ [b, b+g]) e ai lati (|s| ∈ [a/2, a/2+g]) la roccia scende fino a fondo; il pezzo resta in piedi
function forcella(S, a, b, g, fondo) {
  return { box: [a / 2 + g + 5, S.H, b + g + 5], f(s, t, rug) { const as = Math.abs(s);
    const dietro = t > b + rug && t < b + g + rug && as < a / 2 + g, lato = as > a / 2 + rug && as < a / 2 + g + rug && t < b + g;
    return dietro || lato ? fondo : Infinity; } };
}

// PROCESSI (dossier 24): il tipo di componente in un sito si sceglie con pesi proporzionali all'intensità locale dei processi.
//  · meteorologici: T media annua = Tmare − 6,5 °C/km·z [letto: gradiente standard]; precipitazione 1000 + 0,5·z mm/a [a memoria, DEBOLE]
//  · fisici: gelo-disgelo massimo per T fra −3 e −8 °C (finestra di fessurazione da gelo, Hales & Roering 2007 [a memoria]):
//    gelo = exp(−((T + 5,5)/4)²), più forte a nord (umido, neve che fonde a lungo) ×1,3; termoclastismo a sud (sole) ×(0,5+0,5·sud)
//  · chimici: dissoluzione del carbonato lungo i giunti ∝ acqua che arriva al ciglio = precipitazione × altopiano a monte (m)
//  · meccanici: crollo e trasporto ∝ altezza della parete (H/400)
//  · geologici: pareti alte = banco massiccio → torri e guglie; basse → canaloni e niente
//  · biologici e ambientali (licheni, strisce nere, radici, esposizione): nello shader, non nella forma
// canalone ∝ chimica + ½ meccanica; torre ∝ gelo·(termico + geologico); guglia ∝ gelo²·geologico; niente costante.
export function pesiProcessi(S, pesi, Tmare) {
  const T = Tmare - 0.0065 * S.ze, sud = Math.max(0, -S.vy), nord = Math.max(0, S.vy);
  const gelo = Math.exp(-(((T + 5.5) / 4) ** 2)) * (1 + 0.3 * nord), termico = 0.5 + 0.5 * sud;
  const prec = (1000 + 0.5 * S.ze) / 1500, chimica = prec * Math.min(1.5, S.monte / 300), mecc = Math.min(1.5, S.H / 400), geol = Math.min(1.5, S.H / 300);
  return { canalone: pesi.canalone * (chimica + 0.5 * mecc), nicchia: pesi.nicchia * (gelo + mecc), torre: pesi.torre * 2 * gelo * (termico + 0.5 * geol), guglia: pesi.guglia * 3 * gelo * gelo * geol, niente: pesi.niente };
}
// siti sul ciglio: salto ≥ altezzaMin entro 'avanti' m a valle, dislivello ≤ 0,3·avanti nei 'dietro' m a monte
export function scenografia({ Z, n, dx, giunti = 0.35, pesi = { canalone: 0.4, nicchia: 0.35, torre: 0.25, guglia: 0.1, niente: 0.15 }, distMin = 70, altezzaMin = 100, avanti = 80, dietro = 150, seme = 5, bordo = 700, Tmare = 12 }) {
  const L = sfoca(Z, n, 75 / dx), out = Float32Array.from(Z);
  const bil = (A, x, y) => { const fx0 = Math.min(n - 1.001, Math.max(0, x / dx)), fy0 = Math.min(n - 1.001, Math.max(0, y / dx)), i0 = Math.floor(fx0), j0 = Math.floor(fy0), fx = fx0 - i0, fy = fy0 - j0, k = j0 * n + i0;
    return (A[k] * (1 - fx) + A[k + 1] * fx) * (1 - fy) + (A[k + n] * (1 - fx) + A[k + n + 1] * fx) * fy; };
  const b0 = Math.round(bordo / dx), cand = [];
  for (let j = b0; j < n - b0; j += 2) for (let i = b0; i < n - b0; i += 2) { const k = j * n + i;
    const gx = L[k + 1] - L[k - 1], gy = L[k + n] - L[k - n], gl = Math.hypot(gx, gy); if (gl < 1e-6) continue;
    const vx = -gx / gl, vy = -gy / gl, x = i * dx, y = j * dx;                                                   // verso valle
    const salto = Z[k] - bil(Z, x + avanti * vx, y + avanti * vy); if (salto < 0.8 * avanti * 1.73) continue;  // > ~60° davanti
    if (bil(Z, x - dietro * vx, y - dietro * vy) - Z[k] > 0.3 * dietro) continue;                                 // dietro quasi piano
    cand.push([k, hash(i, j, seme), vx, vy]); }
  cand.sort((p, q) => p[1] - q[1]);
  const cella = distMin, griglia = new Map(), siti = [], conta = {};
  for (const [k, , vx, vy] of cand) { const x = (k % n) * dx, y = Math.floor(k / n) * dx, gi = Math.floor(x / cella), gj = Math.floor(y / cella); let vicino = false;
    for (let b = -1; b <= 1 && !vicino; b++) for (let a = -1; a <= 1 && !vicino; a++) for (const [px, py] of griglia.get(`${gi + a},${gj + b}`) || []) if (Math.hypot(px - x, py - y) < distMin) { vicino = true; break; }
    if (vicino) continue; const key = `${gi},${gj}`; if (!griglia.has(key)) griglia.set(key, []); griglia.get(key).push([x, y]);
    // piede: scendendo a valle a passi di 10 m finché la pendenza non cala sotto 35° (max 600 m)
    let zf = Z[k], d = 10; for (; d <= 600; d += 10) { const z1 = bil(Z, x + d * vx, y + d * vy); if (zf - z1 < 10 * 0.7) break; zf = z1; }
    const H = Z[k] - zf; if (H < altezzaMin) continue;
    // assi: la famiglia di giunti più vicina alla direzione verso monte diventa l'asse "dentro" (e_in), l'altra il ciglio (e_t)
    let best = null; for (let f = 0; f < 4; f++) { const a = giunti + f * Math.PI / 2, ex = Math.cos(a), ey = Math.sin(a), c = -(ex * vx + ey * vy); if (!best || c > best[0]) best = [c, ex, ey]; }
    let monte = 0; for (let e = 20; e <= 600; e += 20) { if (Math.abs(bil(Z, x - e * vx, y - e * vy) - Z[k]) > 0.25 * e + 10) break; monte = e; }
    siti.push({ x, y, ze: Z[k], H, ix: best[1], iy: best[2], d, vx, vy, monte }); }
  siti.forEach((S, q) => { let c = 0; const r = () => hash(q, c++, seme + 11), u = r(); let acc = 0, tipo = 'niente';
    const w = pesiProcessi(S, pesi, Tmare), tot = Object.values(w).reduce((a, b) => a + b, 0);
    for (const [nome, p] of Object.entries(w)) { acc += p / tot; if (u < acc) { tipo = nome; break; } }
    conta[tipo] = (conta[tipo] || 0) + 1; if (tipo === 'niente') return;
    const C = componenti[tipo](S, r), [bs, bo, bi] = C.box, tx = -S.iy, ty = S.ix, R = Math.hypot(bs, Math.max(bo, bi)) / dx;
    const i0 = Math.round(S.x / dx), j0 = Math.round(S.y / dx), rr = Math.ceil(R), ph = 100 * r();
    for (let j = Math.max(1, j0 - rr); j <= Math.min(n - 2, j0 + rr); j++) for (let i = Math.max(1, i0 - rr); i <= Math.min(n - 2, i0 + rr); i++) {
      const px = i * dx - S.x, py = j * dx - S.y, s = px * tx + py * ty, t = px * S.ix + py * S.iy;
      if (Math.abs(s) > bs || t < -bo || t > bi) continue;
      const rug = 3 * Math.sin(0.21 * (s + t) + ph) * Math.cos(0.13 * (s - t) + ph);
      const zmax = C.f(s, t, rug); if (zmax < out[j * n + i]) out[j * n + i] = zmax; } });
  return { Z: out, siti: siti.length, conta };
}
