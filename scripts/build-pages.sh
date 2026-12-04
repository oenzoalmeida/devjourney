#!/usr/bin/env bash
# Monta dist/ para publicar em hospedagem estática (Cloudflare Pages). Sem rede, sem dependências além de python3 e bash.
# 1) verifica o pacote de runtimes por SHA-256 e expande em vendor/ (prepare_vendor.py);
# 2) copia só o que o site precisa (sem tests, docs, legacy, evidências nem o zip de runtimes);
# 3) confere que nada sensível ou grande demais entrou.
set -euo pipefail
cd "$(dirname "$0")/.."
python3 prepare_vendor.py
rm -rf dist && mkdir -p dist/vendor
cp index.html preview.html manifest.webmanifest sw.js _headers dist/
cp -r css js icons dist/
for f in vendor/pyodide.js vendor/pyodide.asm.js vendor/pyodide.asm.wasm vendor/python_stdlib.zip vendor/pyodide-lock.json \
         vendor/sql-wasm.js vendor/sql-wasm.wasm vendor/manifest.json vendor/*LICENSE* vendor/*COPYRIGHT vendor/SQLJS-AUTHORS vendor/README.md; do
  [ -f "$f" ] && cp "$f" dist/vendor/
done
for need in dist/index.html dist/sw.js dist/_headers dist/vendor/pyodide.asm.wasm dist/vendor/sql-wasm.wasm dist/js/main.js; do [ -s "$need" ] || { echo "FALTA $need"; exit 1; }; done
if find dist -type f -size +24M | grep -q .; then echo "Arquivo acima de 24 MiB (limite da Cloudflare Pages: 25 MiB)"; exit 1; fi
if grep -rIlE 'github_pat_|ghp_|gho_|AKIA[0-9A-Z]{16}|BEGIN (RSA |OPENSSH )?PRIVATE KEY' dist >/dev/null 2>&1; then echo "Possível segredo em dist/"; exit 1; fi
echo "dist/ pronto: $(find dist -type f | wc -l) arquivos, $(du -sk dist | cut -f1) KiB"
