// node specie2.mjs <uscita.json> <cartella creature/>... [T=…] [O2=…]: misura ogni corpo salvato (misura_corpo.js), se chiesto in
// condizioni nuove, senza farlo crescere. Ogni voce porta `file`: da lì la biosfera rivaluta il corpo per ogni specie.
import fs from 'node:fs'; import { misuraCorpo } from '../../../src/vita/misura_corpo.js';
const [out, ...resto] = process.argv.slice(2), qui = Object.fromEntries(resto.filter((a) => a.includes('=')).map((a) => [a.split('=')[0], +a.split('=')[1]])), S = [];
for (const dir of resto.filter((a) => !a.includes('='))) for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.json'))) {
  const file = `${dir}/${f.replace('.json', '')}`; if (!fs.existsSync(file + '.stato')) continue;
  const b = JSON.parse(fs.readFileSync(file + '.json', 'utf8')), m = misuraCorpo(b, JSON.parse(fs.readFileSync(file + '.stato', 'utf8')), qui);
  S.push({ nome: `${m.cibo}_${m.modo}_${b.s}${dir.includes('cibo') ? '_vecchio' : ''}`, file, ...m });
  console.log(S.at(-1).nome.padEnd(26), 'R', m.R.toPrecision(3), 'spesa/carbonio al giorno', ((m.tot / m.Cb) * 86400).toPrecision(3), 'impronta mm²', (m.impronta * 1e6).toFixed(0));
}
fs.writeFileSync(out, JSON.stringify(S, null, 1));
