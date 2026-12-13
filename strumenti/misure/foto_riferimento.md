# Foto di riferimento per la resa fotografica (dossier 24)

Scaricate tramite Openverse (miniature a piena risoluzione dell'API, licenze CC di Flickr): ricerche «sassolungo», «sella dolomites», «tre cime lavaredo». Gli id Openverse:
dc573f6a, 7e4406…, 9f6885…, 7002f5… (Sassolungo); 9ffa50…, 662368…, bfda67… (Sella); 83668b…, 198385…, bf47a3…, 375331… (Tre Cime).
Le immagini non sono nel repository (licenze non tutte compatibili): servono solo da confronto a occhio.

## Cosa hanno le foto e la resa no (prima di questa modifica)
Lo shader vecchio, sul terreno VERO (LiDAR 2,5 m del Sassolungo), sembrava finto quanto le simulazioni: quindi buona parte del difetto era della resa.
- roccia: grigio caldo con chiazze ocra, colature nere verticali, bancate e cenge, blocchi e fessure fino alla scala del pixel. La resa: bianco uniforme, plastica;
- falde di ghiaione chiare a conoidi sotto i canali. La resa: prato fino al piede delle pareti;
- prato giallo-verde e bruno a chiazze, bosco a chiome distinte. La resa: verde uniforme da campo da golf;
- cumuli e loro ombre sul terreno, foschia in lontananza, cielo azzurro. La resa: cielo blu notte vuoto;
- terminatore netto fra faccia al sole e in ombra. La resa: passaggio morbido.

## Esito
resa_fotografica_vero_e_simulato.jpg: sopra il LiDAR con FOTO=1, sotto la simulazione d10gx a 1 Ma con gli stessi parametri.
Comando: `FOTO=1 NUVOLE=0.25 FOSCHIA=3 CAMERA=auto OFFSET=2500 GUARDA_Z=2600 ESPOSIZIONE=0.11 node strumenti/resa_dem.mjs <dem.json> <uscita.png>`.
