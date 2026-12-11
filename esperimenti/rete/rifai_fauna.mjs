// Ricalcola la temperatura media e la fauna dell'isola nei dati salvati (senza rifare il pianeta).
import fs from 'node:fs'; import { faunaIsola } from './sandbox_pianeta.mjs';
for (const f of fs.readdirSync(new URL('./dati/', import.meta.url))) { const u = new URL('./dati/' + f, import.meta.url), D = JSON.parse(fs.readFileSync(u));
  const v = D.terre.map(([, g]) => g[3]).filter(Boolean); D.Tterra = v.reduce((a, x) => a + x.T, 0) / Math.max(1, v.length); D.nppTerra = v.reduce((a, x) => a + x.NPP, 0) / Math.max(1, v.length);
  const id = D.nome.split(' ')[1]; D.fauna = faunaIsola(`${D.pianeta}/isola ${id}`, D.pianeta, D.areaKm2, D.Tterra, D.g, D.nppTerra);
  fs.writeFileSync(u, JSON.stringify(D)); console.log(f, (D.Tterra - 273.15).toFixed(1), '°C, NPP', D.nppTerra.toFixed(0), 'g C, animali', D.fauna.length); }
