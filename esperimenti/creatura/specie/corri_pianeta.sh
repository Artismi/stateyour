#!/bin/bash
# le specie del pianeta 10/5 col loro corpo: geni dall'albero, selezione su 4 processori, vasca
cd "$(dirname "$0")"; D=pianeta_10_5; mkdir -p $D
node pianeta.mjs ../catalogo/catalogo_10_5.json $D 10:5 2 > $D/pianeta.log 2>&1 || exit 1
node raduna.mjs $D $D/mutati.html mutato
for i in 0 1 2 3; do node seleziona.mjs $D $i 4 60 > $D/seleziona_$i.log 2>&1 & done; wait
node raduna.mjs $D $D/specie.html
echo FATTO
