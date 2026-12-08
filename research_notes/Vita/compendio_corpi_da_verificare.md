# Compendio «Modularità corporea, ingegneria dei tessuti e simulazione multiscala» (incollato dall'utente, 9/12/2026)

> **Pista, non fonte.** Questa è la sintesi dei contenuti con il primo controllo; il testo integrale è nella conversazione. Ogni valore va letto sulla primaria prima del codice.

## Contenuti e confronto con il codice

| Voce del compendio | Stato da noi | Esito |
|---|---|---|
| Quattro livelli: geni (GRN/ODE), cellule (CPM/vertex), tessuti (FEM, fibre), organi (corpi articolati, meccanostato) | geni in `evoluzione.js` e `cellula.js`; cellule in `tessuti.js` (senza dinamica di forma); tessuti a sfere XPBD in `corpi.js`; osso in `osso.js`; vasi in `trasporto.js` | quadro utile, generico |
| Zoom conservativo, Poisson-disk, multinomiale condizionata | fatto (13, 17) | confermato |
| **Cellular Potts (GGH)**: H = ΣJ(τ,τ′)(1−δ) + Σλ_V(V−V₀)² + Σλ_S(S−S₀)², Metropolis (Glazier e Graner 1993, PRE 47, 2128) | **manca**: da noi la segregazione dei tessuti non nasce dall'adesione | **da valutare**: candidato per la differenziazione spaziale |
| Numeri di CompuCell3D (J, volumi, λ) e script Python | — | **senza fonte**: illustrativi, non usare |
| Continuo F = F_e·F_a·F_g, sforzo attivo T_max·a·f_L·f_V·(a⊗a), passivo di Holzapfel–Gasser–Ogden | da noi: legami a sfere con Hill (f_V) e costo isometrico; f_L manca | da valutare: rappresentazione a continuo (vedi prompt) |
| Vasi con L-system più la legge di Murray | da noi una **rete adattiva** (Murray emergente, esponente 3,00) | la nostra soluzione è più emergente |
| Limite di diffusione ~200 µm | da noi R_max da Krogh col metabolismo del tessuto (~1 mm per metabolismi bassi) | coerente come ordine; dipende dal metabolismo |
| Meccanostato di Huiskes 1987 (J. Biomech. 20, 1135), zona pigra w | da noi Huiskes 2000 (rimodellamento locale) | conferma |
| Grafo diretto di Sims 1994 per i moduli | da noi crescita per GRN | alternativa nota, non emergente dallo sviluppo |
| SOFA (FEM iperelastico) | — | strumento, non legge |
| «Palyanov, Khayrulin e Larson 2018, Cybernetics and Physics 7(3)» (Sibernetic/OpenWorm) | — | **citazione dubbia**: il lavoro noto è in Phil. Trans. R. Soc. B 373 (2018) [R] |

## Che cosa non dice

Non risponde alle domande specifiche del prompt di ricerca:
- la propulsione a Re intermedio;
- la dimensione delle popolazioni;
- l'origine di assi e segmenti;
- le costanti delle articolazioni;
- la validazione contro misure.

Per queste c'è il prompt nuovo.
