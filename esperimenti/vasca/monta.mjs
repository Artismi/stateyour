// monta.mjs — unisce i moduli veri di stateyour, la vasca e i capostipiti in una pagina sola: node monta.mjs [quanti]
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { SCELTE } from './motore.mjs';
const R = 'C:/Users/Acer/Documents/stateyour-metodo/src/vita/', fatti = new Set(), ordine = []; SCELTE.predazione.push('ROTTURA');
const nome = (f) => 'm_' + path.basename(f, '.js'), leggi = (f) => fs.readFileSync(f, 'utf8').replace(/\r/g, '');
async function modulo(f, pila = []) {
  f = path.resolve(f); if (fatti.has(f)) return; if (pila.includes(f)) throw new Error('ciclo ' + f); const esporta = [];
  let t = leggi(f); for (const x of t.matchAll(/^import\s*\{[^}]*\}\s*from\s*'([^']+)'/gm)) await modulo(path.resolve(path.dirname(f), x[1]), [...pila, f]);
  t = t.replace(/^import\s*\{([^}]*)\}\s*from\s*'([^']+)';?/gm, (_, n, d) => { const g = path.resolve(path.dirname(f), d); return `const {${n.replace(/\s+as\s+/g, ':')}}=${nome(g)};`; });
  t = t.replace(/^export\s+(const|let|function\*?|async function|class)\s+([\w$]+)/gm, (_, k, n) => `${k} ${n}`);
  t = t.replace(/^export\s*\{([^}]*)\};?/gm, (_, n) => { if (/ as /.test(n)) throw new Error('rinomina in ' + f); return ''; });
  esporta.push(...Object.keys(await import('file:///' + f.replace(/\\/g, '/')))); // l'elenco vero: regge anche «export const a = 1, b = 2»
  if (/^(export|import) /m.test(t)) throw new Error('resta un import/export in ' + f);
  t = t.replace(/import\.meta\.url/g, "''").replace(/^\s*\/\/.*$/gm, '').replace(/^\s*\/\*\*[\s\S]*?\*\/\s*$/gm, '').replace(/\n\s*\n+/g, '\n');
  fatti.add(f); ordine.push(`const ${nome(f)}=(()=>{${t}\nreturn {${[...new Set(esporta)].join(',')}};})();`);
}
for (const f of Object.keys(SCELTE)) await modulo(R + f + '.js');
const locale = (f) => leggi(f).replace(/^import .*$/gm, '').replace(/^export /gm, '').replace(/^\s*\/\/.*$/gm, '');
const motore = `${ordine.join('\n')}\nconst M={serie:m_eredita.serie,${Object.entries(SCELTE).flatMap(([f, n]) => n.map((k) => `${k}:m_${f}.${k}`)).join(',')}};\n${['spazio.js', 'veloce.js', 'animale.js', 'pelle.js'].map(locale).join('\n')}`;
// capostipiti: il migliore di ogni isola evoluta (evolvi.mjs)
const { M: Mn } = await import('./motore.mjs'), An = await import('./animale.js');
const c = fs.readdirSync('.').filter((f) => /^evo_\d+\.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(f))).sort((a, b) => a.k - b.k).filter((x) => x.k < 99 && x.p.scatto < 2.5 && fs.existsSync(`tubo_${x.k}.json`)).slice(0, +(process.argv[2] ?? 14)); // fuori chi si muove ancora a scatti (soglia della vasca)
for (const x of c) { x.gen = JSON.parse(fs.readFileSync(`occhi_evo_${x.k}.json`)).gen; const g = Float64Array.from(x.gen), sv = An.cresci(Mn, g); x.p.riposo = Mn.corpoSviluppo(g, sv).c.x.flat(); x.p.occhi = An.occhiDi(Mn, g, sv, x.p.riposo, x.p.est); x.p.spesa += x.p.occhi.reduce((s, o) => s + o.spesa, 0);
  x.gen = [...x.gen, ...JSON.parse(fs.readFileSync(`tubo_${x.k}.json`)).g]; const X = Array.from({ length: x.p.riposo.length / 3 }, (_, i) => x.p.riposo.slice(3 * i, 3 * i + 3)), t = An.tuboDi(Mn, Float64Array.from(x.gen), sv, [Math.cos(x.p.verso), Math.sin(x.p.verso), 0], x.p.v, x.p.R, x.p.spesa); if (!t?.dati.regge) { x.via = true; continue; }
  x.p.tubo = t.dati; x.p.spesa += t.spesa; x.p.lumi.push(...An.ancora(t.fori, x.p.est, X)); }
for (let i = c.length - 1; i >= 0; i--) if (c[i].via) { console.log('non si mantiene:', c[i].k); c.splice(i, 1); }
console.log('capostipiti', c.map((x) => x.k).join(' '));
for (const x of c) { const n = 3 * x.p.n, q = x.p.q.map((v) => Math.round(v * 5e4)); x.p.q = q.map((v, i) => (i >= n ? v - q[i - n] : v)); x.p.siti.forEach((s) => { s.strati = s.strati.map((y) => [y.t, y.A, y.mat, y.rho]); }); }
const dati = JSON.stringify(c, (k, v) => (typeof v === 'number' && !Number.isInteger(v) ? +v.toPrecision(5) : v));
const pagina = ['vasca.js', 'grafica.js', 'avvio.js'].map(leggi).join('\n'); let h = leggi('pagina.html');
const pacco = zlib.gzipSync(JSON.stringify({ dati, motore, lavoratore: leggi('lavoratore.js'), pagina }), { level: 9 }).toString('base64'); h = h.replace('__PACCO__', () => pacco);
fs.writeFileSync('../vasca_viva.html', h); fs.writeFileSync('prova_motore.js', motore); fs.writeFileSync('prova_pagina.js', pagina);
console.log('kB: pagina', (h.length / 1e3).toFixed(0), 'dati', (dati.length / 1e3).toFixed(0), 'motore', (motore.length / 1e3).toFixed(0));
