// Impacchetta la sandbox in un solo file: esperimenti/rete/sandbox.html (dati dei semi e codice dentro).
// Uso: node esperimenti/rete/costruisci_sandbox.mjs [percorso di esbuild]   (esbuild: npm i --no-save esbuild)
import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
const eb = process.argv[2] ?? 'esbuild', qui = new URL('.', import.meta.url).pathname;
for (const [app, src, out] of [['sandbox_app.mjs', 'sandbox.src.html', 'sandbox.html'], ['sandbox3d_app.mjs', 'sandbox3d.src.html', 'sandbox3d.html']]) {
  const js = execFileSync(eb, [qui + app, '--bundle', '--format=iife', '--minify', '--target=es2020', '--loader:.json=json'], { maxBuffer: 1 << 28 }).toString();
  const html = fs.readFileSync(qui + src, 'utf8').replace('/*APP*/', () => js.replace(/<\/script/g, '<\\/script'));
  fs.writeFileSync(qui + out, html); console.log(out, (html.length / 1024).toFixed(0), 'kB'); }
