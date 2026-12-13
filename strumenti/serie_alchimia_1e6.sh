#!/bin/sh
# serie_alchimia_1e6.sh — dossier 10 §Corse lunghe: L0 e L1, semi 1–5, 10⁶ urti.
cd "$(dirname "$0")/.."
O=strumenti/misure/alchimia_1e6.jsonl; : > $O
for l in L1 L0; do for s in 1 2 3 4 5; do node strumenti/nodo.cjs strumenti/alchimia.mjs $l $s 1000000 >> $O; done; done
echo fine > strumenti/misure/alchimia_1e6.fine
