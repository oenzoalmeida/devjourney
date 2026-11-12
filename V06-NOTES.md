# Prévia 0.6

Laboratório com três desafios reais de JavaScript, código editável e testes no navegador. O progresso dos exercícios fica separado da jornada v0.5 e não altera os 650 XP.

## Limitações

A execução usa Web Worker descartável com timeout de 2 segundos, não um sandbox de segurança robusto para código hostil. Não execute código não confiável. Não há suporte a Python nem SQL nesta prévia. É necessário testar no Chrome, Firefox e Safari antes de aprovar merge, especialmente a execução local por `file://`. Reexecutar `tests.cjs` e `audit-tests.cjs`; não há CI ativado. Não há hospedagem pública nem dependências adicionais.
