# 24 — La creatura: il corpo evoluto di chi nuota, si nutre e scappa

Data: 10 dicembre 2026. Codice: `src/vita/creatura.js`. Continua il dossier 23.

## Perché

I corpi del dossier 23 (passo 2) erano masse tondeggianti con due o tre lobi. La serie di 16 corpi è stata **fermata dopo 6** per questo motivo, su osservazione di chi guida il progetto; le sue sette previsioni restano **non giudicate**. La causa era nelle pressioni, non nel disegno:

- la resistenza dell'acqua dipendeva solo dal volume: nessun vantaggio a essere affusolati;
- la superficie non costava nulla;
- il tessuto viveva anche lontano dall'intestino, senza costi;
- nuotare serviva solo a incontrare cibo, e bastava lo 0,7–2% di muscolo;
- il corpo batteva tutto in fase: niente onda che viaggia.

## Che cosa è cambiato

| Pressione | Legge | Stato |
|---|---|---|
| Forma nell'acqua | pressione ∝ \|n_x\|³ sull'involucro, attrito di Blasius sulla pelle | legge locale scelta; controllata su ellissoidi (sotto) |
| Onda | ogni muscolo ha la sua fase; trave con massa, massa d'acqua, smorzamento; spinta di Lighthill 1971 | fette rigide, si flette solo di lato |
| Fuga | stessi muscoli, altro battito, pagati solo come tessuto; la biomassa perduta va ripagata | vedi sotto |
| Crociera | lavora solo la quota di muscolo che conviene | calcolata, non imposta |
| Pelle | ogni superficie, anche interna, costa come 50 µm di tessuto attivo | scelta |
| Nutrimento | quel che l'intestino assorbe deve raggiungere ogni cellula attraverso il tessuto | trasporto 25 volte la diffusione: scelta, i vasi non sono disegnati |

**Predatori.** Mortalità naturale secondo la taglia: Peterson e Wroblewski 1984; nelle larve di pesce è 5–10 volte più alta: McGurk 1986. Le larve scattano a circa 60–200 mm/s. Scelte nostre: un animale fermo perde 0,2 della sua massa al giorno e la perdita si dimezza a 100 mm/s. Uno studio sui pesci zebra trova che la velocità di fuga conta meno dell'accorgersi in tempo: la nostra legge può sopravvalutarla.

## Simmetria: imposta

Si calcola mezzo corpo e l'altra metà è il suo specchio, con i muscoli in opposizione. La simmetria destra–sinistra quindi **non è un risultato**. Davanti e dietro, sopra e sotto restano liberi.

## Controlli

Resistenza di pressione su solidi noti (10 maglie per raggio), contro 0,44/snellezza (Hoerner):

| Snellezza | calcolata | Hoerner |
|---|---|---|
| 1 (sfera) | 0,533 | 0,440 |
| 2 | 0,311 | 0,220 |
| 4 | 0,152 | 0,110 |
| 6 | 0,094 | 0,073 |

L'andamento è giusto, il valore è del 20–40% troppo alto. Un disco sottile non si risolve su queste griglie (0,90 contro 1,1 atteso).

Derivate esatte confrontate con differenze finite in cinque punti per sei variabili, più i due battiti e la quota attiva: concordano entro pochi punti percentuali dove contano; dove la derivata è mille volte più piccola il confronto è coperto dal rumore del risolutore.

## Primi risultati (esplorativi: nessuna previsione scritta prima)

Griglie 5, 8 e 11 maglie per raggio; 300, 100 e 60 iterazioni. Quattro corpi lanciati, due finiti; gli altri due non sono ancora qui.

| Corpo | Cibo minimo | Velocità | Muscolo | Sostegno | Stato |
|---|---|---|---|---|---|
| 3 mm, stirpe 2 | 0,99 mol C/m³ | 163 mm/s | 0,6% | 39% | ultimi valori 0,98–1,02: fermo |
| 6 mm, stirpe 2 | 11,6 mol C/m³ | 75 mm/s | 1,2% | 33% | scendeva ancora (13,4 → 11,6): **non a convergenza** |

Comparsi senza essere scritti: tessuto rigido in testa; cavità digerente davanti; coda sottile con i muscoli alla radice (3 mm); tronco e coda con estremità rigida e alta (6 mm); sporgenze ai lati del tronco (6 mm).

## Difetti aperti

- **Energia**: l'energia spesa per avanzare non è tolta al battito. Corpo da 3 mm: lavoro dei muscoli 7,7·10⁻⁵ W, già consumato di lato; spinta 6,9·10⁻⁵ W in più. Velocità sovrastimata di circa il 25%.
- **Coda**: pendenza massima 1,6; la teoria vale per pendenze piccole.
- **Muscolo** 0,6–1,2%: molto meno di un pesce. Fuga e crociera coincidono (quota attiva 1): la riserva di muscolo per lo scatto non è emersa.
- **Dal grezzo al fine** il cibo minimo risale di cento–mille volte e poi riscende: le griglie grosse trovano soluzioni sfocate, che in parte vanno rifatte.
- Corpi ancora tozzi (Cd circa 1). Si nutrono filtrando: conviene una bocca larga, non un corpo affusolato.

# Passo 2 — Cacciare

Chi filtra ha convenienza a essere largo. Qui il cibo scappa. Il difetto «energia» detto sopra è **corretto**: l'acqua accompagna la trave con (∂t + U∂x)[m_a(∂t + U∂x)h] (Lighthill), quindi spinta e scia sono pagate dai muscoli.

**Preda.** Incontrata in proporzione alla crociera; presa con probabilità u²/(u² + Vp²), u velocità di scatto, Vp = 150 mm/s. La preda presa arriva davanti, sull'asse del corpo, e prosegue dritta finché il tessuto la ferma; rimescolandosi può scivolare via. **Imposti**: il lato da cui arriva, l'asse, il raggio della preda (metà di quello del corpo in forma di palla), la simmetria. **Non scritti**: bocca, cavità, gola, pinne, posto dei muscoli.

**Tentativi scartati**, tutti per errori nostri: (a) portata del cibo senza l'area, un milione di volte troppo alta; (b) cibo ammassato con legge non lineare: su griglia fine non convergeva (residuo fino a 10⁶) e i corpi usciti così non valgono, compresa l'anteprima mostrata. Ora il rimescolamento è lineare e il residuo è 10⁻¹⁰.

## Risultati (esplorativi: nessuna previsione scritta prima; quattro stirpi, 3 mm, griglie 5, 8, 11)

| Stirpe | Crociera | Scatto | Lunghezza | Muscolo | Sostegno | Cd | Ultimi 8 giri |
|---|---|---|---|---|---|---|---|
| 1 | 143 mm/s | 182 | 13,1 mm | 2,1% | 41% | 0,73 | −2% |
| 2 | 130 mm/s | 178 | 12,0 mm | 2,4% | 34% | 0,87 | −6% |
| 3 | 117 mm/s | 149 | 11,7 mm | 1,4% | 64% | 0,89 | −6% |
| 4 | 143 mm/s | 182 | 12,5 mm | 2,1% | 41% | 0,81 | −9% |

Dettaglio: le pinne sono contate a vista sulla sezione.

In tutte e quattro: bocca davanti, gola, stomaco foderato di cellule digerenti, testa rigida, muscoli alla radice della coda, peduncolo stretto, coda con estremità rigida. Pinne sottili sopra e sotto in fondo al tronco: 1, 2 e 4. Nessuna uscita posteriore dell'intestino. Densità massima del cibo 2.700–5.800 mol C/m³: possibile.

Energia: lavoro dei muscoli 1,2–1,8·10⁻⁴ W in crociera, pagato 1,7–2,5·10⁻⁴ W, resistenza 2–3,5·10⁻⁵ W. Accorciamento massimo 6%.

## Limiti

- **Non a convergenza** stirpi 2, 3 e 4: il cibo minimo scendeva ancora del 6–9% negli ultimi otto giri.
- Pendenza della coda fino a 1,07: oltre il campo dove la teoria è buona.
- Muscolo 1,4–2,4%: ancora lontano da un pesce.
- Mancano sensi, nervi, vasi, branchie, riproduzione: il corpo è calcolato senza queste funzioni.
- Le pinne sottili sono larghe una o due maglie.

# Passo 3 — Respiro e sangue

Finora ogni cellula respirava gratis. Ora l'ossigeno deve arrivarle. Nel tessuto diffonde piano; un quinto tipo di cellula lo **trasporta** insieme al cibo, e ha un costo. Il passaggio fra due punti cresce col prodotto delle due quote di sangue: serve che siano in fila. Chi resta senza ossigeno spende 15 volte il cibo (30 ATP contro 2 [R]). **Non scritti**: dove sta il sangue, quanto ce n'è, dove si scambia con l'acqua. **Imposti**: capacità dei pigmenti (10 volte l'acqua), costo del sangue, barriera acqua–sangue 50 µm, velocità del giro.

**Cambiato dopo aver visto un risultato.** Con trasporto 5·10⁻⁷ m²/s il sangue prendeva il 55–70% del corpo. La lunghezza del giro era stata sottostimata: in questi corpi è ~5 mm, e a ~1 mm/s dà 5·10⁻⁶. Il valore è quello nuovo. Con 2·10⁻⁵ il sangue scende al 24% (griglia grezza) e la forma resta la stessa.

## Risultati (esplorativi: nessuna previsione scritta prima; quattro stirpi, 3 mm, griglie 5, 8, 11)

| Stirpe | Crociera | Scatto | Muscolo | Sostegno | Sangue | Cd | Ultimi 8 giri |
|---|---|---|---|---|---|---|---|
| 1 | 151 mm/s | 165 | 1,5% | 49% | 20% | 0,82 | −7% |
| 2 | 165 mm/s | 191 | 2,3% | 55% | 17% | 0,85 | −2% |
| 3 | 157 mm/s | 185 | 2,1% | 56% | 18% | 0,88 | −2% |
| 4 | 163 mm/s | 184 | 2,1% | 47% | 20% | 0,92 | −3% |

- **Il sangue serve.** Respira il 99% delle cellule. Vietandolo (griglia grezza, due stirpi) ne respira il 38–57% e il cibo minimo per vivere sale di decine di migliaia di volte.
- **Si mette dietro lo stomaco**, intorno ai muscoli e nelle creste sottili sopra e sotto, dove tocca l'acqua: scambia come una branchia esterna. Nessuno gliel'ha detto.
- Corpi d'un pezzo solo. Residuo del cibo 10⁻¹⁰. Accorciamento massimo del muscolo 6%. Lavoro in crociera 2,1–2,7·10⁻⁴ W, pagato 3,0–3,3·10⁻⁴.

## Le cellule del dossier 22

Uniti i rami `claude/brave-franklin-vuvr94` (cellule specializzate), `claude/vita-fluido` e `claude/vita`. `esperimenti/creatura/muscolo.mjs` legge la potenza chiesta ai muscoli con le leggi di `istologia.js`: servirebbero **mitocondri per il 26–43% del volume** (limite 45%) e un capillare ogni 34–41 µm. È possibile, ma da colibrì. È un controllo a posteriori: in `creatura.js` i mitocondri non occupano ancora il posto dei filamenti, quindi la forza del muscolo è **sovrastimata**.

Nel visore ogni tessuto apre la sua cellula. Sono cellule di **riferimento terrestre**, non calcolate da questi corpi. Mancano l'enterocita e la cellula che digerisce.

## Limiti

- Stirpe 1 **non a convergenza** (−7%).
- Il sangue al 17–20% è alto: non ci sono vasi né cuore, ma un tessuto che trasporta. Pompare non costa a parte.
- Sostegno a metà del corpo, muscolo al 2%: resta lontano da un pesce. Stirpe 4 ha la coda spessa come una lastra.
- Pendenza della coda fino a 0,95: al margine della teoria.
- Le creste sono larghe una o due maglie.

# Passo 4 — Ossa e nervi: APERTO, non riuscito

Osservazione dell'utente sul passo 3: «sembra solo carne», mancano le ossa e i tessuti del lavoro precedente. È vero. Il sostegno è un solo tessuto morbido (5 MPa, cartilagine) e fa anche da riempitivo: a volume fisso conviene il tessuto che consuma meno.

Bozza in `esperimenti/creatura/creatura_ossa_bozza.js` (`src/vita/creatura.js` resta quello del passo 3). Leggi aggiunte, con derivate controllate: osso (17 GPa, 2.000 kg/m³), schiacciamento lungo l'asse, peso in acqua, flessione delle pinne sotto il carico dell'acqua, segnale nervoso che entra da davanti, mitocondri che tolgono posto ai filamenti, accorciamento massimo 8,9 /s di `corpi.js`, confronto a pari tessuto vivo.

**Esito, sette varianti su griglia grezza (5), cambiate guardando i risultati precedenti:**

- L'osso **non nasce**: 0,01–0,04 mm³ su ~115 a 3 mm di raggio.
- Il limite di velocità misurato porta il muscolo dal 2% al 4–20% del corpo.
- I nervi compaiono (3–6%), ma non formano un cordone riconoscibile.
- I corpi nuotano molto peggio (3–50 mm/s contro 151–165) e nelle ultime varianti perdono la coda: minimi locali.
- L'ipotesi «è la taglia» **non è confermata**: a 1 cm di raggio 0,5–0,9 mm³ su 4.200–5.500. La prova usa costanti di trasporto riscalate a mano.

**Perché.** Il modello chiede all'osso solo rigidità, e per quella ne basta pochissimo: lo stesso sostegno del passo 3, fatto d'osso, varrebbe circa 0,02 mm³. Mancano i carichi per cui l'osso serve in quantità: resistere alla rottura (morso dato e ricevuto, urti), la leva delle mascelle, il peso fuori dall'acqua. Da provare: lasciare che l'osso si depositi nel corpo già formato secondo gli sforzi, come in vita (`osso.js`, Huiskes), invece di cercarlo insieme alla forma.

# Passo 5 — Ossa, tendini, cartilagine, grasso e nervi nel corpo formato

`src/vita/crescita.js`, prova `test/test_vita_crescita.mjs` (15 controlli verdi). Vista: `esperimenti/creatura/creature_tessuti.html`. Nessuna vertebra, mandibola o costola nel codice.

**Osso.** Elasticità 3D sulle celle piene di mezzo corpo. Carichi: scatto (muscoli e acqua), preda in gola, morso di un predatore. Le forze vengono dai muscoli dell'animale, in scala. Regola di Huiskes; conta il carico più forte. L'osso che si oppone alla piega laterale paga un prezzo λ, regolato finché il corpo 3D si piega quanto prevede la nuotata di `creatura.js`.

| creatura | osso mm³ | piega / piega voluta | ultimo cambio | tendini sull'osso | sfrangiati | sotto la pelle |
|---|---|---|---|---|---|---|
| 1 | 1,09 | 1,10 | 0,4% | 5% | 90% | 5% |
| 2 | 0,74 | 1,07 | 0,8% | 45% | 49% | 6% |
| 3 | 0,73 | 0,95 | 1,0% | 31% | 56% | 13% |
| 4 | 1,19 | 1,04 | 0,9% | 38% | 58% | 4% |

Che cosa nasce: un telaio attorno alla bocca, archi attorno allo stomaco, ossa verticali fra i muscoli e nella coda. Sono 3–6 pezzi distinti (lamine oltre 2 µm: 79–92% dell'osso). **Non nasce una colonna vertebrale segmentata.**

**Tendini.** Da ogni capo di muscolo, lungo la trazione più forte, finché trovano osso o la trazione scende sotto il 10%. Diametro da forza / 13 MPa: circa 20–25 µm. **Cartilagine e fibroso**: il sostegno si divide secondo pressione e trazione di picco. **Grasso**: nel sostegno meno sforzato, quanto basta per pesare come l'acqua (42–48 mm³, circa 40% del corpo). **Nervi**: rete che si adatta dal punto della pelle che vede la preda, fuori dalla gola, ai muscoli. Assoni da 5–11 µm perché il comando arrivi entro un decimo di battito.

Corretto lungo la strada:
- il residuo d'osso (1e-5 → 170 kPa) era più rigido della carne e bloccava la piega: ora 1e-7;
- la forza dei muscoli nel 3D era metà di quella della trave;
- il corpo 3D senza osso si piega 2–13 volte più della trave di `creatura.js`, che trascura lo scorrimento del tessuto molle: ora è l'osso a colmare la differenza;
- risolutore esatto (Cholesky a profilo), circa 10 volte più veloce del gradiente coniugato e con lo stesso risultato.

La regola è stata cambiata dopo aver visto i primi risultati (divieto d'osso → prezzo; rigidità ∝ densità³ → ∝ quota): le previsioni non erano fissate prima.

**Limiti.** Non provato su una griglia più fine. Rigidità ∝ quota è il limite superiore. Le lamine stanno sotto la maglia (0,27 mm) e sono disegnate più spesse. I muscoli non si spostano per sfruttare le ossa, e il nuoto non è ricalcolato con ossa e grasso. La pelle è solo superficie. Le immagini delle cellule sono riferimenti terrestri (dossier 22); mancano condrocita ed enterocita.

# Passo 6 — Muscoli e ossa crescono insieme

Previsioni scritte prima di ogni calcolo (11 dicembre). Si confronta con i muscoli fermi del passo 5, a parità di nuotata richiesta:

- **P1** Servono almeno il 30% in meno di muscoli.
- **P2** Almeno il 60% dei tendini finisce sull'osso (media delle quattro).
- **P3** Nasce un osso assiale: lungo almeno il 60% del tratto fra stomaco e coda.
- **P4** Nel modello del nuoto (`creatura.js`) il corpo nuovo scatta almeno veloce come il vecchio.
- Vertebre distinte: nessuna previsione, si conta che cosa nasce.

## Risultati del passo 6 (11 dicembre)

`src/vita/insieme.js`, prova `test/test_vita_insieme.mjs` (8 controlli verdi). Calcolo: `esperimenti/creatura/insieme/cresci.mjs`, risultati e registri in `esperimenti/creatura/insieme/risultati/`, vista `esperimenti/creatura/creature_tessuti.html` → ora `creature_insieme.html`.

Corpo 3D e acqua (Lighthill, come `creatura.js`) risolti insieme. Spinta = resistenza dà la velocità. Con il volume di muscolo del passo 5 fisso, muscoli, osso, frequenza e uno strato nuovo sopra il corpo crescono dove la creatura scatta più veloce (aggiunto esatto). Un passo che rallenta si annulla e si rifà più piccolo. Il calcolo si ferma quando nessun passo, per quanto piccolo, la rende più veloce.

| creatura | scatto passo 5 (nel 3D) | al battito migliore | scatto passo 6 | battiti/s | osso mm³ | tendini sull'osso |
|---|---|---|---|---|---|---|
| 1 | 88 mm/s | 91 | **111** | 64 | 1,63 | 39% |
| 2 | 55 | 60 | **154** | 74 | 0,73 | 39% |
| 3 | 42 | 50 | **128** | 95 | 0,77 | 43% |
| 4 | 32 | 37 | **138** | 69 | 1,11 | 23% |

**Previsioni.**
- **P1** (≥30% di muscolo in meno a pari nuotata): **confermata, ma stimata**. Con U³ ∝ muscolo, per lo scatto di prima basterebbe il 50%, 5%, 4% e 1% del muscolo. La stima usa la legge di scala, non un calcolo a muscolo ridotto.
- **P2** (≥60% dei tendini sull'osso): **smentita**, media 36% (era 30% nel passo 5).
- **P3** (osso assiale su ≥60% del tratto fra stomaco e coda): **non giudicata**. Le fette con una lamina oltre 2 µm sono il 63–93% del tratto, ma la misura non controlla che l'osso sia uno solo e lungo l'asse.
- **P4**: la misura scelta non va bene, perché la trave di `creatura.js` ignora ossa e scorrimento. Numeri della trave: 84, 69, 75 e 68 mm/s.
- **Vertebre**: non nascono pezzi ripetuti e separati.

**Cambiato dopo aver visto i risultati.** Nell'ordine:
1. Obiettivo: da ampiezza dell'onda a scatto a muscolo fisso.
2. Tetto del battito a 100 Hz (larve di pesce, [R]).
3. Lo strato nuovo, invece di sparire o restare velo, diventa corpo pieno se ha almeno l'1,5% di muscolo o una lamina d'osso oltre 0,3 µm (scelte).
4. Passi annullati se rallentano (0,5% sul precedente, 2% sul migliore).
5. Corretto un errore: all'inizio si toglievano il 45–65% delle ossa del passo 5 e il 10% dei muscoli, e la creatura 1 finiva più lenta di prima.

Le corse prima di quest'ultima correzione non valgono.

**Limiti.** I muscoli tirano solo lungo x. Piccole deformazioni. Il sangue non si adegua. Ottimo locale. Griglia non raffinata. La resa della bocca (10%, dossier 25) non è toccata.

# Passo 7 — Ogni modo di procurarsi il cibo dà una forma

Richiesta dell'utente: «tutti i modi in cui si può procacciare cibo danno origine a una forma». Nel codice non si scrivono bocche, filtri, tentacoli o modi di nutrirsi. Si scrive solo **com'è fatto il cibo**, con la sua fisica, e il corpo evoluto si calcola come nei passi 1–3.

**Che cosa distingue un cibo dall'altro:**
- dove sta: nell'acqua, sul fondo, sciolto, nella luce;
- se scappa e a che velocità;
- se va avvistato o arriva con l'acqua;
- quanto è grande rispetto ai pori del tessuto.

**I cibi del mare** (dalla rete del dossier 25), in ordine di lavoro:
1. **Prede che scappano** (copepodi): passi 2–6.
2. **Cibo portato dall'acqua** (plancton, neve marina): non scappa e non va avvistato. Le particelle viaggiano con l'acqua che attraversa il corpo e il tessuto le trattiene, come un setaccio. L'acqua attraversa il corpo solo se il corpo nuota. Non c'è pompa: le ciglia non sono modellate (limite).
3. **Cibo sciolto**: entra dalla pelle per diffusione.
4. **Cibo sul fondo**: serve una parete solida nel modello.
5. **Prede che arrivano da sole** (agguato): l'incontro dipende dal moto della preda, non da quello del cacciatore.
6. **Luce per alghe ospiti**.

## Previsioni per il cibo portato dall'acqua (scritte prima di ogni calcolo, 12 dicembre)

Si confrontano, a parità di stirpe, griglia e giri, due corpi: quello per le prede che scappano (passo 3) e quello per il cibo portato dall'acqua. Griglie 5 e 8, giri 160 e 80, stirpi 1–4.

- **Q1** Il corpo che filtra è attraversato: almeno il 5% dell'acqua che entra dal davanti esce dietro passando nel corpo. Nel cacciatore, meno della metà di quella quota.
- **Q2** Trattiene di più: resa almeno 30%, contro il 10% del cacciatore.
- **Q3** È più largo di fronte: sezione frontale / lunghezza² maggiore che nel cacciatore, in almeno 3 stirpi su 4.
- **Q4** Ha meno muscolo del cacciatore, in almeno 3 stirpi su 4.

## Primo esito (anteprima, non a convergenza)

Griglie 5 e 8, giri 160 e 80. Negli ultimi 10 giri il cibo minimo scendeva ancora dell'1–15%: i corpi **non sono finiti**.

| | cibo minimo | resa | acqua che attraversa | sezione / L² | muscolo |
|---|---|---|---|---|---|
| prede che scappano (stirpi 1–4) | 0,0016–0,0021 | 10–18% | 0,00–0,03% | 0,31–0,37 | 1,6–1,9% |
| cibo portato dall'acqua | 0,26–4,1 | 0,01–0,05% | 0,00–0,17% | 0,33–0,46 | 0,6–0,7% |

- **Q3** (più largo di fronte): sì in 3 stirpi su 4. **Q4** (meno muscolo): sì in 4 su 4.
- **Q1** (attraversato ≥5%) e **Q2** (resa ≥30%): **no**. L'acqua gira attorno al corpo; dentro ci sono cavità chiuse.
- Il filtratore chiede 150 volte più cibo del cacciatore. Con queste leggi, filtrare non conviene.

**Perché, probabilmente.** L'acqua entra solo se il corpo nuota, e un canale passante non si apre a piccoli passi: finché non buca tutto il corpo, l'acqua non lo usa. Gli animali veri di questa taglia che filtrano muovono l'acqua con ciglia o con una pompa. Qui non ci sono: è la legge mancante, da aggiungere prima di giudicare Q1 e Q2.

# Passo 7b — Le ciglia che muovono l'acqua

Unito il ramo `claude/vita-anatomia` in `claude/vita` (avanzamento diretto: conteneva già tutto `claude/vita`).
La chat corpi e animali riprende da qui.

**Legge.** Un sesto tipo di cellula, «pompa» (`C`), con flagelli che spingono l'acqua lungo l'asse, da davanti a dietro.
Il verso è **imposto**. Pompa a curva lineare (Asadzadeh et al. 2020, eLife 9:e61012, eq. 1).
Su ogni faccia lungo x il flusso è u = g·(ΔP + s), con s = G·h·k/μ·C̄ e k = h²/32 (una cella d'acqua è un poro di diametro h; dichiarato).
- G: gradiente massimo di un tessuto tutto ciliato. Banda 2·10³–5·10⁴ Pa/m. L'unità di Asadzadeh (0,058 Pa su ~8 µm) dà 7·10³.
  I canali delle spugne vogliono 2–50 Pa su 1–5 mm.
- Pc: potenza dei flagelli 40–1000 W/m³ di cellule, resa chimica 0,25 come il muscolo.
- Si usano gli **estremi favorevoli**: G = 5·10⁴, Pc = 40. Se filtrare non conviene così, non conviene.
- Controllo, non taratura: il costo vale 1,3–32% del mantenimento del tessuto, dentro la banda misurata dei filtratori
  (meno del 4% secondo Riisgård, almeno il 28% secondo Leys et al. 2011).
- La pompa lavora solo dove c'è acqua: in un tessuto pieno la conduttanza è quasi nulla e la spinta non fa nulla.

Codice: `creatura.js` (opzione `vita.ciglia`; spenta, tutto è identico). Prova `test_vita_ciglia.mjs` (5 verdi):
- con C = 0 J identico;
- derivate esatte, scarto ≤ 10⁻⁴;
- costo esatto, scarto 10⁻¹²;
- a corpo fermo l'acqua attraversa solo con le ciglia.

## Previsioni (scritte prima delle corse, 11 dicembre)
Protocollo dei passi precedenti: stirpi 1–4, griglie 5 e 8, giri 160 e 80. Poi un secondo livello di giri, finché il cibo minimo cambia
meno dell'1% negli ultimi 8 giri registrati (convergenza). Confronto a pari stirpe fra filtratore senza ciglia (passo 7) e con ciglia.
- **Q1** (rigiudicata) almeno il 5% dell'acqua che investe la sezione più larga la attraversa.
- **Q2** (rigiudicata) la resa sul cibo che entra è almeno il 30%.
- **Q5** con le ciglia il cibo minimo scende almeno di 10 volte rispetto al filtratore senza ciglia, in almeno 3 stirpi su 4.
- **Q6** con le ciglia il corpo nuota più piano (crociera) del filtratore senza ciglia, in almeno 3 stirpi su 4.
- **Q7** le ciglia stanno lungo condotti che attraversano il corpo: più della metà del volume ciliato è in celle con almeno metà acqua.

## Primo esito del passo 7b (griglie 5 e 8, giri 160 e 160): NON a convergenza
In tutte le 8 corse il cibo minimo scendeva ancora del 20–74% negli ultimi 80 giri. I numeri sono provvisori.

| stirpe | senza ciglia: R / crociera / resa | con ciglia: R / crociera / resa / ciglia in acqua / quota del costo |
|---|---|---|
| 1 | 0,18 / 105 mm/s / 0,35% | 1,36 / 0,11 mm/s / 11% / 83% / 0,12% |
| 2 | 0,19 / 92 / 0,37% | 0,70 / 0,02 / 19% / 81% / 0,19% |
| 3 | 3,8 / 21 / 0,08% | 1,13 / 0,15 / 12% / 84% / 0,12% |
| 4 | 0,22 / 97 / 0,31% | 0,29 / 79 / 0,25% / 25% / 0,05% |

Rispetto all'anteprima del passo 7, i filtratori senza ciglia ora scendono a R 0,18–0,22 (con più giri; la stirpe 3 resta indietro).
Filtrano **nuotando**: una corrente forte su una resa bassissima.

Con le ciglia nascono due strategie diverse:
- **corpo fermo** (stirpi 1, 2 e 3): crociera sotto 0,2 mm/s, l'acqua mossa dalle ciglia, resa 11–19%, le ciglia in condotti pieni d'acqua;
- **nuotatore** (stirpe 4): ciglia scarse, come senza.

**Per ora la strategia ferma vive con più cibo** di quella che nuota: R 0,7–1,4 contro 0,18–0,22.
Le ciglia costano lo 0,05–0,19% della spesa, quindi il limite non è il costo ma la portata.

Previsioni, provvisorie:
- **Q5**, cibo ÷10 con le ciglia: per ora **smentita**. Il cibo sale.
- **Q6**, più lento: sì, in 3 stirpi su 4.
- **Q7**, ciglia in condotti d'acqua: sì, in 3 su 4.
- **Q2**, resa ≥ 30%: no, 11–19%, ma 30–50 volte quella dei nuotatori.
- **Q1**: la misura «quota dell'acqua che attraversa» è riferita alla velocità di nuoto e perde senso a corpo fermo (dà 645%).
  Va sostituita con la portata assoluta. Non giudicata.

Si rilancia con 480 giri sulla griglia 8.
