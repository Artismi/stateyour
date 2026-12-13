#!/bin/sh
# serie_7.sh — le due serie del dossier 5 §7: (1) Box2D, angolo contro portata; (2) MPM, collasso con fronti a spessore.
cd "$(dirname "$0")/.."
O=strumenti/misure/versa_n1000.jsonl; : > $O
( for Q in 40 20 10 5; do for c in "5 0.2" "5 0.3" "5 0.4" "5 0.5" "5 0.6" "6 0.6" "7 0.6" "8 0.6"; do for s in 1 2 3 4 5; do
  node strumenti/nodo.cjs strumenti/versa.mjs $c $s $Q 1000 60 >> $O; done; done; done; echo fine > strumenti/misure/versa.fine ) &
M=strumenti/misure/collasso_mpm_fronti.jsonl; : > $M
( for a in 0.5 1 1.5 2 3 4 6 8; do node strumenti/collasso_mpm.mjs $a ris=16 phi=21.3 >> $M; done
  node strumenti/collasso_mpm.mjs 2 ris=8 phi=21.3 >> $M; node strumenti/collasso_mpm.mjs 2 ris=32 phi=21.3 >> $M; echo fine > strumenti/misure/mpm.fine ) 2> strumenti/misure/collasso_mpm.err &
wait
