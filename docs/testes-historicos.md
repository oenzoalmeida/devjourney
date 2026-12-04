# Verificações históricas (v0.7) reexecutadas em 04/12/2026

Executadas nesta rodada, em Chrome 157.0.8103.78 (Playwright), com os arquivos de `legacy/v0.7/` e o vendor local. Nenhum resultado anterior foi reaproveitado. A saída completa de cada suíte está em `docs/evidencias/historicas/*.txt`.

| Suíte | Verificações | Resultado |
|---|---|---|
| tests.cjs | 93 | 93 passaram |
| tests-code.cjs | 23 | 23 passaram |
| tests-languages.cjs | 20 | 20 passaram |
| audit-tests.cjs | 42 | 42 passaram |
| tests-selfhost.cjs | 50 | 50 passaram |
| Total | 228 | 228 passaram |

## Falha histórica "sem pageerrors" (Chrome 157): causa raiz e correção
- Sintoma: no teste "arquivo ausente", o aborto deliberado de `vendor/sql-wasm.wasm` fazia o check "sem pageerrors" falhar de forma intermitente. Na versão original, 3 de 6 execuções falharam.
- Causa raiz: quando o `.wasm` não carrega, o loader do sql.js lança `Aborted(NetworkError...)` fora do `try/catch` do worker. O worker já avisava a página (mensagem `failure`), mas o erro não tratado também subia ao `window` como `pageerror`, quando o worker ainda não havia sido encerrado. Era uma corrida entre o encerramento do worker e o evento de erro. Impacto funcional: a mensagem amigável aparecia, porém um erro não tratado vazava para a página.
- Correção: `lab-runtime.js` passa a tratar `error` e `unhandledrejection` no worker com `preventDefault`, e a página chama `preventDefault` no `onerror` do worker. A 1.0 usa o mesmo tratamento em todos os workers (js/runners.js).
- Verificação: versão corrigida, 4 de 4 execuções do selfhost sem falha e as 5 suítes completas (228) verdes; versão original, 3 de 6 falharam.
- Limitação: a suíte é de uma só execução por navegador (Chrome 157); a falha era de temporização e, por isso, uma amostra pequena (6 + 4 execuções) é indício forte, não prova.

## Por que a execução anterior parecia incompleta
O script antigo (`tests/legacy-run.sh`) mostrava só `tail -n 6` de cada suíte e `tests-code.cjs` falhava quando o Chrome não estava em `/usr/bin/chromium`. O script agora grava a saída completa por suíte e usa um `CHROME_PATH` padrão. Total: 93 + 23 + 20 + 42 + 50 = 228, todas com código de saída 0.
