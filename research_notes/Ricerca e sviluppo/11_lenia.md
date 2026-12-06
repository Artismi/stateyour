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

Orbium su un toro 128×128, 2000 passi, GPU e CPU. Ogni 100 passi si registrano massa e baricentro; dalla deriva del
baricentro si ricava la velocità.
