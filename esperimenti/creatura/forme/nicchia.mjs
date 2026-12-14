// node nicchia.mjs <cartella uscita> <partenza nel catalogo> <raggio m> '{"T":…,"O2":…,"giri":[…]}': fa crescere il corpo di una nicchia
// alla SUA taglia e nel SUO mare, ripartendo dallo stato di un corpo del catalogo (la forma trovata altrove è il punto di partenza, non
// la risposta). Salva <nome>.json.gz e .stato.gz come il catalogo, e <nome>.voce.json: la voce misurata (misura_corpo.js) per biosfera.js.
import { creatura } from '../../../src/vita/creatura.js'; import { misuraCorpo } from '../../../src/vita/misura_corpo.js'; import fs from 'node:fs'; import zlib from 'node:zlib';
const [dir, partenza, raggio, opz] = process.argv.slice(2), o = JSON.parse(opz || '{}'), R0 = +raggio, t0 = Date.now(), CAT = new URL('../catalogo/', import.meta.url);
const leggi = (f) => JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL(f + '.gz', CAT))).toString('utf8'));
// cibo e modo dalla voce del catalogo: i corpi vecchi (cartella cibo/) non li hanno scritti dentro
const voce = JSON.parse(fs.readFileSync(new URL('catalogo.json', CAT), 'utf8')).find((v) => v.file === partenza) ?? {};
const B = leggi(partenza + '.json'), stato = leggi(partenza + '.stato'), cibo = voce.cibo ?? B.cibo, modo = voce.modo ?? B.modo ?? 'nuota', fermo = modo === 'fermo', fine = 8, [X, Y, Z] = B.n;
const nome = `${cibo}_${modo}_${(R0 * 1e3).toPrecision(2)}mm`, T = o.T ?? 298.15, O2 = o.O2 ?? 1;
const b = creatura('cosmo 1/creatura/' + B.s, { fini: [5, fine], giri: o.giri ?? [0, 120], stato, fermo, T, O2, raggio: R0, lungo: X / fine, largo: Y / fine, alto: Z / fine, vita: cibo === 'preda' ? {} : { cibo, Vp: 0 },
  vedi: (l, t, r) => { if (t % 10 === 0) console.log(nome, 'liv', l, t, 'R', r.R.toPrecision(4), 'U', (r.U * 1e3).toPrecision(3), 's', ((Date.now() - t0) / 1e3).toFixed(0)); } });
const r = (x) => +x.toPrecision(3), q = ['T', 'Z', 'M', 'S', 'B'].map((k) => b.P[k].reduce((a, x) => a + x, 0)), tt = q.reduce((a, x) => a + x), a2 = (A, k) => Array.from(A, (x) => Math.round(x * k));
const J = { nome, cibo, modo, s: B.s ?? voce.nome?.split('_')[2] ?? 1, T, O2, raggio: R0, partenza, n: b.n, h: b.h, intero: !!b.intero, R: r(b.R), primo: r(b.primo.R), U: r(b.U * 1e3), fuga: r((b.fuga?.U ?? 0) * 1e3), resa: r(b.resa), quote: q.map((x) => +(x / tt).toFixed(3)), residuo: b.residuo, storia: b.storia.map(r), d: a2(b.d, 100), P: ['T', 'Z', 'M', 'S', 'B'].map((k) => a2(b.P[k], 100)), fase: b.P.ac.map((x) => a2(x, 30)), s_: ((Date.now() - t0) / 1e3) | 0 };
fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(`${dir}/${nome}.json.gz`, zlib.gzipSync(JSON.stringify(J))); fs.writeFileSync(`${dir}/${nome}.stato.gz`, zlib.gzipSync(JSON.stringify(b.stato)));
const m = misuraCorpo(J, b.stato, { T, O2, raggio: R0 }); fs.writeFileSync(`${dir}/${nome}.voce.json`, JSON.stringify({ nome, file: `${dir.replace(/.*catalogo\//, '')}/${nome}`, ...m, da: { T, O2, raggio: R0 } }));
console.log(nome, 'FINE R', r(b.R), 'U', r(b.U * 1e3), 'misurato R', r(m.R), 'quote', J.quote.join(' '), 's', J.s_);
