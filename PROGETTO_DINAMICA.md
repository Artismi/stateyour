# Progetto: la dinamica (far muovere davvero il mondo)

Ramo `claude/dinamica-reversibile`, che parte da `fb89165` di `claude/nice-galileo-diiwk4`. Non tocca il lavoro di quel ramo: aggiunge solo file nuovi. Le fonti sono in `research_notes/Piste della simulazione fisica/`: il compendio di NotebookLM e la mia lettura critica.

## Decisioni dell'utente (4 dicembre 2026)
1. **Il tempo è una coordinata del mondo:** vista = f(indirizzo, zoom, t). Per ogni fenomeno si sceglie il regime più alto possibile:
   - **A. forma chiusa in t;**
   - **B. equilibrio statistico** campionato per (indirizzo, epoca);
   - **C. dinamica locale a finestre.** Parte da B, procede a passo fisso, con interi, reversibile e riproducibile bit per bit.
2. **Motori fisici esterni con licenza aperta ammessi:** Box2D v3, Box3D, Jolt in WebAssembly.
3. **Parametri ricavati dai dati osservati, con fonte, ammessi,** anche con simulatori differenziabili.
4. **La vita** si cerca per la strada chimica → reti autocatalitiche → protocellule, non con regole inventate (Lenia, Particle Life).

## Passi
1. **Fatto: bagno molecolare reversibile.** È in `src/dinamica/mw_reversibile.js`:
   - acqua mW (Molinero e Moore 2009) con le forze esatte;
   - leapfrog a interi di Levesque e Verlet (1993);
   - passo di 10 fs, quello della fonte;
   - stato iniziale preso dalla scatola d'equilibrio già nel progetto, con velocità di Maxwell–Boltzmann dal nome del luogo.

   La prova è `test/test_dinamica_reversibile.mjs` e controlla:
   - forze uguali al gradiente dell'energia;
   - 100 passi avanti e 100 indietro danno uno stato identico bit per bit;
   - stessi bit per lo stesso luogo;
   - deriva dell'energia sotto la fluttuazione termica;
   - temperatura entro 3σ canonici.

   Costo: circa 24 ms per passo con 1000 molecole su un filo (node 22).

   Le liste dei vicini di Verlet (1967) danno lo stesso risultato bit per bit e lo rendono 6 volte più veloce. Con lo spazio aperto (`L = 0`) le molecole di contorno sono ferme: fanno forza ma non si muovono.

   **Collegato all'app.** I file sono `src/dinamica/bagno_mw.js` e `src/molecole_pdb/bagno_pieno.worker.js`.
   - **Dove si muove.** Nelle celle col centro entro 0,6 del raggio del moto più mezza cella, e con tutte le 26 vicine già caricate, l'acqua liquida segue le forze di mW: un passo di 10 fs per fotogramma.
   - **Il contorno.** È fatto dalle molecole d'acqua delle celle vicine, ferme nella loro casa. Lo stato di una cella dopo k passi è una funzione pura di (luogo, cella, k).
   - **Il rilassamento.** Le molecole impacchettate da `bagno_pieno.js` non sono nella struttura dell'acqua: accesa la dinamica, la cella si scalderebbe a circa 1700 K. Prima della dinamica reversibile c'è quindi un rilassamento deterministico (termostato isocinetico, Woodcock 1971), a blocchi di 1 ps, che si ferma quando l'energia smette di scendere oltre il suo errore: nel mare circa 400 passi. Si fa un passo per fotogramma: si vede l'acqua che si assesta, e il filo non si ferma mai.
   - **Prova:** `test/test_bagno_mw.mjs`, nel mare della prova del bagno. Controlla stessi bit, reversibilità dopo il rilassamento, temperatura entro 3σ e nessuna molecola troppo vicina.
   - **Costo.** Il filo del moto passa da circa 37 a circa 85 ms per fotogramma, con fino a 19 celle in dinamica. Il disegno non rallenta, perché è un altro filo, ma il moto si aggiorna circa 12 volte al secondo invece di circa 27.

   **Limiti dichiarati:**
   - **Ioni Na⁺ e Cl⁻: fatti.** Usano il modello senza cariche di DeMille e Molinero 2009, con i parametri letti nella Tabella 1 di Fatemi e Foroutan 2016, che lo riporta. La lettura della tabella è dichiarata in `mw_legge.js`.
     - Prova: `test/test_ioni_mw.mjs`. Controlla gradiente, reversibilità ed energia.
     - Primo picco Cl–acqua: 3,25 Å, contro i 3,2 Å misurati (Ohtaki e Radnai 1993).
     - Primo picco Na–acqua: 2,25 Å, contro i 2,4 Å misurati: da capire se è il modello o la lettura della tabella.
     - Nel mare la cella resta a 279,9 K, contro i 277,9 K del luogo.
     - Le altre specie disciolte (bicarbonato, Mg²⁺, SO₄²⁻, i gas) non entrano ancora.
   - L'orientamento resta l'agitazione di prima.
   - **Regime B, fatto.** I centri delle molecole dei liquidi d'acqua ora sono i siti della scatola d'equilibrio di mW (`acqua_mw.js`), ripetuta in tutto lo spazio come un reticolo, con uno scarto del luogo e scalata alla densità della fase (`bagno_pieno.js`, `sitiAcqua`). Nel mare la cella resta a 282 K contro i 278 K del luogo; prima era 310 K, poi 292 K. Il rilassamento resta, perché l'impacchettamento sposta un poco i centri per far posto agli ioni e alle pareti. `test_bagno_pieno` passa. Limite: la scatola si ripete ogni circa 3 nm.
   - Fra due celle il bordo è il contorno fermo dell'altra.
   - Il resto del moto del bagno (gas, solidi, ioni) è ancora quello con i numeri a mano.

2. **Da fare: la prova col motore dell'app.** Lanciare `node strumenti/nodo.cjs test/test_dinamica_reversibile.mjs`; qui non è stato possibile perché mancava `node_modules`. `Math.exp` può cambiare nell'ultimo bit fra motori: la reversibilità resta esatta, ma per avere gli stessi bit su motori diversi serve il lavoro aperto 4 di `PASSAGGIO.md` (funzioni matematiche in JS puro).
3. **Fatto: il tempo come coordinata.**
   - **Regime A.** Esisteva già: il motore 3D (`src/tre/nucleo.js`) ha `N.tempo.t` in secondi dell'universo, e le orbite sono formule dirette del tempo (`spazio3d.js`, `corpiSistema`).
   - **Il bagno** ha ora il suo orologio fine, τ in femtosecondi da quando si entra nel luogo. Non usa i secondi dell'universo perché, intorno a 10⁹ s, la virgola mobile non distingue i femtosecondi.
   - **Le finestre.** Lo stato delle celle in dinamica è una funzione di τ. Il tempo è diviso in finestre di 20 ps; ognuna parte dall'equilibrio con velocità proprie, si rilassa e poi va avanti o indietro esattamente. Al confine fra due finestre le molecole tornano a una nuova configurazione d'equilibrio: è un salto, dichiarato.
   - **Moto troppo veloce.** Se τ salta più di una finestra in un fotogramma, si disegna lo stato d'equilibrio.
   - **Gli idrogeni.** Vengono dalla dinamica: ogni molecola volge i due O–H verso le due vicine più prossime, i legami a idrogeno che dona.
   - **Tutto il resto del moto del bagno in forma chiusa** (`src/dinamica/moto_chiuso.js`): è funzione pura di τ, senza storia, quindi uguale avanti, indietro, in pausa e da qualunque strada. **Numeri a mano tolti nell'acqua:** nelle fasi liquide d'acqua la gabbia e l'attrito sono misurati dalla dinamica di mW (`strumenti/moto_acqua.mjs` genera `src/dinamica/moto_acqua.js`):
       - la frequenza di Einstein del liquido, Ω₀ = √(⟨F²⟩/(3mkT)) = 128 cm⁻¹;
       - D = 5,9·10⁻⁵ cm²/s dallo spostamento quadratico medio, contro i 6,5·10⁻⁵ di Molinero e Moore 2009;
       - γ = kT/(mD) = 1/43 fs;
       - σ = v_termica/Ω₀ = 0,15 Å, contro gli 0,3 Å messi a mano prima.

       **Restano a mano:**
       - la librazione fuori dall'acqua liquida (0,35 rad); nell'acqua liquida ora σθ = √(kT/(I·ω_L²)) con I medio vero e ω_L = 486 cm⁻¹ (arXiv:1909.10632; la banda è larga, fino a ~665 cm⁻¹ in altre letture: σθ fra 0,12 e 0,16 rad);
       - nei gas, la media semplice di σ ed ε nelle miscele (dichiarata); le specie senza costanti critiche tengono i valori di prima (σ = 3 Å, 1/500 fs);
       - gli altri liquidi e le reti (0,3 e 0,12 Å);
       - θ_E dei solidi senza moduli elastici in tabella (quarzo, feldspati, ossidi di ferro, carbonati diversi dalla calcite, ghiaccio, argille): 0,8·500 K;
       - per i soluti nell'acqua uso la stessa Ω₀ e lo stesso γ dell'acqua.

       Ω₀ e D ora dipendono da T: misurati con mW a sette temperature (260–380 K, 30 ps ciascuna, volume di 298 K) e adattati con ln D = a − b/T e Ω₀ lineare in T (`strumenti/moto_acqua.mjs`, `motoAcqua(T)`); energia d'attivazione di mW 8,7 kJ/mol; fuori da 260–380 K si tiene il capo.
     - **Agitazione nella gabbia.** Le molecole fuori dalla dinamica seguono il processo stazionario dell'oscillatore di Langevin, scritto col metodo spettrale di Rice (1944): 4 componenti, con la varianza esatta.
     - **Gas.** Rotazione libera, con velocità angolare di Maxwell–Boltzmann.
     - **Solidi.** Oscillatori di Einstein.
     - **Corpi non inclusi nella dinamica** (bicarbonato, gas sciolti): nelle celle in dinamica restano nella loro casa.
   - **Tasti** (`vista_pieno.js`, `orologio`): p mette in pausa, «.» va più veloce, «,» più lento; oltre il più lento si va all'indietro. Velocità da −3000 a 3000 fs al secondo; si parte da 300.
   - **Prova:** `test/test_tempo_bagno.mjs`.
     - Avanti e indietro danno lo stesso disegno bit per bit.
     - In pausa il disegno resta fermo.
     - Due strade diverse verso lo stesso τ danno lo stesso disegno.
     - Con un salto di tre finestre le molecole tornano a casa.
   - **Da fare:**
     - (fatto) passare `tempoMondo` dove il bagno si monta e riportare l'istante al mondo quando si esce: `src/tempo/quando.js` (il «quando» di chi guarda, uno per tutte le viste; prova `test/test_istante_bagno.mjs`);
     - (fatto) rendere funzioni di τ l'agitazione e le vibrazioni dei solidi.
     - Limite: tornare indietro dentro il rilassamento di una cella fa ricominciare la sua finestra, e lo stato insegue τ a 6 passi per fotogramma.
4. **Grani e frane** con un motore rigido deterministico (Box2D v3, Box3D o Jolt in WebAssembly). Prova: l'angolo di riposo deve uscire dall'attrito misurato.
5. **Materia continua su GPU:** MPM con atomiche intere (deterministico).
6. **Raccordo tra le scale (HMM):** viscosità e diffusione misurate dal bagno e passate ai pori.

### Il volo libero dei gas (`src/dinamica/volo_gas.js`, prova `test/test_volo_gas.mjs` e caso «aria» in `test/test_tempo_bagno.mjs`)
- Al posto della gabbia di 3 Å e dell'attrito di 1/(500 fs): tratti rettilinei alla velocità di Maxwell–Boltzmann, interrotti da urti con tempo medio τc = m·D/(kT).
- D è la diffusione di Chapman ed Enskog, con l'integrale d'urto di Neufeld, Janzen e Aziz (1972). σ ed ε vengono dalle costanti critiche già nel progetto: σ = 2,44·(Tc/Pc)^(1/3), ε/k = 0,77·Tc (Bird, Stewart e Lightfoot 1960). La densità è quella vera della fase.
- Azoto a 298 K e 1 atm: D = 0,188 cm²/s, contro circa 0,2 misurati [a memoria]; τc ≈ 212 ps, libero cammino ≈ 1100 Å, cubo della molecola a = 34 Å.
- Funzione pura del tempo: stesse finestre della dinamica (20 ps), ognuna parte da una posizione d'equilibrio; lo spostamento si ripiega nel cubo a = n^(−1/3).
- Limiti dichiarati: salti al ripiegamento e all'inizio di ogni finestra; le molecole non si urtano fra loro né con le pareti; i tempi fra gli urti sono quelli medi della legge.

### La vibrazione dei solidi dall'elasticità (`src/dinamica/debye_minerali.js`, prova `test/test_debye_minerali.mjs` e caso «roccia» in `test/test_tempo_bagno.mjs`)
- θ_D dai moduli misurati K, G e dalla densità (Anderson 1963); poi l'oscillatore di Einstein che dà lo stesso spostamento quadratico classico: θ_E = θ_D/√3.
- Moduli: Duffy e Anderson 1989 (olivina, pirosseno, periclasio; tabella 18.2 di D. L. Anderson, *New Theory of the Earth*, 2007, letta nel PDF); Mavko e altri, *Rock Physics Handbook* (salgemma, calcite, anidrite, pirite; letti solo nella sintesi di una ricerca: da confermare sul libro).
- Risultati: periclasio 942 K (pubblicato 946 [a memoria]); olivina 764; pirosseno 673; salgemma 308; calcite 497; pirite 717.
- Limiti dichiarati: ogni atomo vibra come se il cristallo fosse fatto di atomi della sua massa; i minerali senza moduli restano a 0,8·500 K.

### Il bagno nel tempo assoluto del mondo (`vista_pieno.js` `orologio`, worker, prova 9 di `test/test_tempo_bagno.mjs`)
- Il tempo del bagno è la coppia (secondo intero del mondo, τ in fs dentro il secondo): niente perdita di precisione a nessuna età del mondo.
- Lo stato è funzione di (luogo, cella, secondo, τ): chi entra nello stesso luogo allo stesso istante vede le stesse molecole. Ogni secondo ha i suoi casi; il secondo 0 («adesso») ha i nomi di prima, quindi nulla cambia per chi non passa un tempo.
- Entrando si parte da `opzioni.tempoMondo()` (secondi da oggi, come `N.tempo.t`; 0 se manca); `orologio.t()` dà l'istante del mondo, per tornare.
- Limiti dichiarati: un secondo di mondo sono 10¹⁵ fs, quindi al confine fra due secondi i casi cambiano (non lo si raggiunge mai scorrendo); il laboratorio passa l'istante di chi guarda (`src/tempo/quando.js`): il bagno parte da lì e, uscendo, gli ridà l'istante esatto (`orologio.istante()`).

### Velocità della dinamica (stessi bit; prova 10 di `test/test_tempo_bagno.mjs`)
- **Liste dei vicini:** le vicine fra particelle ferme si cercano una volta sola; a ogni nuova lista si cercano solo quelle delle mobili (231 su 1804 nella cella di mare).
- **Ordine canonico:** ogni lista è in ordine crescente d'indice. Prima l'ordine dipendeva dal momento in cui la lista era stata fatta, e avanti e indietro potevano farla in momenti diversi: in casi rari si sarebbe persa la reversibilità bit per bit. Ora l'ordine delle somme dipende solo dalle posizioni.
- **Gambe fra ferme:** calcolate una volta e poi lette; il passo intero tocca solo le mobili.
- **Più fili del moto:** le celle sono divise fra fino a 4 fili (`nMoto`, impostazione di calcolo dichiarata). La prova controlla che due fili diano gli stessi bit di uno.
- Misura: passo di una cella di mare da 2,7 a 2,1 ms in un filo (misure rumorose in questa macchina), più il parallelismo fra i fili. Non misurato nel navigatore né in Electron.
- Prossimo passo possibile: le forze in WebAssembly, con un'esponenziale scritta nel progetto, uguale in JS e WASM.

### Consegna 0 (5 dicembre): stessi bit su ogni motore e agganci minimi
- Il dossier è `research_notes/Ricerca e sviluppo/0_stessi_bit.md`.
- **Trascendenti scritte nel progetto:** `src/dinamica/mate.js` (fdlibm 5.3) al posto di `Math.exp`, `log`, `sin`, `cos`, `cbrt` e `**` nella dinamica. La dinamica dà gli stessi bit su Electron 45 e node 22 (`test_stessi_bit`). `test_mate` controlla che le funzioni stiano entro 1 ulp da `Math`.
- **Codice spostato in `src/dinamica/`:**
  - il moto del bagno, in `moto_bagno.js`;
  - l'orologio, in `orologio_bagno.js`;
  - i siti d'acqua, in `siti_acqua.js`.

  Nei file della resa restano solo agganci di poche righe.
