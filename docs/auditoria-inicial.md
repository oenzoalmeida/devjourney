# Auditoria inicial (antes da 1.0)

Registro do estado da v0.7 e das decisões de reaproveitamento que orientaram a reescrita da 1.0 (04/12/2026).

## Estado da v0.7
- `index.html` (mapa de missões), `laboratorio-codigo.html` (JavaScript), `laboratorio-python-sql.html` (Python e SQL), `lab-runtime.js` (worker), `tests*.cjs`, `audit-tests.cjs`, `prepare_vendor.py`, `vendor/README.md`.
- Os runtimes (Pyodide 0.29.3, sql.js 1.14.2) não ficam soltos no Git: `vendor/*` é montado por `prepare_vendor.py` a partir do pacote com SHA conferido. Isso mantém o repositório pequeno e sem binários duplicados.

## O que a v0.7 faz bem (preservado)
Identidade visual, 5 missões, laboratório JavaScript, Python (Pyodide) e SQL (SQLite) executados de verdade, runtimes locais sem CDN, progresso salvo localmente, 228 verificações automatizadas.

## Achados
1. A1, média. O worker SQL/Python não tratava `error` e `unhandledrejection`; com o `.wasm` ausente, o erro subia à página como `pageerror` de forma intermitente (3 de 6 execuções). Corrigido, ver `docs/testes-historicos.md`.
2. A2, baixa. Conteúdo pequeno (5 missões e 7 desafios de laboratório) e sem trilhas, XP por nível, conquistas nem export/import.
3. A3, baixa. Três chaves de progresso diferentes (`devjourney.v3`, `.code.v1`, `.languages.v1`) sem versão comum. A 1.0 migra as três sem apagá-las.
4. A4, informativo. A correção experimental do Worker no WebKit ficou superada: os workers novos da 1.0 já cobrem o caso.
5. A5, informativo. Web Worker não é sandbox absoluta; a v0.7 já dizia isso e a 1.0 mantém o aviso.

## Decisão de reaproveitamento
Mantidos: nomes e textos das missões, ids de progresso legados, política de runtimes locais, estrutura de testes por Playwright, tom do texto. Reescritos: telas e roteamento (SPA estática), armazenamento (v4 com validação), workers (limites e cancelamento), grader de HTML.
