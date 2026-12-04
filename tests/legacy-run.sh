#!/usr/bin/env bash
# Reexecuta as suítes históricas (v0.7) sem modificá-las, em diretório temporário com os arquivos legados e o vendor.
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; T="$(mktemp -d)"
cp -r "$ROOT"/legacy/v0.7/. "$T"/; ln -s "$ROOT/vendor" "$T/vendor"
cd "$T"; ls
for f in tests*.cjs audit-tests.cjs tests/*.cjs; do [ -f "$f" ] && { echo "== $f"; timeout 300 node "$f" 2>&1 | tail -n 6; }; done
