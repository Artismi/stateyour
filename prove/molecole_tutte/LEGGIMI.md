# Atlante molecolare: tutte le molecole — prova

Ogni molecola descritta da un grafo diventa visibile in 3D; le specie che la chimica dell'universo forma si aprono con un clic
(«specie dell'universo, qui»: la rete del punto guardato, o un'acqua prebiotica d'esempio). Le molecole stanno tutte **in potenza**
nelle regole (`molecole_reazioni.js`, `reazioni.js`): la rete ne forma di nuove a ogni generazione.

Nel campo dell'Atlante: un nome inglese (PubChem) · uno SMILES · `cid:2244` · un codice PDB · `ccd:ATP` · `cod:9008564` ·
un codice UniProt (AlphaFold DB) · `seq:`/`elica:`/`estesa:` + amminoacidi · `dna:` + basi · `esm:` + sequenza · `locale:` + sequenza.

| file | che cosa |
|---|---|
| `src/molecole_pdb/costruttore.js` (+ `.worker.js`) | grafo → 3D: geometria di distanza (ConformerGenerator) + MMFF94s, con **openchemlib-js 9.26.0** (cheminfo, **BSD-3-Clause**, `terzi/LICENZA_openchemlib.txt`, github.com/cheminfo/openchemlib-js). Ripiego: la forma VSEPR delle regole dell'universo (`molecole_forma.js`). Cache per grafo canonico (idcode di openchemlib) nel nodo `molecola-3d` del deposito. |
| `src/molecole_pdb/fonti.js` | le fonti, tutte nel deposito (si riaprono senza rete) |
| `src/molecole_pdb/sequenza.js` | proteine (NeRF, Engh–Huber, elica α o estesa β) e B-DNA di Arnott (basi di Olson et al. 2001, scheletro medio di 1BNA). **Geometria, non ripiegamento**: il ripiegamento vero di una proteina qualunque non si calcola qui. |
| `src/molecole_pdb/cristallo.js` | CIF con cella e simmetria → un pezzo di reticolo 2×2×2 |
| `src/molecole_pdb/universo.js` | le specie della rete del punto guardato (`window.__chimicaQui`, scritto da `mappa.js`) |

**Fonti e licenze dei dati:** PubChem (NCBI, PUG REST, dati pubblici) · RCSB PDB e Chemical Component Dictionary (wwPDB, CC0) ·
Crystallography Open Database (CC0) · AlphaFold DB (EMBL-EBI / Google DeepMind, CC-BY 4.0) · ESMFold (Meta AI, modello MIT;
servizio pubblico api.esmatlas.com, ESM Atlas CC-BY 4.0; il 2 dicembre 2026 rispondeva). Le strutture di AlphaFold, ESMFold e del
motore locale sono etichettate **«previste da un modello addestrato»**.

**Motore locale (facoltativo).** Nell'Atlante, «motore locale…» chiede un indirizzo (salvato in `localStorage`); l'app manda
`POST {"sequence": "MKT…"}` e accetta in risposta un PDB o un mmCIF. Su un PC con scheda NVIDIA (driver CUDA 12):
```
python -m venv boltz && . boltz/bin/activate && pip install boltz      # Boltz-1/2, MIT; pesi scaricati al primo uso
# un piccolo servizio che riceve {sequence}, scrive un FASTA, lancia `boltz predict x.fasta --output_format pdb` e rende il .pdb
```
In alternativa ColabFold locale (`localcolabfold`, Apache 2.0; `colabfold_batch x.fasta out/`) o OpenFold (Apache 2.0) dietro lo
stesso piccolo servizio. Qui non è installato niente.

**Prove.** `node strumenti/nodo.cjs test/test_molecole_tutte.mjs`: acqua, glicina, benzene, ATP, colesterolo in 3D con le
lunghezze di legame entro il 5% dei valori di Allen et al. (1987) (scarto massimo 0,1 / 1,5 / 0,3 / 2,5 / 3,4%); una specie della
rete dell'universo che si apre; DNA e proteina da sequenza; il salgemma dalla cella (Na–Cl 2,820 Å).
`NODE_PATH=/opt/node-tools/node_modules node strumenti/nodo.cjs prove/molecole_tutte/foto.mjs`: le foto (deviceScaleFactor 2)
`atp.png`, `colesterolo.png`, `specie_universo.png`, e la riapertura **senza rete** (ogni richiesta fuori da localhost
interrotta) di `ccd:ATP` e dell'ATP dal grafo, entrambe dalla memoria; `ccd:GTP`, mai vista, dice che non c'è la rete.

Non ancora: la forma A dell'RNA; rotameri ottimizzati; la COD e PubChem non rispondevano da qui al momento della prova
(il lettore della COD è provato su un CIF del salgemma scritto nel test).
