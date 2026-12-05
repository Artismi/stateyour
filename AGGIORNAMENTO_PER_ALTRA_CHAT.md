# Aggiornamento per l'altra chat: il lavoro sulla dinamica

**Data:** 4 dicembre 2026.
**Ramo:** `claude/dinamica-reversibile`, nato da `fb89165`. È separato dal ramo `claude/nice-galileo-diiwk4`.
**Regole:** le stesse di `PASSAGGIO.md`:
- leggi con fonte, niente numeri a mano;
- determinismo per indirizzo;
- non si allentano le soglie delle prove.

**Documento di riferimento:** `PROGETTO_DINAMICA.md`, nella radice del ramo. Contiene le decisioni, ogni passo e i limiti dichiarati.

## Le decisioni prese con l'utente

1. **Il tempo è una coordinata del mondo.** La vista diventa f(indirizzo, zoom, t), con tre regimi:
   - **A**, forma chiusa;
   - **B**, campionamento dell'equilibrio;
   - **C**, dinamica locale reversibile a finestre.
2. **Motori esterni:** sono ammessi se hanno licenza aperta (Box2D v3, Box3D, Jolt in WebAssembly). Per ora non ne usiamo nessuno.
3. **Parametri dai dati osservati:** sono ammessi se hanno una fonte.
4. **La vita:** la strada è chimica → reti autocatalitiche → protocellule. Lenia e Particle Life sono escluse.

## La ricerca da cui nasce questo lavoro

**Le fonti, nel ramo:**
- `research_notes/Piste della simulazione fisica/compendio NotebookLM v2.md`: il compendio di NotebookLM. È nato da un video sulla storia della fisica nei videogiochi e da un prompt di ricerca su tutte le piste per «un universo vero, vivo».
- `research_notes/Piste della simulazione fisica/lettura critica e proposta.md`: la mia lettura critica del compendio e la proposta di progetto.

Da qui in poi ho fatto le ricerche io, perché NotebookLM non lo usiamo più. Le fonti trovate sono nei commenti del codice e in `PROGETTO_DINAMICA.md`.

### Il nodo centrale emerso

**Il problema:** la regola 4 vuole che la vista sia una funzione pura di indirizzo e zoom. Una simulazione a passi è il contrario: lo stato dipende da tutta la storia.

**La soluzione adottata:** il tempo diventa una coordinata. Per ogni fenomeno si sceglie il regime più alto possibile:

| Regime | Come si calcola lo stato a t | Esempi |
|---|---|---|
| **A. Forma chiusa** | Direttamente in t | Orbite (già nel motore 3D, `N.tempo.t`), maree, onde da spettro, agitazione termica |
| **B. Equilibrio statistico** | Campione dell'equilibrio con una serie per indirizzo ed epoca | Il bagno a Maxwell–Boltzmann, i grani, la turbolenza da spettro |
| **C. Dinamica locale a finestre** | Stato a t₀ dal regime B, poi un integratore a interi reversibile fino a t | Urti, frane, flussi, molecole che si muovono, reazioni |

### Cosa dice la ricerca e cosa ne stiamo facendo

| Pista (fonte) | Stato |
|---|---|
| Integratore reversibile esatto a interi (Levesque e Verlet 1993) | **Applicato** al bagno: stessi bit avanti e indietro |
| Passo fisso con accumulatore e disegno interpolato (Fiedler, «Fix Your Timestep») | **Applicato in parte**: il moto ha passi fissi di 10 fs; l'interpolazione del disegno manca |
| Liste dei vicini (Verlet 1967) | **Applicato**, in ordine canonico |
| Termostato isocinetico per il rilassamento (Woodcock 1971) | **Applicato** |
| Moto termico in forma chiusa: metodo spettrale (Rice 1944) e oscillatore di Langevin (Uhlenbeck e Ornstein 1930) | **Applicato** |
| Parametri dai dati con fonte, al posto dei numeri a mano | **Applicato**: acqua da mW; librazione dalla banda IR; gas da Chapman–Enskog con integrale di Neufeld 1972 e costanti critiche (Bird, Stewart, Lightfoot 1960); solidi da Debye elastico (Anderson 1963) |
| Determinismo su ogni motore (Box2D v3, Jolt) | **Applicato** con gli interi; manca la prova con il V8 di Electron |
| HMM ed equation-free: la scala fine dà i coefficienti a quella grossa | **Iniziato**: D e Ω₀ misurati dalla dinamica alimentano la forma chiusa |
| Origine mobile e disegno relativo alla camera, contro lo scintillio dei float32 | **Da verificare** a tutte le scale (lavoro aperto 2, nitidezza) |
| Transvoxel e derivate analitiche del rumore (Quílez) per le cuciture fra livelli | **Da fare** (lavoro aperto 3, omogeneità) |
| Corpi rigidi deterministici (Box2D v3, Box3D, Jolt in WASM) | **Da fare**: grani e frane; prova sull'angolo di riposo misurato |
| MPM (Stomakhin 2013) con atomiche intere su WebGPU | **Da fare**: fango, neve, lava; prova di identità bit per bit fra due GPU |
| XPBD con cedevolezza fisica, «Small Steps» (SCA 2019), VBD | **Valutato**: utile per tessuti e corpi morbidi, non ancora previsto |
| Simulatori differenziabili per ricavare parametri dai dati | **Ammesso** dall'utente, non ancora usato |
| Vita: chimica → reti autocatalitiche (Kauffman; Hordijk e Steel, RAF) → protocellule (Szostak) | **Scelta** dall'utente; non iniziata |
| Terreno da rumore e Superformula (No Man's Sky) | **Scartato**: sono numeri a mano; da noi il rilievo viene dalla tettonica |
| Lenia, Particle Life | **Scartate**: regole inventate, non leggi |

### Errori del compendio da non riprendere

- **XPBD:**
  - il link `mmacklin.com/EG2015PBD.pdf` porta alla rassegna PBD del 2015, non all'articolo su XPBD (MIG 2016);
  - XPBD usa l'Eulero implicito, non BDF2.
- **Verlet:** O(Δt⁴) è l'errore locale; quello globale è O(Δt²).
- **«Small Steps»:** è stato pubblicato a SCA 2019, non a SIGGRAPH.
- **Red Faction:** gli «elementi finiti» non sono confermati.
- **Affermazioni non verificabili:** Box3D (annunciato a giugno 2026), i numeri su No Man's Sky e Light No Fire.
- **GNS:** «altissima stabilità» è esagerato; i simulatori appresi non conservano le grandezze.

### Domande ancora aperte

1. Determinismo di MPM o SPH su WebGPU: atomiche intere e virgola fissa, stato attuale di WebGPU.
2. Quante molecole si possono simulare nel navigatore a 60 Hz, in JS, WASM o WebGPU.
3. Durata delle finestre dal tempo di rilassamento fisico. Oggi è 20 ps fissati come impostazione di calcolo, ed è la causa dei salti visibili.
4. Stato iniziale d'equilibrio che rispetta le medie imposte dal livello sopra (campi casuali condizionati).
5. Frattura e granulari con parametri misurabili: DEM, MPM o peridinamica, e i dati per validarli.
6. Dalla chimica alla vita: cosa si può simulare e con quali risultati quantitativi per confronto.

### Ricerche fatte in questa sessione

**Trovato:**
- i parametri degli ioni mW-ion in Fatemi e Foroutan 2016, tabella 1, che riporta DeMille e Molinero 2009;
- la banda di librazione dell'acqua (arXiv 1909.10632);
- i moduli elastici dei minerali del mantello in D. L. Anderson, *New Theory of the Earth*, cap. 18.

**Non trovato:**
- parametri mW per Mg²⁺, SO₄²⁻ e HCO₃⁻: per questo restano fuori dalla dinamica;
- una tabella aperta dei moduli per quarzo, feldspati, ossidi di ferro, ghiaccio e argille.

## Cosa c'è sul ramo

Tutto il lavoro riguarda il **bagno molecolare pieno** (`src/molecole_pdb/`).

**Dinamica vera dell'acqua.**
- Si usa il modello mW (Molinero e Moore 2009) con gli ioni Na⁺ e Cl⁻ senza carica di DeMille e Molinero 2009.
- L'integratore è a interi (Levesque e Verlet 1993): è reversibile bit per bit e deterministico.
- Gira nelle celle vicine allo sguardo.
- File: `src/dinamica/mw_legge.js`, `mw_reversibile.js`, `bagno_mw.js`.

**Regime B.**
- I liquidi d'acqua prendono i siti dall'equilibrio di mW, ripetuto nello spazio (`bagno_pieno.js`, `sitiAcqua`).
- La cella non si scalda più: 280 K contro 278 K.

**Regime C, il tempo del bagno.**
- Lo stato è una funzione pura del tempo fine τ, in femtosecondi.
- Le finestre durano 20 ps; avanti e indietro danno lo stesso disegno, bit per bit.
- Tasti: p mette in pausa, «.» e «,» cambiano la velocità; oltre il più lento si va all'indietro.
- Il tempo è assoluto, cioè la coppia (secondo del mondo, τ): lo stesso luogo allo stesso istante mostra le stesse molecole.
- Il bagno accetta `opzioni.tempoMondo()`, ma **il laboratorio non lo passa ancora**: senza, il bagno è «adesso» (regola 11).

**Moto in forma chiusa** delle molecole fuori dalla dinamica (`src/dinamica/moto_chiuso.js`): oscillatore di Langevin con il metodo spettrale di Rice (1944).

**Numeri a mano tolti:**
- **Gabbia e attrito dell'acqua:** misurati con mW a sette temperature (260–380 K) e adattati con una legge di Arrhenius. File generato: `src/dinamica/moto_acqua.js`, da `strumenti/moto_acqua.mjs`.
- **Librazione dell'acqua:** dalla banda infrarossa (486 cm⁻¹) e dal momento d'inerzia vero.
- **Gas:** volo libero fra gli urti, con la diffusione di Chapman–Enskog. I diametri d'urto vengono dalle costanti critiche già nel progetto (`src/dinamica/volo_gas.js`).
- **Solidi:** θ_E viene dall'elasticità misurata del minerale, con la temperatura di Debye di Anderson (1963). Vale per 6 minerali: olivina, pirosseno, periclasio, salgemma, calcite, pirite (`src/dinamica/debye_minerali.js`). Gli altri restano a 0,8·500 K.

**Velocità.**
- Liste dei vicini incrementali e in ordine canonico: questo ha corretto un rischio nascosto per la reversibilità.
- Celle del moto divise fra un massimo di 4 worker, a parità di bit.

**Prove** (in `test/`), tutte verdi con node 22:
- `test_dinamica_reversibile`
- `test_bagno_mw`
- `test_ioni_mw`
- `test_tempo_bagno`, con dieci controlli: mare, aria, roccia, tempo del mondo, due worker
- `test_volo_gas`
- `test_debye_minerali`

## File dell'altra chat che ho toccato (solo sul mio ramo)

- `src/molecole_pdb/bagno_pieno.js`: siti d'equilibrio dell'acqua (regime B).
- `src/molecole_pdb/bagno_pieno.worker.js`: il moto, riscritto come funzione del tempo.
- `src/molecole_pdb/vista_pieno.js`: orologio, tasti, più worker del moto.

Il resto dei file del ramo è nuovo. Per unire i rami, i conflitti possibili sono solo in questi tre file.

## Limiti aperti (dichiarati)

**Salti visibili:**
- ai confini delle finestre di 20 ps;
- nei gas, quando una molecola esce dal suo cubo e rientra dall'altro lato.

**Fuori dalla dinamica vera:**
- bicarbonato e altre specie disciolte (lavoro in corso);
- gli altri liquidi.

**Ancora a mano:**
- la librazione fuori dall'acqua, 0,35 rad;
- i liquidi non d'acqua e le reti, 0,3 e 0,12 Å;
- θ_E dei minerali senza moduli elastici.

**Fonti da confermare sul libro:** i moduli di Mavko (*Rock Physics Handbook*). Li ho letti solo nella sintesi di una ricerca web.

**Non ancora misurato:**
- nel navigatore e in Electron;
- la prova «stessi bit» con il V8 di Electron, perché qui `node_modules` non è installato.

## Prossimi passi

1. Gli altri ioni del mare: non ci sono parametri mW pubblicati, quindi il passo è fermo finché non se ne trova una fonte.
2. Le forze in WebAssembly, con un'esponenziale scritta nel progetto e uguale in JS e WASM.
3. Collegare `tempoMondo` dove il bagno si monta con un orologio del mondo.
4. Poi, dal progetto:
   - grani e frane con un motore deterministico;
   - materia continua (MPM) su GPU con atomiche intere;
   - raccordo fra le scale con HMM.
