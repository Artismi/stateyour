# Passaggio di consegne — avanguardia R&S (ramo `claude/dinamica-reversibile`)

Aggiornato dopo il filone resa fotografica (dossier 24). Albero pulito al commit indicato da `git log -1`.

## Regole del ramo (invariate)
- Push solo su `claude/dinamica-reversibile`. Il ramo principale `claude/nice-galileo-diiwk4` è del coordinatore (un'altra chat).
- Non toccare `src/camera/*`, né `bagno_pieno.js`, `bagno_pieno.worker.js`, `vista_pieno.js`. Nessun rebase finché il coordinatore
  non consegna il principale aggiornato. Gli agganci al pianeta li cabla il coordinatore.
- Codice solo in `src/dinamica/`; prove in `test/`, lanciate con `node strumenti/nodo.cjs test/<file>.mjs`.
- Leggi con fonte (autore, anno); nessun numero a mano; determinismo.
- Soglie fissate PRIMA di misurare e mai allargate. Una correzione della prova o della derivazione si dichiara nel dossier.
- Fonti marcate [letto] / [a memoria] / [misurato].
- Ogni consegna ha: un dossier in `research_notes/Ricerca e sviluppo/<n>_*.md`, una nota di commit in tre righe
  (Cosa fa / Come si aggancia / Cosa resta) e il codice.
- Tutto in italiano. Pochi token, solo le prove che servono a decidere.
- Ogni commit termina con:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` e
  `Claude-Session: https://claude.ai/code/session_017BM5Xjiq3Y71AG6TuNshDS`
- AlChemy e le reti chimiche sono anche nel campo della chat Vita (ramo `claude/vita`): qui valgono solo come misure di
  confronto, il modello della chimica che porta alla vita è di Vita.
- Le serie lunghe vanno lanciate con `setsid nohup … &`, perché i lavori in background vengono uccisi dopo 2 ore.
- L'hook di arresto chiede di fare commit e push delle modifiche, di solito i dati in `strumenti/misure`.

## Dossier e moduli (tutti pubblicati)
| Dossier | Modulo | Stato |
|---|---|---|
| 5 §7–§8 | Box2D versata, MPM collasso, μ(I) | chiuso (esiti sotto) |
| 6 | reazioni nel bagno (Doi, Smoluchowski) | chiuso; serie R1 ridotta NON rilanciata dopo l'arresto (0 righe) |
| 8 | indice di assemblaggio | chiuso |
| 9 | Priority-Flood, D∞ | chiuso (D∞ cono: errore cresce con la risoluzione, dichiarato) |
| 10 | AlChemy | chiuso; 4 corse su 10 a 1e6 urti, le altre 6 non rilanciate (decisione: confronto, è campo di Vita) |
| 11 | Lenia su GPU | chiuso |
| 12 | sedimenti (fondo, sospensione, Engelund–Hansen) | chiuso (S2 fallita, dichiarata) |
| 13 | carsismo PWP | chiuso |
| 14 | agganci e regola dei costi (leggi chiuse lontano, motori vicino) | chiuso |
| 15 | terra solida | §1–§12 chiusi, §11 = tabella agganci per il coordinatore; §13 = in corso |

### Dossier 15 — moduli in `src/dinamica/`
| File | Contenuto | Prove |
|---|---|---|
| flessione.js | piastra elastica FFT, PIASTRA (E 70 GPa, ν 0,25, Te = isoterma 450 °C, Watts 1978), spessoreElastico(età) | F1 F2 passano |
| versanti.js | diffusione non lineare di Roering 1999 (K 0,0032, Sc 1,25), frane istantanee | V1 passa |
| conduzione.js | calore 1D implicito, radiogenico, avvezione; erf; OCEANO, CONTINENTE (T&S cap. 4) | E1 G1 G2 passano; **G3 NON passa** |
| metamorfismo.js | Al₂SiO₅ (Pattison 1992); facies() **DEBOLE** (solo note universitarie) | M1 passa (solo trascrizione) |
| lava.js | corrente viscosa (Huppert 1982, η_N derivato 0,71466), Bingham opzionale | L0 L1 passano |
| magma.js | viscosità GRD 2008, Einstein–Roscoe, soglia di Bingham, camera di Gudmundsson, raffreddamento PyFLOWGO, compressibilità | G1 B1 passano (B1 dura 100 s); raffreddamento non provato |
| ghiaccio.js | SIA Glen n = 3, Halfar, A(T) di Cuffey e Paterson, scivolamento di Weertman ed erosione (Cook 2020) nel passo | I0 I1 I2 passano; **I3 I4 scritte, non concluse** |
| vento.js | soglia e portata di saltazione (Kok 2012) | nessuna prova (formule chiuse) |

## Ultimo filone: resa fotografica delle Dolomiti (dossier 24)
Tutto è in `research_notes/Ricerca e sviluppo/24_resa_fotografica_e_roccia.md`: metodo, comandi, misure LiDAR, tentativi
falliti e lavoro aperto. In sintesi:
- **Moduli**:
  - `src/dinamica/amplifica.js`: rilievo ibrido, gradoni, falde;
  - `src/dinamica/scenografia.js`: canaloni, nicchie, torri e guglie pesati dai processi;
  - `src/dinamica/resa.js`: con `foto=1`, roccia come campo di distanza (placche, fratture finite, rete eterogenea, età
    della superficie) e atmosfera.
- **Strumenti**: `strumenti/amplifica.mjs`, `strumenti/resa_dem.mjs` (CAMERA=piede, SOLE_AZ/ALT), `strumenti/esemplari.py`,
  `strumenti/rugosita_pareti.py`.
- **Vincolo dell'utente**: solo codice procedurale; foto e LiDAR per misurare, mai copiati. L'utente vuole risposte brevi,
  niente giri a vuoto, e un'immagine a ogni passo.
- **Prossimo passo**: spezzare l'ondulazione liscia di 20–100 m della forma di base ("tenda"); misurare l'RMS della parete
  resa contro il LiDAR (prova da scrivere, soglia fissata prima).
- **Dati fuori dal repo** (possono sparire), in /tmp/claude-0/s/159991626620/scratchpad:
  - `lidar/*.tif`, `lidar/esemplari5.bin`
  - `foto/`
  - `amp31.json` (rilievo di riferimento; si rigenera col comando del dossier 24 §2)
- Render: 8–10 minuti, uno alla volta (due insieme esauriscono la memoria), lanciati con `setsid nohup`.

## Lavoro aperto (filoni precedenti), in ordine
1. **G3** (`test/test_conduzione.mjs`). La prova chiede y_L(80 Ma) = 116 ± 0,5 km e il modulo dà 116,88.
   - Cause sospette, non verificate: T&S arrotondano 2,32 (il valore esatto è 2·erf⁻¹(0,9) = 2,326), e non si sa quale anno usino in secondi.
   - Rileggere eq. 4.126 e il testo vicino nel PDF: https://sseh.uchicago.edu/doc/Geodynamics_Turcotte_Schubert.pdf.
   - Si può correggere la derivazione della prova (dichiarandolo), non allargare la soglia.
2. **I3 / I4** (`test/test_ghiaccio.mjs`): Vialov 1D derivato e residuo con scivolamento.
   - La prima corsa esplodeva: con H = 0 si ha D = 0, quindi il passo usato era dtMax = 1e9 anni. Ora il passo ha un tetto di 10 anni.
   - La corsa successiva è stata interrotta per la pausa, prima del risultato. Verificare quanto dura: se è lenta,
     ridurre nc o usare un passo più largo dichiarato.
3. Raffreddamento della lava (magma.js `raffreddamento`): manca una prova decisiva e il collegamento con lava.js (T per cella, τ0(T, φ)).
4. Facies da un manuale (Winter, Bucher e Grapes, Yardley): finora nessuna copia leggibile; restano DEBOLI.
5. Velocità: lava e ghiaccio vicini all'osservatore sono lenti in CPU. Servono un passo implicito o WGSL come in lenia.js.
6. Dune (perturbazione di sforzo di Kroy), non iniziate.

## Serie e misure
- **μ(I)**, `collasso_mpm_muI.jsonl`: 7 corse su 8 registrate.
  - Esito: M3′ passa per a ≤ 1,5 e non passa per a ≥ 3 (esponente 0,96 contro 2/3). Dossier 5 §8.3.
  - La corsa a = 8 era ancora in esecuzione alla pausa (processo staccato). Se finisce, rifare l'analisi con
    `node strumenti/nodo.cjs strumenti/analisi_collasso.mjs misure/collasso_mpm_muI.jsonl 1/32`.
- **Versata a portata bassa**: completa.
  - Analisi in `strumenti/analisi_versa_7b.mjs`; esito ufficiale P5′ in dossier 5 §7.4.1.
  - Anche P5′ è ingannata dalle σ grandi. Il piano vero è a Q ≤ 2,5, con angolo sopra θ_M di 4–9°.
- Nessuna nuova serie senza una domanda del coordinatore.

## Materiale fuori dal repository (può sparire)
- PDF scaricati, con il testo estratto, in /tmp/claude-0/s/159991626620/scratchpad/{dl,d1,d3,d4}
  - PyFLOWGO: dl/c.txt
  - T&S, Pattison 1992, Kok 2012, Herman e Braun 2008
- Il capitolo di Parker usato per i sedimenti è in /tmp/claude-0/s/159991626620/scratchpad/parker/out
- Cloni esterni: /home/user/mathis-group/alchemy, /home/user/esterni/Lenia.
