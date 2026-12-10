import sys, json, numpy as np, rasterio
from scipy import ndimage as nd
def pend(Z, d): gy, gx = np.gradient(Z, d); return np.degrees(np.arctan(np.hypot(gx, gy)))
r = rasterio.open('lidar/sassolungo.tif'); Z = r.read(1).astype(float); Z[Z < -100] = np.nan
Z = Z[100:-100, 100:-100]; Z = np.where(np.isnan(Z), np.nanmean(Z), Z)
rows = []
for d in [2.5, 10, 30, 100]:
    s = int(d / 2.5); Zs = Z[::s, ::s] if s == 1 else nd.uniform_filter(Z, s)[::s, ::s]
    rows.append((f'Sassolungo LiDAR @{d} m', pend(Zs, d)))
for f in sys.argv[1:]:
    V = json.load(open(f)); n = V.get('n') or V['nx']; Zv = np.array(V.get('Z') or V['b'], float).reshape(n, n); rows.append((f.split('/')[-1] + f" @{V['dx']} m", pend(Zv, V['dx'])))
bins = list(range(0, 91, 10))
print('nome'.ljust(34), ' '.join(f'{b:>2}-{b+10:<2}' for b in bins[:-1]), '| >60 >70  mediana')
for n_, P in rows:
    h, _ = np.histogram(P, bins=bins); h = 100 * h / P.size
    print(n_.ljust(34), ' '.join(f'{v:5.1f}' for v in h), f'| {100*(P>60).mean():4.1f} {100*(P>70).mean():4.1f}  {np.median(P):4.0f}')
# quanto dislivello sta in pareti > 60° a 2,5 m
P = pend(Z, 2.5); gy, gx = np.gradient(Z, 2.5); dz = np.hypot(gx, gy) * 2.5
print('frazione del dislivello percorso su pareti >60° (2,5 m):', round(float(dz[P > 60].sum() / dz.sum()), 2))
