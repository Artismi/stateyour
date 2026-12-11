// suolo3d.mjs — un campione di suolo all'indirizzo, alla scala dei micron: granelli di minerale (tessitura del luogo),
// rivestimenti d'argilla, acqua nei pori (capillarità al potenziale matrico del luogo), la radice più vicina con le sue
// cellule e i peli, frammenti di sostanza organica, batteri delle gilde in microcolonie, ife, protisti. Quanti e quali
// viene da src/vita/microbioma.js; dove, dalle regole qui sotto. Unità del visore: 1 = 0,1 µm. Colori illustrativi.
import { assembla } from './visore_comune.mjs';
import { scenaMicro } from '../src/vita/micro3d.js';
import { writeFileSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { contestoPrato, contestoDelPianeta, contestoLuogo, contestoRiva } from '../src/camera/campione.js';

// IL CONTESTO (src/camera/campione.js): --luogo=prato (il prato di Terra di microbioma.js, con la vita) o --luogo=pianeta (il
// primo punto di terra asciutta del primo pianeta col mare e il vento del catalogo: minerali, clima, acqua e aria di là)
const luogo = process.argv.find((x) => x.startsWith('--luogo='))?.slice(8) ?? 'prato';
let C; if (luogo === 'pianeta') { const { mareColVento } = await import('../test/mare_col_vento.mjs'), { terraAsciutta } = await import('../test/terra_asciutta.mjs');
  const M = mareColVento(), S = { k: JSON.stringify(M.via), P: M.P, se: M.se, cl: M.cl, seme: M.P.origine }, PT = terraAsciutta(S);
  const pi = `cosmo ${M.via.cosmo}/galassia ${M.via.galassia}/stella ${M.via.stella}/pianeta ${M.via.pianeta}`; // i rami dell'indirizzo: --rami=abiogenesi,eucarioti
  const rami = Object.fromEntries((process.argv.find((x) => x.startsWith('--rami='))?.slice(7).split(',').filter(Boolean) ?? []).map((r) => [`${pi}/vita/${r}`, 1]));
  C = contestoDelPianeta(S, PT.lon, PT.lat, { tessera: PT.tessera, pianeta: pi, rami, indirizzo: `${pi}${Object.keys(rami).length ? ' [rami: ' + Object.keys(rami).map((k) => k.split('/').pop()).join(', ') + ']' : ''}/terra ${PT.lon.toFixed(4)},${PT.lat.toFixed(4)}/campione 1` }); }
else if (luogo === 'riva') C = contestoRiva(); // un solo campione: sabbia emersa, fondo sommerso, acqua di mare
else if (['sedimento', 'intestino', 'mare', 'neve'].includes(luogo)) C = contestoLuogo(luogo); // gli altri luoghi di microbioma.js
else C = contestoPrato();
const FINESTRA = Number(process.argv.find((x) => x.startsWith('--finestra='))?.slice(11) ?? 0) || null; // m: una finestra dentro il campione, sugli stessi granelli
const { dati, res, U, BOX, fuoco, voci, piuPiena } = scenaMicro(C, { luogo, FINESTRA });
const sc = BOX[0] / 2000; // le viste sono scritte per il lato di 200 µm
writeFileSync(new URL('./vista_suolo.html', import.meta.url), assembla(readFileSync(new URL('./vista_suolo.modello.html', import.meta.url), 'utf8')).replace('__DATI__', JSON.stringify(dati))
  .replace('`campo ≈ ${largo.toFixed(0)} nm`', '`campo ≈ ${(largo/' + U + ').toFixed(0)} µm`')
  .replace('paesaggio:{ta:[1000,620,-120],d:1500', `paesaggio:{ta:[${1000 * sc},${620 * sc},${-120 * sc}],d:${1500 * sc}`).replace('radice:{ta:[1000,250,-200],d:900', `radice:{ta:[${1000 * sc},${250 * sc},${-200 * sc}],d:${900 * sc}`)
  .replace('__CX__', fuoco[0].toFixed(0)).replace('__CY__', fuoco[1].toFixed(0)).replace('__CZ__', fuoco[2].toFixed(0)));
console.log(res.join(' | '), `| voci ${voci}, cella più piena ${piuPiena}`);
if (!process.argv.includes('--niente-immagini')) {
  const require = createRequire(import.meta.url), { chromium } = require('playwright');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const sole = process.argv.find((x) => x.startsWith('--vista='))?.slice(8);
  const NUM = { sedimento: 52, intestino: 54, mare: 56, neve: 58, riva: 60 }[luogo];
  const IMMAGINI = NUM ? [['paesaggio', `${NUM}_${luogo}_campione.png`], ['colonie', `${NUM + 1}_${luogo}_vicino.png`]] : luogo === 'pianeta' && conRadice ? (FINESTRA ? [['paesaggio', '50_pianeta_piante_finestra.png'], ['colonie', '51_pianeta_piante_vicino.png']] : [['paesaggio', '48_pianeta_piante.png'], ['radice', '49_pianeta_piante_radice.png']]) : luogo === 'pianeta' && FINESTRA ? [['paesaggio', '46_pianeta_crosta_finestra.png'], ['colonie', '47_pianeta_crosta_vicino.png']] : luogo === 'pianeta' ? [['paesaggio', '44_campione_pianeta.png'], ['colonie', '45_campione_pianeta_vicino.png']] : [['paesaggio', '41_suolo_campione.png'], ['colonie', '42_suolo_colonie.png'], ['radice', '43_suolo_radice.png']];
  for (const [vista, nome] of IMMAGINI) {
    if (sole && sole !== vista) continue;
    const pg = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 2 });
    pg.on('console', (m) => { if (!m.text().includes('GL Driver')) console.log('pagina:', m.text()); });
    await pg.goto('file://' + new URL('./vista_suolo.html', import.meta.url).pathname + '?t=0.3#' + vista, { timeout: 900000 });
    await pg.waitForFunction('window.__pronto === true', null, { timeout: 900000 });
    await pg.screenshot({ path: process.argv.find((x) => x.startsWith('--uscita='))?.slice(9) ?? `research_notes/Vita/immagini/${nome}` }); console.log(nome); await pg.close();
  }
  await b.close();
}
