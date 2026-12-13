# morfometria.py — dossier 20: confronto della struttura 3D di un terreno VERO (Copernicus GLO-30) con quelli SIMULATI,
# ricampionati allo stesso passo. Uso: python3 strumenti/morfometria.py vero.json sim1.json [sim2.json ...]
# vero.json: {n, dx, Z}; sim: stato di canyon.mjs {nx, dx, b, ...}. Tutto deterministico.
import json, sys, numpy as np
DX = 50.0
def carica(f):
    V = json.load(open(f))
    if 'Z' in V: z, n, dx = np.array(V['Z'], float).reshape(V['n'], V['n']), V['n'], V['dx']
    else: z, n, dx = np.maximum(np.array(V['b'], float).reshape(V['nx'], V['nx']), 0), V['nx'], V['dx']
    if abs(dx - DX) > 1e-6:  # ricampiona bilineare a DX
        m = int(n * dx / DX); x = (np.arange(m) + 0.5) * DX / dx - 0.5; x = np.clip(x, 0, n - 1.001); i = x.astype(int); f = x - i
        z = z[:, i] * (1 - f) + z[:, i + 1] * f; z = (z[i, :].T * (1 - f) + z[i + 1, :].T * f).T
    return z
def pendenza(z):
    gy, gx = np.gradient(z, DX); return np.degrees(np.arctan(np.hypot(gx, gy))), gx, gy
def spettro(z):
    m = 1 << int(np.log2(min(z.shape))); z = z[:m, :m] - z[:m, :m].mean(); w = np.outer(np.hanning(m), np.hanning(m))
    P = np.abs(np.fft.fft2(z * w)) ** 2; k = np.hypot(*np.meshgrid(np.fft.fftfreq(m, DX), np.fft.fftfreq(m, DX)))
    sel = (k > 1 / 2000) & (k < 1 / 200); return -np.polyfit(np.log(k[sel]), np.log(P[sel]), 1)[0]
def anisotropia(gx, gy, s):
    a = np.degrees(np.arctan2(gy, gx))[s > 10] % 45; h, _ = np.histogram(a, bins=9, range=(0, 45)); return h.max() / h.mean()
def pareti(s, soglia=60):
    m = s > soglia; # altezza delle bande: celle consecutive ripide lungo le colonne e le righe
    lung = []
    for M in (m, m.T):
        for riga in M:
            c = 0
            for v in riga:
                if v: c += 1
                elif c: lung.append(c); c = 0
            if c: lung.append(c)
    return np.array(lung) if lung else np.array([0])
def rilievo(z, r=10):  # rilievo locale in finestre di 1 km (r celle)
    from numpy.lib.stride_tricks import sliding_window_view as sw
    w = sw(z, (r, r))[::r, ::r]; return (w.max(axis=(2, 3)) - w.min(axis=(2, 3))).ravel()
def curvatura(z):
    return (np.roll(z, 1, 0) + np.roll(z, -1, 0) + np.roll(z, 1, 1) + np.roll(z, -1, 1) - 4 * z)[2:-2, 2:-2] / DX ** 2
def descrivi(nome, z):
    s, gx, gy = pendenza(z); si = s[2:-2, 2:-2]; c = curvatura(z); L = pareti(si); rl = rilievo(z)
    q = lambda a, p: np.percentile(a, p)
    h, _ = np.histogram(si, bins=18, range=(0, 90))
    return {'nome': nome, 'lato km': round(z.shape[0] * DX / 1000, 1), 'quote 5/50/95 %': [round(q(z, p)) for p in (5, 50, 95)],
            'ipsometria (media-min)/(max-min)': round((z.mean() - z.min()) / (z.max() - z.min()), 2),
            'pendenza moda (°)': int(5 * np.argmax(h) + 2.5), 'pendenza 50/90/99 %': [round(q(si, p)) for p in (50, 90, 99)],
            'area > 45° (%)': round(100 * (si > 45).mean(), 1), 'area > 60° (%)': round(100 * (si > 60).mean(), 1),
            'pareti >60°: bande medie/95 % (celle da 50 m)': [float(round(L.mean(), 1)), float(round(q(L, 95), 1))],
            'rilievo in 1 km 50/95 % (m)': [round(q(rl, 50)), round(q(rl, 95))],
            'curvatura 5/95 % (1/km)': [float(round(1000 * q(c, 5), 2)), float(round(1000 * q(c, 95), 2))],
            'β spettro 200 m–2 km': round(spettro(z), 2), 'anisotropia D8 (max/media su 45°)': round(anisotropia(gx, gy, s), 2),
            'istogramma pendenze 0–90° a 5°': (100 * h / h.sum()).round(1).tolist()}
out = [descrivi(f.split('/')[-1], carica(f)) for f in sys.argv[1:]]
for k in out[0]:
    print(f'{k:45s}', ' | '.join(str(o[k]) for o in out))
