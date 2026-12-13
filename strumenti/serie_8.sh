#!/bin/sh
# serie_8.sh — dossier 5 §8: collasso con μ(I) (Dunatunga & Kamrin 2015), risoluzione 16, a = 0,5…8.
cd "$(dirname "$0")/.."
M=strumenti/misure/collasso_mpm_muI.jsonl; : > $M
for a in 0.5 1 1.5 2 3 4 6 8; do node strumenti/nodo.cjs strumenti/collasso_mpm.mjs $a ris=16 phi=20.9 muI=1 >> $M; done
echo fine > strumenti/misure/muI.fine
