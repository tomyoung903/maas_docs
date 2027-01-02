#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
clang --target=wasm32-unknown-unknown -ffreestanding -fno-builtin -fno-strict-aliasing -std=c17 -Wall -Wextra -Werror -O3 -c replay.c -o replay.o
ld.lld -flavor wasm --no-entry --export-memory --max-memory=1073741824 --strip-all --export=begin --export=status --export=result --export=init --export=configure --export=prime --export=follow --export=rewindState replay.o -o replay.wasm
sha256sum replay.c replay.wasm
