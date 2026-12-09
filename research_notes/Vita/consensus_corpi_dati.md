# Dati da Consensus (incollati dall'utente, 9/12/2026): copepodi, articolazioni, costo della forza, tessuti

> Marca [Va]: valori letti in un riassunto con tabelle della fonte, non sul testo intero. Da confermare sui PDF prima di renderli definitivi.

## Nuoto dei copepodi (validazione per il prototipo 12)

**Svetlichny et al. 2020, Fluids 5, 68, fig. 1** (crociera dei calanoidi a 20 °C, propulsione con le **appendici della testa**):

| Specie | L (mm) | F (Hz) | U (mm/s) |
|---|---|---|---|
| *Paracalanus parvus* | 0,63 | 63,9 ± 12,4 | 3,1 ± 1,5 |
| *Acartia tonsa* | 0,84 | 77,8 ± 4,6 | 3,3 ± 4 |
| *Centropages typicus* | 1,12 | 39,6 ± 4,1 | 8,1 ± 3,8 |
| *Pontella mediterranea* | 2,0 | 23,4 ± 1,2 | 31 ± 5,7 |
| *Calanus helgolandicus* | 2,7 | ~36–41 | ~21 |

- *Eurytemora affinis* (Svetlichny 2024): crociera 3–8 mm/s, ampiezza 40–50°, 63–80 Hz; salti di fuga fino a 219 mm/s con le zampe toraciche.
- Naupli: Re 0,3–6, rendimento basso perché i colpi di ritorno non sono sincronizzati (Borg 2012).

**Conseguenza per il nostro motore.** La crociera dei copepodi usa appendici di 0,1–0,5 mm a 40–80 Hz. Con elementi di 1 mm e muscoli al più 10 L/s non è rappresentabile. Il confronto «a pari lunghezza» del dossier 12 è quindi **sbilanciato**. Servono:
- o propulsori alla scala dei nostri elementi, cioè animali di qualche cm;
- o una risoluzione più fine per i corpi piccoli.

## Articolazioni

- Carter e Wong 1988: il taglio ottaedrico ciclico favorisce l'ossificazione, la compressione idrostatica ciclica la inibisce.
- Heegaard 2000 (embrioni paralizzati: superfici incongruenti) e Giorgi 2014: cerniera o sfera secondo il movimento; la compressione statica inibisce, quella dinamica favorisce la crescita.
- **La costante k non è riportata**: resta da leggere.

## Costo della forza

- Il costo isometrico cresce in modo non lineare con la coppia (esponente 1,36–1,64; Muralidhar 2023 e 2025).
- Il costo della velocità di variazione della forza vale ~40% della spesa ad alta frequenza (Van der Zee 2021).
- Costo per unità di forza nelle fibre: ~29–31 mmol L⁻¹ mN⁻¹ s mm³ (Joumaa 2017).
- Compito dinamico contro isometrico a pari coppia: 3,22 contro 2,13 W/kg (Van der Zee 2019).
- **Da usare:** il costo della velocità di variazione della forza manca nel nostro muscolo. È importante per il battito ad alta frequenza.

## Muscoli d'invertebrati

| Muscolo | Forza massima | Velocità | Altro |
|---|---|---|---|
| *Carcinus* (granchio), abduttore del flagello | 6 N/cm² (60 kPa) | V 4–8 L/s | escursione in vivo 5% (Stokes 1994) |
| *Carausius* (insetto stecco), estensore della tibia | 7,9 ± 2,3 N/cm² | V₀ 3,1 ± 0,3 L/s | curvatura di Hill c = 0,39 ± 0,18 (Guschlbauer 2007) |
| Calamaro, tentacolo | 315 ± 78 kPa | 2,97 ± 0,55 L₀/s | — (Thompson 2023) |

**Nota:** i nostri σ = 0,3 MPa e v_max = 10 L/s sono da vertebrato veloce. Per i piccoli invertebrati sono più alti del vero: la scelta per gruppo resta da fare.

## Tessuti (entrati nel codice l'8–9/12)

- Viscosità del muscolo in vivo: 6,5 ± 4,3 Pa·s (Chalchat 2020); il nostro valore è 10.
- Densità: 1,0558 g/cm³ (Leonard 2020); la nostra è 1060 kg/m³.
- **Anisotropia del muscolo passivo** in trazione: 10 kPa lungo la fibra contro 77 kPa di traverso a λ = 1,1 (Takaza 2012). `tessuti.js` aveva il rapporto **al contrario**: ora vale 0,13.
- Poisson: ν_LT 0,47, ν_TT′ 0,28.
- Lastra normale al flusso: C_D 2,05–2,42 per lastre 2D ad alto Re (Fage e Johansen; Andersen 2023). La nostra faccia 3D usa 1,28 (lastra quadrata, Hoerner): coerente.
