// LE PARETI E I GHIAIONI fuori dal ghiaccio (dossier 17 §1.6). Le stesse leggi di glaciazione.js §5–6, qui come passo del
// paesaggio: la roccia nuda più ripida dell'angolo di riposo si sgretola e arretra di e lungo la normale (Anderson e
// Anderson 2016: 0,5–2 mm/anno; Wetterauer e Scherler 2023: 0,6–10 mm/anno [letto]); il volume caduto scende lungo la
// massima pendenza finché trova un pendio meno ripido del riposo e lì diventa ghiaione; il ghiaione sta a 32° (Wegner e
// altri 2021 [letto]) e oltre scivola. Senza questo i fianchi restavano tutti fra 50° e 70° (misurato: metà del rilievo),
// mentre i versanti veri hanno la moda a 30–35° con le pareti solo a bande.
// h: quota (roccia + ghiaione); d: spessore del ghiaione (m), stato del chiamante.
const VIC = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
export const PARETI = { e: 1e-3, riposo: Math.tan((32 * Math.PI) / 180), nudo: 0.5 };

// ARRETRAMENTO PARALLELO (dossier 17 §15): nella roccia a blocchi (parallelo[k] = 1) la parete arretra lungo i giunti
// verticali e la cima resta al tetto del banco: la cella NON si abbassa dall'alto (così faceva coni: due versanti che si
// incontrano), ma accumula l'arretramento della faccia A[k] += e·dt per ogni faccia esposta (lati cardinali più bassi
// oltre il riposo); quando A ≥ dx la colonna crolla fino al piede e il volume va al ghiaione. Stessa regola delle coste
// (Sunamura, sopra in paesaggio.js). In media il volume è lo stesso: e·dt·H·dx per faccia. A: stato del chiamante.
export function crolli(h, d, nx, ny, dx, dt, { e = PARETI.e, riposo = PARETI.riposo, nudo = PARETI.nudo, fisso = null, parallelo = null, A = null, eMolt = null, snellezza = 0 } = {}) {
  const N = nx * ny, caduto = new Float64Array(N);
  // SNELLEZZA (dossier 23): una colonna alta H sul piede non sta in piedi se è più snella di λ (≈ 4 [a memoria, DEBOLE]:
  // le torri dolomitiche più snelle). Prova: nel disco di raggio max(dx, H/λ) attorno alla cella, la frazione di celle alte
  // almeno h − H/2 (l'appoggio) deve essere ≥ 0,3 (un bordo di altopiano ≈ 0,5; un ago largo una cella ≈ 0). Altrimenti la
  // colonna crolla al piede. Solo celle di parete (con una faccia oltre il riposo). In più l'appoggio diretto (sotto).
  const instab = (k, i, j, H) => {
    if (!(snellezza > 0) || H <= snellezza * dx) return false;
    const R = H / snellezza, r = Math.ceil(R / dx), soglia = h[k] - H / 2; let tot = 0, su = 0;
    // larghezza minima LMIN = 20 m [a memoria, DEBOLE]: la cella deve stare in almeno un blocco B×B (B = 20 m/dx, ≥ 2)
    // tutto alto almeno h − 3H/4 (apertura morfologica). Più sottile, una lama o un ago, la frantumano i blocchi che cadono
    // (dossier 23). Con 3×3 e h − H/2 cadeva metà delle pareti vere (bordi d'altopiano frastagliati dai giunti): misurato
    // sullo stato d10gl3, 1605/3200 celle di parete contro 701/3200 con 2×2 e 3H/4. Al più λ·B·dx sotto la cima: un pilastro
    // più sottile di B celle non sporge oltre λ volte la sua larghezza (senza tetto, a U 3e-3 crescevano aghi di centinaia di m).
    const B = Math.max(2, Math.round(20 / dx)), sB = h[k] - Math.min(0.75 * H, snellezza * B * dx);
    let blocco = false;
    for (let oy = -(B - 1); oy <= 0 && !blocco; oy++) for (let ox = -(B - 1); ox <= 0 && !blocco; ox++) { let pieno = true;
      for (let b = 0; b < B && pieno; b++) for (let a = 0; a < B; a++) { const ii = i + ox + a, jj = j + oy + b; if (ii < 0 || jj < 0 || ii >= nx || jj >= ny || h[jj * nx + ii] < sB) { pieno = false; break; } }
      if (pieno) blocco = true; }
    if (!blocco) return true;
    for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { if ((a * a + b * b) * dx * dx > R * R) continue; const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue; tot++; if (h[jj * nx + ii] >= soglia) su++; }
    return su < 0.3 * tot;
  };
  let volume = 0;
  for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const k = j * nx + i; if (d[k] > nudo || (fisso && fisso[k]) || h[k] <= 0) continue;
    let sm = 0, best = -1;
    for (const [a, c] of VIC) { const q = (j + c) * nx + i + a, S = (h[k] - h[q]) / (Math.hypot(a, c) * dx); if (S > sm) { sm = S; best = q; } }
    if (sm <= riposo || best < 0) { if (A) A[k] = 0; continue; }
    if (parallelo && parallelo[k] && A) {
      let facce = 0; for (const [a, c] of VIC.slice(0, 4)) { const q = (j + c) * nx + i + a; if ((h[k] - h[q]) / dx > riposo) facce++; }
      A[k] += e * (eMolt ? eMolt[k] : 1) * dt * facce;
      const instabile = instab(k, i, j, h[k] - h[best]);
      if (A[k] >= dx || instabile) { const v = h[k] - h[best] - riposo * Math.hypot((best % nx) - i, Math.floor(best / nx) - j) * dx; if (v > 0) { h[k] -= v; caduto[best] += v; volume += v; } A[k] = 0; }
      continue;
    }
    // arretramento e·dt lungo la normale: volume ≈ e·dt·dx²·√(1+S²) (area inclinata della cella), non più di metà del
    // salto verso il vicino (la parete non scava sotto il suo piede in un passo)
    const v = Math.min(e * (eMolt ? eMolt[k] : 1) * dt * Math.sqrt(1 + sm * sm), 0.5 * (h[k] - h[best]));
    h[k] -= v; caduto[best] += v; volume += v;
  }
  // il materiale caduto scende finché il pendio sotto è meno ripido del riposo, e lì si posa
  for (let k0 = 0; k0 < N; k0++) {
    if (caduto[k0] <= 0) continue;
    let q = k0;
    for (let passi = 0; passi < 400; passi++) {
      const qi = q % nx, qj = (q - qi) / nx; let nb = -1, s2 = 0;
      for (const [a, c] of VIC) { const ii = qi + a, jj = qj + c; if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue; const w = jj * nx + ii, S = (h[q] - h[w]) / (Math.hypot(a, c) * dx); if (S > s2) { s2 = S; nb = w; } }
      if (s2 <= riposo || nb < 0 || h[nb] < 0) break; q = nb;
    }
    if (h[q] < 0) continue; // finito in mare: perso
    h[q] += caduto[k0]; d[q] += caduto[k0];
  }
  rilassa(h, d, nx, ny, dx, riposo, fisso);
  return volume;
}

// il ghiaione oltre l'angolo di riposo scivola (solo il ghiaione: la roccia sotto non si muove), fino a convergenza.
// Lista di celle attive (dossier 23): si riguarda solo chi ha ghiaione e chi ha appena ricevuto o ceduto; stesso punto fisso
// della versione a passate intere (soglia 1e-3 m per cella), molto più rapida quando il ghiaione è raro.
export function rilassa(h, d, nx, ny, dx, riposo = PARETI.riposo, fisso = null) {
  const N = nx * ny, inCoda = new Uint8Array(N); let coda = [];
  for (let k = 0; k < N; k++) if (d[k] > 0) { const i = k % nx, j = (k - i) / nx; if (i > 0 && j > 0 && i < nx - 1 && j < ny - 1) { coda.push(k); inCoda[k] = 1; } }
  const metti = (k) => { if (inCoda[k]) return; const i = k % nx, j = (k - i) / nx; if (i < 1 || j < 1 || i > nx - 2 || j > ny - 2) return; inCoda[k] = 1; coda.push(k); };
  for (let giro = 0; coda.length && giro < 2000; giro++) {
    const ora = coda; coda = []; for (const k of ora) inCoda[k] = 0;
    for (const k of ora) {
      if (d[k] <= 0) continue; const i = k % nx, j = (k - i) / nx; let mosso = false;
      for (const [a, c] of VIC) {
        const q = (j + c) * nx + i + a, l = Math.hypot(a, c) * dx, ecc = h[k] - h[q] - riposo * l;
        if (ecc > 0) { const m = Math.min(d[k], ecc / 2); d[k] -= m; h[k] -= m; if (h[q] >= 0 && !(fisso && fisso[q])) { d[q] += m; h[q] += m; if (m > 1e-3) metti(q); } if (m > 1e-3) mosso = true; }
      }
      if (mosso) { metti(k); for (const [a, c] of VIC) metti((j + c) * nx + i + a); }
    }
  }
}
