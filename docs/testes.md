# Testes da 1.0: resultados reais (04/12/2026)

Ambiente: Linux headless, Playwright. Chromium = Google Chrome 157.0.8103.78, Firefox 159.0, WebKit 27.2 (build WPE do Playwright, não é o Safari). Servidor de teste local que aplica os cabeçalhos do `_headers`. Todos os números abaixo vêm de execuções desta rodada.

## Como rodar
```
node --test tests/content.test.mjs tests/achievements.test.mjs   # conteúdo, quizzes e conquistas
BROWSER=chromium node tests/e2e.cjs                   # 60 desafios pela interface (firefox, webkit também)
BROWSER=chromium node tests/layout-a11y.cjs           # 6 larguras x 19 rotas + acessibilidade
BROWSER=chromium node tests/perf.cjs                  # desempenho
BROWSER=chromium node tests/offline.cjs               # PWA offline
node --test tests/algos.property.test.mjs             # propriedades dos algoritmos
BROWSER=chromium node tests/security.cjs             # segurança com servidor isca
bash scripts/build-pages.sh && DJ_ROOT=dist node tests/e2e.cjs   # build de publicação
bash tests/legacy-run.sh                              # 228 verificações históricas (saída completa em docs/evidencias/historicas)
```
Variáveis: `PLAYWRIGHT_MODULE`, `CHROME_PATH`.

## Resultados
| Suíte | Resultado |
|---|---|
| Conteúdo e lógica (node:test) | 8 de 8: estrutura dos 60 desafios, soluções JS, terminal, Git, validador de SQL e equilíbrio das alternativas dos quizzes |
| Conquistas (node:test, tests/achievements.test.mjs) | 11 de 11: as 21 conquistas validadas individualmente, com condições de contorno e casos negativos (inclui as 4 que o E2E não alcança) |
| Propriedades dos algoritmos (node:test, `tests/algos.property.test.mjs`, semente fixa) | 5 de 5: 5 ordenações x 500 vetores (resultado ordenado e permutação), buscas linear e binária x 500, BST x 300, Dijkstra contra Bellman-Ford em 200 grafos, BFS e DFS |
| PWA offline (`tests/offline.cjs`) | Chromium, Firefox e WebKit 6/6: service worker ativo, telas visitadas e três telas nunca abertas (viz, lab, conquistas) abrem sem rede |
| Segurança (`tests/security.cjs`) | Chromium, Firefox e WebKit 23/23, zero requisições vazadas, com controle positivo |
| E2E sobre `dist/` (`DJ_ROOT=dist`) | Chromium, Firefox e WebKit 68/68: o que será publicado passa nos mesmos testes |
| E2E dos 60 desafios (soluções de referência pela UI, interpretadores reais) | Chromium 68/68, Firefox 68/68, WebKit 68/68 em 3 execuções seguidas cada, 1900 XP, persistência após recarga, preview isolado, zero erro de console |
| Layout e acessibilidade (320, 375, 768, 1024, 1366, 1920 px, 19 rotas) | 694/694 em Chromium, Firefox e WebKit |
| Históricas v0.7 (Chrome 157) | 228/228 = 93+23+20+42+50, saída completa em `docs/evidencias/historicas`, ver `docs/testes-historicos.md` |
| Deploy publicado (`scripts/verify-deploy.sh` contra a instância na Netlify) | 17/17: status 200, `application/wasm`, CSP dos workers, `nosniff`, COOP, cache |

O que a matriz de layout verifica: sem rolagem horizontal, todo controle com nome acessível, um `h1` por tela, `lang`, `main`, `nav` rotulado, alvos de toque com pelo menos 32 px, imagens com `alt`, link "pular" como primeiro Tab, armadilha do editor com saída por Esc e Tab, foco visível, tema claro e movimento reduzido, contraste (texto 7:1 ou mais; texto secundário 4,5:1 ou mais, nos dois temas).

## Desempenho (Chromium / Firefox / WebKit)
| Medida | Chromium | Firefox | WebKit |
|---|---|---|---|
| Home pronta (carga local) | 227 ms | 414 ms | 361 ms |
| Bytes da home | 193 KB | 193 KB | 194 KB |
| Pedidos ao vendor na home | 0 | 0 | 0 |
| Primeira execução de Python (carrega Pyodide) | 1,8 s | 1,6 s | 1,8 s |
| Segunda execução de Python | 70 ms | 63 ms | 34 ms |
| JavaScript | 73 ms | 107 ms | 57 ms |
| SQL (primeira) | 99 ms | 130 ms | 113 ms |
Transferência total do vendor numa sessão com Python e SQL: 12,6 MB. Medições em localhost sem latência de rede.

## Falhas encontradas e corrigidas nesta rodada
1. Identificador duplicado entre `common.js` e os workers travava todo desafio JS (achado pelo E2E).
2. Preview HTML: a CSP herdada por `srcdoc` bloqueava `<style>` do aluno; passou a usar `preview.html` com CSP própria.
3. Violações de CSP no console ao corrigir HTML com `style`: grader passou a ler os estilos sem inserir no documento.
4. Rolagem horizontal a 320 px no painel: tabela agora rola dentro do próprio contêiner.
5. Troca de tela destruía o interpretador Python carregado e, no WebKit, isso gerava travamentos intermitentes; agora só executores ocupados são cancelados.
6. Corrida no próprio teste E2E (lia o título da tela anterior) aparecia no WebKit; o teste agora espera o título certo.

## Limitações
- WebKit aqui é o build Playwright (WPE), não o Safari do macOS ou do iOS. Safari real não foi testado.
- Sem dispositivos físicos; viewports são emulados.
- Contraste medido em texto principal e secundário de uma tela, não em todos os componentes; não houve auditoria com leitor de tela real.
- Desempenho medido em localhost; em rede real, o primeiro carregamento do Python (cerca de 11 MB) depende da conexão.
- Isolamento de execução não foi provado só com estes testes (ver `docs/seguranca.md`).
- Os testes de visualizadores, terminal, Git e simulações cobrem navegação e ausência de erros; a correção dos algoritmos (ordenação, busca, BST, grafos) tem testes de propriedade em `tests/algos.property.test.mjs`; a renderização dos visualizadores segue coberta só por navegação e ausência de erros.
- Offline: o shell é pré-cacheado por inteiro; os runtimes de Python e SQL só ficam offline depois de carregados uma vez.
- O E2E com as soluções de referência alcança 17 das 21 conquistas; as 4 restantes (3 dias de estudo, 3 simulações, 3 visualizadores e missão clássica) são validadas individualmente em tests/achievements.test.mjs.
- CI no GitHub já executada no merge da 1.0 e cabeçalhos verificados na hospedagem real (Netlify, 17/17). Safari real e dispositivos físicos seguem sem teste.
