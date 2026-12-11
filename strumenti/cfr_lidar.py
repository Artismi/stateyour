# cfr_lidar.py (dossier 23): istogramma delle pendenze, area > 60°/70°, quota del dislivello su pareti > 60°, quote, cime,
# del LiDAR (sassolungo.tif, DTM 2,5 m Provincia di Bolzano, CC0) ricampionato alla cella del simulato, contro i simulati.
import sys, json, numpy as np, rasterio
from scipy import ndimage as nd
def misure(Z, d, ok=None):
    gy, gx = np.gradient(Z, d); g = np.hypot(gx, gy); P = np.degrees(np.arctan(g)); ok = np.ones_like(Z, bool) if ok is None else ok
    m = 6; ok = ok.copy(); ok[:m] = ok[-m:] = False; ok[:, :m] = ok[:, -m:] = False
    h, _ = np.histogram(P[ok], bins=range(0, 91, 10)); h = 100 * h / ok.sum()
    q = np.percentile(Z[ok], [5, 50, 95, 99])
    return list(h.round(1)) + [round(100 * (P[ok] > 60).mean(), 1), round(100 * (P[ok] > 70).mean(), 1), round(float(g[(P > 60) & ok].sum() / g[ok].sum()), 2), *q.round(0)]
lid = sys.argv[1]; r = rasterio.open(lid); Z = r.read(1).astype(float); ok = Z > 0; Z = Z[100:1900, 100:-100]; ok = ok[100:1900, 100:-100]
righe = []; dxs = set()
for f in sys.argv[2:]:
    V = json.load(open(f)); n = V['nx']; dxs.add(V['dx']); righe.append((f.split('/')[-1][:26], misure(np.array(V['b'], float).reshape(V['ny'], n), V['dx'])))
for d in sorted(dxs):
    s = int(round(d / 2.5)); Zs = nd.uniform_filter(Z, s)[::s, ::s] if s > 1 else Z; ms = nd.minimum_filter(ok, s)[::s, ::s] if s > 1 else ok
    righe.insert(0, (f'LiDAR @{d:g} m', misure(Zs, d, ms.astype(bool))))
print('nome'.ljust(26), ' '.join(f'{b:>2}-{b+10:<2}' for b in range(0, 90, 10)), '  >60  >70 dzP  q5 q50 q95 q99')
for n_, v in righe: print(n_.ljust(26), ' '.join(f'{x:5.1f}' for x in v[:9]), f'{v[9]:5.1f}{v[10]:5.1f} {v[11]:4.2f}', ' '.join(f'{x:4.0f}' for x in v[12:]))
