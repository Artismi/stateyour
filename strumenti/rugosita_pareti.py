# Rugosità delle pareti a più scale (dossier 24): per le celle di parete (pendenza > 60° sulla superficie lisciata a 10 m)
# l'ampiezza orizzontale del rilievo alla scala L è il residuo verticale Z − G_L(Z) diviso per la pendenza lisciata
# (su una parete un rientro orizzontale di x metri abbassa la quota di x·tanθ). Uscita: RMS e p90 per L.
# Uso: python3 rugosita_pareti.py file.tif|file.json [...]
import sys, json, numpy as np
from scipy.ndimage import gaussian_filter
def carica(f):
    if f.endswith('.json'):
        V = json.load(open(f)); n = V['n']; return np.array(V['Z'], dtype=float).reshape(n, n), V['dx']
    import rasterio
    with rasterio.open(f) as r: Z = r.read(1).astype(float); dx = r.res[0]
    Z[Z < 500] = np.nan; return Z, dx
for f in sys.argv[1:]:
    Z, dx = carica(f); ok = np.isfinite(Z); Zf = np.where(ok, Z, np.nanmean(Z))
    S = gaussian_filter(Zf, 10 / dx); gy, gx = np.gradient(S, dx); g = np.hypot(gx, gy)
    parete = ok & (g > np.tan(np.radians(60)))
    righe = []
    for L in [5, 10, 20, 40, 80, 160]:
        if L < 2 * dx: continue
        R = (Zf - gaussian_filter(Zf, L / dx / 2)) / np.maximum(g, 1e-3)
        r = R[parete]; righe.append(f"L={L:>3} m  RMS {np.sqrt(np.mean(r**2)):5.2f} m  p90 {np.percentile(np.abs(r), 90):5.2f} m")
    print(f"{f.split('/')[-1]}: dx {dx} m, pareti {100*parete.sum()/ok.sum():.1f} %"); print('  ' + '\n  '.join(righe))
