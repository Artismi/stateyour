# a_resa.py: stato di canyon.mjs → {n, dx, Z, D} per resa_dem.mjs. D = ghiaione (m) solo dove è falda di parete: spessore
# > 1 m ed entro 150 m da una cella di parete (> 60°); altrove il detrito del modello è colluvio dei versanti, reso come suolo.
import json, sys, numpy as np
from scipy import ndimage as nd
V = json.load(open(sys.argv[1])); n = V['nx']; dx = V['dx']
Z = np.maximum(np.array(V['b'], float).reshape(n, n), 0); D = np.array(V['d'], float).reshape(n, n)
gy, gx = np.gradient(Z, dx); parete = np.hypot(gx, gy) > np.tan(np.radians(60))
dist = nd.distance_transform_edt(~parete) * dx
D = np.where((D > 1) & (dist < 150), D, 0)
print('falde di ghiaione: %.1f %% delle celle' % (100 * (D > 0).mean()), file=sys.stderr)
json.dump({'n': n, 'dx': dx, 'Z': Z.ravel().round(2).tolist(), 'D': D.ravel().round(2).tolist()}, open(sys.argv[2], 'w'))
