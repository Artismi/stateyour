#!/bin/sh
# serie_7b.sh — dossier 5 §7.4: portate 2,5 e 1,25 grani/s, due processi in parallelo (uno per portata).
cd "$(dirname "$0")/.."
for Q in 2.5 1.25; do O=strumenti/misure/versa_n1000_Q$Q.jsonl; : > $O
( for c in "5 0.2" "5 0.3" "5 0.4" "5 0.5" "5 0.6" "6 0.6" "7 0.6" "8 0.6"; do for s in 1 2 3 4 5; do
  node strumenti/nodo.cjs strumenti/versa.mjs $c $s $Q 1000 60 >> $O; done; done ) & done
wait; echo fine > strumenti/misure/versa7b.fine
