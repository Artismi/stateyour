# 16 — Dal paesaggio simulato all'immagine: dettaglio sotto griglia e resa fisica (prototipo)

La resa del pianeta è del coordinatore. Questo è un prototipo del ramo R&S, in `src/dinamica/`, per mostrare il principio
del video «shader procedurale» con una differenza: la forma la decide la fisica; lo shader aggiunge solo ciò che la
griglia non risolve, e lo fa con statistiche misurate.

## 1. Paesaggio (paesaggio.js)
Sollevamento U, fiumi E = K A^m S (n = 1), passo implicito di Braun e Willett 2013 [a memoria], ricevitori D8 sulla quota
riempita (Barnes 2014, idrologia.js), versanti di Roering 1999 (versanti.js). m = 0,5 [a memoria, da leggere].
P1 (soglia prima): allo stato stazionario S = U/(K A^m) su ogni cella di terra, residuo 8,3e-10 < 1e-6 PASSA (184 passi).
Correzione dichiarata della prova: l'arresto sulla quota massima fermava presto; ora su tutte le celle.

## 2. Dettaglio sotto la griglia (dettaglio.js)
Bilineare + rumore con spettro k^(−β) SOLO sopra il Nyquist della griglia grossa, ampiezza che continua lo spettro grosso
(nessuna ampiezza a mano), poi medie dei blocchi esatte.
Fonti [letto]: Perron, Kirchner e Dietrich 2008 (JGR 113 F04003): spettro 2D mediato radialmente, β ≈ 2,8–3,1 sopra il
gomito e β = 5,2 / 4,5 sotto il gomito alla scala dei versanti (180–250 m); D = (8−β)/2. Gagnon, Lovejoy e Schertzer 2006
(NPG 13): β (integrato sugli angoli) ≈ 2,1 per i continenti da 20 000 km a 40 m, 1,63 per i fondali; β_2D,radiale = β + 1.
Scelta: sotto i 200 m (il Nyquist della griglia da 100 m) β = 4,5 (Eel River).
D1 conservazione delle medie 1,1e-15 < 1e-9 PASSA; D2 spettro nell'ottava [2kN, 4kN): log2(misurato/atteso) = 0,045,
|·| < 0,5 PASSA; D3 determinismo PASSA. Correzione dichiarata del codice prima della prova D2 definitiva: la potenza
radiale divideva per N invece che per N² (scarto 2^17 alla prima corsa).

## 3. Resa (resa.js, WGSL; strumenti/resa_isola.mjs)
Diffusione singola Rayleigh + Mie (Nishita 1993; costanti di Bruneton e Neyret 2008 [a memoria]), sole attenuato
dall'atmosfera, prospettiva aerea, ombre, roccia nuda dove la pendenza supera Sc (Roering), acqua con Fresnel (n = 1,333)
e assorbimento di Beer–Lambert (Pope e Fry 1997 [a memoria]), curva ACES [a memoria]. Albedo e intensità del sole
[a memoria]: da leggere. Isola 12,8 km, 1 Ma, 1024² dopo il dettaglio: 960×540 in pochi secondi su SwiftShader
(GPU software). Immagine: strumenti/misure/isola.png.

## 4. Cosa manca per il fotorealismo (in ordine)
1. Onde del mare: spettro di Pierson–Moskowitz / JONSWAP (Tessendorf 2001 per la sintesi) — fonte da leggere.
2. Falesie costiere: arretramento delle coste per le onde (Sunamura 1992; Trenhaile) — fonte da leggere.
3. Vegetazione: copertura dai campi (acqua disponibile, suolo, clima) — è materia del coordinatore e di Vita; qui solo
   l'aggancio (un campo di copertura in ingresso alla resa).
4. Albedo misurate (libreria spettrale USGS), sole con irradianza vera, più campioni per pixel (antialias).

## 5. Onde del mare (onde.js)
Pierson–Moskowitz 1964 (α = 8,1e-3, β = 0,74 [a memoria, in lettura]), dispersione ω² = gk, spreading cos², sintesi di
Fourier (Tessendorf 2001 [a memoria]) con ampiezze fisse e fasi con seme. Derivati qui: m0 = αU⁴/(4βg²), Hs = 0,209 U²/g,
ω_picco = (4β/5)^¼·g/U.
W1 varianza = Σ F Δk² con scarto 2,8e-15 < 1e-10 PASSA; W3 Σ/m0 = 0,994 (entro 10%) PASSA; W4 dopo un periodo di picco la
superficie cambia (differenza 1,47 volte la varianza) e la varianza resta esatta PASSA. W2 (parte immaginaria) tolta
prima di misurarla: quota() rende solo la parte reale, la realtà è garantita dalle coppie coniugate (dichiarato).
Resa: le pendenze di un riquadro periodico di 128 m entrano nel Fresnel; isola.png rifatta (vento 8 m/s, scenario).
Luce del cielo sul terreno: tolta l'approssimazione a mano (0,5 + 0,5·n_z); ora visibilità vera del cielo con 8 raggi pesati in coseno (nessuna costante).

## 6. Costanti lette e coste (fonti: rapporto dell'agente, PDF in scratchpad)
- Atmosfera: Bruneton e Neyret 2008 [letto, articolo e codice]: R 6360–6420 km, β_R come prima, β_M = 2e-5 m⁻¹ (estinzione
  /0,9), H_M 1,2 km, g 0,76 (preset del cielo sereno CIE).
- Acqua: Pope e Fry 1997, tabella OMLC [letto]: 0,340 / 0,0565 / 0,00922 m⁻¹ (il blu prima era 0,014 a memoria: corretto).
  Diffusione dell'acqua: b di Morel 1974 [a memoria], al posto di un colore messo a mano.
- Albedo: USGS Spectral Library v7 [letto]: basalto alterato, suolo da pascolo, sabbia secca e bagnata, chioma di bosco.
- Onde: PM α = 8,10e-3, β = 0,74 [letto su fonte secondaria, Rogers e altri, arXiv 2610.12752]; JONSWAP γ = 3,3,
  σ = 0,07/0,09 [letto]; schiuma W = 3,84e-6·U10^3,41 (Monahan e O'Muircheartaigh 1980, letto in Albert e altri 2016): non
  ancora nella resa (manca l'albedo della schiuma letta).
- Coste: Sunamura 2015 [letto]: dX/dt = K·(ρgH_f/S_c − ε); K ed ε solo in figura. Scelta dichiarata: K_c dal centro
  dell'intervallo riportato per rocce tenere (0,1 m/anno a S_c = 5 MPa); H_f = Hs·cos²θ sulla faccia al vento.
  Misura: con S_c = 5 MPa l'isola sparisce in 1 Ma (100 km di arretramento possibile): coerente. Con basalto S_c = 100 MPa
  [a memoria] l'isola resta; le falesie non si formano in questo scenario perché il sollevamento rialza di continuo il
  margine (la terra nuova emerge dove le onde la tolgono). Falesie alte vogliono un margine alto: scenario da rifare.
- Immagini: strumenti/misure/isola.png (vista larga) e isola_costa.png (costa al vento).

## 7. Vegetazione: solo l'aggancio
La copertura vegetale deve venire dai campi (acqua, suolo, clima): modello del coordinatore e di Vita. La resa avrà un
campo «copertura» in ingresso con la riflettanza della chioma (USGS); finché nessuno lo dà, l'isola resta nuda.

## 8. Ripresa verso il fotorealismo (resa_canyon.mjs)
- **Dettaglio sotto la cella:** con lato potenza di 2 si usa `dettaglia`, β = 4,5 [letto, Perron 2008]. Le medie delle celle si conservano. Prima c'era solo Catmull–Rom, cioè superfici lisce. DETTAGLIO=0 lo spegne.
- **Banchi sulle pareti:** spessore del banco dell'unità in superficie (litologie.js), fase alla quota vera della roccia (z + scost). Si riusa la tinta ±10 % di gradini.js (DEBOLE). Si spegne con BANCHI=0.
- **Esito sulle Dolomiti** (dolom_1000000_bordo.png): rilievo fine sui versanti, righe orizzontali sulle pareti.
- **Restano:**
  - pareti a strisce verticali (limite del campo di quote);
  - niente vegetazione;
  - colori delle rocce DEBOLI, non letti dalla libreria spettrale.

## 9. Microrilievo sotto la cella (resa.js, per pixel)
- **Metodo:** la normale nel punto colpito è perturbata dal gradiente tangente di un campo 3D, quindi funziona anche sulle pareti verticali. Solo la normale: sagome e ombre restano quelle della griglia fine (limite dichiarato).
- **Spettro:**
  - l'ampiezza dell'ottava sotto la cella fine continua quella misurata sul campo fine (lunghezze d'onda 2dx–4dx, potenzaRadiale; Dolomiti σ = 1,12 m);
  - poi ×2^((2−β)/2) per ottava, con β = 4,5 sul suolo [letto, Perron 2008] e 3,5 sulla roccia [a memoria, Brown e Scholz 1985, superfici di frattura: DEBOLE];
  - rumore normalizzato con la sua deviazione standard misurata (0,4004 su 2·10⁶ punti).
- **Giunti verticali:**
  - due serie ortogonali all'azimut degli strati, a passo pari allo spessore del banco (Narr e Suppe 1991 [a memoria]);
  - confinati nel banco e sfalsati da un banco all'altro; posizione ±35 % e profondità 30–100 % (DEBOLI);
  - apertura 0,06·tb e profondità 0,1·tb (DEBOLI).
- **Superfici di strato:** solchi alla quota vera della roccia.
- **Detriti:** clasti a cupola su Voronoi 3D, diametro 0,25·tb, minimo 0,3 m (DEBOLE).
- **Livello di dettaglio:** ogni scala svanisce sotto l'impronta del pixel, e i solchi sotto il pixel si mediano. Niente sfarfallio.
- **Nuova vista "parete"** in resa_canyon: la parete più ripida con banchi e spazio aperto davanti, a 600 m.
- **Esito** (dolom_1000000_parete.png): texture su suolo e roccia, banchi e giunti leggibili.
  - La rete regolare faceva carta millimetrata; con giunti confinati e irregolari diventa a "muratura".
  - È ancora troppo ordinata: in natura dominano le fratture maggiori, i camini e le cenge con detrito.
- **Limiti:**
  - la forma a guglie è il campo di quote, non il microrilievo;
  - niente ombre del microrilievo (solo bump);
  - MICRO=0 spegne tutto per il confronto.

## 10. Superficie spostata e blocchi di frattura (rifatto il §9 dopo il confronto con i riferimenti)
- **Critica dell'utente:** "pare un muro in mattoni, si vede poco". Nei riferimenti (shader procedurali di scogliera e isola) il realismo viene da:
  - spostamento vero, con sagome e cavità;
  - fratturazione poligonale irregolare a più scale;
  - fessure in ombra;
  - massi alla base.
- **Ora:**
  - **Spostamento vero lungo la normale**, dentro la marcia del raggio. Distanza con segno approssimata: (z − h)/√(1 + |∇h|²) − D. Vicino alla superficie il passo segue l'impronta del pixel.
  - **Roccia:** Voronoi 3D a ottave, a partire dal lato del banco (rocce senza banchi: 2 m, DEBOLE).
    - A ogni ottava si spezza solo la frazione 2^(−0,5) dei blocchi: frammentazione frattale D = 2,5 (Turcotte 1986 [a memoria]).
    - Ogni blocco è una faccia piana con scarto e inclinazione propri; fessure larghe il 4 % del lato e profonde il 15 %; tinta ±15 % per blocco (tutti DEBOLI).
  - **Detrito:** clasti a cupola. **Suolo:** solo la rugosità frattale.
  - **Ombre:** ombra vicina (i blocchi si ombreggiano tra loro, marcia sulla superficie spostata) e fessure scure nella luce diretta e del cielo.
  - **Normale:** quella liscia meno la parte tangente del gradiente dello spostamento. Con la normale dalla distanza, il suolo mostrava le faccette bilineari delle celle.
- **Tecnica:** il compilatore WGSL su GPU software esauriva la memoria (la funzione di superficie copiata in ogni chiamata). Le quattro valutazioni della normale ora stanno in un ciclo.
- **Rese senza microrilievo:** il passo e la soglia d'impatto cambiano di poco (soglia 0,3·impronta + 1 cm invece di 5 cm).
- **Esito:** le pareti sembrano roccia fratturata, con sagome frastagliate e ombre proprie; il suolo è ondulato.
- **Restano:**
  - le guglie del campo di quote;
  - niente vegetazione (sul suolo sarebbe prato);
  - le tinte per blocco da lontano fanno macchie;
  - mare, schiuma e acque basse del riferimento non provati qui.

## 11. Un rimbalzo di luce
- **Prima:** la luce del cielo era solo la frazione di cielo visibile (8 raggi pesati in coseno); un raggio che toccava il terreno portava zero. Ombre quasi nere e blu: il segnale di finto più forte.
- **Ora:** il raggio che colpisce il terreno porta la radianza lambertiana di quel punto: albedo/π · (sole · cos · ombra + cielo · (1 + n_z)/2). Stima E = π·⟨L⟩ (Monte Carlo pesato in coseno).
- **Approssimazioni dichiarate:**
  - un solo rimbalzo;
  - cielo uniforme e non occluso al secondo punto;
  - albedo del rimbalzo semplificata: neve, colore della formazione o della facies, senza suolo.
- **Esito** (strumenti/misure/dolom_parete_rimbalzo_confronto.png, sopra prima e sotto dopo): le pareti in ombra si riempiono della luce calda della roccia al sole.
- **Effetto collaterale:** ora si vede bene che il Voronoi 3D fa un selciato a "pelle di serpente". Le fratture vere sono famiglie di piani che tagliano la roccia per lunghi tratti, non celle chiuse: è da rifare insieme alla forma delle pareti (§12, da concordare).

## 12. Le punte erano della resa, non della simulazione
- **Misura:** nei dati la cima della piattaforma (dolp) è piatta, con mediana 986 m e 90 % sotto 998 m.
- **Prova a stadi spenti** (scratchpad, vista piattaforma):
  - senza dettaglia: altopiani a gradoni, pareti e cenge;
  - con dettaglia: coni su tutta la cima.
- **Causa:** lo spettro β = 4,5 (Perron) è misurato su versanti coperti di suolo. Il rumore gaussiano isotropo sul tavolato di roccia dura fa coni, e in più eredita l'energia dei gradini delle pareti.
- **Ora:** dettaglia vale solo dove la roccia non è a blocchi (peso bilineare dell'indicatore, quindi passaggio continuo). La roccia a blocchi tiene la forma simulata più il microrilievo a fratture.
- **Nuova vista "piattaforma"** in resa_canyon.
- **Resta:** il selciato del Voronoi sulle cenge; i gradoni sono alti quanto una cella da 50 m.

## 13. Prova di controllo: il terreno VERO con il nostro shader
- **Domanda:** il finto viene dalla simulazione o dalla resa?
- **Prova:** si rende con lo stesso shader, la stessa luce e la dolomia del catalogo un modello di terreno vero:
  - Copernicus GLO-30 (tessera N46 E011, dati aperti AWS [letto]);
  - ritaglio di 15,8 km attorno al Gruppo del Sella, griglia quadrata da 30,9 m, quote 1304–3209 m;
  - strumenti/resa_dem.mjs; immagini sella_vera_liscia.png, sella_vera_micro.png e il confronto.
- **Esito:** anche il Sella vero sembra finto. Quindi la resa è oggi il collo di bottiglia, non solo la simulazione. Difetti visibili:
  1. Suolo nudo marrone dove in realtà ci sono prati e boschi. È il difetto più grande: la vegetazione manca del tutto.
  2. Roccia solo dove la pendenza supera Sc: macchie bianche dai contorni netti, mentre il passaggio vero (roccia, ghiaione, prato) è graduale.
  3. Foschia quasi assente su 5 km; il cielo è troppo saturo.
  4. A 30 m le pareti vere sembrano fuse. Il microrilievo da solo non le salva.
- **Decisione:** d'ora in poi ogni modifica della resa si prova prima sul terreno vero, che fa da banco di prova. Poi la stessa resa va sulle scene simulate.

## 14. Transizioni, segnaposto della vegetazione, patina (resa.js, resa_dem.mjs)
- **Roccia/suolo a fascia**: fraRoccia = smoothstep su ±15 % di Sc, soglia spostata da un campo liscio a 40 m (DEBOLI). Prima era un taglio netto a Sc: chiazze binarie.
- **Vegetazione, SEGNAPOSTO** (spetta alla chat Vita): prato fino a 2450 m, bosco di conifere sotto 1950 m su pendenze < 40°. Limiti sfumati da un campo a 3 ottave (80/40/20 m). Riflettanze prato 0,07/0,09/0,04, conifere 0,03/0,045/0,025 [a memoria, DEBOLI]. Opzione `vegeta: {bosco, prato}`; VEG=0 la toglie.
- **Sopra il prato**: il suolo è detrito della roccia madre (P.suolo × colore della roccia), non terra bruna di pascolo.
- **Patina della parete**: 0,55 × la riflettanza di laboratorio della polvere [a memoria, DEBOLE] (PATINA in resa_dem.mjs).
- **Esito** (strumenti/misure/vero_contro_simulato_veg.png): il vero ora si legge come Dolomiti (prati verdi, pareti chiare); il simulato ha la parete del plateau ma il primo piano è un dosso liscio.
- **Restano**:
  - la geometria (troppo poche pareti, curvatura liscia: dossier 20);
  - la roccia ancora vicina al bianco dopo la mappatura dei toni;
  - le chiazze verdi grandi da vicino.
