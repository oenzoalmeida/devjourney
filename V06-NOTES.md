# Prévia 0.6

Laboratório com três desafios reais de JavaScript, código editável e testes no navegador. O progresso dos exercícios fica separado da jornada v0.5 e não altera os 650 XP.

## Limitações

A execução usa Web Worker descartável com timeout de 2 segundos, não um sandbox de segurança robusto para código hostil. Não execute código não confiável. Não há suporte a Python nem SQL nesta prévia. É necessário testar no Chrome, Firefox e Safari antes de aprovar merge, especialmente a execução local por `file://`. Reexecutar `tests.cjs` e `audit-tests.cjs`; não há CI ativado. Não há hospedagem pública nem dependências adicionais.

## Validação e próximos passos (12/11/2026)

Foi incluído `tests-code.cjs` para exercitar três exercícios, respostas erradas, conclusão, salvamento, restauração, timeout, recuperação após timeout, responsividade e política de rede. A CSP da página foi reforçada com `connect-src 'none'` e limitações de `script-src`, sem alterar o jogo principal.

**A suíte nova ainda não foi executada contra os arquivos do GitHub.** Antes de aprovar o merge, executar em um ambiente de desenvolvimento com Chrome e Playwright Core, usando `PLAYWRIGHT_MODULE=/caminho/playwright-core CHROME_PATH=/caminho/chrome node tests-code.cjs`, além de `node tests.cjs` e `node audit-tests.cjs` com as mesmas variáveis. Verificar também `file://` no navegador, Firefox e Safari.

O progresso é local e editável; a execução de funções fornecidas pelo jogador em Worker não deve ser tratada como isolamento de segurança para código não confiável. Não há execução remota, XP adicional nem publicação externa.
