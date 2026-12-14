// node seleziona.mjs <cartella> <parte> <parti> [giri]: LA SELEZIONE. Passo 2 di 3. Il corpo mutato di ogni specie (pianeta.mjs) ricresce
// (creatura.js, giri dal suo stato) verso l'ottimo più vicino: ognuno arriva a un ottimo suo, perché parte da un punto suo della cresta.
import fs from 'node:fs'; import zlib from 'node:zlib'; import { creatura } from '../../../src/vita/creatura.js'; import { statoDellaSpecie } from '../../../src/vita/corpo_specie.js'; import { voce, nm } from './vetrina.mjs';
const [dir, parte, parti, giri = 60] = process.argv.slice(2), { lavori } = JSON.parse(fs.readFileSync(dir + '/lavori.json', 'utf8')), base = new URL('../catalogo/', import.meta.url).pathname, t0 = Date.now();
const testo = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : zlib.gunzipSync(fs.readFileSync(f + '.gz')).toString('utf8'));
lavori.forEach((L, q) => {
  if (q % +parti !== +parte) return; const out = `${dir}/voci/${L.j}.json`; if (fs.existsSync(out)) return;
  const st = JSON.parse(testo(base + L.file + '.stato')), [X, Y, Z] = L.n, fermo = L.modo === 'fermo', t = Date.now();
  const c = creatura(L.indirizzo, { fini: [5, 8], giri: [0, +giri], fermo, stato: statoDellaSpecie(st, L.n, L.geni, L.onde), lungo: X / 8, largo: Y / 8, alto: Z / 8, T: L.T, O2: L.O2, raggio: L.raggio, vita: L.cibo === 'preda' ? {} : { cibo: L.cibo, Vp: 0 } });
  fs.writeFileSync(out, JSON.stringify(voce(c, L, [['R* della specie', `${nm(c.R)} (appena mutato ${nm(L.Rmutato)}; corpo della nicchia ${nm(L.R0)})`]])));
  console.log(L.j, L.modo, 'R mutato', nm(L.Rmutato), '→ selezionato', nm(c.R), 'nicchia', nm(L.R0), 's', ((Date.now() - t) / 1e3) | 0, 'tot', ((Date.now() - t0) / 1e3) | 0);
});
