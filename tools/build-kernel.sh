#!/bin/sh
cd "$(dirname "$0")"
clang --target=wasm32 -O3 -msimd128 -nostdlib -ffreestanding -Wl,--no-entry -Wl,--import-memory -Wl,-z,stack-size=65536 -o ../app/kernel.wasm kernel.c
