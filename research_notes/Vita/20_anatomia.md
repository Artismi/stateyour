# 20 — Anatomia dal genoma: tessuti con forma, pelle, suddivisione (8 dicembre)

**Richiesta dell'utente.** «Non sono animali, al massimo colonie di batteri.» «I moduli, muscoli, ossa, grasso prendono forma, non sono sempre sfere; e poi la pelle sopra; sono componenti suddivisibili in parti.» «Hanno una forma dipendente dall'evoluzione.» Riferimento di livello: Ecosystem (Slug Disco).

## Perché P11 dà grumi
Elementi sferici da 1 mm, al massimo 24 (`NMAX`), divisione cellulare senza piano corporeo: il massimo è un grumo di ~3 mm. Gli operatori di simmetria del dossier 16 non erano nel codice.

## Prototipo 20a (`src/vita/anatomia.js`, `test/test_vita_anatomia.mjs`)
- **Componente = tubo**: asse con stazioni, sezione ellittica (semiassi a, b, orientamento u) per stazione, lineare fra le stazioni. Volume e baricentro in forma chiusa (∫ π·a(t)·b(t) dt). Tessuti: osso, muscolo, grasso; la pelle avvolge tutto.
- **Forma dal genoma**: una rete posizionale (8 → 10 → 13, tanh), come i geni Hox, legge (posizione nel tronco, nel segmento, lato con segno, posizione lungo l'arto, livello) e dà raggio, schiacciamento, curvatura, quantità di osso, muscolo e grasso, presenza, lunghezza, piega, numero di segmenti, appiattimento (pinna) e rastremazione degli arti. 3 geni globali: lunghezza, numero di segmenti, curvatura. 233 geni.
- **Simmetrie del dossier 16 come operatori**: traslazione (segmenti del tronco e degli arti), specchio (coppie sinistra–destra); il lato entra con segno, quindi l'asimmetria è possibile.
- **Suddivisione (regola 2)**: `suddividi(T, k)` spezza un tubo in k figli lungo l'asse; somma dei volumi = volume del padre (verificato a 1e-9).
- **Masse**: densità muscolo e osso da LEGGI; grasso 900,7 kg/m³ (Brožek et al. 1963) [R, valore noto, fonte non riletta]. Il grasso è l'involucro meno il contenuto.
- **Vista** (`strumenti/vista_anatomia.html`, dati da `strumenti/esporta_anatomia.mjs`): campo di distanza con unione liscia delle primitive, pelle = involucro − spessore; modalità pelle, sezione (pelle e grasso tagliati sul lato y > 0), ossa e muscoli. Pura funzione dell'anatomia (regola 4). Tinta della pelle dal genoma, solo vista.

## Risultati sui 12 fondatori (`cosmo 1/prova anatomia/0…11`)
Tronco 13–167 mm, 5–11 segmenti, da 0 a 11 paia di arti, massa 0,1 g – 3,2 kg, frazione d'osso 0–39 %, densità 961–1214 kg/m³ (alcuni galleggiano). Forme diverse: corpo a bruco con zampe, corpo piatto con pinne, corpi senza arti.

## Limiti dichiarati
- **Bande** delle mappe gene → parametro (BANDE e costanti 0,9 / 0,7 / 0,45 … in `anatomia`) sono scelte del modello, non misure: decidono solo l'intervallo esplorabile.
- I muscoli del tronco sono sempre 4 fasci per segmento (dorsale/ventrale × lati): la loro forma evolve, il loro numero no.
- Il fondatore 5 (3,2 kg) mostra che il raggio può esplodere: va legato alla lunghezza con un vincolo fisico (sostegno, 20c).
- Nessun moto: 20b collega i fasci muscolari alle ossa (attacchi alle estremità dei segmenti) e porta il corpo nella fisica di `corpi.js` con il fluido. Poi 20c: `evolvi` sul nuovo genoma.
