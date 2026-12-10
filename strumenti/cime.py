# cime.py — conta le cime (dossier 21): massimo locale nel disco di 300 m e almeno 150 m sopra il minimo nel disco di 600 m,
# sul terreno ricampionato a 100 m; densità per 100 km² dell'area sopra la quota mediana (dove stanno le montagne).
import json, sys, numpy as np
from scipy import ndimage as nd
for f in sys.argv[1:]:
    V = json.load(open(f))
    if 'Z' in V: n = V['n']; Z = np.array(V['Z'], float).reshape(n, n); dx = V['dx']
    else: Z = np.array(V['b'], float).reshape(V['ny'], V['nx']); dx = V['dx']
    s = 100.0 / dx; Z = nd.zoom(Z, 1 / s, order=1) if abs(s - 1) > 0.01 else Z
    def disco(r): k = int(r / 100); y, x = np.ogrid[-k:k + 1, -k:k + 1]; return x * x + y * y <= k * k
    mx = nd.maximum_filter(Z, footprint=disco(300)); mn = nd.minimum_filter(Z, footprint=disco(600))
    m = 6; C = (Z == mx) & (Z - mn >= 150); C[:m] = C[-m:] = False; C[:, :m] = C[:, -m:] = False
    alto = (Z > np.median(Z))[m:-m, m:-m].sum() * 0.01
    print(f"{f.split('/')[-1]:32s} cime {C.sum():4d}  per 100 km² sopra la mediana {100 * C.sum() / alto:5.1f}")
