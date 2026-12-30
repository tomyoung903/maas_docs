#!/bin/sh
# Lean 4.37.1's toolchain includes both commands.
set -eu
cd "$(dirname "$0")"
tmp=$(mktemp -d)
trap 'rm -f "$tmp/cooperative.o" "$tmp/cooperative.wasm" && rmdir "$tmp"' EXIT
clang --target=wasm32 -std=c11 -O3 -Wall -Wextra -Werror -ffreestanding -nostdlib -c cooperative.c -o "$tmp/cooperative.o"
ld.lld -flavor wasm --strip-all --no-entry --export-memory --export=input --export=output --export=trace --export=context --export=start --export=startCapped --export=run -o "$tmp/cooperative.wasm" "$tmp/cooperative.o"
cp "$tmp/cooperative.wasm" "${1:-cooperative.wasm}"
sha256sum "${1:-cooperative.wasm}"
