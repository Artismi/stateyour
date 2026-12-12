# 21 — Il registro dei «perché»

Regola dell'utente (9 dicembre 2026): il tipo, la disposizione e l'adattamento di ogni organo o pezzo, e il modo in cui i pezzi si uniscono, devono **emergere**. Per ogni dettaglio ci chiediamo: perché c'è? di che cosa ha bisogno il corpo?

Ogni struttura entra nel modello solo con tre cose:
1. il **bisogno fisico**, cioè la legge che lo crea (diffusione, carico, attrito, idrodinamica…);
2. il **costo**, misurato e con fonte;
3. la **variabile** che la selezione o lo sviluppo possono muovere.

Il corpo non riceve la struttura: la struttura appare solo dove il bilancio dice che conviene. Lo stato si verifica con una prova condizionale: c'è dove serve, non c'è dove non serve.

## Stato attuale dell'anatomia (20a–20d), senza sconti

| Dettaglio | Oggi | Perché dovrebbe esserci | Cosa deve emergere |
|---|---|---|---|
| Tronco a tubo segmentato | **scritto** | spina e corda: un asse che resiste alla compressione dei muscoli | se un asse serve (corpo molle o idroscheletro contro scheletro) |
| Arti in coppie speculari | **scritto** (operatore specchio) | spinta simmetrica: senza, il corpo gira | la simmetria come conseguenza del costo di girare |
| Osso al centro, 4 fasci di muscolo, grasso fuori | **scritto** | il muscolo tira solo: servono antagonisti e una leva rigida | il numero e il posto dei fasci dal carico e dal moto (meccanostato, `rimodella.giro`) |
| Proporzioni, numero di segmenti e di arti, frazioni dei tessuti | **emerge** (rete Hox) | — | ok |
| Articolazione a sfera con legamenti a ±75° | **scritto** (limite dal gomito umano) | i legamenti tengono insieme i pezzi e limitano dove il muscolo non basta | il tipo (cerniera, sfera, rigida) e l'escursione dall'uso e dal carico; Carter e Beaupré, la variante C della chat «vita» |
| Ritmo dei muscoli | oscillatore con fase genetica (**mezzo scritto**) | coordinare gli antagonisti | neuroni di Matsuoka (`nervi.js`), il ritmo emerge o no |
| Organo di scambio | **la superficie emerge**, mentre il tipo e il posto sono assenti | la pelle non basta all'O₂ (Fick): domanda tra 3 e 288 volte l'ingresso | il posto (dove la parete è sottile e passa l'acqua) e la forma (lamine, sacco) dal flusso |
| Circolazione | **assente** (ideale, gratis) | oltre 0,3 mm dalla superficie il tessuto è anossico | i vasi dove c'è anossia (`trasporto.js`, Murray), con il loro costo |
| Pelle | spessore fisso al 4% del raggio (**scritto**) | barriera, scambio, protezione | lo spessore da scambio contro protezione |
| Bocca, intestino, organi interni | **assenti** | il cibo va preso, digerito e assorbito | il bisogno di superficie d'assorbimento, come l'O₂: l'intestino nasce quando la superficie del corpo non basta |

## Ordine (dal bisogno più forte misurato)

1. **Ossigeno**, in corso: la superficie dell'organo è un gene. Il posto e la forma vengono dopo.
2. **Circolazione**: vasi solo dove il tessuto è oltre il raggio di diffusione.
3. **Muscoli e ossa dal carico**: i fasci e le ossa si dispongono dove passa la forza. Il numero di fasci da 4 diventa emergente.
4. **Articolazioni**: il tipo e l'escursione dall'uso.
5. **Nutrizione**: bocca e intestino dalla superficie d'assorbimento che serve.
6. **Nervi**: Matsuoka al posto dell'oscillatore.

Ogni passo sostituisce una riga **scritto** della tabella con una riga **emerge**, e ha una prova condizionale.

## Tutto deve essere possibile: la grammatica dello sviluppo (progetto)

Richiesta dell'utente: polmoni, intestini, stomaci, ghiandole, ossa, articolazioni, tendini, timpani, tentacoli, unghie, artigli, pelo, piume, denti, branchie, colli, proboscidi, nasi, macchie, strisce, decorazioni, occhi, ali, pelle, aculei, carapaci, gusci, chele, strategie e comportamenti. Sono esempi: deve essere possibile tutto.

**Diagnosi.** Il generatore di oggi (tronco a tubo, arti in coppie, 4 fasci) non può produrre quasi niente di questa lista. Aggiungere i pezzi uno a uno vorrebbe dire scriverli. Serve un insieme piccolo di **operazioni generali di sviluppo**, applicate dove lo decide la rete posizionale (Hox), su **materiali con proprietà misurate**. Ogni organo della lista è una combinazione di queste operazioni, e lo pagano o lo premiano le leggi del mondo.

### Operazioni (le stesse per ogni parte)
| Operazione | Cosa ne viene, se paga |
|---|---|
| **evaginare**: un tubo cresce verso fuori | arti, tentacoli, colli, proboscidi, antenne, branchie esterne |
| **invaginare**: un tubo cresce verso dentro | intestino, stomaco, polmoni, ghiandole, narici, orecchio |
| **ramificare** e **ripiegare**: più superficie a pari volume | alveoli, lamelle branchiali, villi, piume |
| **appiattire**: lamina | pinne, ali, timpano (lamina sottile su una cavità), palette |
| **indurire**: deposito di un materiale | osso, cartilagine, chitina, cheratina, carbonato → carapaci, gusci, denti, artigli, unghie, aculei, scaglie |
| **giuntare**: dove un pezzo duro incontra un pezzo duro | articolazioni (tipo dal carico), tendini (dove il muscolo incontra l'osso) |
| **specializzare la pelle**: secernere, sentire, colorare | ghiandole, occhi (fotorecettori → coppa → lente, Nilsson e Pelger 1994), macchie e strisce (reazione–diffusione di Turing sulla pelle) |

### Materiali (proprietà misurate, con fonte)
Collagene, cartilagine, osso, chitina, cheratina, carbonato di calcio, smalto, epitelio, muscolo, nervo. Ognuno ha densità, modulo, resistenza e costo di sintesi.

### Perché compaiono: le pressioni del mondo
Una struttura emerge solo se il mondo la chiede. Nell'acquario di oggi il cibo cade dall'alto e non c'è nient'altro: la selezione ha tolto gli arti. Per avere la lista servono le sfide:

| Pressione | Che cosa rende utile |
|---|---|
| predatori | denti, artigli, chele, gusci, aculei, carapaci, occhi, fuga, mimetismo |
| luce | occhi, colori, mimetismo |
| suolo e aria | polmoni, ossa portanti, articolazioni, ali, piume |
| freddo | pelo, piume, grasso |
| cibo duro o in macchie | denti, stomaci, intestini lunghi, colli, proboscidi |
| suono | timpani |
| compagni | decorazioni e corteggiamento (selezione sessuale) |

Il comportamento e le strategie vengono dai nervi (Matsuoka, `nervi.js`) e dall'ecologia (`fauna.js`), con gli stessi tre requisiti.

### Ordine
1. Chiudere ossigeno (20d) e circolazione. Sono le prime due operazioni nate dal bisogno: invaginare e ramificare.
2. **Riscrivere il generatore dell'anatomia** come grammatica delle operazioni qui sopra. Il tronco e gli arti di oggi diventano un caso particolare: un'evaginazione indurita al centro.
3. Aggiungere le pressioni del mondo, una per volta, ognuna con una prova condizionale: la predazione per prima, perché da sola rende utili metà della lista.

## Passo 1 fatto: il generatore (`sviluppo.js`, prova `test_vita_sviluppo.mjs`)

- Albero di gemme. Una rete posizionale (9 ingressi, 12 nascosti, 21 uscite) decide per ogni sito: presenza, verso fuori o dentro, lunghezza, raggio, rastremazione, appiattimento, elevazione, curvatura, torsione, segmenti, quanti siti porta, punta, e il materiale duro (osso, cartilagine, chitina, cheratina, carbonato) dentro o fuori.
- **Siti**: lungo ogni tubo, a passo regolare, a 6 angoli; più un sito di punta, che verso dentro va lungo l'asse, come una bocca che diventa intestino.
- **La simmetria emerge, non è imposta.** La prova è condizionale: se i pesi che leggono il lato sono nulli, il corpo è esattamente speculare (1e-9); con il genoma originale, almeno un corpo su quattro non lo è. Per arrivarci il riferimento angolare porta la chiralità, la torsione è chirale (zero sul piano mediano: un genoma senza segno non fa eliche) e il tetto di gemme si applica a livelli interi.
- **Masse**: i volumi dei tratti sono esatti. Il duro interno è frac² del volume; il guscio esterno ha spessore 0,2·frac·r; il lume è una cavità con parete di 0,1·r. Questi spessori sono scelte dichiarate, da trasformare in geni o leggi.
- **Densità dei materiali**: in gran parte [R], da verificare (chitina, cheratina, carbonato, cartilagine).
- **Tetti di calcolo**: profondità 3, 120 gemme, 5 siti per tubo, 6 angoli, 1–8 segmenti.
- **Non ancora**: fisica dell'albero (passo 2), evoluzione (passo 3), vista delle cavità.

## Errore trovato: la selezione era quasi spenta (rosso, corretto il 10 dicembre)

Tutte le corse di 20c, 20d, 20e e la prima di 21 hanno due difetti di montaggio:
1. **Tetto di 20 figli per animale**, mai dichiarato. Il λ medio era 30–470: sopra 20 tutti lasciavano gli stessi figli, quindi le differenze fra i corpi non contavano.
2. **Nessuna competizione.** La popolazione era tagliata a 24 dal calcolo, e 24 animali non esauriscono il cibo dell'habitat.
3. Nei corpi di 21, inoltre, le gemme oltre 24 segmenti non erano simulate ma contavano per impronta e pelle: cibo gratis.

Le conclusioni tratte da quelle corse («conviene essere piccoli», «la selezione toglie gli arti», «l'organo di scambio cresce») **non valgono** finché non si ripetono. In più erano tutte su un seme solo, e nella deriva il «migliore» era solo il primo della lista. L'organo di scambio, a fine corsa, era 1,18 volte la pelle con la barriera da 1 µm (fondatori 1,41: non è cresciuto) e 2,78 con quella da 20 µm.

**Correzione** (`o.equilibrio`): ogni animale simulato ne rappresenta W (super-individui, Scheffer et al. 1995 [R]). W è tale che λ medio = 1 (regola R*, Tilman 1982 [R]), cioè ecologia all'equilibrio e molto più veloce dell'evoluzione (ipotesi dichiarata). Nessun tetto ai figli: il numero di figli è di Poisson, proporzionale a λ. La deriva usa lo stesso W.
**Corpo simulato = corpo sviluppato**: al più 40 segmenti esterni; in ogni livello crescono prima le gemme con la presenza più forte e le coppie speculari entrano insieme o per niente. Le pieghe dentro un lume contano come superficie di scambio, non come pelle né come impronta.

**Ancora aperto**: acqua sempre rinnovata nei lumi (ventilazione gratis); le pieghe di un lume possono superarne il volume; la velocità non è confrontata con i muscoli spenti nel bilancio (parte del moto è assestamento); muscoli e nervi sono ancora scritti.

### Secondo difetto: la velocità misurava lo scatto (corretto il 10 dicembre)

La finestra fissa di 0,5 s copre circa un battito. Migliori del mondo 1, muscoli accesi: 14–28 mm/s su 0,5 s, ma 2,8–4,4 su 2 s; a muscoli spenti ≤ 0,35. Ora la velocità è lo spostamento netto su 2 battiti interi, dopo uno di avviamento (`cicli`). Vale anche per i corpi di 20c–20e: le loro velocità a 0,5 s sono sovrastimate nello stesso modo.

## Passo 3: predazione (`predazione.js`, prova `test_vita_predazione.mjs`)

**Perché**: nel mondo con solo cibo che cade, i migliori sono una gemma sola, senza arti né cavità (mondo 1, 7 generazioni, corsa interrotta; con la velocità ancora misurata male).
**Legge**: si ingoia una preda se passa dalla bocca (l'apertura di una cavità aperta sull'esterno) e se il suo volume sta nella cavità. I pezzi duri che sporgono contano dove sono, quelli molli si piegano. Incontri casuali davanti alla bocca, √(v₁²+v₂²). λ × exp(−rischio·Tgen). Il carbonio ingerito è uguale a quello perso dalle prede (1e-12).
**Limiti dichiarati**: niente morsi, quindi denti, artigli e gusci che resistono allo schiacciamento non servono ancora; niente digestione né fuga.
**Prova condizionale fissata prima**: stessi fondatori, mondi 1 e 2, con e senza predazione. Se la predazione conta, con essa la frazione di corpi con bocca e l'ingombro duro relativo alla taglia devono essere più alti che senza, in entrambi i mondi. Altrimenti è rosso.

### Passo 3b: il morso stacca un pezzo (10 dicembre, richiesta dell'utente)

**Perché**: ingoiare intero premia solo bocche larghe. Un morso vero toglie una parte, apre gli strati interni e nutre solo con ciò che stacca.
**Legge** (`morso`, per strati da fuori a dentro: guscio, pelle, grasso, muscolo, osso):

- uno strato si apre se la pressione della bocca supera la sua resistenza; la pressione non può superare la resistenza del dente;
- il pezzo è una semisfera di raggio ρ, staccata finché la forza paga il lavoro di taglio: F ≥ 2π·∫G dz (superficie della semisfera per strato, Archimede); deve stare nella bocca e nella cavità;
- un arto più sottile della bocca può essere reciso: si mangia il tratto in bocca, il resto cade e torna cibo per tutti;
- la ferita resta: il morso successivo, lì, parte dallo strato esposto; si muore solo se si recide il tronco (o se si è ingoiati interi);
- chi perde un pezzo paga la ricrescita in carbonio.

**Denti, non scritti**: conta come dente qualunque pezzo duro la cui punta arriva nell'apertura; concentra la forza su poca area.
**Numeri**: tenacità di derma 17, adipe 4,1 (Comley e Fleck), muscolo 0,84 ± 0,80 (contestato da Taylor et al. 2012), cuticola di locusta 5,56 kJ/m² (Dirks e Taylor 2012), letti in estratti di ricerca [Va]. Osso, cheratina, madreperla e tutte le resistenze dei duri, salvo la cartilagine, sono [R]. La resistenza dei molli, 1 MPa, è la banda 0,1–10 del dossier 12.
**Prove**: pezzo minore del segmento e fatto solo degli strati attraversati; lavoro = F entro 1e-9; senza muscolo, pressione o durezza non stacca niente; il guscio rotto non protegge più; carbonio conservato a 1e-12.
**Limiti dichiarati**: un morso per incontro; ogni bocca usa tutto il muscolo della sua gemma; lavoro del morso non addebitato; niente emorragia, guarigione, digestione, fuga; l'arto perso non rallenta; la ferita è contata in media, non disegnata sul corpo.
**Prova condizionale**: resta quella fissata sopra (bocca e ingombro duro). I nuovi contatori (denti, guscio, uccisi, pelle ferita) si riportano senza soglia.

### Terzo difetto: la velocità è in parte rumore numerico (trovato il 10 dicembre, APERTO)

Trovato costruendo la vasca. Spostando un solo punto di 10⁻¹² m, con dt = 5·10⁻⁵ s e 10 iterazioni (i valori usati dall'evoluzione), la velocità di uno stesso genoma cambia molto: genoma 58, 13,2–36,2 mm/s su 8 prove; genoma 1, 1,3–12,4. Due copie dello stesso corpo, a 10⁻¹⁵ m di distanza, dopo 30 passi distano 5 µm. La potenza varia molto meno (genoma 58: 0,19–0,21 W).

- A muscoli spenti la divergenza sparisce. Con dt/4 e 3 iterazioni, stesso costo, il genoma 58 dà 4,8–7,3 mm/s; il genoma 1 resta a 6,4–10,5. Dimezzando ancora il passo i valori cambiano: **non è ancora convergente**.
- Senza assestamento, a muscoli spenti, quei due corpi «vanno» a 5,5 e 5,3 mm/s: stanno cadendo e assestandosi. Con 1,5 s di posa: ≤ 0,2. A muscoli accesi, dopo la posa, 13–19 e 7–10: la spinta dei muscoli c'è.
- **Conseguenza**: tutte le corse fatte finora scelgono in parte sul rumore. Le quattro corse del passo 3 sono state fermate per questo (senza predatori: generazioni 0–2; con il morso: nessuna generazione finita). La prova condizionale sulla predazione NON è stata fatta.
- **Da fare prima di altre corse**: passo che converge, posa prima della misura, media su più battiti, prova di ripetibilità fra copie perturbate con soglia fissata prima.
- Un passo riscritto con vettori piatti dà gli stessi valori entro il rumore (4,9·10⁻¹⁶ m al primo passo) e costa 7–8 volte meno (53,1 → 6,7 s; 132 → 22 s). Sta nella vasca, non ancora in `corpi.js`.


## La regola per tutti gli organi (10 dicembre, richiesta dell'utente)

Richiesta: «per tutti gli organi forma e disposizione emergono dalla funzione: cosa vede l'occhio in base alla sua forma e a dove sta, dall'occhio della mosca a quello umano, e lo stesso per tutto»; e poi: gambe, udito, posizione dei polmoni, coda, dove stanno l'ano e la bocca.

Un organo entra nel simulatore solo se ha questi cinque pezzi. Nessuno dei cinque può nominare l'organo:
1. **Tessuto**: una proprietà misurata (assorbe luce, si contrae, lascia passare ossigeno, si indurisce).
2. **Forma**: solo operazioni generali (gonfiare, affondare, dividere, appiattire, indurire) con geni continui. Le forme intermedie devono esistere e funzionare.
3. **Posto**: lo sceglie la rete del corpo (`sviluppo.strato`), la stessa per tutti. Il posto deve cambiare la resa per una ragione fisica.
4. **Resa**: una legge fisica che dalla forma e dal posto calcola che cosa l'organo fa, verificata su organi veri **prima** di usarla.
5. **Spesa**: materia, energia e spazio tolto al resto.

Prova obbligatoria: partire dal tessuto piatto e senza forma, e vedere quali forme escono. Il nome si dà dopo, solo per leggere il risultato.

| Organo | Perché potrebbe servire | Che cosa deve decidere il posto e la forma | Stato |
|---|---|---|---|
| Occhio | trovare cibo, evitare chi è più grosso | ottica e fotoni; il corpo che copre la vista | **fatto** (passo 4) |
| Bocca | far entrare cibo | dove il cibo arriva prima nuotando; denti e muscolo vicini | **fatto** (passo 5): va in avanti in chi nuota |
| Ano | svuotare senza fermare la digestione | tubo aperto a due capi: il cibo scorre, gli scarti non rientrano dalla bocca se l'uscita sta a valle della corrente | **fatto** (passo 5): la seconda apertura nasce quasi sempre; «dietro» non è obbligatorio |
| Intestino | assorbire | superficie e tempo di passaggio (diffusione) | **fatto** (passo 5), un tubo solo, senza stomaco |
| Polmoni, branchie | ossigeno quando la pelle non basta | superficie, spessore, ricambio del mezzo, distanza dai tessuti che consumano | superficie sì, ricambio e distanza **no** |
| Cuore e vasi | portare ossigeno lontano | lunghezza e raggio dei vasi (Murray) | costo sì, posto **no** |
| Gambe | spinta sul fondo, reggersi | attrito, leva, peso; il carico decide l'osso | la fisica c'è, l'evoluzione sul suolo **no** |
| Coda | spinta e timone in acqua | massa d'acqua spostata, braccio di leva dal baricentro | esce dal nuoto; timone **no** |
| Udito | sentire chi non si vede | massa su ciglia (in acqua), lamina su cavità (in aria); distanza fra due organi per la direzione | **legge locale fatta** (`sensi.js`, dossier 26): forza, rumore, direzione per Fisher, derivate esatte; non ancora nell'ottimizzatore |
| Olfatto | seguire una traccia | portata d'acqua sulla superficie, distanza fra due organi | **legge locale fatta** (`sensi.js`, dossier 26): Berg–Purcell, Sherwood, direzione per Fisher; non ancora nell'ottimizzatore |
| Nervi e cervello | unire i sensi e il moto | lunghezza dei fili e ritardo: il centro sta vicino ai sensi che parlano di più | **manca** (l'indole della vasca è un sostituto) |

Ordine proposto: bocca–intestino–ano (decide davanti e dietro), poi branchie e polmoni con il ricambio, udito e olfatto con lo stesso schema dell'occhio, gambe sul fondo, e infine i nervi che li collegano.

## Passo 4: l'occhio (`occhio.js`, prova `test_vita_occhio.mjs`)

Sorgenti della vasca e delle corse: `esperimenti/vasca/` (`occhi_evo.mjs`, `occhi_capi.mjs`, `evolvi.mjs`, `monta.mjs`).

Una toppa sensibile può gonfiarsi, dividersi in unità, affondare, chiudere la bocca, riempirsi di proteina trasparente: 11 geni di forma, 12 di posto. Macchia, coppa, foro stenopeico, camera con lente, occhio composto sono zone dello stesso spazio.

**Verifica su occhi veri** (soglie fissate prima: 10% per la lente, fattore 1,5 per la risoluzione). Si danno le dimensioni, la curvatura e il gradiente della lente si lasciano trovare:

| | calcolato | misurato | |
|---|---|---|---|
| cristallino di pesce, focale in raggi | 2,44 | 2,55 | verde |
| ape, accettanza | 2,1° | 2,6° [R] | verde |
| Nautilus | 5,7° | 5,5–11° [R] | verde |
| uomo, pupilla 3 mm | 0,88′ | ~1′ [R] | verde |
| Drosophila, in luce | 5,0° | 7,7° (Juusola 2017) | **rosso** |

Il primo giro aveva dato rossi ape, Drosophila e uomo: il codice vietava una lente più larga della faccetta, e la lente sferica omogenea data all'uomo sfocava di 20′. Le prove sono state cambiate (lente libera) dopo aver visto quei rossi: va detto.

**Evoluzione dalla macchia piatta** (raggi del corpo 0,3–30 mm, acqua e aria, 4 semi ciascuno, 500 generazioni, vince chi pareggia con meno cibo):
- da **una** macchia: nessuna delle 40 stirpi resta macchia: 31 camere con lente, 6 coppe, 3 fori stenopeici;
- da **50** macchie su una cupola: 35 stirpi su 40 finiscono con occhi composti o a grappolo (molte unità, ognuna con una piccola retina); 3 stirpi su 40 restano macchie, 2 tornano a una camera sola.
- La storia conta: a parità di legge, il punto di partenza decide la famiglia di occhio.
- Una prima prova con sole prede piccole dava occhi spenti in metà dei casi: una macchia rozza non le distingue. Con oggetti di ogni taglia (Sheldon) il primo passo rende.

**Limiti e rossi aperti**
- Il vantaggio assoluto è assurdo (10⁴–10⁵ volte il cieco): non si conta il tempo per raggiungere e mangiare ciò che si vede. La soglia messa per la macchia (≤ 50 volte) è **rossa**: 197.
- Elaborare i segnali non costa: mancano i nervi. Per questo le stirpi della vasca arrivano quasi sempre al tetto di calcolo di 8 occhi e a molti recettori.
- Rendimento del contrasto dello sfondo (× 0,25), assorbimento, luce e saturazione: scelte o valori [R].
- Niente colore, polarizzazione, movimento dell'immagine, messa a fuoco variabile né palpebre.
- Nella vasca gli occhi sono evoluti su corpi già evoluti: il loro peso non rientra nel nuoto.

## Spasmi, compenetrazioni e pelle (10 dicembre, nella vasca; da portare in `corpi.js`)
- Riflesso da stiramento, accorciamento al 10%, smorzamento proporzionale, massa d'acqua aggiunta, fondo cedevole, contatto fra segmenti. Indice di scatto (1 = liscio) nei 4 corpi di prova: 3,1→1,4; 10,3→2,6; 6,3→5,3; 11,2→7,4. La velocità **non** è ancora ripetibile: il terzo difetto resta aperto.
- Crescita che rispetta lo spazio (inibizione laterale e da contatto): volume conteso fra parti 8,1% → 1,4% su 29 corpi.

## Passo 5: bocca, intestino, uscita (`intestino.js`, prova `test_vita_intestino.mjs`)

**Perché due aperture?** Un sacco cieco non può mangiare mentre digerisce, e gli scarti escono davanti alla bocca. La seconda apertura è continua: raggio nullo = sacco. Geni: 12 pesi per il posto della bocca, 12 per l'uscita, 5 di forma (raggi, lunghezza, pieghe).

Leggi: reattore a pasto o a flusso (Penry e Jumars 1987 [Va]); idrolisi ricavata dal passaggio misurato in larve di rombo, 1,2–6,3 h [Va], con l'80% di assimilazione già in uso; assorbimento attraverso la parete; scarti nella scia (soluzione esatta di avvezione e diffusione, residuo < 1%); scelta dell'uscita ∝ r⁴; il tubo occupa al più metà del volume che attraversa.

**Previsioni scritte prima, 14 corpi, tutti partono da un sacco cieco in un punto a caso:**

| | nuota | fermo (controprova) | previsto |
|---|---|---|---|
| due aperture | 13 | 13 | – |
| bocca rivolta in avanti | **12** | 9 | nuota ≥ 12: verde |
| uscita a valle della bocca | **9** | 5 | nuota ≥ 12: **rosso**; fermo 3–11: verde |

Chi nuota porta la bocca in avanti; chi sta fermo tende a girarla in alto, dove cade il cibo. L'uscita «dietro» non è imposta con forza: gli scarti che rientrano sono di solito pochi punti percentuali, e conta di più dove il tubo ha spazio. In natura l'ano non è sempre in coda (nei gasteropodi sta sopra il capo).

**Detto con onestà**
- La prima corsa (8 corpi riusciti su 14) e la seconda (bocca 11, uscita 8) non passavano. La terza, con le stesse soglie, viene dopo tre correzioni: gradiente sotto il pareggio, rimescolamento dell'acqua quieta (senza, il «fermo» aveva una scia e la controprova non valeva), 5 popolazioni per corpo.
- La prova del reattore chiedeva ×1,2 con uscita larga come la bocca: usciva 1,199, perché metà degli scarti torna indietro. Ora confronta un'uscita aperta.
- 4 corpi su 14 (0, 5, 7, 8) **non riescono a mantenersi** con nessun tubo trovato: muscoli troppo cari per la pancia che possono contenere. Esclusi dalla vasca. L'evoluzione del nuoto va rifatta con l'intestino dentro.
- Parete (0,1 mm), permeabilità, caduta del detrito, mescolamento: [R]. Enzimi e peristalsi gratis; niente stomaco, denti interni, batteri.
- Nella vasca: si mangia solo con la bocca, il pasto cede carbonio nel tempo, i resti escono. L'attenzione a un solo granello per volta è una regola della vasca, non un cervello. Il tubo è disegnato diritto anche quando è più lungo del corpo.
