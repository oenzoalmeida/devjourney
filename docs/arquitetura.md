# Arquitetura da 1.0

Aplicação estática: HTML, CSS e módulos ES nativos, sem etapa de build, sem backend, sem autenticação externa e sem banco remoto. O progresso fica em `localStorage` (chave `devjourney.v4`).

## Decisão: TypeScript, React e Vite
Avaliados e não adotados nesta versão.
- Ganho real de React: componentes e estado reativo. A interface tem poucas telas e o estado cabe em um store de 300 linhas com `subscribe`.
- Custo: build obrigatório (Node, dependências, `node_modules`), mais superfície de supply chain, CSP mais difícil por causa de estilos injetados, e o fluxo "abrir o arquivo e rodar" some.
- TypeScript: útil, mas a verificação de tipos exigiria o mesmo build. Em troca há `node:test` sobre o conteúdo e a lógica pura, e sanitização em tempo de execução nas fronteiras (import, storage).
- Reavaliar se a interface passar de cerca de 15 telas ou ganhar edição colaborativa.

## Módulos
- `js/store.js` progresso v4, XP e níveis (nível n começa em 50 (n-1)² XP), 21 conquistas, migração, export e import validados.
- `js/content/` 12 trilhas e 60 desafios (quiz 15, JavaScript 24, HTML/CSS 4, Python 5, SQL 5, Git 5, terminal 2).
- `js/runners.js` + `js/workers/` execução real: JavaScript em Worker descartável (3 s), Python com Pyodide (8 s), SQL com sql.js (5 s), carga limite de 60 s, cancelamento por `terminate()`. Interpretadores carregados sob demanda, só no primeiro uso.
- `js/html-grader.js` correção de HTML/CSS por DOMParser sem inserir o código na página.
- `preview.html` + `js/preview-frame.js` pré-visualização isolada.
- `js/labs/` terminal e Git simulados. `js/sims/` redes, escalonamento, memória. `js/viz/algos.js` geradores de quadros (ordenação, busca, pilha, fila, lista, árvore, BFS, DFS, Dijkstra) testáveis em Node.
- `sw.js` + `manifest.webmanifest` PWA opcional e offline (shell em pré-cache, runtimes em cache sob demanda).

## Execução real versus simulação
Cada laboratório mostra o distintivo EXECUÇÃO REAL ou SIMULAÇÃO. Real: JavaScript, Python, SQL (código do aluno roda de verdade). Simulação: terminal, Git, redes, processos, memória e visualizadores (modelos didáticos; nenhum comando do sistema, pacote ou rede é usado).

## Progressão
Primeiro desafio de cada trilha liberado; cada conclusão libera o próximo. XP base 20, 30 ou 50 por nível; cada dica usada reduz o ganho. Tentativas (até 300), dicas, rascunhos e dias de atividade são salvos. Autosave a cada alteração.
Migração: `devjourney.v3`, `.v2`, `.mvp.v1` (missões 0 a 4 e laboratório, 650 XP no total), `devjourney.code.v1` (estoque, frete, ativos) e `devjourney.languages.v1` (py1, py2, sql1, sql2) viram conclusões dos desafios equivalentes. As chaves antigas nunca são apagadas.
