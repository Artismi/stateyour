# 27 — Nervi, mielina e cervello: la fisica del bisogno di portare un segnale

Codice: `src/vita/cervello.js`. Prova: `test/test_vita_cervello.mjs` (18 prove, **3 rosse**). Dati: `test/dati/celegans277/` (Kaiser e Hilgetag 2006).
Riga di `21_perche.md`: «Nervi e cervello: lunghezza dei fili e ritardo: il centro sta vicino ai sensi che parlano di più — manca».
I neuroni di Matsuoka (`nervi.js`, dossier 19) restano come sono: qui si scrive quanto costa e quanto tarda portare i loro segnali da un punto all'altro del corpo.

## Che cosa NON fa
Non costruisce un cervello e non decide se c'è. Correzione dell'utente durante il lavoro: «noi aggiungiamo le necessità e le differenziazioni emergono».
La legge è **locale** e si usa dentro un ottimizzatore del corpo a celle, come `creatura.js`: frazioni di tipi per cella, derivate esatte.
Se il tessuto nervoso si raccoglie in un ganglio, resta una rete diffusa o non serve affatto, lo decide la minimizzazione.
Weiszfeld (punto di Weber) e Cherniak (C. elegans) sono **controlli** nella prova; `centro()` è un controllo di lettura, non costruisce niente.

## 1. Conduzione
| legge | costante | fonte | banda |
|---|---|---|---|
| senza mielina v = kU √d | 0,97 m/s per √µm a 18,5 °C (calamaro: 476 µm, 21,2 m/s) | Hodgkin 1954 (√d); Hodgkin e Huxley 1952, J. Physiol. 117, 500 [R] | ±15% |
| con mielina v = kM·D, D = d/g | 6 m/s per µm a 37 °C | Hursh 1939, Am. J. Physiol. 127, 131 [R]; Rushton 1951, J. Physiol. 115, 101 [R] | 4,6–6 (Boyd e Kalu 1979 [R]) |
| temperatura | Q10 1,8 | valori tipici [R] | 1,6–2,1 |
| rapporto g = d/D | 0,6 | ottimo di Rushton e^(−½); misurato 0,6–0,7 (Chomiak e Hu 2009, PLoS ONE [R]) | 0,6–0,7 |

La mielina è una **scelta continua**: μ è la quota della lunghezza della fibra, dentro la cella, avvolta di mielina.
Il tempo di viaggio per metro è (1 − μ)/v_nuda + μ/v_avvolta, esatto per una fibra avvolta a tratti (si trascurano le giunzioni).
Costo e tempo sono lineari in μ, quindi l'ottimo tende a 0 o a 1. `filoMinimo(L, τ)` dà il diametro minimo di ciascun tipo che porta il segnale per L entro τ, e sceglie il più economico.

## 2. Costo (per assone e per metro; poi per bit)
- **Picco**: carica C_m·ΔV per area × fattore di sovrapposizione / 3 Na⁺ per ATP (Attwell e Laughlin 2001, J. Cereb. Blood Flow Metab. 21, 1133 [R]). C_m 1 µF/cm² (Gentet 2000 [R]), ΔV 100 mV. Fattore di sovrapposizione 2,3, media geometrica fra 4 (calamaro) e 1,3 (fibre muschiose, Alle, Roth e Geiger 2009 [R]). Risultato: 4,8·10¹⁵ ATP/m² per picco.
  Senza mielina si carica π d per metro. Con mielina si caricano il nodo (π d ℓ_n ogni λD; ℓ_n 1 µm, λ 150 [R]) e l'internodo attraverso 2N membrane in serie. Con N = spessore/17 nm, l'internodo pesa π·p/(1 − g) per metro e **non dipende da d**: la mielina spessa in proporzione al diametro tiene fissa la capacità per lunghezza.
- **Riposo**: la perdita di Na⁺ con R_m 2·10⁴ Ω·cm² (Koch 1999 [R]: 10⁴–10⁵) dà 1,8·10¹⁶ ATP/s/m². Nei nodi si usa la stessa R_m: è una scelta, perché la perdita vera dei nodi è più alta.
- **Tessuto**: il volume del filo, π d²/4 senza mielina o π D²/4 con mielina, diviso l'impacco 0,6, costa come ogni tessuto (mantenimento di `organismi.js`: 8·10²² ATP/s/m³ a 25 °C).
  In più c'è la **glia di ogni internodo**: un oligodendrocito di ~520 µm³ serve 20–60 internodi (Chong et al. 2012 [R]), cioè 13 µm³ per internodo (banda 8,7–26).
- **Codice**: 2 bit per picco (Borst e Theunissen 1999 [R]: 1–3), 20 Hz per assone che trasmette (scelta: banda 4–100 Hz, 4 Hz è la media corticale di Attwell e Laughlin). Un segnale di b bit/s occupa b/(2·20) assoni.
- **Sinapsi**: 10⁵ ATP per bit (Laughlin et al. 1998; Schreiber et al. 2002 [R, secondarie]: 10⁴–10⁵), volume 1 µm³ ciascuna (Braitenberg e Schüz [R]). Il neuropilo costa come fibre nude di 0,5 µm (scelta).
- **Senza nervi**: il tessuto conduce a 2,7 mm/s (sincizio di spugna, Leys e Mackie 1997 [R]), e questa conduzione è gratis (scelta che favorisce chi non ha nervi).

## 3. La legge sulle celle (`legge(corpo, segnali)`)
Campi per cella: q (quota di neuropilo), d (diametro), μ (mielina) e, se si vuole, n (tessuto nervoso presente; se manca, quello che serve).
Segnali: sensi {cella, bit/s}, muscoli {cella, bit/s, periodo del moto, quali sensi usa}.
1. Ogni fibra va diritta da centro a centro, divisa fra le celle che attraversa. Spesa per bit e per metro, e tempo per metro, sono quelli della cella attraversata.
2. Il comando di un muscolo si calcola nel neuropilo. Il sito è scelto con peso q_c·exp(−C_tc/Θ), con C_tc la spesa dei fili se quel muscolo fosse solo.
   Θ è il 2% della variazione di C a fibra di riferimento: è una morbidezza **numerica**, provata anche al 5%.
3. Ogni senso deve arrivare a ogni sito dove almeno un muscolo lo usa, con peso 1 − Π_t(1 − π_tc W_st). **È qui che condividere un sito fa risparmiare**: un ganglio è conveniente solo se molti muscoli usano gli stessi sensi.
4. Ritardo del muscolo: il senso più lento (massimo morbido, p = 8), più una sinapsi (1 ms), più il comando. Tutto è mediato sui siti con π.
   Oltre la frazione 0,1 del periodo (scelta, banda 0,05–0,25) la penalità è quadratica.
   Si aggiunge il costo del neuropilo; se il calcolo non ci sta, c'è un costo di affollamento quadratico.
5. Derivate esatte: differenziazione automatica all'indietro su un nastro (scarto da differenze centrali < 3·10⁻⁶).

## 4. Risultati (soglie fissate prima; `node strumenti/nodo.cjs test/test_vita_cervello.mjs`)
| prova | ottenuto | soglia | |
|---|---|---|---|
| g ottimo di Rushton | 0,607 | 0,55–0,75 | verde |
| fibre C a 37 °C, 0,8 µm (dal calamaro con Q10) | 2,58 m/s contro ~1,1 (Gasser 1950: 0,6–2,0 m/s a 0,4–1,2 µm [R]) | fattore 2 | **rosso** (×2,35) |
| pendenza mielinica contro Boyd e Kalu | 6,0 m/s/µm | 3,5–7,4 | verde (solo coerenza) |
| incrocio di velocità (Rushton) a 37 °C | 0,083 µm | 0,2–1,5 µm | **rosso** |
| incrocio di costo a 37 °C | 0,148 µm (a 1,48 m/s) | 0,2–1,5 µm | **rosso** |
| ATP per bit, 1 µm nudo, 1 mm | 1,15·10⁷ | 10⁵–10⁸ | verde |
| 1 m in 20 ms | mielina, D 8,3 µm (nudo: 301 µm, ×1300 il costo) | D 5–20 µm | verde |
| derivate (due modi) | 1,9·10⁻⁸; 2,7·10⁻⁶ | < 10⁻⁴ | verde |
| senza nervo: ritardo = percorso/v0 + sinapsi | 3·10⁻¹⁶ | < 10⁻¹² | verde |
| sensi in testa, uso globale: ganglio | a 1,58 celle (Weber 1,70), dispersione 0,046 | ≤ 1,5 celle, ≤ 0,1 | verde (anche con Θ al 5%) |
| uso locale: rete diffusa | dispersione 0,265 | ≥ 0,2 | verde |
| testa 10/50/250 bit/s contro coda 50 | centro a 0,89 / 0,48 / 0,11 della lunghezza | monotono, terzi giusti | verde |
| mielina dove serve | corpo di 0,96 m: μ 0,93 (d 3,6 µm); verme di 1,2 mm: μ 0,004 (d 0,1 µm) | ≥ 0,8; ≤ 0,2 | verde |
| C. elegans, filo reale contro 1000 rimescolamenti (`serie`) | 532 mm contro 878 in media, 0 più corti | 0 | verde |
| C. elegans, ordine 1D a costo lineare | ρ di Spearman 0,76 (Fiedler da solo 0,76) | ≥ 0,5 | verde |

Nel verme, che è lungo come C. elegans, la mielina non nasce e le fibre restano al diametro minimo, come gli assoni nudi del nematode.
Nel corpo di un metro nasce da sola sui fili lunghi. La stessa legge dà un ganglio in testa quando ogni muscolo usa tutti i sensi, e una rete sparsa quando ogni muscolo usa il senso accanto.
L'ordine lungo il corpo che minimizza il filo riproduce quello reale dei 277 neuroni (ρ 0,76). Il filo reale però è quasi il doppio dell'ottimo 1D: 527 contro 271 mm.
È la stessa conclusione di Kaiser e Hilgetag 2006: risparmiare filo conta, ma il posto reale non è il minimo (proiezioni lunghe).

**I rossi, detti chiaramente**
- La legge √d presa dal calamaro e scaldata con Q10 dà fibre C di mammifero 2,4 volte troppo veloci. Le membrane non sono le stesse, quindi la costante kU non è universale. Banda da allargare *con dati*, non per far passare la prova.
- Con v ∝ D anche per le fibre piccole, la mielina diventa più veloce già sopra 0,08 µm e più economica sopra 0,15 µm, mentre in natura gli assoni sotto ~0,2–1 µm restano nudi.
  Manca la caduta della velocità mielinica nelle fibre sottili: g sale verso 0,8 e l'internodo ha un minimo. Il costo della glia avvicina l'incrocio alla banda (0,15 µm) ma non basta.
- **Detto con onestà**: la glia per internodo è stata aggiunta dopo un conto a mano, prima delle prove, che senza di essa dava la mielina conveniente anche a 0,1 µm.
  È un costo reale con fonte e banda, ma la decisione di contarlo è venuta da quel conto. Nessuna soglia è stata cambiata dopo le corse.

## 5. Limiti e aperto
- Nel corpo di un metro il ritardo finale è 1,26 volte il concesso: la penalità è morbida e il vincolo non è rispettato del tutto. Nessuna prova lo chiedeva; va detto.
- Nelle celle dove non passa quasi nessun filo l'ottimizzatore può alzare d senza pagare quasi nulla: rende «care» quelle celle e allontana il sito.
  È un effetto della scelta morbida del sito, non fisica. Per questo d e μ si leggono pesati sul filo.
- I fili vanno diritti fra i centri. In un corpo non convesso il tratto fuori resta alla cella del capo più vicino (scelta).
- La scelta del sito guarda solo la spesa, non il ritardo: un ganglio lontano si paga attraverso diametro e mielina, non direttamente.
- Ganglio di C. elegans a livello di gangli (Cherniak 1994: l'ordine reale degli 11 gangli è il migliore su 11!): la matrice non è stata trovata in rete. Si usa il controllo a livello di neuroni.
  Mancano gli ancoraggi esterni (sensi e muscoli) di Chen, Hall e Chklovskii 2006.
- Frequenza di lavoro (20 Hz) e bit per picco decidono il peso relativo di picchi e tessuto: è il punto di Harris e Attwell 2012, cioè che la mielina conviene sopra una certa frequenza. Banda dichiarata.
- Da collegare: `creatura.js` (frazione di tessuto nervoso per cella, accanto agli altri tipi), occhio (bit/s dei fotorecettori come sorgenti), `nervi.js` (periodo del ritmo di Matsuoka come periodo del moto).

## Fonti
Hodgkin 1954, J. Physiol. 125, 221; Hodgkin e Huxley 1952, J. Physiol. 117, 500; Hursh 1939, Am. J. Physiol. 127, 131; Rushton 1951, J. Physiol. 115, 101; Boyd e Kalu 1979, J. Physiol. 289, 277;
Waxman e Bennett 1972, Nature New Biol. 238, 217; Waxman 1980, Muscle Nerve 3, 141; Gasser 1950, J. Gen. Physiol. 33, 651; Attwell e Laughlin 2001, J. Cereb. Blood Flow Metab. 21, 1133;
Laughlin, de Ruyter van Steveninck e Anderson 1998, Nat. Neurosci. 1, 36; Alle, Roth e Geiger 2009, Science 325, 1405; Borst e Theunissen 1999, Nat. Neurosci. 2, 947; Faisal, White e Laughlin 2005, Curr. Biol. 15, 1143;
Leys e Mackie 1997, Nature 387, 29; Chong et al. 2012, PNAS 109, 1299; Harris e Attwell 2012, J. Neurosci. 32, 356; Cherniak 1994, J. Neurosci. 14, 2418; Chklovskii 2004, Neural Comput. 16, 2067;
Kaiser e Hilgetag 2006, PLoS Comput. Biol. 2, e95 (dati: cs.cornell.edu/~arb/data/spatial-Celegans, copia in buhrmann/elegans); Vardi e Zhang 2000, PNAS 97, 1423 (Weiszfeld corretto).
Quasi tutti i valori sono [R]: ricordati, da verificare sul testo originale.
