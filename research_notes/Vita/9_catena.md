# 9 — La catena: dalla chimica del luogo alla biosfera

*Prototipo 9 della chat «vita» (ramo `claude/vita`), 6 dicembre 2026.*

- **Codice:** `src/vita/vita.js`.
- **Prova:** `test/test_vita_catena.mjs`.

Nessuna legge nuova: è la composizione dei prototipi 3, 3b, 6a, 6b, 7a e 8 in un solo punto d'ingresso, `vitaDelLuogo`. Ogni passo legge le condizioni dal passo prima o dal luogo; ciò che è ignoto resta un ramo con peso null.

## I passi

1. **Abiogenesi (P3, 3b).** Il ramo `<luogo>/vita/abiogenesi` si può aprire se una delle due vie (equilibrio o monomeri attivati) dà almeno una catena ≥ 20 attesa. L'esito viene dai rami.
2. **Tappeto (6a).** Il tipo dipende dal ramo **del pianeta** `<pianeta>/vita/fotosintesi_ossigenica` e dal riducente del luogo. La catena risolve un'incoerenza fra 6a (chiave del luogo) e 7a (chiave del pianeta): la nascita della fotosintesi ossigenica è un evento del pianeta, con una sola origine, e la catena la passa al tappeto con la chiave del luogo.
3. **Profili (6b).** Si calcolano a mezzogiorno, con I_mezzogiorno = π·I_medio (giorno sinusoidale di 12 h: dichiarato). Si usano ρ al centro geometrico della banda e K_PAR al centro di quella misurata.
4. **NPP.** È il flusso netto d'O₂ dal tappeto alla luce media, flusso in cima più flusso consumato dal solfuro, letto come C-mol (1 O₂ per C fissato). È un limite superiore (dichiarato).
5. **Aria (7a).** Il pianeta, con i suoi flussi, dà K_oxy. Se è ossico, O₂(t) si legge al tempo t dalla nascita della fotosintesi ossigenica; se è anossico, si usano CH₄ e O₂ in tracce (7a-bis).
6. **Organismi (8).** pO₂ dà r_max; NPP e l'area A del luogo danno la piramide.

**Limite dichiarato.** La catena tratta un luogo. La colonizzazione da altri luoghi del pianeta (dispersione) non c'è ancora: se l'abiogenesi del luogo è 0, il luogo resta senza vita anche se il pianeta ne ha altrove.

## Determinismo

Composizione di funzioni pure: lo stesso ingresso dà lo stesso risultato bit per bit.

## Validazione (tolleranze fissate prima)

| # | Prova | Tolleranza |
|---|---|---|
| 1 | senza il ramo dell'abiogenesi: niente tappeto, niente organismi | proprietà |
| 2 | catena completa (luogo con monomeri attivati e stampo, pianeta con flussi moderni, rami a 1, t = 100 Ma): tappeto ossigenico, aria ossica, r_max > 0, piramide con ≥ 1 livello | proprietà |
| 3 | coerenza: X del tappeto e O* della catena uguali alle chiamate dirette dei moduli | uguaglianza esatta |
| 4 | determinismo: due chiamate danno JSON identici | uguaglianza |
| 5 | pianeta con riducenti in eccesso (F_V = F_M = 15): aria anossica e r_max < 1 µm | proprietà |

## Risultati

Le prove girano col motore dell'app (`node strumenti/nodo.cjs test/test_vita_catena.mjs`, circa 1 s): tutte e cinque passano.

**La catena completa** (pozza a 25 °C con monomeri attivati 0,1 M e stampo, Sole, I = 340 W/m², A = 1 km², pianeta con i flussi moderni, rami a 1, t = 100 Ma):

| Passo | Risultato |
|---|---|
| abiogenesi | possibile (per la via attivata) |
| tappeto | ossigenico, X = 22,7 C-mol/m², verde oliva |
| profilo | O_max = 953 µM a mezzogiorno |
| NPP | 5,3·10⁻⁶ C-mol m⁻² s⁻¹ (~2 kg C m⁻² anno⁻¹: un limite superiore, alto) |
| aria | ossica, O₂ al 99,9% dello stazionario, pO₂ = 0,205 bar |
| organismi | r_max = 0,38 mm, 13 livelli (limite superiore, vedi 8) |

**Il pianeta riducente** (F_V = F_M = 15): aria a metano, CH₄ = 3·10⁻³ bar, e organismi senza circolazione limitati a 53 nm: niente pluricellulari aerobi.

**Una prova irrobustita prima di registrare.** La coerenza dell'O₂ era scritta in modo troppo debole: controllava solo che non superasse il doppio dello stazionario. Ora è un'uguaglianza esatta con `ossigenoAlTempo`, come fissato nel dossier.

## Passi successivi

- **Dispersione e colonizzazione** fra luoghi del pianeta.
- **NPP:** dalla crescita e dal ricambio del tappeto, non dal flusso netto d'O₂.
- **F_B e φ_CH₄** del pianeta dalla somma della biosfera sui luoghi (regola 2), con la frazione sepolta letta.
- **Il tempo:** t da `istante.js`, e i tempi dei rami (abiogenesi, fotosintesi ossigenica) come coordinate.
