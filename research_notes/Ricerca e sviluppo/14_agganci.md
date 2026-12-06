# 14 — Agganci al ramo principale (per il coordinatore)

Ogni modulo di questo ramo è isolato in `src/dinamica/`. Qui c'è dove si innesta, con quali ingressi e uscite, e cosa
sostituisce. I file del ramo principale non li ho toccati: l'aggancio è suo.

| modulo | stato | dove si innesta | ingressi → uscite | sostituisce / affianca |
|---|---|---|---|---|
| `assemblaggio.js`: indice di assemblaggio (dossier 8) | esatto, 4/4 | accanto a `maxRAF` in `src/camera/reazioni.js`, come osservabile del bagno | grafo della molecola senza H ({v: elementi, e: [u, w, ordine]}) → MA intero | nuovo; è la "molecola più complessa presente" |
| `idrologia.js`: Priority-Flood + D∞ (dossier 9) | 7/8; D∞ disperde un po' | `erosione()` in `src/camera/geologia.js`, che ha già un riempimento a coda di priorità dal mare con ricevente D8 | quote Float64 di una griglia → quote riempite (anche +ε) e area contribuente | D8 → D∞ per area e portata; il riempimento c'è già, e PF1 dà un riferimento esatto per verificarlo |
| `sedimenti.js`: Shields, Wong–Parker, Exner (dossier 12) | S1 sì; S2 prova mal posta, legge riprodotta entro ε² | il trasporto di `erosione()` (sedimento, depositato, portata) | profondità, portata unitaria, diametro → q_s; Exner aggiorna il fondo | le costanti messe a mano del trasporto, se ci sono |
| `carsismo.js`: cinetica della calcite PWP (dossier 13) | trascritta dal codice PHREEQC | la dissoluzione nelle rocce carbonatiche (geologia o bagno) | T, a(H⁺), a(CO₂), SI → mol cm⁻² s⁻¹ e arretramento | nuovo; l'innesco dei condotti manca (P9) |
| `mpm_sabbia.js` con μ(I) (dossier 5 §8) | serie in corso | frane vicine, dove si guarda | particelle → profilo di deposito | per le frane lontane bastano le leggi in forma chiusa (corsa ∝ a^(2/3) e angolo di riposo), quando §8 le conferma |
| `lenia.js`: Lenia su WebGPU (dossier 11) | shader = riferimento | eventuale "vita diffusa" su una superficie: decide la chat della vita | campo A su un toro → campo A | nuovo |
| `alchimia.js` + `lambda.js`: AlChemy (dossier 10) | organizzazioni autoproducenti osservate (L1, semi 1 e 2) | chimica astratta accanto a RAF e protocellule: decide la chat della vita | parametri, seme → popolazione e nucleo autoproducente | nuovo; modello di auto-organizzazione, non chimica reale |
| `reazioni_bagno.js`: Doi λ–ϱ (dossier 6) | R2 sì (Smoluchowski); intermedio senza distorsione (50 semi) | dà le costanti k₁ a Gillespie (`motore()` in `reazioni.js`) | D, ϱ, λ → k₁ (Erban–Chapman eq. 31) e correzione di scatola | conferma la formula; nel mondo si usa k₁, non le molecole che si muovono |

## Regola di costo (perché il mondo resti veloce)

- **Lontano:** solo leggi in forma chiusa verificate. Esempi: corsa delle frane, angolo di riposo, k₁ di Doi, CMC,
  equilibri.
- **Vicino:** il motore completo su GPU (MPM, Lenia) e solo nella finestra che si guarda.
- **Le serie lunghe di questo ramo** servono a verificare una volta le leggi: nel mondo non girano.
