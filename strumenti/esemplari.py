# esemplari.py: ritagli LiDAR 2,5 m (GeoTIFF dal WCS della Provincia di Bolzano, CC0) → esempi per amplifica.js al passo DX.
# Uso: python3 strumenti/esemplari.py DX uscita.bin a.tif b.tif ...   Formato: int32 quanti, poi per ognuno int32 n,
# float32 Z[n·n] (righe da sud a nord), uint8 M[n·n] (1 = dato valido). Le quote sotto 500 m o mancanti sono non valide.
import sys, struct, numpy as np, rasterio
from scipy import ndimage as nd
dx = float(sys.argv[1]); out = open(sys.argv[2], 'wb'); fs = sys.argv[3:]; out.write(struct.pack('<i', len(fs)))
for f in fs:
    r = rasterio.open(f); Z = r.read(1).astype(np.float64); px = abs(r.transform.a); s = int(round(dx / px))
    v = (Z > 500) & np.isfinite(Z)
    idx = nd.distance_transform_edt(~v, return_distances=False, return_indices=True); Zf = Z[tuple(idx)]
    Zs = nd.uniform_filter(Zf, s)[::s, ::s][::-1]; Ms = (nd.minimum_filter(v.astype(np.uint8), s)[::s, ::s][::-1] > 0)
    n = min(Zs.shape); Zs = Zs[:n, :n]; Ms = Ms[:n, :n]
    out.write(struct.pack('<i', n)); out.write(Zs.astype('<f4').tobytes()); out.write(Ms.astype(np.uint8).tobytes())
    print(f, n, 'valido %.2f' % Ms.mean(), file=sys.stderr)
