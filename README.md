# DevJourney

Jogo educativo de tecnologia em navegador, com missões, XP e laboratórios interativos.

## Estado desta branch

Documentação da linha experimental v0.7 Python/SQL, baseada em `feature/v0.7-python-sql`. Não representa publicação nem merge na main.

## Executar

Use `python3 preview.py` (Linux/macOS) ou `py preview.py` (Windows). O servidor local prepara os interpretadores e valida os arquivos. Não use file://. Consulte COMECE-AQUI.md e SELFHOST-REPORT.md.

## Funcionalidades

- Cinco missões tradicionais e terminal simulado.
- Laboratórios JavaScript, Python (Pyodide 0.29.3) e SQLite (sql.js 1.14.2), com WebAssembly e Worker descartável.
- Interpretadores locais, sem CDN externo na prévia documentada.
- Progresso local no navegador, sem backend ou sincronização.

## Segurança e limitações

O terminal não executa comandos do sistema. O Worker não é uma sandbox completa: não execute código hostil nem insira segredos. A prévia usa CSP; outra hospedagem exige configuração própria. Não há garantia de limite rígido de memória. Compatibilidade Safari/Firefox e desempenho móvel permanecem pendentes.

## Validação

SELFHOST-REPORT.md registra 228 verificações históricas em Chromium, em novembro de 2026. Esta atualização documental não reexecutou os testes nem publicou o jogo.
