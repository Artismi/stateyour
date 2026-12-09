// 21, passo 2: dall'albero di gemme alla fisica. Massa esatta, vita breve finita, prestazione con le superfici dei lumi.
import assert from 'node:assert/strict';
import { sviluppa, genomaSviluppo } from '../src/vita/sviluppo.js';
import { corpoSviluppo, viviSviluppo, NGEN_MOTO_SV, MAX_SEGMENTI } from '../src/vita/moto_sviluppo.js';
import { superficiSviluppo } from '../src/vita/evoluzione_anatomia.js';
for (const k of [1, 6]) {
  const g = genomaSviluppo(`cosmo 1/prova sviluppo/${k}`, 'fondatore', NGEN_MOTO_SV), sv = sviluppa(g), K = corpoSviluppo(g, sv);
  assert.ok(Math.abs(K.c.m.reduce((a, b) => a + b, 0) / sv.massa - 1) < 1e-12, 'massa esatta');
  assert.ok(Math.abs(K.c.vol.reduce((a, b) => a + b, 0) / sv.volume - 1) < 1e-12, 'volume esatto');
  assert.ok(K.segmenti <= MAX_SEGMENTI);
  const S = superficiSviluppo(sv); assert.ok(S.pelle > 0 && S.lumi >= 0 && S.sez.length > 0);
  const r = viviSviluppo(g, sv, { T: 0.02, ogniFrame: 0.005 }); assert.ok(r.finito && Number.isFinite(r.v));
}
console.log('ok moto sviluppo');
