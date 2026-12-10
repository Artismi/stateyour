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
