// node raduna.mjs <cartella> <uscita.html> [mutato]: LA VASCA DELLE SPECIE DEL PIANETA. Passo 3 di 3: le voci selezionate (o, con «mutato», quelle appena mutate).
import fs from 'node:fs';
const [dir, out, quali] = process.argv.slice(2), { pianeta, lavori } = JSON.parse(fs.readFileSync(dir + '/lavori.json', 'utf8')), coda = quali === 'mutato' ? '.mutato.json' : '.json';
const D = lavori.map((L) => `${dir}/voci/${L.j}${coda}`).filter((f) => fs.existsSync(f)).map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
const L_ = (f) => fs.readFileSync(new URL('../vasca/' + f, import.meta.url), 'utf8'), m = lavori[0]?.mare ?? '';
fs.writeFileSync(out, L_('vasca.html').replace('<title>Mini vasca: un corpo per ogni cibo</title>', `<title>Le specie del pianeta ${m}: ${pianeta.specieAnimali.toLocaleString('it')} animali in ${pianeta.animali} nicchie</title>`).replace('/*DATI*/', () => JSON.stringify(D)).replace('/*VISTA*/', () => L_('vasca.js')));
console.log(D.length, 'specie nella vasca; kB', (fs.statSync(out).size / 1e3) | 0);
