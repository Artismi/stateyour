# 15 — Terra solida: flessione, versanti, calore della crosta (bozza, fonti in lettura)

## 1. Mappa: cosa c'è nel ramo principale, cosa manca
| Processo | Ramo principale | Buco | Qui |
|---|---|---|---|
| Isostasia | Airy locale (geologia.js, tettonica.js) | rigidità flessurale assente (dichiarato in tre punti) | flessione.js |
| Versanti | ∂h/∂t = K_d∇²h, K_d = 0,01 m²/anno «valore d'uso» | numero a mano, lineare | versanti.js (Roering 1999) |
| Geoterma | lineare o con Katz | niente calore radiogenico, niente transitorio | conduzione.js |
| Metamorfismo | soglia 300 °C «ricordata, non riletta» | facies dal percorso P–T | prossimo |
| Vulcanismo | ThermInt, Katz 2003, edifici a 5° [R] | — | dopo |

## 2. Flessione (Turcotte e Schubert, Geodynamics cap. 3 [a memoria, in lettura])
D∇⁴w + Δρgw = q, D = Eh³/12(1−ν²); risolta con FFT su griglia periodica.
F1 (soglia prima): carico lineare, dx = α/20, errore/w0 < (dx/α)² = 2,5e-3 → **3,4e-6 [misurato] PASSA**.
F2: D = 0 → Airy. Correzione dichiarata: la soglia 1e-12 era a mano e relativa a celle quasi nulle; sostituita dal
limite di Higham 2·log2N·u·√N = 1,7e-13 relativo a max|q| (più severo) → **1,05e-15 PASSA**.

## 3. Versanti (Roering, Kirchner e Dietrich 1999 [a memoria, in lettura])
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

## 5. Cosa resta
Costanti con fonte letta (E, ν, K, Sc, Te ↔ isoterma); facies metamorfiche (punto triplo Al₂SiO₅); vulcanismo.
