// Calcola l'ambiente di un seme e lo salva in esperimenti/rete/dati/seme_<s>.json. Uso: node esperimenti/rete/sandbox_dati.mjs <s>
import { isolaDelSeme } from './sandbox_pianeta.mjs';
import fs from 'node:fs';
const s = +process.argv[2], t = Date.now(), I = isolaDelSeme(s);
fs.mkdirSync(new URL('./dati/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL(`./dati/seme_${s}.json`, import.meta.url), JSON.stringify(I));
console.log('seme', s, I.nome, 'terra', I.terre.length, 'area', Math.round(I.areaKm2), 'km²', 's', ((Date.now() - t) / 1e3) | 0);
