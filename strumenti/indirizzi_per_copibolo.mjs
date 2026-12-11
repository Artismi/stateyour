// Gli indirizzi 3D di tutte le cose disegnate, pronti per Copibolo (artista-osservatore / mader): per ogni parola di
// src/forme/dati/parole.json l'occhio legge il disegno tipico in pezzi (giudice in 3D) e se ne scrive l'indirizzo
// nella lingua dei pezzi e in Sculta-Pipe. Deterministico; nessuna IA. Scrive src/forme/dati/indirizzi.json.
// Uso: node strumenti/indirizzi_per_copibolo.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import * as M from '../src/forme/moscerino.js';
import { voto3d, lingua, testoPezzi } from '../src/forme/sagoma.js';
const dove = new URL('../src/forme/dati/', import.meta.url);
const dati = JSON.parse(readFileSync(new URL('parole.json', dove), 'utf8'));
const lette = JSON.parse(readFileSync(new URL('letture.json', dove), 'utf8')).letture;
const nome = (p) => p.normalize('NFD').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'forma';
const m = M.nasci('moscerino', null, { giudice: 'solido' }), cose = {};
for (const w of M.prepara(m, dati, Object.keys(dati.parole).sort())) {
  const pezzi = lette[w.parola]?.pezzi ?? M.leggi(m, w).pezzi, v = voto3d(pezzi, w.V, M.CUBI, w.n);
  cose[w.parola] = { en: dati.parole[w.parola].en, categoria: dati.parole[w.parola].categoria ?? null, immaginata: w.modi[v.immaginata ?? 0],
    bit: Math.round(v.bit * 10) / 10, iou: Math.round(v.iou * 1000) / 1000, pezzi: v.pezzi, lingua: lingua(v.pezzi, nome(w.parola)), sculta: testoPezzi(v.pezzi, w.n, nome(w.parola)) };
  process.stdout.write('.');
}
writeFileSync(new URL('indirizzi.json', dove), JSON.stringify({
  fonte: 'stateyour src/forme: letture dei disegni tipici (Quick, Draw! Dataset — Google, CC BY 4.0) con src/forme/lettura.js, giudice in 3D; strumenti/indirizzi_per_copibolo.mjs',
  unita: 'il disegno sta nel quadrato [-1, 1]; cx = orizzontale, cz = verticale (in alto è +), la profondità è y', cose }));
console.log(`\n${Object.keys(cose).length} cose`);
