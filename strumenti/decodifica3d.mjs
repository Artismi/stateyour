// decodifica3d.mjs — da una forma al suo indirizzo, da riga di comando (src/forme/, FORME.md).
//
//   node strumenti/decodifica3d.mjs pezzo.stl                 l'indirizzo più corto, in Sculta-Pipe
//   node strumenti/decodifica3d.mjs forma.sculta              il bersaglio è un indirizzo: quanto si torna indietro
//   opzioni: --celle 40   la grana della lettura (celle sul lato più lungo)
//            --out f.sculta   scrive l'indirizzo in un file (Sculta lo trasforma in .glb / .step / .stl:
//                              sculta eval --strict --out pezzo.glb f.sculta)
//            --candidati      mostra anche gli altri candidati, in ordine di bit
import { readFileSync, writeFileSync } from 'node:fs';
import { leggiSTL } from '../src/forme/griglia.js';
import { decodificaSTL, decodificaIndirizzo } from '../src/forme/decodifica3d.js';

const arg = process.argv.slice(2), file = arg.find((a) => !a.startsWith('--') && !/^\d+$/.test(a));
const valore = (k) => { const i = arg.indexOf(k); return i >= 0 ? arg[i + 1] : undefined; };
if (!file) { console.error('uso: node strumenti/decodifica3d.mjs pezzo.stl|forma.sculta [--celle 40] [--out f.sculta] [--candidati]'); process.exit(2); }
const opzioni = valore('--celle') ? { celle: Number(valore('--celle')) } : {};

const t0 = performance.now();
const r = file.endsWith('.stl') ? decodificaSTL(leggiSTL(readFileSync(file)), opzioni) : decodificaIndirizzo(readFileSync(file, 'utf8'), opzioni);
const ms = performance.now() - t0;

console.log(r.testo);
console.log(`# famiglia ${r.famiglia}, asse ${r.asse}; somiglianza (IoU) ${r.iou.toFixed(3)}, ${r.errori} celle sbagliate su ${r.griglia.celle}`);
console.log(`# bit: indirizzo ${Math.round(r.bit.indirizzo)} + scarto ${Math.round(r.bit.residuo)} = ${Math.round(r.bit.totale)}; la forma nuda ${Math.round(r.bit.nudo)} (rapporto ${r.bit.rapporto.toFixed(3)})`);
console.log(`# grana dei numeri ${r.grana}, cella ${r.griglia.h.toPrecision(3)}, ${(ms / 1000).toFixed(1)} s`);
if (arg.includes('--candidati')) for (const c of r.candidati.slice(1)) console.log(`\n# ${c.famiglia}/${c.asse}: IoU ${c.iou.toFixed(3)}, ${c.bit} bit\n${c.testo}`);
if (valore('--out')) { writeFileSync(valore('--out'), r.testo); console.log(`# scritto ${valore('--out')}`); }
