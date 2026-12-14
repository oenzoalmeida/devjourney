# DevJourney 1.0

<picture>
  <source media="(prefers-color-scheme: light)" srcset="icons/logo-light.svg">
  <img src="icons/logo-dark.svg" alt="DevJourney, Aprenda programando" width="480">
</picture>

Plataforma educacional interativa de programação e Ciência da Computação. 12 trilhas, 60 desafios com correção automática, laboratórios e visualizadores. Estática, sem conta, sem servidor e sem enviar seu código a lugar nenhum.

Aplicação publicada: https://devjourney-app.netlify.app/

![Tela inicial do DevJourney](docs/screenshots/home-desktop.png)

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

## Capturas de tela
| Inicial no celular | Desafio de JavaScript | Laboratório de Python |
| --- | --- | --- |
| ![Inicial no celular](docs/screenshots/home-mobile.png) | ![Desafio de JavaScript](docs/screenshots/desafio-javascript.png) | ![Laboratório de Python](docs/screenshots/lab-python.png) |

## Documentação
- `docs/arquitetura.md` decisões (TS/React/Vite avaliados)
- `docs/seguranca.md` controles e limites
- `docs/testes.md` e `docs/testes-historicos.md` resultados reais
- `docs/auditoria-inicial.md` estado da v0.7 e decisões de reaproveitamento
- `docs/publicacao.md` publicação reproduzível (build, cabeçalhos, cache, verificação, rollback)
- `docs/hospedagem.md` hospedagem atual e requisitos técnicos

## Testes e CI
A CI (`.github/workflows/ci.yml`, somente leitura) roda em cada push e PR: conteúdo, propriedades, E2E dos 60 desafios, layout e acessibilidade, offline e as 228 verificações históricas. Firefox e WebKit sob demanda. Resultados em `docs/testes.md`.

## Licença
Código do projeto sob a licença MIT (`LICENSE`). Os interpretadores em `vendor/` mantêm as licenças próprias documentadas em `vendor/README.md`.
