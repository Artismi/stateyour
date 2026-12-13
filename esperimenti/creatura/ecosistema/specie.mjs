// node specie.mjs <uscita.json> <cartella creature/>...: di ogni corpo calcolato misura ciò che serve all'ecosistema (dossier 24, passo 8).
// Per ogni corpo: cibo, R* (cibo minimo), spesa al secondo, carbonio del corpo, impronta sul fondo. Rivaluta il corpo salvato, senza farlo crescere.
import fs from 'node:fs'; import { creatura, VITA } from '../../../src/vita/creatura.js';
// opzioni T=… O2=…: rivaluta ogni corpo in quelle condizioni (teorema dell'inviluppo: un ottimo spostato di poco cambia R solo al secondo ordine)
const [out, ...resto] = process.argv.slice(2), qui = Object.fromEntries(resto.filter((a) => a.includes('=')).map((a) => [a.split('=')[0], +a.split('=')[1]])), cartelle = resto.filter((a) => !a.includes('=')), S = [];
for (const dir of cartelle) for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.json'))) {
  const b = JSON.parse(fs.readFileSync(`${dir}/${f}`, 'utf8')), stato = `${dir}/${f.replace('.json', '.stato')}`; if (!fs.existsSync(stato)) continue;
  const cibo = b.cibo ?? b.nome, modo = b.modo ?? 'nuota', fermo = modo === 'fermo', fine = 8, [X, Y, Z] = b.n;
  const r = creatura('cosmo 1/creatura/' + b.s, { fini: [5, fine], giri: [0, 0], stato: JSON.parse(fs.readFileSync(stato, 'utf8')), fermo, T: qui.T ?? b.T ?? 298.15, O2: qui.O2 ?? b.O2 ?? 1, lungo: X / fine, largo: Y / fine, alto: Z / fine, vita: cibo === 'preda' ? {} : { cibo, Vp: 0 } });
  const lati = fermo ? 1 : 2, h = r.h, tot = r.Rl * r.G * lati; let C = 0, e = [X, 0, Y, 0]; r.d.forEach((v, q) => { C += v; if (v > 0.5) { /* impronta: l'ombra del corpo sul fondo */ const i = q % X, j = ((q / X) | 0) % Y; e[0] = Math.min(e[0], i); e[1] = Math.max(e[1], i); e[2] = Math.min(e[2], j); e[3] = Math.max(e[3], j); } });
  const Cb = C * h ** 3 * VITA.carbonio * lati, impronta = fermo ? (e[1] - e[0] + 1) * (e[3] - e[2] + 1) * h * h : 0; // mol C; m² di fondo occupato (chi nuota non ne occupa)
  if (r.residuo > 1e-4) console.log('ATTENZIONE residuo', r.residuo, f); S.push({ nome: `${cibo}_${modo}_${b.s}${dir.includes('cibo') ? '_vecchio' : ''}`, cibo, modo, T: qui.T ?? b.T ?? 298.15, O2: qui.O2 ?? b.O2 ?? 1, da: { T: b.T ?? 298.15, O2: b.O2 ?? 1 }, R: r.R, tot, Cb, impronta, U: r.U, resa: r.resa });
  console.log(S.at(-1).nome.padEnd(26), 'R', r.R.toPrecision(3), 'spesa/carbonio al giorno', ((tot / Cb) * 86400).toPrecision(3), 'impronta mm²', (impronta * 1e6).toFixed(0));
}
fs.writeFileSync(out, JSON.stringify(S, null, 1));
