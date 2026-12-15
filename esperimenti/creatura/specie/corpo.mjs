// node corpo.mjs <cartella> '<json>': IL CORPO INTERO DI UNA SPECIE, TUTTO EMERGENTE. Nessuna forma, proporzione, tessuto o osso è dato:
//   1. creatura.js fa crescere il corpo della specie alla taglia della sua nicchia, nel mare del suo pianeta (temperatura, ossigeno)
//      e col suo cibo e modo: forma, proporzioni, tessuti, battito, fuga. Con `eredita` (un corpo del catalogo: l'antenato, il corpo
//      della nicchia) la specie NON parte da zero: riceve il corpo dell'antenato più le SUE MUTAZIONI (onde lisce su ogni campo del
//      corpo, dal seme del suo indirizzo, ampiezza `muta` [L: la deriva dei caratteri, CARATTERI.deriva = 0,3]) e da lì ricresce:
//      specie diverse partono da corpi diversi e arrivano a ottimi diversi vicini (gli infiniti ottimi possibili della nicchia).
//      Senza `eredita` cresce da zero dal suo seme (prova del 14 dicembre: a 1,8 mm da zero non converge in 400 giri, R* 40 volte
//      più alto del corpo della nicchia);
//   2. ossifica (crescita.js, passo 5): ossa dai carichi del corpo, tendini, cartilagine e fibroso, grasso, nervi;
//   3. insieme (insieme.js, passo 6, solo per chi nuota): muscoli e ossa crescono insieme nel corpo 3D accoppiato all'acqua.
// json: { indirizzo, nome, cibo, modo, raggio, T, O2, giri: [..], ossa: giri, insieme: giri }. Salva ogni passo appena finito (.gz);
// se un passo è già salvato lo riprende da lì.
import { creatura } from '../../../src/vita/creatura.js'; import { misuraCorpo } from '../../../src/vita/misura_corpo.js'; import { ossifica } from '../../../src/vita/crescita.js'; import { insieme } from '../../../src/vita/insieme.js';
import fs from 'node:fs'; import zlib from 'node:zlib'; import { serie } from '../../../src/camera/eredita.js';
const [dir, opz] = process.argv.slice(2), o = JSON.parse(opz), t0 = Date.now(), fermo = o.modo === 'fermo', nome = o.nome, s = () => ((Date.now() - t0) / 1e3) | 0;
const scrivi = (f, x) => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(`${dir}/${f}.gz`, zlib.gzipSync(typeof x === 'string' || Buffer.isBuffer(x) ? x : JSON.stringify(x))); };
const leggi = (f) => (fs.existsSync(`${dir}/${f}.gz`) ? JSON.parse(zlib.gunzipSync(fs.readFileSync(`${dir}/${f}.gz`))) : null);
const r3 = (x) => +x.toPrecision(3), a2 = (A, k) => Array.from(A, (x) => Math.round(x * k));
// 1. il corpo
let b = leggi(`${nome}.json`);
if (!b) {
  let stato = null, scatola = {};
  if (o.eredita) { // l'antenato: il suo stato, più le mutazioni della specie
    const CAT = new URL('../catalogo/', import.meta.url), g = (f) => JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL(f + '.gz', CAT))));
    const A = g(o.eredita + '.json'), st = g(o.eredita + '.stato'), [X, Y, Z] = A.n, u = serie(o.indirizzo, 'vita/specie/mutazioni'), muta = o.muta ?? 0.3, K = 12;
    const nor = (k) => Math.sqrt(-2 * Math.log(u(2 * k) || 1e-300)) * Math.cos(2 * Math.PI * u(2 * k + 1));
    stato = { ...st, x: st.x.map((campo, q) => { const modi = Array.from({ length: K }, (_, m) => { const b0 = 6 * (q * K + m); return { k: [0, 1, 2].map((z) => Math.round(-2 + 4 * u(1000 + b0 + z))), f: 2 * Math.PI * u(1000 + b0 + 3), A: (muta * nor(b0 + 4)) / Math.sqrt(K / 2) }; });
      return campo.map((v, c) => { const i = c % X, j = ((c / X) | 0) % Y, k = (c / (X * Y)) | 0; let d = 0; for (const M of modi) d += M.A * Math.sin(2 * Math.PI * (M.k[0] * i / X + M.k[1] * j / Y + M.k[2] * k / Z) + M.f); return v + d; }); }),
      lf: st.lf + muta * nor(9000), lff: st.lff + muta * nor(9001) };
    const fine = 8; scatola = { lungo: X / fine, largo: Y / fine, alto: Z / fine };
  }
  const c = creatura(o.indirizzo, { fini: [5, 8], giri: o.giri ?? (stato ? [0, 160] : [160, 240]), fermo, stato, ...scatola, T: o.T, O2: o.O2, raggio: o.raggio, vita: o.cibo === 'preda' ? {} : { cibo: o.cibo, Vp: 0 },
    vedi: (l, t, r) => { if (t % 20 === 0) console.log(nome, 'corpo liv', l, t, 'R', r.R.toPrecision(4), 'U', (r.U * 1e3).toPrecision(3), 's', s()); } });
  const q = ['T', 'Z', 'M', 'S', 'B'].map((k) => c.P[k].reduce((a, x) => a + x, 0)), tt = q.reduce((a, x) => a + x);
  b = { nome, cibo: o.cibo, modo: o.modo, s: o.indirizzo, indirizzo: o.indirizzo, eredita: o.eredita ?? null, muta: o.eredita ? (o.muta ?? 0.3) : null, T: o.T, O2: o.O2, raggio: o.raggio, n: c.n, h: c.h, intero: !!c.intero, R: r3(c.R), primo: r3(c.primo.R), U: r3(c.U * 1e3), Hz: r3(c.f), Hzf: r3(c.ff), fuga: r3((c.fuga?.U ?? 0) * 1e3), resa: r3(c.resa), quote: q.map((x) => +(x / tt).toFixed(3)), residuo: c.residuo, storia: c.storia.map(r3), d: a2(c.d, 100), P: ['T', 'Z', 'M', 'S', 'B'].map((k) => a2(c.P[k], 100)), fase: c.P.ac.map((x) => a2(x, 30)), s_: s() };
  scrivi(`${nome}.json`, b); scrivi(`${nome}.stato`, c.stato);
  const m = misuraCorpo(b, c.stato, { T: o.T, O2: o.O2, raggio: o.raggio }); fs.writeFileSync(`${dir}/${nome}.voce.json`, JSON.stringify({ nome, file: `${dir.replace(/.*creatura\//, '')}/${nome}`, ...m, da: { T: o.T, O2: o.O2, raggio: o.raggio } }));
  console.log(nome, 'CORPO R', b.R, 'U', b.U, 'Hz', b.Hz, 'quote', b.quote.join(' '), 's', s());
}
if (o.ossa === 0) process.exit(0); // chi sta fermo: ossa dalla corrente e dal peso col piede fisso (crescita.js, carichiFermo); insieme resta per chi nuota
// 2. le ossa e i tessuti di sostegno
let os = leggi(`${nome}.ossa.json`);
if (!os) {
  const r = ossifica(b, { giri: o.ossa ?? 25, vedi: (t, x) => console.log(nome, 'ossa', t, 'mm³', (x.V * 1e9).toFixed(3), 'cambio', x.d.toFixed(3), 's', s()) }), C = r.C;
  os = { n: [C.nx, C.ny, C.nz], h: C.h, indici: Array.from(C.indici), osso: Array.from(r.osso, (x) => +x.toPrecision(3)), molle: Array.from(r.molle, (x) => Math.round(x / 1e3)), grasso: Array.from(r.grasso?.grasso ?? [], (x) => +x.toFixed(2)), Vgrasso: (r.grasso?.volume ?? 0) * 1e9, serve: r.serve, k: r.k, forze: [r.L.Fm, r.L.Fpreda, r.L.Fmorso], corrente: r.L.Fcorrente, stimolo: Math.max(...r.stimolo) / r.k, storia: r.storia };
  scrivi(`${nome}.ossa.json`, os); console.log(nome, 'OSSA mm³', (os.osso.reduce((a, x) => a + x, 0) * C.h ** 3 * 1e9).toFixed(3), 's', s());
}
// 3. muscoli e ossa insieme, nel corpo accoppiato all'acqua
if (fermo) process.exit(0);
if (!leggi(`${nome}.insieme.json`)) {
  const osso0 = {}; os.indici.forEach((q, e) => (osso0[q] = os.osso[e]));
  const r = insieme(b, { osso0, giri: o.insieme ?? 80, chiudi: 35, fuori: true, vedi: (t, x) => { if (t % 5 === 0) console.log(nome, 'insieme', t, 'U', (x.U * 1e3).toFixed(0), 'Hz', x.Hz.toFixed(1), 'osso', (x.osso * 1e9).toFixed(3), 's', s()); } }), C = r.C;
  scrivi(`${nome}.insieme.json`, { n: b.n, h: b.h, indici: C.indici, d: C.indici.map((q) => +C.d[q].toFixed(3)), P: C.P.map((p) => C.indici.map((q) => +p[q].toFixed(4))), ac: C.ac.map((p) => C.indici.map((q) => +p[q].toFixed(3))), osso: Array.from(r.osso, (x) => +x.toPrecision(3)), molle: Array.from(r.molle, (x) => +x.toPrecision(3)), hill: r.L.hill, forze: [r.L.Fm, r.L.Fpreda, r.L.Fmorso], nEst: r.U.length - 4, prima: r.prima, corsa: r.corsa, Hz: r.Hz, trave: r.trave, onda: r.onda.map((a) => Array.from(a, (x) => Math.round(x * 1e7))), storia: r.storia });
  scrivi(`${nome}.insieme.u.bin`, Buffer.concat(r.U.map((u) => Buffer.from(Float32Array.from(u).buffer))));
  console.log(nome, 'INSIEME corsa', r.corsa, 'Hz', r.Hz, 's', s());
}
