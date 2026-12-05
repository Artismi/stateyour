#!/bin/sh
# costruisci_wasm.sh — compila il nucleo delle forze mW (src/dinamica/wasm/forze_mw.c) in due WebAssembly: scalare e con le
# istruzioni SIMD a 128 bit (che clang usa da solo dove non cambiano l'ordine delle operazioni). -ffp-contract=off: niente fma.
set -e
cd "$(dirname "$0")/../src/dinamica/wasm"
for v in scalare simd; do
  extra=""; [ "$v" = simd ] && extra="-msimd128"
  clang --target=wasm32 -O3 -ffp-contract=off -fno-fast-math -fno-builtin $extra -nostdlib -Wl,--no-entry -Wl,--export-dynamic -Wl,--initial-memory=1048576 -o forze_mw_$v.wasm forze_mw.c
done
ls -l *.wasm
