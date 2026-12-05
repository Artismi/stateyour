// test_stessi_bit.mjs — LA DINAMICA HA GLI STESSI BIT SU DUE MOTORI: l'impronta (impronta_dinamica.mjs) calcolata da questo
// motore e da un secondo motore diverso (lanciato da qui: se questo è Electron, il node di sistema; se è node, Electron
// attraverso strumenti/nodo.cjs) dev'essere identica. Il secondo motore dev'essere davvero diverso (V8 diversi), o la prova
// non prova niente e fallisce.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const qui = path.dirname(fileURLToPath(import.meta.url)), imp = path.join(qui, 'impronta_dinamica.mjs');
const corri = (cmd, args, env) => { const r = spawnSync(cmd, args, { encoding: 'utf8', env: { ...process.env, ...env } }); if (r.status !== 0) throw new Error(r.stderr); return JSON.parse(r.stdout.trim().split('\n').pop()); };
const io = corri(process.execPath, [imp], process.versions.electron ? { ELECTRON_RUN_AS_NODE: '1' } : {});
const altro = process.versions.electron ? corri('node', [imp], { ELECTRON_RUN_AS_NODE: '' }) : corri('node', [path.join(qui, '../strumenti/nodo.cjs'), imp], {});
let ok = io.motore !== altro.motore;
console.log(`${ok ? 'ok ' : 'NO '} due motori diversi: ${io.motore} e ${altro.motore}`);
for (const k of ['periodica', 'aperta', 'rilassamento', 'volo', 'gabbia']) { const s = io[k] === altro[k]; console.log(`${s ? 'ok ' : 'NO '} ${k}: ${io[k]}${s ? '' : ` contro ${altro[k]}`}`); ok = ok && s; }
console.log(ok ? 'tutte le prove passano' : 'QUALCHE PROVA NON PASSA'); if (!ok) process.exit(1);
