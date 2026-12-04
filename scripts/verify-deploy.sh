#!/usr/bin/env bash
# Confere um site publicado (ou o servidor local de tests/serve.mjs): status, tipos, CSP dos workers, cache e cabeçalhos.
# Uso: bash scripts/verify-deploy.sh https://SEU-PROJETO.pages.dev
set -u
URL="${1:?informe a URL base, sem barra final}"; fail=0
hdr() { curl -sS -D - -o /dev/null "$URL$1" | tr -d '\r'; }
chk() { if echo "$3" | grep -qiE "$2"; then echo "ok   $1"; else echo "FALHA $1"; fail=1; fi; }
for p in /index.html /preview.html /sw.js /manifest.webmanifest /vendor/pyodide.asm.wasm /vendor/sql-wasm.wasm /js/main.js; do
  chk "$p responde 200" '^HTTP/[0-9.]+ 200' "$(hdr $p)"; done
chk "wasm com application/wasm" '^content-type: application/wasm' "$(hdr /vendor/sql-wasm.wasm)"
chk "wasm do Python com application/wasm" '^content-type: application/wasm' "$(hdr /vendor/pyodide.asm.wasm)"
for w in js py sql; do chk "CSP do worker $w" "^content-security-policy: default-src 'none'" "$(hdr /js/workers/$w-worker.js)"; done
chk "js-worker sem rede (connect-src 'none')" "connect-src 'none'" "$(hdr /js/workers/js-worker.js)"
chk "nosniff na home" '^x-content-type-options: nosniff' "$(hdr /index.html)"
chk "COOP na home" '^cross-origin-opener-policy: same-origin' "$(hdr /index.html)"
chk "sw.js revalida (no-cache)" '^cache-control: .*no-cache' "$(hdr /sw.js)"
chk "vendor com cache" '^cache-control: .*max-age=' "$(hdr /vendor/sql-wasm.wasm)"
[ $fail -eq 0 ] && echo "TUDO OK" || { echo "HÁ FALHAS"; exit 1; }
