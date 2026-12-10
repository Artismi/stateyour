# 20 — Struttura 3D: il terreno vero contro quello simulato

## Metodo
- **Script:** strumenti/morfometria.py.
- **Terreno vero:** Gruppo del Sella, Copernicus GLO-30 [letto, dati aperti AWS], ritaglio di 15,8 km.
- **Terreni simulati:** dolom_1000000 (prima) e dolp_1000000 (con arretramento parallelo), 12,8 km.
- Tutti e tre ricampionati a 50 m. Pendenze da gradiente centrato; spettro radiale con finestra di Hann; anisotropia = istogramma delle esposizioni modulo 45° (max/media; 1 = nessuna direzione privilegiata).

## Risultati
| Misura | Sella vero | Simulato prima | Simulato parallelo |
|---|---|---|---|
| Quote 5/50/95 % (m) | 1534 / 2026 / 2747 | 69 / 380 / 735 | 65 / 411 / 947 |
| Pendenza mediana / 90 % | 24° / 43° | 42° / 61° | 40° / 59° |
| Moda delle pendenze | 22° | 32° | 32° |
| Area oltre 45° / oltre 60° | 8 % / 1,4 % | 42 % / 11 % | 38 % / 9 % |
| Rilievo in 1 km (mediana / 95 %) | 249 / 517 m | 452 / 771 m | 428 / 623 m |
| Curvatura 5/95 % (1/km) | −13,6 / +12,0 | −31,5 / +35,0 | −29,8 / +29,9 |
| β dello spettro (200 m–2 km) | 4,62 | 3,48 | 2,93 |
| Anisotropia della griglia | 1,01 | 1,36 | 1,36 |
| Scala dominante delle valli | ~3,6 km | — | ~4,5 km |
| Bande di parete oltre 60° (media / 95 %, celle) | 2,5 / 6 | 3,1 / 8 | 2,4 / 6 |

Istogramma delle pendenze:
- **Vero:** una campana liscia centrata su 20–25°.
- **Simulato:** un gradino a 30–35° (17 % dell'area in una sola classe), poi un altopiano fino a 55°.

## Lettura: cosa sbagliamo e perché
1. **Tutto troppo ripido**: 38–42 % dell'area oltre 45°, contro l'8 %. Le pareti vere sono bande strette dentro versanti a 20–25°; le nostre pareti hanno l'altezza giusta (2,5 celle), ma tutto il resto è ripido.
   - **Perché:** sollevamento rapido (1 mm/anno) per poco tempo (1 Ma). Ogni versante sta al suo limite Sc: paesaggio giovane al limite, mentre quello vero è maturo.
   - Sc delle rocce tenere troppo alto: argillite 32°; marne e argilliti alterate stanno a 15–25° (angolo di attrito residuo [a memoria]).
2. **Gradino a 30–35°**: è il limite Sc e il riposo del ghiaione (32°) usati come tetto rigido. Tutte le celle si accumulano lì. In natura la soglia è una distribuzione (roccia, alterazione, acqua): la campana è liscia.
3. **Curvature 2,5 volte più strette**: creste a lama e valli a V. Mancano le creste arrotondate (creep) e soprattutto le valli glaciali a U: le Dolomiti sono state modellate dai ghiacciai dell'ultimo massimo glaciale, e lo scenario non ha ghiaccio.
4. **β troppo basso** (2,9–3,5 contro 4,6): troppa energia nelle piccole scale, cioè troppi dettagli di 200 m–2 km rispetto alle grandi forme. Nel vero domina la grande scala (valli profonde 1500 m) e il resto è liscio.
5. **Anisotropia 1,36 contro 1,01**: il drenaggio D8 incide le direzioni della griglia (valli parallele a 0/45/90°). L'occhio lo vede subito.
6. **Scala assoluta**: il vero va da 1300 a 3200 m, con valli larghe e profonde; il nostro sta sotto i 1000 m in 12,8 km. Manca il rapporto tra valli principali e massicci.

## Cosa cambiare (in ordine)
1. Drenaggio a flussi multipli (D∞, dossier 9: già scritto, non ancora usato nel paesaggio), contro l'anisotropia.
2. Storia glaciale nelle Dolomiti (glaciazione.js con cicli): valli a U e curvature più morbide.
3. Sc delle rocce tenere dall'angolo di attrito residuo, letto da una fonte; soglia distribuita invece di un tetto rigido.
4. Scenario più lungo o con sollevamento più lento, fino a un paesaggio maturo; dominio più grande, con valli principali.
5. Poi la resa, provata sul terreno vero (dossier 16 §13).
