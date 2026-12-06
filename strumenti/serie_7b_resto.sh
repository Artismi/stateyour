#!/bin/sh
# ripresa di serie_7b.sh (Q = 1,25) dopo l'arresto per limite di tempo: le sei corse mancanti, in coda al file
cd "$(dirname "$0")/.."
O=strumenti/misure/versa_n1000_Q1.25.jsonl
node strumenti/nodo.cjs strumenti/versa.mjs 7 0.6 5 1.25 1000 60 >> $O
for s in 1 2 3 4 5; do node strumenti/nodo.cjs strumenti/versa.mjs 8 0.6 $s 1.25 1000 60 >> $O; done
echo fine > strumenti/misure/versa7b.fine
