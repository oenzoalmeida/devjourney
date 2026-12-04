#!/usr/bin/env bash
# Reexecuta as suítes históricas (v0.7) sem modificá-las, em diretório temporário com os arquivos legados e o vendor.
# Uso: [PLAYWRIGHT_MODULE=...] [CHROME_PATH=...] bash tests/legacy-run.sh [DIRETORIO_DE_LOGS]
# Salva a saída COMPLETA de cada suíte em DIRETORIO_DE_LOGS (padrão docs/evidencias/historicas) e imprime o resumo.
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; T="$(mktemp -d)"; OUT="${1:-$ROOT/docs/evidencias/historicas}"
export CHROME_PATH="${CHROME_PATH:-/usr/bin/google-chrome}"
mkdir -p "$OUT"; cp -r "$ROOT"/legacy/v0.7/. "$T"/; ln -s "$ROOT/vendor" "$T/vendor"; cd "$T"
for f in tests.cjs tests-code.cjs tests-languages.cjs audit-tests.cjs tests-selfhost.cjs; do
  timeout 300 node "$f" > "$OUT/$f.log" 2>&1; echo "exit $?" >> "$OUT/$f.log"
  echo "== $f: $(tail -n1 "$OUT/$f.log")"
done
