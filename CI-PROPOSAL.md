# CI proposta, não ativada

12/11/2026. Nenhum arquivo em `.github/workflows/` foi criado.

Foi conferida a conta Pro e o orçamento de Actions de US$0, com excedente bloqueado, em https://github.com/settings/billing e https://github.com/settings/billing/budgets. Não foi possível confirmar o saldo de franquia aplicável a mais uma rotina privada, nem estimar consumo real antes de uma execução. A documentação atual expressa a franquia Pro como US$18 de computação elegível por mês e 1 GB de armazenamento, não como uma promessa fixa de minutos. Outros usos compartilham a franquia. O bloqueio pode impedir execuções quando o saldo acabar. Não foram alterados orçamento, plano ou cartão.

Fontes:
- https://docs.github.com/en/billing/reference/product-usage-included
- https://docs.github.com/en/actions/concepts/billing-and-usage
- https://docs.github.com/billing/concepts/budgets-and-alerts

## Alternativa para aprovação futura

Uma rotina Linux, acionada em `pull_request` para main e `push` na branch de trabalho, com filtro de caminhos `index.html`, `tests.cjs` e `audit-tests.cjs`; um job, `timeout-minutes: 5`, cancelamento de execuções anteriores e `permissions: contents: read`. Sem `pull_request_target`, secrets, deploy, serviços externos, cache ou upload de artefatos. Checkout com `persist-credentials: false`; Actions fixadas em SHA verificado na implementação. Instalação de Playwright Core como ferramenta de desenvolvimento com versão e lockfile, scripts de instalação desativados, usando Chrome pré-instalado no runner e sem baixar engines. Executar `node tests.cjs` e `node audit-tests.cjs` com caminhos do ambiente configurados. Não copiar os caminhos locais desta auditoria para o runner.

Estimativa de planejamento: até 5 minutos Linux por execução pelo timeout, não um consumo medido. O custo por minuto e disponibilidade do runner devem ser confirmados na ativação. A rotina pode apenas falhar se faltar franquia; não aumentar orçamento para fazê-la passar. Primeiro provar que a conta bloqueia cobrança excedente para esse produto e confirmar saldo. Depois criar o workflow na branch e validar uma execução real antes de alegar CI funcionando.

Enquanto isso, as duas suítes locais são repetíveis. A ausência de CI ativada é uma limitação de proteção contínua, não uma falha funcional do jogo nem permissão para gasto.
