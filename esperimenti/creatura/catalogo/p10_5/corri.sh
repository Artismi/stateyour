#!/bin/bash
# i corpi delle nicchie del pianeta 10/5 (T 300.86 K, ossigeno 10.76 volte quello dei corpi del catalogo), 4 alla volta
cd /home/user/stateyour
cat esperimenti/creatura/catalogo/p10_5/lavori.txt | xargs -P 4 -L 1 bash -c 'node esperimenti/creatura/forme/nicchia.mjs esperimenti/creatura/catalogo/p10_5 $0 $1 "{\"T\":300.86,\"O2\":10.76,\"giri\":[0,120]}" > esperimenti/creatura/catalogo/p10_5/log/$(basename $0)_$1.log 2>&1'
echo FATTO
