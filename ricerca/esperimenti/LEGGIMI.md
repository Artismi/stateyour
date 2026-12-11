# Generalizzare a parole mai viste: il confronto vero (11 dicembre 2026)

Questi esperimenti girano sul motore vero (`src/forme/`). Tutto è deterministico: due giri danno gli stessi numeri.
Le letture delle 84 parole che hanno odori sono in `letture.json`, fatte una volta con `node letture.mjs` (giudice 3D).

| file | cosa fa |
|---|---|
| `esperimento.mjs` | il confronto di Claude: 56 parole viste e 28 mai viste, con la divisione scelta dalla sorgente; riferimenti (lettura, vuoto, una forma per tutte, una per categoria, il vicino per odore); odori piatti o idf; insegnamento attuale o pulito; poi 30 generazioni di ES o di node perturbation; 3 cervelli. Uscita: `risultati-claude.txt` |
| `esperimento2.mjs` | le tre strade: un istinto che sceglie, un odore che porti la forma, l'occhio che generalizza. Uscita: `risultati-strade.txt`. Il lessico lo legge dalla copia di artista-osservatore accanto a stateyour |
| `esperimento3.mjs` | le tre mosse dopo: ricordi a pezzi, più ricordi, un odore di parti visive. Uscita: `risultati-mosse.txt` |
| `esperimento_forme.mjs` | lo script di Gemini, com'è, con i soli percorsi cambiati: 70 viste e 20 mai viste. Uscita: `risultati-gemini.txt` |

## I risultati

Sulle parole mai viste i bit sono quelli del giudice 3D: meno è meglio.

| | mai viste, bit | IoU |
|---|---:|---:|
| lettura (il maestro guarda il disegno) | 714 | 0.82 |
| **vuoto (nessuna forma)** | **2125** | 0.04 |
| una forma sola per tutte («foglia») | 2132 | 0.34 |
| il vicino per odore (prende la lettura della parola vista più simile) | 2353–2512 | 0.39 |
| istinto, miglior variante (insegnamento pulito) | 2933 | 0.26 |
| istinto, insegnamento attuale | 3008 | 0.29 |
| istinto, odori idf | 3009–3096 | 0.25–0.27 |

Media su 3 cervelli; il vicino è misurato sul primo.

Sulla divisione di Gemini il vuoto vale 2449 bit e la lettura 765. L'istinto fa da 2572 a 2815 bit. Il collasso, che guarda il disegno per 250 prove, fa da 1354 a 1509.

## Cosa vuol dire

1. **Sulle parole mai viste l'istinto è peggio della forma vuota.** Nessuna variante cambia questo fatto: né gli odori pesati, né l'insegnamento pulito, né ES o node perturbation.
2. **ES e node perturbation dopo l'insegnamento non spostano nulla.** In modo prudente ogni passo viene rifiutato: sulle viste il cervello è già dove lo mette il maestro.
3. **Da zero, su 10 parole (script di Gemini):**
   - a parità di generazioni l'ES attuale impara più del node perturbation: dopo 60 generazioni, 1412 bit contro 1633;
   - a parità di tempo vince il node perturbation, che è tre volte più veloce (5,8 s contro 17,2 s).
4. **Parole simili non condividono le cellule.** Le cellule accese in comune sono poche: Jaccard faro/lampione 0,10, casa/castello 0,08, contro faro/albero 0,05. Con l'idf scendono ancora, a 0,05. Gli odori fatti di id di synset hashati in 51 glomeruli non portano la somiglianza di forma.
5. **L'istinto è peggio del vicino.** Il vicino prende una forma intera e coerente; l'istinto mescola i numeri di forme diverse e ne esce una forma che non è nessuna delle due.
6. **Funziona solo guardare.** Il collasso, che vede il disegno, dimezza i bit sulle parole mai viste.

## Le tre strade (`esperimento2.mjs`)

- **Un odore che porti la forma.** Non c'è: tra somiglianza d'odore e somiglianza dei disegni la correlazione di rango è
  zero, sia con gli odori attuali sia con quelli più stretti (solo il senso della categoria, gli iperonimi vicini e le
  parti ereditate).
- **Un istinto che sceglie.** Richiamare una forma intera (2389–2460 bit) costa meno che mescolare (2933–3011), ma resta
  peggio del vuoto.
- **L'occhio che generalizza.** Guardare il disegno tra i ricordi costa 1166 bit; guardare e poi collassare nelle uscite
  ne costa 1001, contro i 1337 del collasso nei pesi.

Nel motore (`src/forme/moscerino.js`) sono entrati `ricorda`, `richiama`, `guarda`, `riguarda` e l'opzione `pulita` di
`insegna`. Le prove sono `test/test_forme_moscerino.mjs`, parte H.

## Le tre mosse (`esperimento3.mjs`)

- **A pezzi.** Con 56 ricordi la forma si dice in 870 bit invece di 957, e l'IoU sale da 0,68 a 0,74. I bit del giudice
  restano quasi uguali.
- **Più ricordi.** Il guadagno grosso è da 10 a 20 ricordi (da 1122 a 993 bit); poi è piatto.
- **Parti visive.** Solo 6 parole su 84 hanno parti che sono cose disegnate, e aiutano solo la ruota.
