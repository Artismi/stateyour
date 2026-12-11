# Passaggio di consegne — Creatura, passo 6 (11 dicembre 2026)

Completa `CONSEGNE_2026-12-11.md` del ramo `claude/brave-franklin-vuvr94`. Quel ramo contiene `claude/vita-anatomia` fino a b2eee83 (passo 5). **Il passo 6, qui sotto, è solo su `claude/vita-anatomia`.**

Regole invariate: niente numeri senza fonte [R] o scelta dichiarata [L]; previsioni prima di calcolare e mai allargate; i rossi restano rossi; casualità solo da `serie(indirizzo, …)`; convergenza controllata prima di descrivere un corpo; resoconti brevi in italiano.

## Che cosa c'è di nuovo

- `src/vita/insieme.js`: muscoli e ossa crescono insieme nel corpo 3D accoppiato all'acqua (dossier 24, passo 6).
- `src/vita/creatura.js`: un solo cambio, `mondo` restituisce anche `matrice`.
- `test/test_vita_insieme.mjs`: 8 controlli verdi. `test_vita_crescita` e `test_vita_creatura`: nessun rosso.
- `esperimenti/creatura/insieme/`:
  - `cresci.mjs`: il calcolo;
  - `monta.mjs`: la pagina;
  - `ingresso/`: corpi e ossa del passo 5;
  - `risultati/`: i quattro corpi e i registri.
- Vista: `esperimenti/creatura/creature_insieme.html`.

## Esito in breve

- A parità di muscolo, lo scatto passa da 88/55/42/32 a **111/154/128/138 mm/s**.
- Tendini sull'osso: 36% in media; la previsione era almeno il 60%, quindi è smentita.
- Non nasce una colonna segmentata.
- Dettagli e limiti nel dossier 24, «Risultati del passo 6».

## Problemi aperti

1. **La bocca trattiene il 10% delle prede** (dossier 25). Vale un fattore 7 e tiene la creatura fuori dal mare vero. È il prossimo passo del dossier 24: la stessa crescita di `insieme.js` può far crescere gola, denti e mascelle se l'obiettivo è anche trattenere la preda.
2. **P3 non è giudicata:** serve una misura dell'osso assiale che controlli la continuità (componenti connesse lungo x).
3. **Tendini:** il 50% finisce ancora sfrangiato nel tessuto.
4. **Mancano:** condrocita, enterocita, sensi, uscita dell'intestino.
5. **Griglia più fine:** non provata.

## Per ripartire

```bash
node test/test_vita_insieme.mjs
```

```bash
node esperimenti/creatura/insieme/cresci.mjs 1
```

```bash
node esperimenti/creatura/insieme/monta.mjs esperimenti/creatura/insieme/risultati esperimenti/creatura/creature_insieme.html
```

Il calcolo scrive in `_scratch/insieme` (ignorato da git). Dura circa 20 minuti per creatura; quattro processi possono girare in parallelo.

**Fusione:** `claude/vita-anatomia` → `claude/brave-franklin-vuvr94` o `claude/vita` solo su richiesta dell'utente.
