#!/bin/bash
# il corpo intero di ogni specie della vasca del pianeta 10/5, 4 alla volta
cd /home/user/stateyour; O=esperimenti/creatura/specie/p10_5; mkdir -p $O/log
cat esperimenti/creatura/specie/lavori_10_5.txt | xargs -P 4 -d '\n' -I{} bash -c 'j=$(echo "$1" | sed "s/.*\"nome\":\"\([^\"]*\)\".*/\1/"); node esperimenti/creatura/specie/corpo.mjs '$O' "$1" > '$O'/log/$j.log 2>&1' _ {}
echo FATTO
