#!/usr/bin/env bash
# Builds one standalone binary per platform into dist/
set -euo pipefail

for target in darwin-arm64 darwin-x64 linux-x64 linux-arm64 windows-x64; do
  bun build index.ts --compile --minify \
    --no-compile-autoload-dotenv \
    --no-compile-autoload-bunfig \
    --target="bun-$target" \
    --outfile="dist/tars-$target"
done