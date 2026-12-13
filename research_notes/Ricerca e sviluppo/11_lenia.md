# 11 — Lenia su WebGPU, quarto pezzo compatibile del rapporto

## Fonti

- **Chan 2019**, Complex Systems 28(3):251–286 [a memoria per l'articolo].
- **Il codice di riferimento** `LeniaND.py` e `animals.json` (github.com/Chakazul/Lenia) [letto, codice]:
  - aggiornamento A ← clip(A + G(K∗A)/T, 0, 1);
  - il nucleo è normalizzato a somma 1;
  - con kn = gn = 1 il codice usa il nucleo polinomiale (4r(1−r))⁴ e la crescita 2·max(0, 1 − (u−μ)²/(9σ²))⁴ − 1;
  - Orbium unicaudatus (O2u): R = 13, T = 10, μ = 0,15, σ = 0,015, con le celle in RLE.

## Cosa serve al progetto

Un campo continuo che produce "organismi" localizzati e mobili, calcolato sulla GPU. La prova utile è una sola: lo
shader fa **la stessa cosa** del riferimento. Il resto (sopravvivenza e velocità di Orbium) si riporta come misura,
non come soglia.

## Prova (fissata prima)

**Le1 — Shader = riferimento, un passo.** Su un toro 64×64 con Orbium al centro, un passo WGSL in f32 contro un passo
CPU in doppia precisione, partendo dagli stessi valori arrotondati a f32.

Soglia, dall'analisi d'errore della somma (Higham 2002, §3.1): per ogni cella

|Δ| ≤ dt·(G′max·γ + 8u) + 2u

dove:

- u = 2⁻²⁴;
- γ = (n+1)u/(1 − (n+1)u), con n tocchi (errore della somma pesata con Σk·a ≤ 1, più l'arrotondamento dei pesi);
- G′max = 16·y(1 − y²)³/(3σ) a y = 1/√7, cioè la pendenza massima della crescita (calcolata, non stimata);
- 8u è l'errore della crescita, pochi prodotti;
- 2u è la somma e il clip.

## Misure (senza soglia)

Orbium su un toro 64×64, 1000 passi, solo GPU (la doppia corsa a 128² su SwiftShader superava i 30 minuti; ridotta prima di avere esiti). Ogni 100 passi si registrano massa e baricentro; dalla deriva del
baricentro si ricava la velocità.

## Esiti [misurato] (`strumenti/misure/lenia.json`, SwiftShader, 43 s)

**Le1: passa.** Lo scarto massimo è 5,7·10⁻⁷ contro una soglia di 2,6·10⁻⁴, su 516 tocchi. Lo shader fa la stessa
cosa del riferimento.

**Orbium in 1000 passi (100 unità di tempo):**

- **Sopravvive.** Dopo l'assestamento dei primi 100 passi (da 76,9 a 73,5) la massa resta fra 73,4 e 74,0.
- **Scivola.** Lo spostamento è (+23,3, −6,2) celle ogni 100 passi, costante da un intervallo all'altro: 0,241
  celle/passo, cioè 0,0186·R per passo, in direzione −15° sull'asse x della griglia.
- È il comportamento da aliante che Chan 2019 descrive [a memoria]. Il valore della velocità pubblicata non l'ho letto,
  quindi non c'è confronto numerico.

## Cosa resta

- **Su una GPU vera** l'impronta cambierà, perché varia l'arrotondamento. Le1 deve continuare a valere.
- **Aggancio al mondo.** Per esempio un campo Lenia come substrato di "vita diffusa" su una superficie. È una scelta
  della chat principale o della chat della vita, non di questo ramo.
