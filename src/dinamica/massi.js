// I MASSI: il detrito di frana non è uno strato liscio ma blocchi (dossier 17). I volumi dei blocchi seguono la legge
// di potenza delle frane da parete, N(>V) ∝ V^(−b), b = 0,5 ± 0,2 (Dussauge, Grasso e Helmstetter 2003, JGR 108 [letto]),
// troncata in alto dall'altezza della parete (stessa fonte: «l'altezza della parete satura il volume massimo») e in basso
// dalla risoluzione della griglia fine (blocchi più piccoli di una cella fine restano nello strato liscio).
// Ogni cella grossa con detrito d (m) spende il suo volume d·dx² in blocchi estratti dalla legge, finché basta; ogni
// blocco è una semisfera di volume V (raggio (3V/2π)^⅓) posata a caso nella cella; lo strato liscio si abbassa dello
// stesso volume (la massa si conserva: prova K1). Smistamento per gravità (i grandi più in basso: Wegner e altri 2021,
// visto in 3 coni su 4) non ancora.
function generatore(seme) { let s = seme >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return (s + 0.5) / 4294967296; }; }
export const DUSSAUGE = { b: 0.5 };

// F: quote fini (nf = nc·r)², dxF passo fine; d: detrito per cella grossa; z: quote grosse (per l'altezza delle pareti)
export function posaMassi(F, nc, r, dxF, d, z, { b = DUSSAUGE.b, seme = 1, raggioParete = 3 } = {}) {
  const nf = nc * r, dx = dxF * r, caso = generatore(seme), Vmin = dxF * dxF * dxF; let posati = 0, volume = 0;
  for (let J = 0; J < nc; J++) for (let I = 0; I < nc; I++) {
    const k = J * nc + I; if (!(d[k] > 0)) continue;
    // altezza della parete: il salto massimo verso l'alto entro raggioParete celle
    let hp = 0; for (let jj = -raggioParete; jj <= raggioParete; jj++) for (let ii = -raggioParete; ii <= raggioParete; ii++) { const a = I + ii, c = J + jj; if (a >= 0 && c >= 0 && a < nc && c < nc) hp = Math.max(hp, z[c * nc + a] - z[k]); }
    const Vmax = Math.max(hp * hp * hp, Vmin); let resto = d[k] * dx * dx;
    while (resto > Vmin) {
      // estrazione dalla Pareto troncata: V = Vmin·(1 − u·(1 − (Vmin/Vmax)^b))^(−1/b)
      const u = caso(), V = Math.min(resto, Vmin * Math.pow(1 - u * (1 - Math.pow(Vmin / Vmax, b)), -1 / b));
      const R = Math.cbrt((3 * V) / (2 * Math.PI)), cx = (I + caso()) * dx, cy = (J + caso()) * dx;
      // semisfera sulle celle fine; lo strato della cella grossa cala di V/dx² (uniforme)
      const i0 = Math.max(0, Math.floor((cx - R) / dxF)), i1 = Math.min(nf - 1, Math.floor((cx + R) / dxF)), j0 = Math.max(0, Math.floor((cy - R) / dxF)), j1 = Math.min(nf - 1, Math.floor((cy + R) / dxF));
      let aggiunto = 0;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = (i + 0.5) * dxF - cx, y = (j + 0.5) * dxF - cy, q = R * R - x * x - y * y; if (q > 0) { const dh = Math.sqrt(q); F[j * nf + i] += dh; aggiunto += dh * dxF * dxF; } }
      const cal = aggiunto / (dx * dx); for (let j = J * r; j < (J + 1) * r; j++) for (let i = I * r; i < (I + 1) * r; i++) F[j * nf + i] -= cal;
      resto -= aggiunto > 0 ? aggiunto : V; posati++; volume += aggiunto;
    }
  }
  return { posati, volume };
}
