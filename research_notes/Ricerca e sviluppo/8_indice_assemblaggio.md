# 8 — Indice di assemblaggio molecolare (Assembly Theory), primo pezzo compatibile del rapporto

## Fonti

**Marshall et al. 2021, Nat Commun 12:3033** [letto, testo PMC8144626]:

- i mattoni sono i **legami**, non gli atomi;
- l'unione di due oggetti avviene "superimposing an atom from each";
- gli oggetti già costruiti si possono riusare;
- MA è la lunghezza della via **più corta**;
- l'algoritmo "split-branch" del lavoro dà solo un **limite superiore**;
- la soglia è MA ≈ 15: sopra, nei loro campioni, ci sono solo campioni viventi;
- "≈ 15–20" corrisponde a una probabilità di formazione per caso di circa una molecola su una mole.

**Il README di croningp/assembly_go** [letto]:

- l'aspirina dà "Assembly Index: 8";
- il grafo ha 13 vertici C/O e 13 lati con ordine di legame, quindi **senza idrogeni**.

**Seet et al. 2024, arXiv 2410.09100** [letto: solo il riassunto]:

- rappresenta lo stato come un insieme di frammenti fatti di liste di lati;
- riusa gli stati con l'hashing.

La regola di ricorsione che uso qui è [a memoria]. Per questo la verifico contro una definizione indipendente (prova A2).

## Definizione usata (scritta prima di misurare)

**Il grafo:**

- grafo molecolare senza idrogeni;
- vertici etichettati con l'elemento, lati etichettati con l'ordine di legame (forma di Kekulé).

**La regola di ricorsione:**

- lo stato è una partizione di un sottoinsieme dei lati in frammenti connessi;
- una mossa sceglie due copie isomorfe, disgiunte sui lati, di un sottografo connesso h con almeno 2 lati;
- la mossa toglie la seconda copia dal suo frammento, che si spezza nelle sue componenti;
- la mossa stacca la prima copia come frammento a sé, così che resti riusabile;
- ogni mossa risparmia |h| − 1 passi;
- **MA = |E| − 1 − risparmio massimo.**

La ricerca è esaustiva e deterministica, con memoria degli stati già visti.

## Prove e soglie (fissate prima)

**A1 — Catene.** Una catena di n legami identici è costruita solo da sottocatene. Quindi MA è la lunghezza minima
di una catena di addizione, l(n) (Knuth, TAOCP vol. 2 §4.6.3, tabella dei valori) [a memoria per la tabella; il
fatto segue dalla definizione].

- Per n = 1…16, l(n) = 0, 1, 2, 2, 3, 3, 4, 3, 4, 4, 5, 4, 5, 5, 5, 4.
- Soglia: **uguaglianza esatta** su tutti i 16.

**A2 — Definizione diretta.** Una ricerca in avanti indipendente: si parte dal serbatoio dei legami e ogni passo unisce
due oggetti del serbatoio in un sottografo connesso del bersaglio. È applicata a 200 grafi etichettati casuali
(seme fisso), con 3–7 lati e cicli ammessi.

- Soglia: **uguaglianza esatta** in 200 casi su 200.

**A3 — Aspirina.** Lo stesso grafo del README di assembly_go.

- Soglia: **MA = 8 esatto**.

**A4 — Determinismo.** L'impronta FNV-1a degli indici di A2 è uguale in due esecuzioni.

## Cosa NON è

- Non c'è il valore di soglia 15 tarato su questo motore: il motore chimico del progetto produce molecole che non
  sono la chimica reale.
- La soglia resta un'**osservabile da riportare**, non una regola che decide la "vita".

## Esiti [misurato] (`node strumenti/nodo.cjs test/test_assemblaggio.mjs`, 16 s)

Tutte e quattro le prove passano.

| Prova | Esito |
|---|---|
| **A1** | Catene n = 1…16: [0,1,2,2,3,3,4,3,4,4,5,4,5,5,5,4], uguali a l(n) per tutti e 16. Il caso n = 15 è utile: la via più corta 1, 2, 3, 6, 12, 15 non è quella per raddoppi, e la rimozione di copie la trova. |
| **A2** | 200 grafi su 200 coincidono con la definizione diretta. Il campione è informativo: 138 grafi hanno cicli e 36 hanno un riuso effettivo (MA < \|E\| − 1). |
| **A3** | Aspirina: MA = 8, come nel README di assembly_go. |
| **A4** | Impronta `26f0d54d`, uguale nelle due esecuzioni. |

## Cosa resta

- **Costo.** La ricerca esaustiva è esponenziale: va bene per le molecole del progetto, fino a circa 15–20 legami. Per
  molecole più grandi servirebbe il limite superiore split-branch di Marshall oppure i limiti di Seet et al., di cui
  non ho letto il testo pieno.
- **Aggancio.** Non è collegato a `src/camera/reazioni.js`: quel file è di altri. L'aggancio naturale è un'osservabile
  "MA massimo presente nel bagno" accanto a `maxRAF`, da decidere col coordinatore.
- **Valori pubblicati di altre molecole.** Le figure 2c e 3a di Marshall e la sezione 7 del supplemento non sono state
  lette: le figure sono immagini e il supplemento non era raggiungibile. Una prova A3 più larga richiede quei valori.
