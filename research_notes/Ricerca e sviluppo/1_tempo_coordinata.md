# Compito 1: il tempo come coordinata in tutto il simulatore

**Data:** 5 dicembre 2026.
**Ramo:** `claude/dinamica-reversibile`.
**Stato:** l'interfaccia è proposta qui e non è ancora cablata nelle viste. Il codice nuovo sta in `src/tempo/` ed è provato da solo.

**Segni usati per le fonti:**
- **[letto]**: ho letto il testo in questa sessione, alla pagina, tabella o equazione indicata;
- **[a memoria]**: non l'ho riletto, va riscontrato;
- **[misurato]**: è una misura fatta qui, con lo strumento indicato.

---

## 0. Che cosa vuol dire «il tempo è una coordinata»

**La vista diventa:**

  vista = f(indirizzo, zoom, istante, ramo)

È una funzione pura: lo stesso quadruplo dà sempre gli stessi bit.

**Lo stato attuale.** Il progetto ha già tre pezzi di questa idea, ma separati:
- **L'indirizzo** (`src/camera/intreccio.js`, [letto]) porta già `tempo`, in anni dall'inizio del cosmo (`null` = adesso), e `rami`, nella forma `{ evento: esito }`. Il **ramo** è quindi già nell'indirizzo: una realtà alternativa è lo stesso percorso con un esito diverso di un evento.
- **La vista 3D** (`src/tre/nucleo.js`, riga 273, [letto]) ha `tempo = { t, velocita, pausa }`, con `t` in secondi da oggi. È la stessa epoca di `spazio3d.js`, righe 9–10 [letto]: t = 0 è il mondo di `cosmo.js`, e gli anni dall'inizio sono `ANNI_OGGI + t/ANNO`.
- **Il bagno molecolare** ha il suo orologio (`src/dinamica/orologio_bagno.js`): secondo intero più τ in femtosecondi.

**Cosa manca:**
- una sola rappresentazione dell'istante, esatta dal Big Bang al femtosecondo;
- un solo orologio;
- una regola, fenomeno per fenomeno, su come lo stato si ottiene da un istante.

---

## 1. L'istante esatto: `src/tempo/istante.js`

### Il problema numerico

- L'età del cosmo è circa 4,4·10¹⁷ s, oltre 2⁵³ ≈ 9,0·10¹⁵: un double non rappresenta più i secondi interi.
- A 10¹⁷ s il passo di un double è 2^(⌊log₂10¹⁷⌋−52) = 2⁴ = 16 s.
- Un passo di 10 fs della dinamica, sommato a t = 10¹⁷ s, sparisce del tutto: t + 10⁻¹⁴ = t.

### La rappresentazione

**Istante = { s, fs }:**
- **s** sono i secondi interi da oggi, in BigInt, quindi senza limite;
- **fs** sono i femtosecondi dentro il secondo, interi in [0, 10¹⁵). Sono esatti in un double perché 10¹⁵ < 2⁵³.

**Le operazioni:**
- somme e differenze sono **esatte**;
- la risoluzione è di **1 fs a ogni età**;
- la forma scritta è unica: «s:fs».

**Le conversioni verso le forme già in uso:**
- `daSecondi(t)` e `inSecondi(I)`, per t in secondi da oggi (Number);
- `daAnni(anni, anniOggi)` e `inAnni`, per l'indirizzo.

**Il nome della finestra.** `finestraDi(I, W)` dà k = ⌊(s·10¹⁵ + fs)/W⌋ in BigInt. È esatto anche per istanti negativi: serve per `serie(indirizzo, «… finestra k»)` a ogni età.

### Errore delle conversioni (derivazione)

**`daSecondi`** calcola fs = round((t − ⌊t⌋)·10¹⁵). Gli errori sono tre:
- t − ⌊t⌋ è esatto (stessi bit di mantissa);
- il prodotto per 10¹⁵ ha un errore relativo ≤ 2⁻⁵³ su un valore ≤ 10¹⁵, cioè ≤ 0,11 fs;
- l'arrotondamento all'intero aggiunge ≤ 0,5 fs.

**`inSecondi`** = Number(s) + fs/10¹⁵: due arrotondamenti, in totale ≤ 1 ulp(t).

**Limite:** |inSecondi(daSecondi(t)) − t| ≤ 1 ulp(t) + 0,62 fs.

**Nota dichiarata.** La prima stesura della prova chiedeva max(1 ulp, 0,5 fs). Era un limite derivato male: dimenticava il prodotto e prendeva il massimo invece della somma. La prova lo ha mostrato, con 1,115 volte quel limite. Ho corretto la derivazione, non allargato la soglia a occhio.

### Validazione

`test/test_istante.mjs`, eseguita col V8 di Electron. Le soglie sono esatte, tranne quella derivata sopra.

| Prova | Esito |
|---|---|
| Al Big Bang (−4,355·10¹⁷ s) +1 fs −1 fs torna identico; la differenza vale 1 fs esatto | ok |
| Anni dall'inizio, andata e ritorno, entro 2 ulp | ok |
| t Number andata e ritorno, per \|t\| da 10⁻⁹ a 10¹⁷ s, entro 1 ulp + 0,62 fs | ok |
| 10⁶ passi da 10 fs a t = 10¹⁷ s danno esattamente 10⁷ fs | ok |
| `finestraDi` costante dentro una finestra, +1 al confine, anche per istanti negativi | ok |
| Orologio: stessa sequenza di eventi, stesso istante (bit per bit) | ok |
| Orologio: spento o in pausa non si muove; passo, salto e ramo avvisano chi ascolta | ok |

---

## 2. L'orologio del mondo: l'interfaccia proposta

Il file è `src/tempo/orologio.js`. Oggi è usato solo dalla prova.

```
creaOrologioMondo({ istante, ramo, velocita, animazione }) → o
  o.istante      Istante (s BigInt, fs)                 — «quando»
  o.ramo         { evento: esito }                      — «in quale realtà» (i rami di intreccio.js)
  o.velocita     secondi di mondo per secondo vero; < 0 all'indietro
  o.pausa        bool
  o.animazione   false: l'istante cambia solo coi salti; true: avanza di velocita·Δt a ogni fotogramma
  o.avanza(tMs)  da chiamare a ogni fotogramma col tempo di requestAnimationFrame
  o.salta(I)     va a un istante senza passare per quelli in mezzo
  o.nelRamo(r)   cambia realtà allo stesso istante
  o.ascolta(f)   f(istante, ramo, motivo ∈ {passo, salto, ramo}); restituisce «smetti»
```

**Il contratto di un fenomeno.** È la proposta per tutti i moduli: va discussa col coordinamento prima di cablarla.

```
Fenomeno = {
  nome,
  regime(indirizzo, zoom) → 'A' | 'B' | 'C',
  scalaTempo(indirizzo) → s          // il tempo proprio del fenomeno (periodo, rilassamento, …)
  ljapunov(indirizzo) → 1/s | null   // l'esponente massimo, se il fenomeno è caotico
  stato(indirizzo, zoom, istante, ramo) → stato           // PURA; A e B: costo indipendente dall'istante
  // solo in regime C:
  finestra(indirizzo) → W (fs)       // dal rilassamento fisico (compito 2)
  passo(statoC, ±1)                  // reversibile esatto (interi), per l'animazione
}
```

**Le regole della vista:**
1. **Salto.** Per i fenomeni A e B un salto costa una sola interrogazione di `stato`. Per i fenomeni C costa il ritorno all'inizio della finestra di I, più al massimo W/Δt passi.
2. **Animazione.** Per A e B ogni fotogramma è un salto. Per C si fanno passi avanti o indietro esatti. Se velocità·Δt supera W, l'occhio non può seguire il moto: si mostra lo stato B (l'equilibrio). Il bagno lo fa già: la funzione `lento` in `moto_bagno.js`.
3. **Ramo.** Cambia solo ciò che discende dagli eventi cambiati (regola 3 di INTRECCIO). Le serie di un fenomeno hanno nomi sotto l'indirizzo dell'evento, quindi un ramo che non le tocca dà gli stessi bit.
4. **Scelta del regime: il più alto possibile.**
   - **A** se il fenomeno ha una forma chiusa valida su tutta la durata guardata. Per un fenomeno caotico vale finché la durata è sotto l'orizzonte di Ljapunov, poi i dettagli non sono più quelli veri.
   - **B** se la durata guardata supera l'orizzonte, o la scala di tempo del fenomeno è molto più corta del passo per fotogramma. Il dettaglio è comunque imprevedibile, e conta solo la statistica.
   - **C** solo se si guarda il moto, cioè passi comparabili alla scala del fenomeno, e non esiste una forma chiusa.

**L'orizzonte di Ljapunov** è t_L = (1/λ)·ln(Δ/δ): δ è l'incertezza iniziale, Δ la tolleranza visiva. Oltre t_L il regime C vale quanto il regime B, ma costa molto di più.

---

## 3. Fenomeno per fenomeno

**Legenda della colonna regime:**
- **A** è la forma chiusa;
- **A\*** è una storia integrata dall'origine, già funzione pura di t ma con un costo che cresce con t (memorizzata in `deposito.js`);
- **B** è il campione dell'equilibrio;
- **C** è la finestra reversibile.

**Colonna «Errore del regime»:** l'errore che il regime introduce rispetto alla dinamica piena, e come lo si misura.

| Fenomeno (modulo) | Regime | Perché: scale dei tempi e caoticità | Errore del regime | Raccordo con i vicini |
|---|---|---|---|---|
| **Orbite dei pianeti e delle lune** (`orbite.js` statoKeplero, `spazio3d.js` corpiSistema) | A (Keplero a due corpi, esatto) | Periodi da giorni a secoli. Il sistema solare interno è caotico con tempo di Ljapunov ≈ 5 Myr (Laskar 1989, *Nature* 338, 237) [a memoria] | Le perturbazioni secolari fra pianeti mancano. Misura: integrare N corpi (Wisdom e Holman 1991, simplettico) [a memoria] e confrontare le posizioni a 10³, 10⁶, 10⁹ anni. Oltre qualche t_L la fase orbitale è imprevedibile e va trattata come B: la fase si tira per epoca, gli elementi secolari restano da `secolare.js` | Gli elementi orbitali vengono dalla formazione (`disco.js`). Il passaggio A→B si fa per epoche lunghe qualche t_L, con la fase tirata per epoca: il salto avviene una volta ogni t_L |
| **Rotazione, assi, stagioni** (`rotazione.js`, `orbite.js` asseStella) | A | Rotazione lenta e regolare; la precessione è secolare | Precessione e nutazione forzate mancano se non modellate. Misura: confronto con l'integrazione del momento angolare | Si raccorda con le orbite (A) per la luce del giorno |
| **Maree** (`maree.js`) | A (risposta all'orbita) | Forzante periodica; dissipazione lenta (Q) | La risposta dinamica degli oceani (risonanze di bacino) manca. Misura: ampiezze reali dei mari terrestri, con fonte (lacuna) | L'evoluzione secolare dell'orbita (A\*) cambia la forzante |
| **Storia lenta del pianeta: interno, calore, atmosfera** (`storia.js`, EDO dall'origine) | A\* | Scala di Myr–Gyr, dissipativa, non caotica alla scala integrata | Nessuno rispetto alle sue equazioni. Il costo cresce con t (è memorizzato) | Fornisce lo stato a tettonica e clima |
| **Tettonica** (`tettonica.js`) | A\* (storia simulata dall'origine) | Scala di 10–100 Myr. La convezione del mantello ad alto Rayleigh è caotica, con λ non noto qui (lacuna: si misura con due storie da semi vicini) | Il dettaglio dei continenti oltre l'orizzonte di predicibilità non è «vero» ma un campione. Oggi lo si accetta come storia per indirizzo (B di fatto) | Fornisce il rilievo a clima ed erosione |
| **Clima medio, venti medi, cicli stagionali** (`meteo.js`, `leggi.js` clima) | B (equilibrio di stagione) più A (ciclo annuale) | Rilassamento dell'atmosfera di settimane, del mare superficiale di anni | Sono statistiche, non tempo meteorologico. Misura: media e varianza contro le climatologie, dove la Terra è il caso di prova | Il tempo meteorologico (riga sotto) si condiziona su questa media |
| **Tempo meteorologico: nuvole, perturbazioni** (oggi non c'è come funzione dell'istante) | B (campo spazio-temporale correlato, campionato per indirizzo ed epoca), C solo per animare minuti-ore | Caotico: gli errori raddoppiano in circa 2 giorni e la predicibilità è circa 2 settimane (Lorenz 1969, *Tellus* 21, 289; Lorenz 1982) [a memoria] | Oltre l'orizzonte qualunque dinamica dà solo un campione. Misura: lo spettro spazio-temporale contro le rianalisi (lacuna) | Il figlio è il padre (clima B) più una correzione a media nulla (regola del progetto). Le finestre C partono dal campione B |
| **Onde del mare** (`onde_cascata.js` Tessendorf, `finestra.js` ondeEsatte, `mare_lungo.js`) | A (sovrapposizione lineare con spettro e relazione di dispersione) | Periodi di secondi; l'interazione non lineare a 4 onde agisce in centinaia o migliaia di periodi (Hasselmann 1962) [a memoria] | Mancano frangenti, ripidità e interazioni non lineari. Misura: statistica delle creste contro la distribuzione di Rayleigh e i dati (lacuna) | Lo spettro viene dal vento (clima B). L'onda lunga (`mare_lungo`) è A dalle tempeste lontane |
| **Vortici di mesoscala** (`vortici.js`) | B (processo di punti nello spazio e nel tempo) più A (deriva) | Vita di mesi; dinamica turbolenta geostrofica | Il campo è statistico. Misura: densità e vita dei vortici contro l'altimetria (lacuna) | Dal clima del mare (B) |
| **Stelle** (`stelle.js`, `stelle_tabella.js`) | A (tracce evolutive tabulate e interpolate nell'età) | Evoluzione in Myr–Gyr; pulsazioni brevi non modellate | Errore d'interpolazione della tabella. Misura: confronto con la struttura integrata (`strumenti/tabella_stelle.mjs`) | Fornisce la luce al clima e alle orbite |
| **Galassie e cosmo** (`cosmo3d.js`, `galassie.js`, `ragnatela.js`) | A (crescita lineare, espansione) più B (campo gaussiano condizionato, Hoffman e Ribak 1991; `bolle.js` [letto]) | Gyr | La crescita non lineare oltre lo shell crossing manca. Misura: spettro di potenza contro N-body (lacuna) | Le bolle fissano vincoli: il campo condizionato è ancora gaussiano e la correzione si spegne lontano |
| **Impatti, eventi** (`impatti.js`, `eventi.js`) | B (processo per indirizzo); A una volta avvenuti | Eventi rari | Nessun errore rispetto al processo | Un ramo cambia un esito alla volta |
| **Chimica di un luogo** (`reazioni.js`, `molecole_rete.js` evolvi) | A\* (cinetica EDO, rigida) | Da secondi a Gyr; non caotica nelle reti lineari | Errore d'integrazione. Misura: confronto con l'integratore rigido a passo fine | Compito 6 |
| **Bagno molecolare: posizioni d'equilibrio** (`dinamica/siti_acqua.js`) | B | — | Statistico. Misura: T della cella dopo l'accensione, 280 contro 278 K [misurato] | La dinamica (C) parte da qui |
| **Bagno: agitazione fuori dalla dinamica** (`dinamica/moto_chiuso.js`) | A (Langevin col metodo spettrale di Rice 1944) | Gabbia ≈ 128 cm⁻¹, attrito 1/43 fs | Gaussiano per costruzione: mancano salti e code. Misura: la varianza esatta (`test_tempo_bagno` 6) | Per contrasto con la cella in C vicina: compito 2 |
| **Bagno: acqua e ioni in dinamica** (`dinamica/bagno_mw.js`) | C (finestre di 20 ps, interi reversibili) | **λ_max = 7,04 ± 0,15 ps⁻¹, 1/λ = 142 ± 3 fs** [misurato, §4] | All'inizio di una finestra c'è un nuovo stato d'equilibrio: un salto (compito 2). Dentro la finestra nessun errore rispetto a mW. Oltre t_L ≈ (1/λ)·ln(Δ/δ) ≈ 142 fs × ln(0,1 Å / 7·10⁻⁹ Å) ≈ 2,3 ps la traiettoria non è più predicibile da una perturbazione minima. Due finestre lontane sono quindi statisticamente indipendenti già dopo pochi ps | Da B (posizioni d'equilibrio) a C: rilassamento a blocchi |
| **Bagno: gas** (`dinamica/volo_gas.js`) | C leggero (voli fra urti, a finestre) | τ_c ≈ 0,2 ns a 1 atm | Salti al ripiegamento nel cubo (compito 2) | Diffusione di Chapman–Enskog |
| **Bagno: solidi** (`moto_bagno.js`, oscillatori di Einstein) | A | ω_E da θ_E = θ_D/√3 | Mancano i fononi collettivi | — |
| **Quanti** (`quanti.js`) | A (evoluzione di Schrödinger per autostati) più B (misure come eventi) | — | — | — |
| **Vita, albero della vita** (`albero_vita.js`) | B (processo di ramificazione per indirizzo) | Myr | — | Compito 6 |

**Le lacune** di questa tabella sono le misure segnate «(lacuna)». Ognuna ha già scritto accanto il metodo per colmarla.

---

## 4. Validazione numerica: l'esponente di Ljapunov dell'acqua mW (regime C)

### Metodo

Benettin, Galgani, Giorgilli e Strelcyn (1980, *Meccanica* 15, 9–20), [a memoria per il testo; la citazione è letta nella bibliografia di FlashMD, ref. 44].

- **Le due copie:** due copie della scatola d'equilibrio (`camera/acqua_mw.js`: 1000 molecole, 298 K, periodica). La seconda ha **una** coordinata spostata di un'unità intera, 2⁻³²·L ≈ 7·10⁻⁹ Å.
- **La distanza:** d(t) = √Σ(Δx² + (Δv·τ₀)²), con τ₀ = 1 ps.
- **L'esponente:** λ è la pendenza di ln d(t) nell'intervallo 10⁻⁶ Å < d < 10⁻² Å. Sotto c'è il rumore dell'arrotondamento a interi, sopra la saturazione.
- **La barra d'errore:** 5 perturbazioni diverse, con l'errore standard della media.
- **Lo strumento:** `strumenti/ljapunov_mw.mjs`, eseguito col V8 di Electron, in 14 s.

### Risultato

| Perturbazione | λ (ps⁻¹) |
|---|---|
| 0 | 6,910 |
| 1 | 6,832 |
| 2 | 6,868 |
| 3 | 6,950 |
| 4 | 7,616 |
| **Media** | **7,04 ± 0,15** |

Il tempo di Ljapunov è **1/λ = 142 ± 3 fs**.

### Confronto con la letteratura

Bigi e altri 2025, «FlashMD», arXiv:2505.19350, Appendice M, Tabella 5, p. 30 [letto]: per l'acqua liquida l'inverso dell'esponente massimo è **137 fs**, in MD a 300 K in NVE dopo un termostato di Langevin, con passo di 0,5 fs e potenziale ML r²SCAN, a tutti gli atomi.

**Esito:** il valore di mW è più lungo del 3,6 %, cioè 1,7 barre d'errore della mia misura. La loro incertezza non è data.

**Dichiarato:** non avevo fissato una tolleranza prima della misura, perché non conoscevo un valore pubblicato. Il confronto è quindi riportato come tale, non come prova superata.

**Perché i due valori possono essere vicini.** mW non ha idrogeni, mentre il modello ab initio sì. Il caos di un liquido è però dominato dalle collisioni nella gabbia, cioè dalla frequenza di Einstein: per mW è ≈ 128 cm⁻¹ [misurato, `moto_acqua.js`]. Questa è un'ipotesi da verificare: misurare λ di mW a più temperature e confrontare la sua dipendenza con quella di Ω₀.

### Uso a valle

- **L'orizzonte di predicibilità del bagno** è circa 2 ps, con δ = 1 unità intera e Δ = 0,1 Å.
- **La finestra di 20 ps** è ~10 orizzonti: due finestre consecutive sono già statisticamente indipendenti. Il salto al confine (compito 2) non nasconde quindi nessuna informazione «vera»: si può raccordare con un campione condizionato senza perdere fedeltà.
- **Il passo per fotogramma:** a 300 fs per secondo vero, un orizzonte dura ~7 s di visione.

---

## 5. Alternative scartate

- **t in double ovunque**, come fanno `N.tempo.t` e `spazio3d.js`: perde i femtosecondi oltre ~1 s e i secondi oltre ~10¹⁶ s (§1).
- **t in BigInt di femtosecondi soli:** funzionerebbe, ma ogni conversione verso i moduli che lavorano in secondi diventa una divisione BigInt. La coppia (s, fs) tiene la parte veloce in un Number esatto.
- **Integrare ogni fenomeno dall'inizio dei tempi:** è il regime A\* esteso a tutto. È impossibile per i fenomeni caotici veloci (meteo, molecole) ed è inutile oltre t_L.
- **Un orologio per vista** (lo stato attuale): due viste aperte sullo stesso luogo possono mostrare istanti diversi, e il ritorno dal bagno al mondo perde l'istante.

---

## 6. Collegamento con il resto di stateyour

**Le grandezze dall'alto:**
- l'istante e il ramo arrivano dall'orologio;
- gli anni dall'inizio arrivano dall'indirizzo (`intreccio.js` `tempo`).

**Gli agganci previsti**, da cablare dopo l'approvazione dell'interfaccia:
1. `nucleo.js` `tempo` → `creaOrologioMondo` (velocità, pausa e passo già esistono). `N.tempo.t` diventa `inSecondi(o.istante)` per i moduli che chiedono un Number.
2. Il bagno (`orologio_bagno.js`) legge `o.istante` all'entrata e lo restituisce all'uscita: oggi c'è `tempoMondo()`, ma nessuno lo passa.
3. Il selettore del ramo nel visore usa `o.nelRamo` e scrive i rami nell'indirizzo (`intreccio.js` `nelRamo`).

**Le prove toccate:** nessuna delle 45 del ramo principale. Sono nuove `test_istante.mjs` e lo strumento `ljapunov_mw.mjs`.

## 7. Prossimi passi verso il compito 2

1. **Il tempo di rilassamento strutturale e la VACF** di mW: la funzione d'autocorrelazione delle velocità e il rilassamento α dalla funzione di scattering intermedia F_s(k, t) al picco del fattore di struttura.
2. **Il confronto** con i valori pubblicati per mW, in Molinero e Moore 2009 e nei lavori successivi, da leggere nel testo.
3. **La durata delle finestre** ricavata da questi tempi, e il raccordo fra finestre con una prova del salto visivo (ΔE e spostamento medio per fotogramma), con la soglia fissata prima.
