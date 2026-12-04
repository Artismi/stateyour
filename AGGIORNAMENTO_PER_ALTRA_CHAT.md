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

1. Gli altri ioni del mare nella dinamica vera, se esistono parametri mW pubblicati: Mg²⁺, SO₄²⁻, HCO₃⁻.
2. Le forze in WebAssembly, con un'esponenziale scritta nel progetto e uguale in JS e WASM.
3. Collegare `tempoMondo` dove il bagno si monta con un orologio del mondo.
4. Poi, dal progetto:
   - grani e frane con un motore deterministico;
   - materia continua (MPM) su GPU con atomiche intere;
   - raccordo fra le scale con HMM.
