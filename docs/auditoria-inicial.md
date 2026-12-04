# Auditoria inicial (antes da 1.0)

Escopo: branch `main` (v0.7), PR #3 e a implementação experimental v0.7. Repositório privado `oenzoalmeida/devjourney`, lido pela integração GitHub e pelo pacote de pré-visualização v0.7 (Drive) em 04/12/2026.

## Estado do repositório
- `main` está na v0.7: `index.html` (mapa de missões), `laboratorio-codigo.html` (JavaScript), `laboratorio-python-sql.html` (Python e SQL), `lab-runtime.js` (worker), `tests*.cjs`, `audit-tests.cjs`, `prepare_vendor.py`, `vendor/README.md`.
- PRs: #6 documentação do README (aberto, rascunho), #5 workflow de CI (aberto, `oenzoalmeida-patch-2`), #4 correção do Worker no WebKit (aberto, `oenzoalmeida-patch-1`), #3 v0.7 Python e SQL (fechado), #2 e #1 (fechados).
- Os runtimes (Pyodide 0.29.3, sql.js 1.14.2) não ficam no Git: `vendor/*` é ignorado e é montado por `prepare_vendor.py` a partir do pacote com SHA conferido. Isso mantém o repositório pequeno e sem binários.

## O que a v0.7 faz bem (preservado)
Identidade visual, 5 missões, laboratório JavaScript, Python (Pyodide) e SQL (SQLite) executados de verdade, runtimes locais sem CDN, progresso salvo localmente, 228 verificações automatizadas.

## Achados
1. A1, média. O worker SQL/Python não tratava `error` e `unhandledrejection`; com o `.wasm` ausente, o erro subia à página como `pageerror` de forma intermitente (3 de 6 execuções). Corrigido, ver `docs/testes-historicos.md`.
2. A2, baixa. Conteúdo pequeno (5 missões e 7 desafios de laboratório) e sem trilhas, XP por nível, conquistas nem export/import.
3. A3, baixa. Três chaves de progresso diferentes (`devjourney.v3`, `.code.v1`, `.languages.v1`) sem versão comum. A 1.0 migra as três sem apagá-las.
4. A4, informativo. PRs #4, #5 e #6 continuam abertos e não foram tocados. A 1.0 não depende deles; o CSS e o worker novos já cobrem o caso do WebKit.
5. A5, informativo. Web Worker não é sandbox absoluta; a v0.7 já dizia isso e a 1.0 mantém o aviso.

## Decisão de reaproveitamento
Mantidos: nomes e textos das missões, ids de progresso legados, política de runtimes locais, estrutura de testes por Playwright, tom do texto. Reescritos: telas e roteamento (SPA estática), armazenamento (v4 com validação), workers (limites e cancelamento), grader de HTML.
