#!/bin/sh
# costruisci_granelli.sh — compila Box2D v3.1.1 (Erin Catto, licenza MIT, commit 8c66146 del 3 giugno 2025) più
# l'involucro src/dinamica/wasm/granelli/granelli.c in un solo WebAssembly autonomo. I sorgenti di Box2D non sono nel
# repository: si scaricano al commit fissato e se ne verifica l'identità. -ffp-contract=off: niente fma, così ogni
# operazione in virgola mobile è un'operazione IEEE singola e il risultato è lo stesso su ogni macchina.
# BOX2D_DISABLE_SIMD: il ramo scalare di Box2D (le sue SIMD a 4/8 corsie non esistono in wasm32).
set -e
QUI="$(cd "$(dirname "$0")/.." && pwd)"
G="$QUI/src/dinamica/wasm/granelli"
B="${BOX2D:-${TMPDIR:-/tmp}/box2d-8c66146}"
if [ ! -d "$B/src" ]; then
  git clone --quiet https://github.com/erincatto/box2d.git "$B"
  git -C "$B" checkout --quiet 8c661469c9507d3ad6fbd2fea3f1aa71669c2fe3
fi
[ "$(git -C "$B" rev-parse HEAD)" = 8c661469c9507d3ad6fbd2fea3f1aa71669c2fe3 ] || { echo "Box2D al commit sbagliato"; exit 1; }
O="$(mktemp -d)"
OPZ="--target=wasm32 -O2 -ffp-contract=off -fno-fast-math -fno-builtin -nostdlib -std=c17 -DNDEBUG -DBOX2D_DISABLE_SIMD"
for f in "$B"/src/*.c "$G/granelli.c" "$G/libc_minima.c"; do
  clang $OPZ -isystem "$G/inc" -I"$B/include" -I"$B/src" -c "$f" -o "$O/$(basename "$f" .c).o"
done
wasm-ld --no-entry --gc-sections --initial-memory=4194304 -o "$G/granelli.wasm" "$O"/*.o
rm -rf "$O"
ls -l "$G/granelli.wasm"
