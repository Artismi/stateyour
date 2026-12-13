# 15 — Terra solida: flessione, versanti, calore, metamorfismo, vulcanismo, ghiacciai, vento 

## 1. Mappa: cosa c'è nel ramo principale, cosa manca
| Processo | Ramo principale | Buco | Qui |
|---|---|---|---|
| Isostasia | Airy locale (geologia.js, tettonica.js) | rigidità flessurale assente (dichiarato in tre punti) | flessione.js |
| Versanti | ∂h/∂t = K_d∇²h, K_d = 0,01 m²/anno «valore d'uso» | numero a mano, lineare | versanti.js (Roering 1999) |
| Geoterma | lineare o con Katz | niente calore radiogenico, niente transitorio | conduzione.js |
| Metamorfismo | soglia 300 °C «ricordata, non riletta» | facies dal percorso P–T | prossimo |
| Vulcanismo | ThermInt, Katz 2003, edifici a 5° [R] | — | dopo |

## 2. Flessione
Fonti: D = Eh³/12(1−ν²) [letto: Turcotte e Schubert cap. 3, eq. 3.72]; E = 70 GPa, ν = 0,25 per la crosta [letto: T&S §3.2;
C. Jones, note GEOL5690] (gli esempi di T&S usano E = 100 GPa: scelta dichiarata); α = [4D/((ρm−ρw)g)]^¼ e
w = w0 e^(−x/α)(cos + sin), w0 = V0α³/8D [letto: MIT OCW 12.520 lez. 20; Jones eq. 24; la sezione di T&S non letta].
Spessore elastico oceanico = profondità dell'isoterma 450 ± 150 °C [letto: Watts 1978, JGR 83, sommario] → con
conduzione.profonditaIsoterma(PIASTRA.isotermaTe, età): la piastra nasce dall'età della crosta, nessun numero a mano.
D∇⁴w + Δρgw = q, D = Eh³/12(1−ν²); risolta con FFT su griglia periodica.
F1 (soglia prima): carico lineare, dx = α/20, errore/w0 < (dx/α)² = 2,5e-3 → **3,4e-6 [misurato] PASSA**.
F2: D = 0 → Airy. Correzione dichiarata: la soglia 1e-12 era a mano e relativa a celle quasi nulle; sostituita dal
limite di Higham 2·log2N·u·√N = 1,7e-13 relativo a max|q| (più severo) → **1,05e-15 PASSA**.

## 3. Versanti
Fonte [letto: Roering, Kirchner e Dietrich 1999, WRR 35, eq. 8 e tab. 1]: K = 0,0032 ± 0,0009 m²/anno, Sc = 1,25 ± 0,10
(MR1); media 5 bacini 0,0036 ± 0,0016 e 1,27 ± 0,16. Il K_d = 0,01 del ramo principale è tre volte sopra la misura.
q = KS/(1−(S/Sc)²); frana istantanea oltre Sc (volume conservato); schema per facce, separato per direzioni.
V1 (soglia prima): versante 1D, UL/K = 2, Sc = 1,25, rilievo stazionario contro forma chiusa, errore < (dx/L)² = 4e-4.
Correzioni dichiarate: (a) arresto sulla variazione per passo → sul residuo stazionario (1e-9·U);
(b) DIFETTO DEL MOTORE: passo stabile con K/(1−r²) invece di dq/dS = K(1+r²)/(1−r²)² → oscillazione a due passi presso il
fiume, rilievo sbagliato dell'1%. Corretto → **6,8e-5 PASSA**.

## 4. Conduzione (Turcotte e Schubert cap. 4 [a memoria])
Eulero all'indietro, avvezione sopravvento, H(z), fondo a T o a flusso.
E1 erf contro A&S tab. 7.1 [a memoria]: 5,6e-16 < 1e-15 PASSA.
G1 semispazio: 7,1e-5 < (dz/δ)² + dt/t = 6e-4 PASSA.
G2 geoterma radiogenica: correzione dichiarata della prova (il flusso al fondo deve essere quello della forma chiusa a z = L,
q_m + ρH₀h_r e^(−L/h_r)) → 7,9e-6 < (dz/h_r)² = 6,25e-4 PASSA.

## 5. Metamorfismo: Al₂SiO₅
[letto: Pattison 1992, J. Geol. 100] punto triplo 550 °C, 4,5 kbar; pendenze Ky=And 11,5, Ky=Sil 20,7, And=Sil −16,0 bar/°C.
Curve rette per il punto triplo (approssimazione dichiarata). Holdaway 1971 non letto (504 °C, 3,75 kbar solo da estratti).
M1: Schreinemakers, campi, vincolo di Ballachulish 645 °C / 3,0 kbar → 2,98 kbar PASSA. Nota: Ballachulish è tra i dati da
cui Pattison ricava la curva: non è una prova indipendente, solo di trascrizione.
Inizio degli scisti verdi 300–450 °C, 2–10 kbar; prehnite-pumpellyite 250–350 °C [letto solo su Wikipedia: dato debole].
Il 300 °C del ramo principale è dentro l'intervallo, ma resta senza manuale.
Facies (metamorfismo.js facies(), DEBOLE): Università di Houston GEOS 1330 [letto]: zeolite < 250 °C, scisti verdi 250–450 °C
2–9 kbar, anfibolite 450–700, granulite > 700, eclogite > 10 kbar; Winter cap. 25 (lucidi) anfibolite→granulite 650–700 °C
[letto]. Note universitarie, non manuale: resta segnato debole finché un manuale non è letto.

## 6. Vulcanismo I: la colata come corrente viscosa (lava.js)
∂h/∂t = ∇·(c h³ ∇(h+b)) + sorgenti, c = g/3ν (lubrificazione; Huppert 1982 [a memoria, in lettura]).
La soluzione di similitudine assiale a portata costante è DERIVATA qui (tiro dal fronte, bisezione su η_N): η_N = 0,71466,
raggio di girazione adimensionale 0,45442 [misurato]; coincide con il 0,715 che ricordo di Huppert (confronto, non prova).
L0: volume della soluzione 1 − 2,1e-6 < 1e-4 PASSA. L1 (soglia prima: dx/R_g): griglia 128², r_N ≈ 40 celle,
R_g 25,409 contro 25,434, errore 1,0e-3 < 3,9e-2 PASSA; volume/Qt = 1,000000000. (Passo limitato anche a 0,5 nelle prime fasi,
quando h è nulla: solo un tetto al passo, non entra nella fisica.)
Huppert 1982 tab. 1: K = 0,715 [letto, OCR]; Ball, Huppert, Lister e Neufeld: C = 0,71502 [letto]. η_N derivato qui 0,71466:
scarto 5e-4 dal valore pubblicato, dentro il passo dell'integratore (L0).

## 8. Ghiacciai (ghiaccio.js)
Il ramo principale dichiara «niente ghiacciai». SIA con Glen n = 3, schema di Mahaffy esplicito, dt ≤ dx²/(2·d·n·D_max).
Cupola di Halfar 1981 nella forma di Bueler e altri 2005 [a memoria], VERIFICATA sostituendola nell'equazione:
I0 residuo 3,4e-6 < 1e-5 PASSA. I1 (soglie prima): 64², R0/dx = 25, da t0 a 2t0: centro 4,6e-4 < 4e-2, volume 1,7e-4 < 8e-2
PASSA, 203 passi, 0,17 s.
Costanti [letto]: A(T) tabella di Cuffey e Paterson 2010 p. 75 (come riportata in ISSM cuffey.m), A(0 °C) = 2,4e-24
Pa⁻³s⁻¹; Q = 60 / 115 kJ/mol sotto/sopra −10 °C (J. Glaciol. 60(220) 2014, che cita C&P). Interpolazione di Arrhenius
tra nodi. I2: la tabella è coerente con le Q (rapporti 1,001 e 0,987, soglia ±10% dall'arrotondamento) PASSA.
Scivolamento u_s = C_w τ_b², C_w = 2e-9 m Pa⁻² a⁻¹ (Brædstrup e altri 2016, iSOSIA) [letto]. Erosione ė = K_G u_s^l,
K_G = 1e-4, l = 0,65 (Cook e altri 2020, 38 ghiacciai) [letto tramite riassunto dello strumento di lettura]; i singoli
ghiacciai danno l = 1–2,6: legge incerta, dichiarata. Scivolamento ed erosione sono funzioni, non ancora nel passo SIA.

## 9. Vulcanismo II: magma.js
- Viscosità del fuso, Giordano, Russell e Dingwell 2008 [letto: eq. 1–3, tab. 1, tab. 2]. G1 (soglia prima: arrotondamento
  delle moli % stampate propagato): B 7719,9 (7720 ± 5,2), C 334,28 (334 ± 1,0), log η(1273 K) 3,674 (3,67 ± 0,014) PASSA.
- Lava con cristalli (Chevrel e altri 2018, PyFLOWGO [letto]): Einstein–Roscoe R = 1,51; soglia di Bingham
  τ0 = 0,01(e^(0,08(T_liq−T)) − 1) + 6500φ^2,85; fattore di Jeffreys nel flusso di lava.js.
- B1: colonna di Bingham su fondo piatto: si ferma, volume 3,6e-13, x_N = 208 ≥ minimo 131,9 PASSA (4·10⁶ passi, 100 s:
  lo schema esplicito è lento quando la lava è alta; per il pianeta serve un passo implicito o la GPU).
  Correzioni dichiarate della prova (non della soglia): dominio 400 → 1600 celle (la colata toccava i bordi); arresto
  «flusso nullo» mal posto (il fattore va a zero come (1−r)², asintotico) → «fronte fermo per un tempo pari a quello già
  trascorso, dopo il tempo viscoso t_v = L0²/(c h0³)».
- Camera (Gudmundsson 2012 [letto]): rottura a p_e = T0 (in sito 0,5–9 MPa, per lo più 1–6); volume eruttato
  V = f p_e (β_p + β_m) V_c. Le compressibilità β non sono nella fonte: ingressi di chi chiama, senza valore.
- Manca il raffreddamento della colata (FLOWGO ha molti termini; Ψ di Fink e Griffiths per la morfologia della crosta:
  Ψ > 50 niente crosta, 25–50 argini, 10–25 pieghe, 3–10 fratture, < 3 cuscini [letto, Griffiths e Fink 1992]).

## 10. Vento: vento.js
Kok, Parteli, Michaels e Bou Karam 2012 [letto, arXiv 1201.4353]: soglia di distacco eq. 2.8, A_N = 0,111, γ = 2,9e-4 N/m
(Kok e Renno 2006); portata eq. 2.34, C_DK ≈ 5. Derivato qui: il granello più facile D* = √(γ/((ρp−ρa)g)) = 106 µm con
u*_ft = 0,235 m/s [misurato] (Kok indica il minimo attorno a 75–100 µm [a memoria]: confronto). Nessuna prova: sono due
formule chiuse; le dune emergono solo con la perturbazione di sforzo di Kroy (non fatta).

## 11. Agganci per il coordinatore (src/camera, da cablare nella chat principale)
| Dove | Oggi | Con questo ramo |
|---|---|---|
| geologia.js isostasia «media della regione ~200 km» | Airy regionale a mano | flessione(q, …, D da PIASTRA e Te = profonditaIsoterma(PIASTRA.isotermaTe, età)) |
| geologia.js vulcani «la rigidità manca» | edificio in Airy | stesso carico in flessione |
| geologia.js K_d = 0,01 | lineare | versanti.js con ROERING (K 0,0032, Sc 1,25) |
| geologia.js «niente ghiacciai» | — | ghiaccio.js, A da fattoreGlen(T clima), M dal bilancio del clima |
| geologia.js «niente vento» | — | vento.js (portate; dune non ancora) |
| tettonica.js 300 °C «ricordato» | soglia | facies() DEBOLE (250–450 °C) e alluminosilicato() di Pattison |
| vulcani: colate | — | lava.js + magma.js (η da GRD con la composizione dei fusi di Katz) |
| geoterma | lineare | conduzione.js (radiogenico, esumazione → percorsi P–T) |
Regola di costo (dossier 14): leggi chiuse lontano, motori vicino.

## 12. Cosa resta (il dossier è chiuso per gli agganci; restano aperti questi punti)
- Facies da un manuale (Winter, Bucher e Grapes): finché non letto, facies() resta DEBOLE.
- Raffreddamento della colata; passo implicito o GPU per lava e ghiaccio vicini.
- Scivolamento ed erosione glaciale dentro il passo SIA; dune (Kroy).
- Compressibilità della camera (β_p, β_m): nessuna fonte letta.
- Costanti della litosfera oceanica (T_m, κ) per profonditaIsoterma: Turcotte e Schubert cap. 4 non letto.

## 13. In corso (lavoro in pausa su richiesta)
- Costanti lette aggiunte: Turcotte e Schubert cap. 4 (OCEANO, CONTINENTE), raffreddamento PyFLOWGO, compressibilità
  (Rivalta e Segall 2008; T&S), spessoreElastico(età): Te 11,3 / 25,2 / 35,6 km a 10 / 50 / 100 Ma [misurato].
- G3 (soglia fissata prima, ±0,5 km): y_L(80 Ma) = 116,88 km contro 116 → NON passa. Da capire alla ripresa (il 2,32
  arrotondato di T&S vale 2,326 e l'anno usato nel libro non è noto); la soglia non si allarga.
- Ghiacciai: scivolamento ed erosione nel passo SIA scritti; prove I3 (Vialov, derivato) e I4 (residuo con
  scivolamento) scritte ma non ancora concluse.
- Facies: nessun manuale leggibile trovato (Bucher e Grapes, Winter, Yardley chiusi); restano DEBOLI.
