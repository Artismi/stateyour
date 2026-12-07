# 16 — Il modulo funzionale: qualunque scala, forma dalla funzione

*Prototipo 16 della chat «vita» (ramo `claude/vita`), 7 dicembre 2026. Progetto, fissato prima di qualunque misura.*

**Richiesta dell'utente.** «Un modulo può avere qualunque scala, dal pelo e la scaglia all'occhio, unghia, dente. Le cellule hanno adattamenti specifici per la funzione e nell'area, e il modulo è definito da tutti i parametri che servono a definirne la forma partendo dalla funzione.»

## Che cos'è un modulo

Un modulo è un nodo dell'albero del corpo, di scala qualunque, con figli che sono a loro volta moduli (regola 2: il padre è la media dei figli). Le cellule sono le foglie.

Un modulo è definito da un **vettore di parametri di forma e di materiale** che vale per tutti i moduli e non porta etichette.

**Parametri di forma:**
- taglia;
- assi (allungamento, appiattimento);
- curvatura e invaginazione (da lamina a coppa a sfera cava);
- apertura;
- strati (spessore e ordine);
- orientamento delle fibre;
- ripetizione (numero e passo dei figli uguali).

**Parametri di materiale**, per strato:
- frazioni di tipo cellulare;
- mineralizzazione;
- matrice (collagene, cheratina);
- indice di rifrazione;
- pigmento.

**Le cellule di un modulo** hanno parametri propri, legati alla funzione e alla posizione nel modulo:
- un fotorecettore ha pigmento e lunghezza del segmento esterno;
- un odontoblasto deposita dentina;
- un cheratinocita fa cheratina.

Sono espressioni geniche della GRN (P10), lette dal contesto locale: segnali, carico, luce, ossigeno.

## Le etichette si danno dopo, misurando

«Occhio», «dente», «pelo», «scaglia», «unghia», «tendine», «vaso», «intestino», «polmone», «branchia», «orecchio», «rene» **non esistono nel codice**. Un modulo riceve un nome solo quando le leggi fisiche applicate alla sua forma gli danno quella funzione:
- **occhio**: un modulo con fotorecettori e una geometria che dà risoluzione angolare (fotoni per recettore e angolo d'accettanza, dall'ottica);
- **dente**: un modulo mineralizzato con punta, che con la pressione di Hertz rompe il tessuto della preda (P12);
- **pelo o scaglia**: un modulo ripetuto sulla superficie che cambia lo scambio di calore, l'attrito o la resistenza al taglio;
- **vaso**: un condotto con flusso (P15);
- **intestino**: una cavità interna, aperta all'esterno, in cui il cibo viene trattenuto e assorbito;
- **polmone o branchia**: una superficie sottile, ripiegata o ramificata, dove l'O₂ passa dal mezzo al liquido dei condotti;
- **orecchio**: un modulo la cui risposta meccanica alla pressione o allo spostamento del mezzo arriva ai nervi.

**Le viscere seguono lo stesso principio.** Sono moduli di scambio: superficie grande in volume piccolo, pagata in carbonio. Nascono solo dove il rapporto superficie/volume del corpo non basta: la stessa pressione fisica che in P15 fa nascere i vasi oltre il raggio di diffusione. Un corpo piccolo assorbe e respira dalla pelle, e non ha né intestino né polmoni.

## Da dove vengono le forme: tre meccanismi, tutti locali

1. **Ripetizione per reazione–diffusione.** Peli, piume, scaglie e denti nascono da placodi spaziati da un sistema attivatore–inibitore: WNT/DKK nel pelo (Sick et al. 2006); placodi omologhi nei rettili (Di-Poï e Milinkovitch 2016) [da leggere]. Un solo meccanismo dà tutte le appendici ripetute. Il passo viene dai coefficienti di diffusione e di reazione, che sono geni.
2. **Morfogenesi meccanica.** Invaginazione di una lamina per contrazione apicale e crescita differenziale (coppa ottica, follicolo, gemma dentale) [da leggere]. Usa la stessa fisica dei corpi (P11).
3. **Rimodellamento dalla funzione.** Le regole locali di P15 per osso, vasi e tendini, e le stesse per la mineralizzazione dello smalto sotto carico.

## Come si sceglie la forma: la funzione come legge fisica

La selezione (P10, P12) non vede nomi: vede il bilancio di carbonio, cioè cibo catturato meno costi. La funzione di un modulo entra nel bilancio solo attraverso la fisica.

| Funzione | Legge che la misura | Fonte | Marca |
|---|---|---|---|
| vedere | risoluzione di una coppa o di un foro: sfocatura geometrica (apertura/profondità), diffrazione (λ/apertura), rumore dei fotoni (Poisson) | ottica elementare; Land e Nilsson, *Animal Eyes* [da leggere]; Nilsson e Pelger 1994 [da leggere: il testo integrale non si è potuto leggere, letto solo il riassunto] | [R] / [da leggere] |
| mordere | Hertz, punta, resistenze dei tessuti | P12 | [R] |
| isolare | conduzione attraverso uno strato d'aria intrappolata | Fourier; da leggere | — |
| proteggere | taglio e punzonatura di una lamina mineralizzata | da leggere | — |
| trasportare | P15 | P15 | [R] |
| assorbire il cibo (intestino) | il cibo trattenuto in un tubo è assorbito per diffusione e trasporto attraverso la parete (Berg–Purcell, P10), con flusso del contenuto e tempo di transito; il guadagno cresce con la superficie interna. Pieghe e villi nascono per instabilità meccanica di una lamina vincolata dal muscolo liscio (Shyer et al. 2013) | da leggere | [da leggere] |
| scambiare gas (polmone, branchia) | Fick attraverso una membrana sottile: flusso = D·S·ΔC/spessore; ventilazione e perfusione pagate in muscolo; ramificazione con la regola adattiva di P15 | Fick; da leggere (Weibel) | [R] / [da leggere] |
| sentire (orecchio, linea laterale) | una membrana o una massa accoppiata al fluido risponde alla pressione o allo spostamento (risonanza, smorzamento); il passaggio aria–liquido perde energia per mancato adattamento d'impedenza, e leve e rapporti d'area lo recuperano | acustica (impedenza); da leggere | [da leggere] |
| regolare l'acqua e i sali (rene, ghiandole) | osmosi attraverso le membrane, con costo del pompaggio ionico; serve solo dove il mezzo ha un'osmolarità diversa dai tessuti (acqua dolce, mare, terra secca) | van 't Hoff; da leggere | [da leggere] |

## Validazione prevista (soglie da fissare quando le fonti saranno lette)

- **La strada di Nilsson e Pelger.** Da una macchia di fotorecettori, la selezione sulla sola informazione spaziale deve portare, a piccoli passi, a coppa, poi a foro, poi a lente. Il confronto si fa con il loro numero di passi e di generazioni, ma solo dopo aver letto le loro equazioni. Riassunto letto: lup.lub.lu.se/record/1728468; DOI 10.1098/rspb.1994.0048.
- **Il passo dei placodi** contro la lunghezza d'onda di Turing in forma chiusa.
- **Condizionalità.** Dove non c'è luce non nasce nessun occhio. Dove non c'è preda dura non nasce nessun dente mineralizzato.

## Ordine di lavoro

1. Chiudere P15: ossigeno portato dai condotti; osso.
2. Il modulo funzionale generico: struttura ad albero di scala qualunque, parametri, figli ripetuti per reazione–diffusione.
3. La prima funzione da misurare: la vista, dopo aver letto le fonti.

## Movimenti interni e organi di presa: dalla stessa fisica dei corpi (P11), con quattro leggi in più

Peristalsi, mandibola e masticazione, tentacoli e ventose non si scrivono. Sono soluzioni possibili se la fisica contiene quello che le rende vantaggiose. Che cosa c'è già e che cosa manca:

| Soluzione possibile | Che cosa la rende vantaggiosa (legge) | C'è già? | Legge da aggiungere | Fonte |
|---|---|---|---|---|
| **peristalsi** (onda di contrazione lungo un tubo) | il contenuto avanza e si rimescola, quindi più cibo arriva alla parete per unità di tempo. Un'onda viaggiante nasce da oscillatori accoppiati: GRN con accoppiamento fra moduli vicini (il «nervo» di P11) | muscolo, accoppiamento, Stokes | flusso del contenuto in un tubo che si deforma (lubrificazione, Shapiro et al. 1969) | [da leggere] |
| **mandibola e masticazione** | due moduli rigidi con un'articolazione sono una leva (rapporto dei bracci = forza contro velocità). Masticare spezza il cibo: più superficie, digestione più rapida (velocità ∝ superficie delle particelle) | osso, muscolo che tira, Hertz, resistenze | (1) **articolazione**: contatto fra moduli rigidi con superficie che scorre; (2) **frattura del cibo** in particelle con superficie che cresce, e digestione ∝ superficie | Lucas, *Dental Functional Morphology* [da leggere] |
| **tentacolo** (idrostato muscolare) | si allunga, si piega e si torce senza scheletro, perché il volume è costante e i muscoli trasversali e longitudinali si oppongono | muscoli, tessuto viscoso | (3) **volume costante per modulo** (vincolo d'incomprimibilità nell'XPBD) | Kier e Smith 1985 [da leggere] |
| **ventosa** | una coppa sigillata su una superficie: se il muscolo ne allarga la cavità, la pressione dentro scende e la ventosa aderisce. Il limite è la pressione ambiente (in acqua anche la cavitazione) | coppa per invaginazione (modulo), contatto col suolo | (4) **pressione di una cavità chiusa** (fluido incomprimibile o gas, sigillo per contatto) | Kier e Smith 1990; Tramacere et al. [da leggere] |

**Il criterio resta quello di sempre.**
- Le quattro leggi in più sono fisica generale (vincoli, contatti, pressione, superficie) e valgono per ogni modulo.
- Mandibola, tentacolo e ventosa sono nomi dati dopo, quando la misura trova la funzione (presa, taglio, aderenza).
- Condizionalità attesa:
  - senza cibo duro o grosso la masticazione non paga;
  - senza superfici a cui aderire la ventosa non serve;
  - senza un tubo digerente lungo non c'è peristalsi.

## I parametri non sono liberi: le proprietà vengono dal materiale e dalla struttura

Un modulo non può avere qualunque combinazione di parametri. **I parametri liberi**, cioè quelli che i geni scelgono, sono solo:
- la composizione: tipi di cellula, matrice, mineralizzazione;
- la geometria: forma, strati, orientamento;
- la suddivisione in figli.

**Le proprietà meccaniche si calcolano, non si scelgono.**
- La rigidità del materiale viene dalla composizione (legge di miscela, già in P13). Un modulo d'osso ha E di decine di GPa: non può essere flessibile.
- La flessibilità di un pezzo è E·I/L³ (trave), quindi dipende dalla geometria.
- Un pezzo rigido si piega **solo se è fatto di figli**: segmenti rigidi separati da materiale molle o da contatti. La suddivisione può essere:
  - microscopica: giunzioni fra spicole o fra placche;
  - macroscopica: vertebre, falangi, anelli.
  
  Allora si piega dove sono i giunti e come i giunti permettono.
- Le correlazioni fra proprietà sono quelle dei materiali veri: rigidità, resistenza, densità e costo crescono insieme con la mineralizzazione (mappe di Ashby) [da leggere]. Un materiale rigido e leggero e gratuito non esiste.

## Le articolazioni emergono dal movimento: niente forma scritta

Fra due moduli rigidi c'è una zona intermedia di tessuto molle. Che cosa diventa lo decidono le stesse regole locali di rimodellamento di P15, guidate dal carico e dal moto:

1. **Movimento o fusione.** Se i muscoli muovono ciclicamente i due pezzi l'uno rispetto all'altro, la zona resta molle e si apre una cavità: un giunto. Se non si muovono, la zona si mineralizza e i pezzi si fondono. Negli embrioni senza contrazione muscolare le articolazioni non si formano o si fondono (Kahn et al. 2009; Nowlan et al. 2010) [da leggere].
2. **Forma delle superfici.** La crescita della cartilagine dipende dalla pressione di contatto e dal taglio:
   - la pressione idrostatica ciclica mantiene la cartilagine;
   - il taglio e la pressione bassa favoriscono l'ossificazione.
   
   Le superfici diventano congruenti per la storia del contatto (Carter e Beaupré, *Skeletal Function and Form*; Heegaard et al. 1999) [da leggere].
3. **Tipo di giunto.** La sfera e coppa, la cerniera, la sella o il giunto piatto non si scelgono. Vengono dall'ampiezza e dalle direzioni del moto imposto dai muscoli che l'evoluzione ha messo lì:
   - un moto lungo un solo asse dovrebbe dare una cerniera;
   - un moto in tutte le direzioni, una sfera.
   
   È una previsione da verificare, non una regola.

**Leggi da aggiungere:**
- crescita e mineralizzazione della zona intermedia in funzione della pressione idrostatica e del taglio ciclici (forma di Carter e Beaupré, costanti da leggere);
- usura e crescita della superficie di contatto (Hertz con rimodellamento).

**Prove previste:**
- **condizionalità**: due pezzi rigidi senza muscoli fra loro si fondono, con muscoli si articolano;
- **forma**: un moto su un asse dà una superficie cilindrica, un moto su due assi una superficie sferica (curvature misurate);
- **congruenza**: dopo il rimodellamento le curvature delle due superfici sono opposte (convessa contro concava).

## Simmetrie: specchiate, rivolte, traslate

Ogni nodo dell'albero dei moduli può generare i figli con un **operatore di ripetizione**. È un gene come gli altri, con parametri continui:

- **specchio**: un piano, cioè la simmetria bilaterale (sinistra e destra);
- **rivoluzione**: un asse e un numero n di copie ruotate di 2π/n (simmetria radiale: meduse, stelle marine, petali); n può anche essere grande, cioè una superficie di rivoluzione;
- **traslazione**: un passo e un numero di copie lungo un asse (segmenti, vertebre, anelli, zampe in serie);
- **identità**: nessuna ripetizione (un pezzo unico, anche asimmetrico).

Gli operatori si compongono: uno specchio di una serie traslata dà coppie di zampe in ogni segmento.

**Le copie possono differire.** Ogni copia riceve un valore di posizione: l'indice lungo la serie, il lato, l'angolo. La GRN lo legge come un ingresso in più, come i geni Hox lungo i segmenti. Così una serie di zampe uguali può diventare antenne, chele, zampe e pinne senza un nuovo operatore. Anche la simmetria rotta, come la chela più grande di un granchio violinista, è possibile: basta che il lato entri nella GRN.

**Nessuna simmetria è scritta: quale vince lo decidono la fisica e il costo.**
- **Economia del genoma.** Una descrizione ripetuta costa meno geni e meno mutazioni da sbagliare. La ripetizione paga sempre un po', ma non decide la forma.
- **Moto direzionale.** Chi si muove in una direzione in un fluido o sul suolo ha un davanti e un dietro, un sopra e un sotto, ma nessuna ragione fisica per distinguere sinistra e destra. Bilaterale atteso.
- **Vita ferma, o alla deriva in un fluido isotropo.** Non c'è una direzione privilegiata attorno all'asse verticale. Radiale atteso (Holló 2015 [da leggere]).
- **Corpi lunghi che ondulano o camminano.** Segmenti ripetuti, ognuno con i suoi muscoli e i suoi giunti. Traslazione attesa.

**Prova prevista** (condizionalità). Si misura la simmetria dei corpi evoluti, cioè lo scarto fra il corpo e la sua immagine per ogni operatore, e la si confronta con il modo di vita misurato: moto direzionale contro moto nullo.
- Attesa: bilaterale dove il moto è direzionale, radiale dove il corpo è fermo o alla deriva.
- Se non va così, si riporta. Le soglie si fissano dopo aver letto le fonti.
