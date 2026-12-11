# 23. Il corpo evoluto, calcolato direttamente

Regola dell'utente (10 dicembre 2026): «noi calcoliamo direttamente il corpo evoluto». Non si simulano generazioni (dossier 17: «non far girare l'evoluzione, interrogarla») e non si montano organi (dossier 22).

**Idea.** Un corpo evoluto è un punto che nessuna piccola modifica migliora. `src/vita/evoluto.js` lo risolve: ogni punto dello spazio è acqua o cellula, ogni cellula divide il proteoma fra trasportatori ed enzimi; flusso, ossigeno, enzimi e cibo seguono le loro leggi; il merito è il cibo minimo con cui il corpo va in pari (R*). Il gradiente aggiunto è esatto (contro differenze finite: 4–5 cifre). La stirpe (indirizzo) fissa solo la minima irregolarità di partenza: più soluzioni stabili = piani corporei diversi.

## Viste prima delle previsioni (griglia 20)
Da una palla piena: cavità, bocca verso la corrente, cellule a enzimi raccolte dentro, parete che assorbe. Prima versione sbagliata: il cibo passava attraverso la parete (cavità senza aperture). Poi l'acqua filtrava ancora dalle pareti, 40% (griglia 20) e 18% (griglia 30): permeabilità resa più ripida.

## Previsioni, scritte PRIMA della corsa (griglia 24, 4 stirpi per ambiente)
1. Base (1 mm, cibo in particelle): cavità con almeno un'apertura in 4 su 4, e apertura principale sul lato della corrente in almeno 3.
2. Gli enzimi stanno affacciati alla cavità più dei trasportatori, in 4 su 4.
3. Cibo già sciolto: nessuna cavità digerente (acqua chiusa < 0,05 del corpo) in almeno 3 su 4.
4. Ossigeno al 20%: parete più sottile della base, in media.
5. Corpo da 3 mm: la parete non si ingrossa con la taglia (meno di ×1,5 invece di ×3).
6. Corpo da 3 mm: almeno due aperture in almeno 2 su 4 (il sacco non basta più).
7. Acqua quasi ferma (0,01 mm/s): la bocca perde la direzione: sul lato della corrente in non più di 3 su 4 (debole, dichiarato).

## Prima corsa: NON valida
I 24 corpi della prima corsa (griglia 24) non erano ottimi: R* scendeva a 4–8 e poi risaliva a 150–1500 mentre ogni punto veniva costretto a essere tutto acqua o tutto cellula, con passo troppo lungo. Corretto dopo averla vista: il passo si accorcia quando non migliora più, il corpo è il migliore trovato, e un punto può restare poroso (canali più sottili della maglia). Dopo la correzione R* scende da ~1600 a ~3 e si ferma (griglia 14 e 18, stessi ordini). Le previsioni sono rimaste quelle scritte prima; la griglia è passata da 24 a 20 e i giri da 120 a 240.

## Seconda corsa (griglia 20, 240 giri, 4 stirpi per ambiente)
| ambiente | R* (mol C/m³) | bocca verso la corrente | uscita dietro |
|---|---|---|---|
| piccolo, 0,3 mm | 1,2–2,8 | 4/4 | 0/4 |
| base, 1 mm | 2,6–4,5 | 4/4 | 0/4 |
| grande, 3 mm | 6,7–11 | 4/4 | 3/4 (**non valido**, vedi sotto) |
| ossigeno 20% | 22–45 | 4/4 | 0/4 |
| acqua quasi ferma | 18–19 | nessuna bocca | – |
| cibo sciolto | 0,316 | nessuna bocca | – |

1. Cavità e bocca verso la corrente: 4/4, **verde**.
2. Enzimi affacciati alla cavità più dei trasportatori: 4/4, **verde**, ma con margini piccoli in due stirpi (1,00 contro 0,97).
3. Cibo sciolto, nessuna cavità: **verde**, ma per una ragione più forte del previsto: non si forma nemmeno il corpo, le cellule restano sparse.
4. Poco ossigeno, parete più sottile: **rosso** (0,54 mm in entrambi).
5. La parete non si ingrossa con la taglia: **rosso** (×3). La misura conta maglie intere (sempre 3), quindi 4 e 5 vanno rimisurate con una griglia più fine.
6. Corpo grande, almeno due aperture: 4/4, ma **non valido**: anche la base ne ha spesso due (entrambe davanti), e nei corpi da 3 mm il cibo si ammassa a 14 000–29 000 mol C/m³, più fitto di un tessuto (10 000). Nella base il massimo è 5 600–8 800: possibile.
7. Acqua ferma, bocca senza direzione: non decidibile, la bocca non c'è.

## Che cosa è scritto e che cosa emerge
- **Scritto:** due proteine (trasportatori, enzimi), le leggi di flusso e diffusione, la taglia del corpo, la corrente, i coefficienti `VITA` (in parte scelti).
- **Emerso:** cavità, bocca, il suo verso, il posto delle cellule a enzimi, il non formarsi del corpo quando non serve.
- **Non c'è:** muscoli, sostegno, pelle come difesa, luce, segnali, quindi né zampe né occhi né nervi. Per ora è al livello di una spugna o di un'idra, non di un animale evoluto.
- **Limiti:** ottimo locale, non prova di ottimo globale; flusso di Darcy e non di Stokes; il cibo non ha ingombro; la taglia è data, non calcolata; il tempo trascorso (quanto la stirpe è vicina all'ottimo) non entra ancora.

## Prossimo passo
Ingombro del cibo; poi una terza proteina che contrae e una che irrigidisce, con le leggi della meccanica nello stesso calcolo: il corpo deve pagarsi la corrente che oggi riceve gratis.

# Passo 2: contrarsi, irrigidirsi, nuotare

Aggiunti nello stesso calcolo: ingombro del cibo; cellule che si contraggono (asse e fase per punto, battito comune) e che irrigidiscono; elasticità; nuoto con la spinta di Lighthill 1971 [R]. **La corrente non è più regalata:** è la velocità con cui il corpo nuota (più 1 µm/s di acqua mai ferma). Derivate contro differenze finite: 3–4 cifre, meccanica compresa.

**La valle.** Un muscolo che non muove ancora niente costa soltanto. Due partenze: ferma, e mobile (muscoli quasi gratis e premio alla velocità, che spariscono nel primo terzo del calcolo). Il merito finale è lo stesso, R*: vince il più basso. È una scelta di ricerca, non una legge.

**Limiti.** Lighthill vale per corpi snelli e Reynolds alti; qui Re è 10–100. Niente risonanza, niente onda che viaggia (una sola fase e la sua opposta), niente affondamento, niente sprint, niente predatori. Il battito comune è imposto: non ci sono nervi. I muscoli non devono ricevere cibo dall'intestino.

## Previsioni, scritte PRIMA della corsa (griglia 14, 200 giri)
Già visto prima di scriverle: stirpe 0 a 3 mm, griglia 12: mobile 5,0, ferma 31; a 1 mm la corsa mobile incompleta era a 49.
1. A 3 mm chi nuota vive con meno cibo di chi sta fermo: 4 mobili su 4 sotto la migliore delle ferme.
2. A 1 mm vince chi sta fermo (l'acqua è più viscosa): almeno 3 mobili su 4 sopra la migliore ferma.
3. A 3 mm l'ampiezza è maggiore dietro che davanti (una coda) in almeno 3 su 4.
4. Muscoli opposti ai due lati: correlazione fra fase e lato ≥ 0,3 in almeno 3 su 4.
5. Il sostegno serve: ne usa ≥ 5% almeno 3 su 4, e senza (stessa stirpe) R* è peggiore in almeno 3 su 4.
6. L'apertura principale sta davanti in almeno 3 su 4.
7. Il cibo non supera 10 000 mol C/m³ in nessun corpo.

**Correzione prima di ogni risultato:** la prima partenza della corsa è stata fermata dopo 3 minuti, senza nessun corpo finito. Il calcolo del cibo ammassato si bloccava a un errore di 8·10⁻⁵ e lasciava valori vecchi dentro il tessuto fitto. Ora arriva a ~10⁻¹⁰ o meno. Previsioni invariate.
