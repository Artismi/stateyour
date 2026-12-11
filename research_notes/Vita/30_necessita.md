# 30 — Le necessità: si scrivono le leggi, tutto il resto emerge

Richiesta dell'utente (11 dicembre): «noi aggiungiamo le necessità e le differenziazioni emergono», e poi:
«anche la forma del corpo, le specializzazioni, la forma e la disposizione degli organi, delle ossa, della cartilagine,
della cheratina, di ogni cosa».

## La regola
Nel codice si scrivono soltanto due cose.
- **Le necessità**: leggi fisiche locali con costo e beneficio, e le loro derivate esatte.
- **I materiali e i tipi di cellula**: proprietà misurate, con fonte e banda.

Il corpo è un campo di celle, e ogni cella ha frazioni di tipi cellulari (`creatura.js`).
L'ottimizzatore cerca il corpo che vive con meno cibo dato tutto l'insieme.
Non si scrive nessun organo, nessuna posizione, nessuna forma.
Le soluzioni in forma chiusa note (Scholander, Berg e Purcell, Cherniak, Thayer, Murray…) servono solo come **controlli**:
la legge locale, ottimizzata, deve ritrovarle.
Quello che resta imposto è dichiarato: simmetria destra–sinistra, verso delle ciglia, lato da cui arriva la preda.

## Registro: necessità → legge → che cosa deve poter emergere
| necessità | legge (stato) | può emergere |
|---|---|---|
| muoversi nell'acqua | Lighthill, pressione \|n_x\|³, Blasius (`creatura.js`, fatto) | forma affusolata, coda, pinne, peduncolo |
| prendere cibo che scappa | incontro e presa u²/(u²+Vp²) (fatto) | bocca, gola, stomaco |
| cibo portato dall'acqua | setaccio del tessuto + **ciglia-pompa** (passo 7b, in corso) | spugna, branchie filtranti, sifoni |
| ossigeno a ogni cellula | Fick + sangue che trasporta (fatto) | sangue, branchia esterna, vasi |
| reggere i carichi | elasticità 3D + Huiskes + Carter (`crescita.js`, fatto) | ossa, cartilagine, tendini, collagene |
| non farsi mangiare | mortalità secondo la velocità di fuga (fatto); morso e perforazione sulla superficie (in corso) | velocità, pelle spessa, **cheratina** (scaglie, corazze) |
| galleggiare | densità media come l'acqua (fatto) | grasso |
| non perdere calore | conduzione, convezione e compressione del pelo (in corso) | grasso, pelo, piume |
| non seccarsi all'aria | evaporazione di Maxwell (`evoluzione.js`, fatto); barriera della cheratina (in corso) | pelle cornea |
| sapere dov'è il cibo o il pericolo | ottica e fotoni (`occhio.js`, fatto), Berg e Purcell, onde sonore (in corso) | occhi, narici, orecchie, la loro distanza |
| coordinare | segnale con ritardo e costo lungo il tessuto nervoso (in corso); oscillatori (`nervi.js`, fatto) | nervi, gangli, cervello, mielina |
| non farsi vedere | luce attenuata, sfondo, occhio del predatore, Turing (in corso) | controombreggiatura, macchie, strisce |

## Lavori in parallelo (11 dicembre)
Quattro moduli nuovi, ognuno come legge locale con derivate:
- `sensi.js`: olfatto e udito;
- `cervello.js`: conduzione, costo e posto dei centri;
- `colore.js`: Turing più mimetismo;
- `pelle.js`: scambio contro protezione, isolamento, cheratina.

Poi il **passo di unione**: ogni legge entra in `creatura.js` come nuovo tipo cellulare con il suo termine di costo.
Ogni ingresso porta la sua prova di condizionalità: con la necessità l'organo nasce, senza no.
