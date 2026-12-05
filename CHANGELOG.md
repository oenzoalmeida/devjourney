# Changelog

## 1.0.0 (2026-12-04)
Primeira versão oficial. Reescrita da v0.7 como aplicativo estático, sem servidor, com execução real no navegador.

### Plataforma
- 12 trilhas e 60 desafios com correção automática, dicas progressivas, XP, níveis e 21 conquistas
- Execução real: JavaScript (Web Worker), Python (Pyodide) e SQL (SQLite via sql.js)
- Simulações didáticas sempre marcadas: terminal, Git, redes, processos, memória e visualizadores de algoritmos
- Progresso local com autosave, exportar e importar JSON; migração das versões 0.5 a 0.7 sem apagar dados antigos
- PWA com service worker: pré-cache do shell e funcionamento offline
- Acessibilidade: navegação por teclado, foco visível, contraste revisado, tema claro e escuro, texto ajustável, menu mobile recolhível

### Segurança
- CSP na página e nos workers, preview de HTML em iframe com sandbox e CSP própria
- Importação de progresso validada (limite de 1 MB, whitelist de campos, proteção contra poluição de protótipo)
- Sem contas, sem telemetria e sem envio de código ou dados para servidores

### Qualidade
- CI no GitHub Actions, somente leitura, ações fixadas por SHA
- Suítes: 24 testes unitários (conteúdo, quizzes, conquistas, propriedades), E2E 68, layout e acessibilidade 694, offline 6, segurança 23 (Chromium, Firefox e WebKit) e 228 verificações históricas da v0.7

## 1.0.1 (2026-12-04)
Revisão de apresentação, sem mudança de funcionalidades.
- Licença MIT adicionada (LICENSE); avisos dos interpretadores em vendor/ mantidos
- Documentação de publicação atualizada para a hospedagem real (docs/publicacao.md, docs/hospedagem.md)
- Capturas reais da aplicação no README
- Meta description revisada e documentos internos das versões 0.5 a 0.7 removidos da raiz (conteúdo preservado no histórico Git)
