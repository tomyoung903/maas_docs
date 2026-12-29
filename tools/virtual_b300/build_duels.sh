#!/bin/sh
# Uses the clang and ld.lld bundled with the Lean toolchain.
set -eu
cd "$(dirname "$0")"
tmp=$(mktemp -d)
trap 'rm -f "$tmp/clocks.o" "$tmp/duels.wasm" && rmdir "$tmp"' EXIT
clang --target=wasm32 -std=c11 -O3 -Wall -Wextra -Werror -ffreestanding -nostdlib -c duels.c -o "$tmp/clocks.o"
ld.lld -flavor wasm --strip-all --no-entry --export=input --export=output --export=run --export-memory -o "$tmp/duels.wasm" "$tmp/clocks.o"
cp "$tmp/duels.wasm" "${1:-duels.wasm}"
sha256sum "${1:-duels.wasm}"
