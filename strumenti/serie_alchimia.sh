#!/bin/sh
# serie_alchimia.sh — dossier 10: L0 e L1, semi 1–5, 10⁵ urti ciascuno.
cd "$(dirname "$0")/.."
O=strumenti/misure/alchimia.jsonl; : > $O
for l in L0 L1; do for s in 1 2 3 4 5; do node strumenti/nodo.cjs strumenti/alchimia.mjs $l $s 100000 >> $O; done; done
echo fine > strumenti/misure/alchimia.fine
