# 13 — Carsismo: la cinetica della calcite (quinto pezzo compatibile del rapporto, parziale)

## Fonti

**Plummer, Wigley & Parkhurst 1978**, nella forma di PHREEQC: Parkhurst & Appelo 2013, USGS TM 6-A43, pagina RATES
[letto: testo e codice BASIC; le equazioni stampate come immagini non sono state lette].

- Le costanti, la forma di r_f e il fattore (1 − 10^(2/3·SI)) sono trascritti nel codice di `src/dinamica/carsismo.js`.
- La k4 originale di PWP non è stata letta. Al suo posto si usa l'avvicinamento all'equilibrio di PHREEQC.

**Il volume molare della calcite**, 36,93 cm³/mol, viene da massa molare e densità: 100,09 g/mol e 2,71 g/cm³
[a memoria, valore di manuale].

## Cosa NON è fatto, e perché

**Il tempo d'innesco dei condotti** (Dreybrodt 1990 e 1996; Dreybrodt & Gabrovšek 2000–2002) era la validazione
proposta nel dossier 7. Né i testi né i valori pubblicati sono stati raggiungibili. Scrivere la formula a memoria e
validarla contro sé stessa violerebbe la regola delle fonti.

Il prompt di indagine è P9, nel dossier 7b.

**Le attività** servono come ingresso: a(H⁺), a(CO₂) e SI richiedono la speciazione del sistema carbonatico. Il modulo
non la fa: va presa dalla chimica del bagno del progetto quando si aggancia.

## Prove

Nessuna prova numerica oltre la trascrizione. L'unico confronto possibile sarebbe con PHREEQC stesso, che qui non gira.
Il controllo utile arriverà con P9: tempi d'innesco contro valori pubblicati.
