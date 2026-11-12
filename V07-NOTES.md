# Atualização self-host em 12/11/2026

A dependência operacional do CDN foi retirada. Use `COMECE-AQUI.md`, `SELFHOST-REPORT.md` e `vendor/README.md` como estado atual. O histórico abaixo descreve a proposta inicial via CDN, superada nesta branch; não é instrução de publicação.

---

# DevJourney 0.7 — prévia Python e SQL

## Implementado
- Página independente `laboratorio-python-sql.html` vinculada pelo mapa inicial.
- Quatro exercícios (2 Python, 2 SQL) com editor, numeração de linhas, tecla Tab, Ctrl/Cmd+Enter, enunciados, dicas, feedback e rascunhos persistidos por exercício.
- `lab-runtime.js` executa **Python real** usando Pyodide v0.29.3 e consultas em **SQLite real** usando sql.js v1.14.2. Ambos em Web Worker descartável, carregados sob demanda.
- O progresso usa a chave independente `devjourney.languages.v1`; não altera `devjourney.v3`, o laboratório JavaScript nem os 650 XP originais.
- Nenhuma conta, backend, API paga, deploy ou dependência instalada no projeto.

## Dependências externas e segurança
- Pyodide: https://cdn.jsdelivr.net/pyodide/v0.29.3/full/pyodide.js
- sql.js: https://cdn.jsdelivr.net/npm/sql.js@1.14.2/dist/sql-wasm.js
- SQLite WASM: https://cdn.jsdelivr.net/npm/sql.js@1.14.2/dist/sql-wasm.wasm
- A primeira execução exige internet; o carregamento pode ser demorado e o uso offline não é garantido. Os assets não são distribuídos dentro do repositório e seus bytes não foram auditados nesta entrega.
- Scripts de terceiros são importados em Web Workers. O Worker e o timeout **não garantem isolamento de segurança** contra código hostil, vazamento de dados do próprio contexto do Worker, esgotamento de recursos ou chamadas de rede. Nunca usar para executar código de terceiros sem defesa em profundidade.
- SQL aceita inicialmente apenas uma instrução iniciada por SELECT; o banco SQLite é temporário e se perde após cada rodada. Isso não é um mecanismo de isolamento robusto de SQL.

## Como testar
Requer Node, Chrome instalado, Playwright Core (somente no ambiente de teste) e rede para baixar Pyodide/sql.js.

```sh
PLAYWRIGHT_MODULE=/caminho/playwright-core CHROME_PATH=/caminho/google-chrome node tests-languages.cjs
PLAYWRIGHT_MODULE=/caminho/playwright-core CHROME_PATH=/caminho/google-chrome node tests.cjs
PLAYWRIGHT_MODULE=/caminho/playwright-core CHROME_PATH=/caminho/google-chrome node audit-tests.cjs
PLAYWRIGHT_MODULE=/caminho/playwright-core CHROME_PATH=/caminho/google-chrome node tests-code.cjs
```

## Critérios de aprovação
1. Todas as quatro soluções devem passar na execução real.
2. Falhas de sintaxe, timeout, Worker indisponível, CDN offline e erro de consulta devem mostrar mensagens sem travar a página.
3. Progresso antigo (v1/v2/v3) e 650 XP intactos; testes originais passando.
4. Navegação responsiva 320/390/768/1440 px; teclado, leitor de tela e redução de movimento.
5. Verificação de origem/segurança de dependências antes de publicar. Firefox e Safari/iOS se disponíveis.

**Situação:** implementação enviada para revisão; os testes `tests-languages.cjs` e regressões **ainda não foram executados nesta sessão**. Sem merge, deploy ou alteração de visibilidade. A aprovação exige resultados verificáveis.

## Verificação estática desta entrega

Validação de sintaxe JavaScript executada para os scripts embutidos em `index.html`, `laboratorio-python-sql.html`, `lab-runtime.js` e `tests-languages.cjs`: **quatro verificações sem erro sintático**. Uma falha inicial na montagem dos casos da segunda missão Python foi corrigida antes desta validação. Isso não substitui executar Pyodide/sql.js em Chrome com rede; o teste end-to-end permanece pendente.
