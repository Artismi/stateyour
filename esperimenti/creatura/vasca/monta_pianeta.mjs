// node monta_pianeta.mjs <catalogo.json> <uscita.html> stella:pianeta [quante per nicchia]: la vasca 3D del pianeta. La biosfera intera
// (biosfera.js, con i corpi calcolati del catalogo rivalutati) dà le nicchie degli animali; per ognuna si prendono alcune specie (la prima,
// la sorella, alcune lontane). Ogni specie è il CORPO CALCOLATO della sua nicchia (creatura.js, dal catalogo), portato alla sua taglia
// (passo di griglia × raggio della specie / raggio del corpo) e alle sue proporzioni (lungo, largo, alto della specie diviso quelli
// della nicchia, a volume costante). Questo è un riscalare il corpo calcolato, non ricalcolarlo: lo dice la scheda.
import fs from 'node:fs'; import zlib from 'node:zlib';
import * as CO from '../../../src/camera/cosmo.js'; import { biosferaIntera } from '../../../src/vita/biosfera.js'; import { misuraCorpo } from '../../../src/vita/misura_corpo.js';
const [cat, out, sp, quante = 6] = process.argv.slice(2), catalogo = JSON.parse(fs.readFileSync(cat, 'utf8')), base = cat.replace(/[^/]*$/, ''), letti = new Map();
const testo = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : zlib.gunzipSync(fs.readFileSync(f + '.gz')).toString('utf8'));
const leggi = (f) => { if (!letti.has(f)) letti.set(f, [JSON.parse(testo(base + f + '.json')), JSON.parse(testo(base + f + '.stato'))]); return letti.get(f); };
const rivaluta = (v, qui) => misuraCorpo(...leggi(v.file), qui);
const [s, p] = sp.split(':').map(Number), S = CO.sistema(1, 0, s), P = S.pianeti.find((x) => x.id === p), L = `cosmo 1/galassia 0/stella ${s}/pianeta ${p}`;
const b = biosferaIntera(P, S.stella, L, { rami: { [`${L}/vita/abiogenesi`]: 1, [`${L}/vita/fotosintesi_ossigenica`]: 1 }, chiave: { cosmo: 1, galassia: 0, stella: s, pianeta: p }, catalogo, rivaluta });
const SC = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_', c = (A) => A.map((x) => SC[Math.max(0, Math.min(63, Math.round(x * 0.63)))]).join('').replace(/0{6,}/g, (m) => '~' + m.length + '~');
const D = [], nm = (x) => +x.toPrecision(3);
for (const n of b.nicchie) {
  // le specie che OGGI vivono in una nicchia con un corpo (chi è saltato tra le cellule non ha un corpo da mostrare): si scorrono gli
  // indirizzi della nicchia d'origine, a passi regolari, finché se ne trovano quante (o si sono guardate 400 specie)
  const passo = Math.max(1, Math.floor(n.specie / 400)); let prese = 0;
  for (let i = 0, guardate = 0; i < n.specie && prese < quante && guardate < 400; i += i < 2 ? 1 : passo, guardate++) {
    const x = b.specie(n.da + i), fo = x.forma; if (!fo || fo.tipo !== 'corpo') continue; prese++;
    const v = catalogo.find((q) => q.nome === fo.da), [B] = leggi(v.file), k = x.corpo.raggio / (v.raggio ?? fo.raggio ?? 3e-3);
    const r = [x.corpo.lungo / fo.lungo, x.corpo.largo / fo.largo, x.corpo.alto / fo.alto], g = Math.cbrt(r[0] * r[1] * r[2]), sc = r.map((q) => q / g);
    const [X, Y, Z] = B.n, e = [X, 0, Y, 0, Z, 0]; B.d.forEach((q, w) => { if (q < 50) return; const a = w % X, j = (w / X | 0) % Y, z = w / (X * Y) | 0; e[0] = Math.min(e[0], a); e[1] = Math.max(e[1], a); e[2] = Math.min(e[2], j); e[3] = Math.max(e[3], j + 1); e[4] = Math.min(e[4], z); e[5] = Math.max(e[5], z); });
    const h = B.h * k, mm = (q) => +(q * h * 1e3).toFixed(2);
    D.push({ nome: B.cibo ?? v.cibo, modo: fo.modo, intero: B.intero, s: 1, n: B.n, h, sc, d: c(B.d), P: B.P.map(c), onda: B.onda, U: (B.U ?? 0) * k, fuga: B.fuga, Hz: B.Hz, R: x.forma.R, quote: B.quote, quanti: 1, pronto: true,
      mm: [mm((e[1] - e[0] + 1) * sc[0]), mm((B.intero ? e[3] - e[2] : 2 * e[3]) * sc[1]), mm((e[5] - e[4] + 1) * sc[2])],
      etichetta: `specie ${x.j}`, mare: `${s}/${p}`,
      righe: [['Nicchia', `${x.oggi}, livello ${x.livello.toFixed(1)}`], ['Corpo calcolato', `${fo.da} (${fo.cibo}, ${fo.modo === 'fermo' ? 'fermo' : 'nuota'})`], ['Taglia', `raggio ${nm(x.corpo.raggio * 1e3)} mm (corpo × ${nm(k)})`], ['Proporzioni', sc.map((q) => q.toFixed(2)).join(' × ') + ' rispetto alla nicchia'], ['Sorella', x.sorella == null ? 'nessuna' : `separata da ${nm(x.sorella)} Ma`], ['Specie nella nicchia', n.specie.toLocaleString('it-IT')]] });
    console.log(x.j, fo.da, 'raggio', (x.corpo.raggio * 1e3).toFixed(2), 'mm, scala', k.toFixed(2), 'proporzioni', sc.map((q) => q.toFixed(2)).join('×'));
  }
}
const L_ = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
fs.writeFileSync(out, L_('vasca.html').replace('<title>Mini vasca: un corpo per ogni cibo</title>', `<title>Vasca del pianeta ${s}/${p}</title>`).replace('/*DATI*/', () => JSON.stringify(D)).replace('/*VISTA*/', () => L_('vasca.js')));
for (const n of b.nicchie) console.log('  nicchia', n.nome, 'livello', n.livello.toFixed(1), 'specie', n.specie, n.forma ? 'corpo ' + (n.forma.da ?? n.forma.tipo) : '');
console.log(b.nicchie.length, 'nicchie,', D.length, 'specie con corpo; kB', (fs.statSync(out).size / 1e3) | 0);
