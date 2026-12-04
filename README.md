# DevJourney 1.0

Plataforma educacional interativa de programação e Ciência da Computação. 12 trilhas, 60 desafios com correção automática, laboratórios e visualizadores. Estática, gratuita, sem conta, sem servidor e sem enviar seu código a lugar nenhum.

## Trilhas
Fundamentos, HTML e CSS, JavaScript, Python, SQL, Algoritmos, Estruturas de dados, Git, Redes, Sistemas operacionais, Segurança, Engenharia de software.

## Execução real e simulação
- Real: JavaScript (Web Worker), Python (Pyodide), SQL (SQLite via sql.js).
- Simulação: terminal, Git, redes, processos, memória e visualizadores de algoritmos.
- Cada tela marca qual é qual.

## Rodar localmente
```
python3 prepare_vendor.py   # monta vendor/ (Pyodide e sql.js) a partir do pacote com SHA conferido
node tests/serve.mjs . 8765 # abre http://127.0.0.1:8765/index.html
```
Os runtimes vêm do pacote `vendor/4-devjourney-runtimes.zip` (versionado, SHA-256 conferido pelo prepare_vendor.py) e são expandidos localmente. Sem eles, HTML, quizzes, terminal, Git e visualizadores funcionam; Python e SQL mostram erro amigável.

## Progresso
XP, níveis, 21 conquistas, dicas graduais, histórico de tentativas, autosave, exportar e importar JSON. O progresso das versões anteriores (v0.5 a v0.7) é migrado sem apagar os dados antigos.

## Documentação
- `docs/auditoria-inicial.md` estado da v0.7, PR #3 e main
- `docs/arquitetura.md` decisões (TS/React/Vite avaliados)
- `docs/seguranca.md` controles e limites
- `docs/testes.md` e `docs/testes-historicos.md` resultados reais
- `docs/hospedagem.md` Cloudflare Pages, Vercel, Firebase
- `docs/cloudflare-pages.md` publicação reproduzível (build, cabeçalhos, cache, rollback)

## Testes e CI
A CI (`.github/workflows/ci.yml`, somente leitura) roda em cada push e PR: conteúdo, propriedades, E2E dos 60 desafios, layout e acessibilidade, offline e as 228 verificações históricas. Firefox e WebKit sob demanda. Resultados em `docs/testes.md`.

A versão anterior está em `legacy/v0.7/` e na branch de preservação `preserve/devjourney-v0.7-dc5b5cd`.
