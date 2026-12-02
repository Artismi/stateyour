# Atlante molecolare — prova

Molecole vere del Protein Data Bank dentro stateyour (menu › Lo spazio › «Atlante molecolare»; oppure `window.__atlante.apri('1HHO')`).
Vengono dal PDB (CC0), **non** dalla chimica dell'universo simulato; il moto è **dalla struttura, non una simulazione completa**.

- `src/molecole_pdb/pdb.js` — lettore mmCIF e PDB scritto a mano: atomi, elementi, catene, residui, struttura secondaria, legami
  (regole dei residui standard + distanze), nodi della rete elastica.
- `src/molecole_pdb/anm.js` (+ `anm.worker.js`) — modi normali ANM (Atilgan et al. 2001; Bahar et al. 2010), rc = 15 Å,
  tred2/tql2; oltre 360 nodi si prende un residuo ogni k.
- `src/molecole_pdb/resa.js` — WebGL2: sfere impostore con profondità esatta, ombra per atomo + SSAO, contorni e colori
  alla Illustrate (Goodsell, Autin, Olson 2019) con la tavolozza Okabe–Ito, ai pixel del dispositivo.
- `src/molecole_pdb/atlante.js` — il pannello: codice PDB (da RCSB, con cache), i 4 esempi, colori, moti, ampiezza, barra in nm.

Prove: `node strumenti/nodo.cjs test/test_molecole_pdb.mjs` (atomi giusti nei 4 esempi; 6 autovalori nulli; H·v = λ·v).
Foto: `NODE_PATH=/opt/node-tools/node_modules node strumenti/nodo.cjs prove/molecole_pdb/foto.mjs` (Chromium, deviceScaleFactor 2,
swiftshader: gli fps lì non dicono nulla della scheda video vera).

Non ancora: i nastri (cartoon), la prova con 100.000 atomi su una scheda vera, le membrane lipidiche esplicite.
