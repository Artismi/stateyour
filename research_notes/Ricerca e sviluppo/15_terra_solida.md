# 15 — Terra solida: flessione, versanti, calore della crosta 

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

## 6. Vulcanismo I: la colata come corrente viscosa (lava.js)
∂h/∂t = ∇·(c h³ ∇(h+b)) + sorgenti, c = g/3ν (lubrificazione; Huppert 1982 [a memoria, in lettura]).
La soluzione di similitudine assiale a portata costante è DERIVATA qui (tiro dal fronte, bisezione su η_N): η_N = 0,71466,
raggio di girazione adimensionale 0,45442 [misurato]; coincide con il 0,715 che ricordo di Huppert (confronto, non prova).
L0: volume della soluzione 1 − 2,1e-6 < 1e-4 PASSA. L1 (soglia prima: dx/R_g): griglia 128², r_N ≈ 40 celle,
R_g 25,409 contro 25,434, errore 1,0e-3 < 3,9e-2 PASSA; volume/Qt = 1,000000000. (Passo limitato anche a 0,5 nelle prime fasi,
quando h è nulla: solo un tetto al passo, non entra nella fisica.)
Manca: raffreddamento, soglia di Bingham e viscosità dalla composizione (Giordano, Russell e Dingwell 2008): fonti in lettura.

## 8. Ghiacciai (ghiaccio.js)
Il ramo principale dichiara «niente ghiacciai». SIA con Glen n = 3, schema di Mahaffy esplicito, dt ≤ dx²/(2·d·n·D_max).
Cupola di Halfar 1981 nella forma di Bueler e altri 2005 [a memoria], VERIFICATA sostituendola nell'equazione:
I0 residuo 3,4e-6 < 1e-5 PASSA. I1 (soglie prima): 64², R0/dx = 25, da t0 a 2t0: centro 4,6e-4 < 4e-2, volume 1,7e-4 < 8e-2
PASSA, 203 passi, 0,17 s.
Mancano: A(T) di Glen con Arrhenius (Cuffey e Paterson 2010, da leggere), scivolamento basale (Weertman) e l'erosione
glaciale ė = K_g·u_b^l (Hallet 1979), da leggere.

## 7. Cosa resta
Facies complete (serve un manuale: Winter o Bucher e Grapes non accessibili); vulcanismo (camera e eruzione);
agganci al coordinatore: flessione al posto dell'Airy locale e dell'edificio vulcanico «senza rigidità», ROERING al posto di K_d.
