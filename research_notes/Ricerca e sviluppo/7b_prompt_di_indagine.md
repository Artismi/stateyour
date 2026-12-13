# 7b — Prompt di indagine e ricerca per i punti del rapporto in conflitto, semplici o incompleti

Ogni prompt si può dare così com'è a una sessione di ricerca, a questa o a un'altra. Ognuno chiede le stesse cose
dell'incarico:

- le fonti primarie lette nel testo pieno, con pagina ed equazione;
- i numeri da riprodurre;
- la tolleranza fissata prima;
- le alternative scartate.

"Non fare" segna ciò che violerebbe le regole del progetto.

---

## P1 — Placche: dalla convezione emergente alla cinematica misurabile (sostituisce Voronoi + poli di Eulero)

**Domanda.** Le placche che nascono in `src/camera/tettonica.js` (convezione di Swift–Hohenberg, criterio di Korenaga
in `geologia.js`) hanno le proprietà statistiche delle placche vere?

**Leggi:**

- Bird 2003, G³ 4, 1027: il modello PB2002 con 52 placche e la distribuzione delle aree;
- Sornette e Pisarenko 2003, GRL: la legge di potenza delle aree delle placche;
- Coltice et al. 2019, Science Advances: placche emergenti in convezione 3D sferica;
- Morra et al. 2013: la tassellazione;
- DeMets, Gordon e Argus 2010 (MORVEL): i poli di Eulero misurati.

**Estrai:**

- la distribuzione delle aree (esponente e numero di placche grandi);
- le velocità tipiche (cm/anno);
- la frazione dei margini divergenti, convergenti e trasformi in lunghezza.

**Fai:**

- calcola per ogni placca emersa il polo di Eulero ai minimi quadrati sulle velocità della convezione, ω = argmin
  Σ|v − ω×x|²;
- classifica i margini con (vᵢ − vⱼ)·nᵢⱼ, con nᵢⱼ da i verso j;
- confronta con PB2002 e MORVEL, con la tolleranza fissata prima.

**Non fare:** placche di Voronoi casuali o poli scelti a mano.

---

## P2 — Erosione idraulica: dai tubi virtuali al trasporto di sedimento con fonti

**Domanda.** Quale modello del trasporto di sedimento, con costanti misurate, sostituisce
C_max = k_c|v|S(1 − e^(−k_d h))?

**Leggi:**

- Meyer-Peter e Müller 1948;
- Wong e Parker 2006 (J. Hydraul. Eng., la correzione di MPM: 3,97 invece di 8);
- Engelund e Hansen 1967;
- Shields 1936 e la curva di Brownlie 1981;
- Mei, Decaudin e Hu 2007, per capire che cosa approssimano i tubi;
- le equazioni delle acque basse di Saint-Venant con lo sforzo al fondo τ = ρ g h S.

**Estrai:**

- le costanti e il campo di validità (D50, numero di Shields critico ≈ 0,03–0,06);
- le prove di laboratorio da riprodurre (portata solida contro sforzo).

**Fai:**

- un solutore delle acque basse su GPU, a volumi finiti, ben bilanciato (Audusse et al. 2004);
- il trasporto di Wong e Parker;
- la prova sul canale a pendenza costante.

**Non fare:** k_c, k_e e k_d a mano.

---

## P3 — Morfogenesi senza forma bersaglio (sostituisce gli NCA addestrati)

**Domanda.** Quali regole locali, chimiche e meccaniche, con fonti, producono forme e rigenerazione senza un obiettivo
imposto?

**Leggi:**

- Turing 1952;
- Gierer e Meinhardt 1972;
- Kondo e Miura 2010 (Science, le reazioni-diffusioni nei tessuti);
- Murray, Mathematical Biology II (cap. 2–4);
- Graner e Glazier 1992 (il modello di Potts cellulare);
- Merks e Glazier 2005;
- Levin 2014, sulla bioelettricità e la rigenerazione;
- Mordvintsev et al. 2020 (Distill), solo per confronto: che cosa impara l'NCA che la reazione-diffusione non fa?

**Estrai:**

- le condizioni di instabilità di Turing (rapporto delle diffusività, numero d'onda critico);
- le lunghezze d'onda misurate nei pesci zebra (Kondo e Asai 1995).

**Fai:**

- la reazione-diffusione di Gierer–Meinhardt su griglia, con la verifica del numero d'onda critico contro la teoria
  lineare;
- la proposta di accoppiamento con le protocellule (compito 6c).

**Non fare:** l'addestramento verso un'immagine bersaglio.

---

## P4 — Evoluzione aperta senza selezionatore esterno (sostituisce MAP-Elites come selezione)

**Domanda.** Come si misura che un'evoluzione nata da riproduzione con errori in un ambiente fisico è "aperta",
senza scegliere noi chi sopravvive?

**Leggi:**

- Bedau, Snyder e Packard 1998 (le statistiche di attività evolutiva);
- Channon 2006;
- Taylor et al. 2016 (Artificial Life 22, i criteri dell'evoluzione aperta);
- Ray 1991 (Tierra);
- Ofria e Wilke 2004 (Avida);
- Mouret e Clune 2015 e Lehman e Stanley 2011, da usare come misure della diversità, non come selettori.

**Estrai:** le definizioni operative (attività cumulativa, diversità, classi di Bedau) e i valori di Tierra e Avida da
confrontare.

**Fai:** gli strumenti di osservazione (attività di Bedau, archivio MAP-Elites di sola lettura) da usare sulle
popolazioni che emergeranno.

**Non fare:** funzioni di idoneità imposte, né la scelta dei sopravvissuti.

---

## P5 — Chimica idrotermale quantitativa (approfondisce 3.1)

**Domanda.** Quali velocità e rese misurate di riduzione della CO₂ su FeS, greigite e awaruite, e quali gradienti
di pH e redox, si possono mettere in `reazioni.js` come leggi con fonte?

**Leggi:**

- Preiner et al. 2020 (Nature Ecol. Evol., rese di formiato, acetato e piruvato con H₂ su awaruite, greigite e
  magnetite);
- Varma, Muchowska e Moran 2018;
- Muchowska et al. 2019;
- Herschy et al. 2014 (il reattore a gradiente);
- Hudson et al. 2020 (PNAS, CO₂ ridotta attraverso un gradiente di pH);
- Lane e Martin 2012;
- Kelley et al. 2001 e 2005 (Lost City: T, pH, H₂ e CH₄ misurati).

**Estrai:**

- le costanti di velocità e le energie d'attivazione, con il catalizzatore e la superficie;
- i potenziali misurati attraverso le membrane minerali.

**Fai:** le reazioni con la loro legge in `molecole_reazioni.js`, che è dell'altra chat, quindi con proposta di
aggancio; una prova di resa contro Preiner 2020.

**Non fare:** catalisi "a occhio" o il potenziale di 200 mV messo a mano.

---

## P6 — Teoria dell'assemblaggio: algoritmo esatto e critiche (approfondisce 3.2)

**Domanda.** Come si calcola esattamente l'indice di assemblaggio di un grafo molecolare? E che cosa vale davvero la
soglia A ≥ 15?

**Leggi:**

- Marshall et al. 2021 (Nat. Commun. 12, 3033);
- Marshall et al. 2022 (Phil. Trans. A);
- Sharma et al. 2023 (Nature 622, 321);
- Jirasek et al. 2024 (ACS Cent. Sci., misure con IR e NMR);
- Seet et al. 2024 ("Rapid computation of the assembly index", il codice);
- le critiche: Uthamacumaran et al. 2024 (npj Syst. Biol.), Hazen et al. 2024, Kempes e Krakauer.

**Estrai:**

- gli indici pubblicati di molecole note (tabelle), che servono da banco;
- la definizione esatta (legami o atomi come mattoni, riuso dei pezzi);
- il costo dell'algoritmo.

**Fai:** `src/dinamica/assemblaggio.js`, validato sulle tabelle (questo è il compito 1 della proposta, già avviato).

---

## P7 — Gillespie su WebGPU deterministico per indirizzo (approfondisce 6.2)

**Domanda.** Come si fa un SSA esatto su GPU, una cella per filo, con generatori contatori deterministici, e quanto
rende rispetto alla CPU?

**Leggi:**

- Gillespie 1977;
- Gibson e Bruck 2000 (il metodo del prossimo evento);
- Salmon, Moraes, Dror e Shaw 2011 (Philox e Threefry, i generatori contatori);
- Klingbeil, Erban, Giles e Maini 2011 (SSA su GPU);
- Li e Petzold 2010.

**Estrai:**

- i rendimenti pubblicati;
- i limiti di divergenza dei fili.

**Fai:** un nucleo WGSL con Philox4x32 e un confronto bit per bit con la versione JS, nel banco SwiftShader del
compito 5.

---

## P8 — Bilancio di calcolo reale (verifica 6.1, "60 FPS con 10⁶ entità")

**Domanda.** Quanto costa, misurato e non stimato, ogni sottosistema per entità e per fotogramma, in WASM e su WebGPU?

**Fai:**

- misure con il banco del compito 3 (`banco_forze.mjs`) e con il banco GPU del compito 5;
- una tabella del costo per entità e del limite a 16,7 ms;
- la proposta di una gerarchia di dettaglio per arrivare al numero, se ci si arriva.

**Non fare:** dichiarare obiettivi come risultati.

---

## P9 — Innesco dei condotti carsici (Dreybrodt) e reologia μ(I) per l'MPM

**Domanda A.** Qual è il tempo d'innesco T_B di una frattura carsica in funzione di apertura iniziale, lunghezza,
gradiente idraulico e cinetica? Quali sono i valori pubblicati da riprodurre?

**Leggi A:**

- Dreybrodt 1990, J Geol 98:639;
- Dreybrodt 1996, Water Resour Res 32:2923;
- Dreybrodt & Gabrovšek 2000–2002;
- Dreybrodt, Gabrovšek & Romanov 2005, "Processes of Speleogenesis" (libro).

**Estrai:**

- la formula analitica di T_B;
- le costanti k₁ e k_n, la n = 4 vicino all'equilibrio e la concentrazione di scambio c_s;
- almeno una tabella o figura con i valori numerici di T_B per parametri dichiarati.

Cinetica da usare: PWP già trascritta (`src/dinamica/carsismo.js`, dossier 13).

**Domanda B.** La reologia μ(I) (Jop, Forterre & Pouliquen 2006, Nature 441:727) in MLS-MPM riproduce il regime
a^(2/3) dei collassi di colonne alte? Il dossier 5 §7.5 mostra che μ costante dà esponente 0,97.

**Leggi B:**

- Lagrée, Staron & Popinet 2011, J Fluid Mech 686:378;
- Dunatunga & Kamrin 2015, J Fluid Mech 779:483: MPM con μ(I).

**Estrai:**

- μ_s, μ_2, I_0 per le sfere di vetro;
- i runout numerici pubblicati, con a e risoluzione.

**Non fare:** fissare μ(I) a mano senza i valori misurati.
