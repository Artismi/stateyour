// test_mpm_gpu.mjs — MLS-MPM SABBIA SU WEBGPU CON ATOMICI INTERI (compito 5; soglie nel dossier research_notes/Ricerca e
// sviluppo/5_grani_frane.md §3). M1: due corse uguali e due con l'ordine delle particelle mescolato danno lo stesso stato
// finale bit per bit (la somma intera sulla griglia non dipende dall'ordine). M2: zero saturazioni della virgola fissa.
// Gira su Chromium (Playwright) con WebGPU su SwiftShader; l'impronta scritta qui vale per SwiftShader: su una GPU vera
// log/exp/sqrt di WGSL possono arrotondare diversamente (M1 vale lo stesso, l'impronta no). Lento: ~1 min.
import { execFileSync } from 'node:child_process';
let ok = true; const prova = (nome, c, info = '') => { console.log(`${c ? 'ok ' : 'NO '} ${nome} ${info}`); if (!c) ok = false; };
const corsa = (...x) => JSON.parse(execFileSync(process.execPath, [new URL('../strumenti/collasso_mpm.mjs', import.meta.url).pathname, '1', 'ris=8', 'phi=21.3', ...x], { encoding: 'utf8' }));
const r = [corsa(), corsa(), corsa('permuta=1'), corsa('permuta=2')];
prova('M1 due corse uguali', r[0].impronta === r[1].impronta, `${r[0].impronta} ${r[1].impronta}`);
prova('M1 ordine mescolato (semi 1, 2)', r[2].impronta === r[0].impronta && r[3].impronta === r[0].impronta, `${r[2].impronta} ${r[3].impronta}`);
prova('M2 nessuna saturazione', r.every((x) => x.saturazioni[0] === 0 && x.saturazioni[1] === 0), JSON.stringify(r.map((x) => x.saturazioni)));
if (r[0].gpu === 'swiftshader') prova('impronta su SwiftShader', r[0].impronta === 'a86d0c13', r[0].impronta);
if (!ok) process.exit(1);
