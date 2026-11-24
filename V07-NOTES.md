# DevJourney 0.7: estado atual (24/11/2026)

Este arquivo substitui as notas iniciais de 0.7, que descreviam a proposta via CDN e testes ainda nao executados. Esse historico esta superado.

## O que a 0.7 entrega
- `laboratorio-python-sql.html`: quatro exercicios (2 Python, 2 SQL) com editor, Tab/Shift+Tab/Esc+Tab sem armadilha de teclado, Ctrl/Cmd+Enter, dicas, feedback e rascunhos por exercicio.
- `lab-runtime.js`: Python real (Pyodide 0.29.3) e SQLite real (sql.js 1.14.2) em Web Worker descartavel, carregados sob demanda.
- Progresso na chave independente `devjourney.languages.v1`. A chave `devjourney.v3`, o laboratorio JavaScript, os cinco desafios tradicionais e os 650 XP originais nao mudam.
- SQL aceita uma unica instrucao iniciada por SELECT; `;` dentro de literal de texto e aceito.

## Execucao sem CDN
Os runtimes ficam num pacote fixado por SHA-256 em `vendor/`. `prepare_vendor.py` verifica e expande o pacote sem rede. Veja `COMECE-AQUI.md`, `SELFHOST-REPORT.md` e `vendor/README.md`. `ci_fetch_runtimes.py` (so para CI) baixa os tarballs oficiais e confere o hash de cada arquivo de execucao.

## Seguranca
O Worker e o timeout NAO sao um sandbox de seguranca completo. O Worker tem APIs de JavaScript/Worker e nao ha limite rigido de memoria. Nunca use para codigo de terceiros sem defesa em profundidade. O banco SQLite e temporario e se perde a cada rodada.

## Como testar
Requer Node, Chrome e `playwright-core` (so no ambiente de teste). Sem rede externa nas suites.

```sh
PLAYWRIGHT_MODULE=/caminho/playwright-core CHROME_PATH=/caminho/google-chrome node tests-languages.cjs
PLAYWRIGHT_MODULE=/caminho/playwright-core CHROME_PATH=/caminho/google-chrome node tests.cjs
PLAYWRIGHT_MODULE=/caminho/playwright-core CHROME_PATH=/caminho/google-chrome node tests-code.cjs
PLAYWRIGHT_MODULE=/caminho/playwright-core CHROME_PATH=/caminho/google-chrome node audit-tests.cjs
PLAYWRIGHT_MODULE=/caminho/playwright-core CHROME_PATH=/caminho/google-chrome node tests-selfhost.cjs   # exige o pacote em vendor/
```

## CI (GitHub Actions)
Arquivo `.github/workflows/ci.yml`: job `testes` (Chrome: tests-languages, tests, tests-code, audit-tests) e job `webkit` (WebKit automatizado do Playwright: tests-languages, tests-code, tests). Gatilhos reais: `pull_request` para `main` (abrir, atualizar ou reabrir o PR) e `push` em `feature/**`. Um PR ja aberto so passa a ter CI depois que o workflow existir na `main` e o PR receber novo push ou for reaberto; mesclar nao roda CI retroativamente.
Limites: WebKit do Playwright NAO e Safari real nem iOS. `audit-tests.cjs` usa CDP e so roda em Chromium. `tests-selfhost.cjs` e Firefox ficam locais (o selfhost precisa do pacote de 13 MB fora do git). Sem deploy e sem secrets no CI.

## Verificacao registrada em 24/11/2026 (local)
- Chrome 157: tests-languages 20/20, tests 93/93, tests-code 23/23, audit-tests ok, tests-selfhost ok.
- WebKit 27.2 automatizado: tests-languages 20/20, tests 93/93, tests-code 23/23 (apos a correcao do Worker no laboratorio JavaScript).
- Firefox 159: tests-languages 20/20, tests 93/93; tests-code falha so a checagem "sem erros de console" (favicon bloqueado pela CSP do harness).
- Nao testado: Safari real, iOS e aparelho fisico.
