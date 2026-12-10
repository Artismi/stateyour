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
