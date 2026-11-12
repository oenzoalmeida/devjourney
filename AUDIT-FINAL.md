# DevJourney: auditoria final independente

12 de novembro de 2026. PR #1: https://github.com/oenzoalmeida/devjourney/pull/1

## Conclusão

**APTO PARA MERGE**, para o protótipo local e privado, dentro da cobertura descrita. Não foi feito merge. Não é autorização para publicar nem certificação WCAG/segurança. A main deve continuar na v0.5 até a aprovação do autor.

A revisão recuperou os arquivos atuais do GitHub, leu o corpo integral do PR, AUDIT.md, tests.cjs, JavaScript e CSS, e comparou o conteúdo original. As 93 verificações anteriores foram reproduzidas antes de alterações, em Chrome 156.0.8078.47. Não foi tomado o relatório anterior como prova de execução.

## Evidência e correções desta rodada

| Gravidade | Problema demonstrado | Impacto e correção | Regressão |
| --- | --- | --- | --- |
| Média, acessibilidade | Ao duplicar todos os tamanhos computados de texto a 320 CSS px, a página media 416 px de largura. Marca, título, botões e painéis excediam a área | Quebra de palavras como último recurso, mínimos de grid/flex compatíveis com encolhimento, rodapé das missões pode quebrar linha, símbolo escala com texto. Sem ocultar conteúdo, mudar histórias ou escolher outra estética | `audit-tests.cjs` falha na fonte anterior e passa na final em 320/390/768/1440 |
| Baixa, cobertura | `tests.cjs` só capturava pageerror/requisições da primeira página de cada fixture; reload e console.error não tinham o mesmo monitoramento | Captura por contexto, incluindo novas páginas, console.error e pageerror da abertura offline | As mesmas 93 verificações passam; cobertura de erros ampliada sem mudar contagem artificialmente |

Nenhuma vulnerabilidade crítica ou alta demonstrada. Nenhum mecanismo complexo de segurança acrescentado. Não foram apagados saves reais, alterados formatos ou removidas funcionalidades.

## Resultados executados

- **93/93** verificações originais, antes e depois: cinco missões, 15 etapas, jornada até 650 XP, quatro conquistas, revisão sem duplicação, laboratório e comandos, erros, teclado/foco/Escape, saves v1/v2/v3 e fallback, gravação negada, reload e abertura offline por arquivo.
- **42/42** verificações adicionais: hash dos dados de missão versus v0.5, ausência dos sinks perigosos verificados e recursos externos, IDs duplicados, JSON null/primitivo/objeto inválido e texto malicioso, precedência v3, quota esgotada/leitura negada, cancelar/confirmar reset apenas em fixture, dez entradas adversariais no terminal, limites 100 comandos/70 linhas, reabertura e texto 200% nas quatro larguras.
- Axe Core **4.14.0**: zero violações automáticas em mapa, missão, resposta incorreta e laboratório, 390x844, regras WCAG A/AA 2.0/2.1/2.2. Persistem verificações incompletas de contraste/ARIA, não tratadas como aprovação humana.
- HTML dos dados `DATA`, arquivos fictícios `FILES` e diretórios `DIRS` semanticamente idênticos aos da main/v0.5. O SHA256 serializado de DATA consta no teste adicional. Não foi inferida integridade pela semelhança visual.
- Nenhum pageerror, console.error ou pedido externo nos contextos das duas suítes.
- Memória: observação CDP após coleta de lixo, 20 reaberturas do laboratório, 1.608.956 para 1.641.612 bytes de heap usado no ensaio registrado. Não é prova de ausência de vazamento; histórico e saída têm limites verificados.

### Performance real de laboratório

Lighthouse **13.0.1**, Node 22.23.4, Chrome 156.0.8078.47. Servidor HTTP em loopback, sem hospedagem pública, sem autenticação, navegações frias separadas. Perfil mobile 412x823, DPR 1,75, rede simulada RTT 150 ms/1.638,4 Kbps e CPU 4x. Três execuções antes e três após correção. SEO excluído por ser protótipo não publicado.

| Métrica final | Mediana | Intervalo, 3 execuções |
| --- | --- | --- |
| FCP | 924 ms | 902-997 ms |
| LCP | 1.051 ms | 924-1.054 ms |
| TBT | 0 ms | 0 ms |
| CLS | 0 | 0 |
| Performance / Accessibility / Best Practices | 100 / 100 / 100 | Iguais nas três execuções |

Antes: LCP mediano 1.052 ms, intervalo 1.051-1.052; FCP mediano 923 ms, 903-976; TBT/CLS zero e mesmas notas. Não há ganho de performance significativo demonstrado; a correção é de acessibilidade. INP de campo não medido; TBT não é INP. Sem CrUX/RUM para protótipo privado. A ausência de campo é indisponibilidade, não aprovação. O Lighthouse sugere minificação, compressão do documento e código/CSS não usados na tela inicial; missões/laboratório usam parte desse código depois. Não foi removida lógica nem criada pipeline apenas para melhorar nota. Cabeçalhos de produção, cache e transporte dependem de uma futura hospedagem e não foram inventados como falhas do jogo local.

## Segurança: fronteiras reais

Escopo pequeno: HTML/CSS/JS sem backend, rede, autenticação, banco, secrets ou dependências de runtime. Entradas: localStorage e campo do terminal. Saídas: DOM local e localStorage. Invariantes: XP deriva de conjunto validado de missões e booleano do laboratório; repetição não rende novo XP; comandos só consultam constantes fictícias; texto nunca vira HTML ou código.

Leitura e rastreamento de `read`, `persist`, `node`, `renderDashboard`, `executeCommand`, `normalizePath`, `labFile` e chamadores. `node()` usa textContent; não há innerHTML, eval, new Function, document.write ou API de execução externa no arquivo. O terminal usa parser restrito e comandos enumerados; `cat ../../../../etc/passwd`, `rm`, `node`, substituição de shell e HTML não acessam o computador nem alteram FILES. O resultado não se apoia só na busca por strings: comandos e payloads foram exercitados em navegador.

A revisão diferencial comparou a versão main com o PR. As mudanças de validação de saves filtram inteiros válidos, deduplicam e mantêm apenas campos esperados. Não foi encontrado enfraquecimento de fronteira de execução. Contagens de chamadas por inspeção textual: read 1, persist 4, renderDashboard 4, executeCommand 1, writeTerm 25. writeTerm tem mais chamadores mas converte tudo em texto e limita a saída. Essa contagem não é cobertura de código. Foram lidos os três commits anteriores e histórico disponível na página do GitHub; não foi feito clone autenticado nem git blame integral do repositório privado. A abordagem Trail of Bits foi adaptada e parcial, não uma execução integral de seu plugin.

Riscos residuais: localStorage pode ser editado pelo próprio jogador, perdido pelo navegador ou isolado por origem/arquivo. Não é pontuação antifraude nem backup/sincronização. Saves corrompidos são mantidos na inicialização, mas novas gravações usam a chave v3; o aviso pede cuidado antes de continuar. Não houve nova garantia de recuperação universal nem mudança destrutiva. Sem alegações de problemas de backend inexistente.

## Novas referências, fotografias consultadas

Todas acessíveis por leitura e clone somente para inspeção, sem setup global. SHA/data do último commit observado, não promessa de manutenção futura:

| Referência | Fotografia | Licença/capacidades/dependências | Decisão |
| --- | --- | --- | --- |
| Web Quality Skills | afa8da942115, 24/08/2026 | MIT; auditoria, performance, CWV, acessibilidade e boas práticas. Analyzer Bash exige jq; Lighthouse opcional | **Script analyze.sh executado após leitura integral**, 0 issues/0 warnings, mais workflow de medição aplicado por Lighthouse/Playwright. Analyzer é smoke test, não auditoria de segurança |
| Trail of Bits | e4dd0bb5b155, 06/11/2026 | CC-BY-SA-4.0; differential-review, construção de contexto, análise estática e triagem. Plugins específicos podem exigir Semgrep/CodeQL/Python etc. | **Documentação consultada, revisão diferencial manual adaptada**, sem instalar plugin, scanner, subagentes ou alegar fluxo integral |
| Anthropic Skills | 2c5958ecac7c, 06/11/2026 | Licença por skill; webapp-testing Apache-2.0, Python Playwright, helper de servidor com subprocess/shell | **Consultada**, não executado helper nem plugin. Já havia suíte Node Playwright; instalar Python seria redundante. Helper não seria executado sem inspeção apesar de sugerir uso como caixa-preta |
| gstack | 990315df00f7, 12/11/2026, pacote 1.99.2 | MIT; review/QA/ship, browser e hooks; Bun >=1.4.2, Playwright e outras deps. Atualizador e revisões externas têm rede/contas/custo potencial | **Consultado**, nenhum setup, hook, túnel, credencial, envio de código ou /ship executado. Redundante com testes existentes e conflitante com restrições se ativado sem seleção |
| Agent Skills Specification | 83021e2be457, 04/11/2026 | Código Apache-2.0, documentação CC-BY-4.0. Formato SKILL.md e validador opcional, não scanner de aplicações | **Consultada**, sem instalar validador; não existe nova skill a validar no DevJourney |

Z Code: não foi encontrada comprovação específica de instalação/suporte nos documentos relevantes das cinco referências, nem foi testada integração real. Markdown pode ser consultado, mas portabilidade do formato não garante compatibilidade de hooks, comandos ou scripts. O suporte documentado anteriormente pelo UI UX Pro Max não é transferido para estas coleções.

Redundâncias: Web Quality complementa as sete anteriores com métricas em vez de nova direção visual; Trail of Bits acrescenta fronteiras de confiança e revisão diferencial; Anthropic e gstack repetem browser/QA/Superpowers, sem benefício para justificar suas instalações. A especificação explica formato, não adiciona testes do jogo. Regras de SEO/infra pública não se aplicam. Sugestões de frameworks, instaladores e automação de entrega não prevalecem sobre a arquitetura e o veto de merge/publicação.

## Dependências, arquivos e reprodução

Zero dependência adicionada ao runtime e nenhuma nova credencial. Lighthouse 13.0.1 foi instalado apenas em diretório temporário de auditoria, com scripts npm desativados, sem browser novo; trouxe 199 pacotes/178 MB para ferramentas locais. Axe 4.14.0 veio desse conjunto de ferramentas; não foi embarcado no jogo. Playwright Core 1.59.0-alpha-2026-02-20 e Chrome já disponíveis. Nenhuma engine Firefox/WebKit instalada: os caminhos esperados do Playwright não tinham executável. Não se alegam testes Firefox, WebKit, Safari físico/iOS, leitor de tela ou aparelhos reais. Ampliação por CSS de todos os tamanhos computados é um teste de estresse de texto, não zoom nativo.

Alterados nesta rodada: index.html (CSS), tests.cjs (instrumentação), AUDIT.md (ponte para esta rodada). Adicionados audit-tests.cjs, AUDIT-FINAL.md e CI-PROPOSAL.md. Sem novas missões ou infraestrutura.

```sh
PLAYWRIGHT_MODULE=/caminho/playwright-core CHROME_PATH=/caminho/chrome node tests.cjs
PLAYWRIGHT_MODULE=/caminho/playwright-core CHROME_PATH=/caminho/chrome node audit-tests.cjs
```

As suítes usam contextos descartáveis e origem interceptada; nunca alteram progresso do jogador. Evidências JSON e capturas são gravadas localmente. O ensaio de reset só usa saves sintéticos. Sem percentual de cobertura de linhas inventado.

## GitHub Actions

**Não ativado**. Conta Pro e orçamento de Actions US$0 com excedente bloqueado foram vistos no painel. O saldo utilizável de franquia não ficou comprovado. Pela regra de não gastar, a alternativa detalhada está em CI-PROPOSAL.md, fora de `.github/workflows/`, com permissões mínimas, timeout, sem secrets/deploy e sem execução automática. Não foi alterado orçamento. A estimativa de até cinco minutos por execução é planejamento, não medição de CI. Isso permanece uma limitação conhecida, não um workflow supostamente funcionando.

## Veredicto e limites

**APTO PARA MERGE** pelo resultado funcional, correção demonstrada e ausência de achado crítico/alto no escopo inspecionado. Sem bloqueio funcional identificado. Cabe ao autor aprovar. Antes de publicar, ampliar testes com leitores de tela, Firefox e Safari/iOS reais e escolher/validar headers, cache e política de hospedagem. CI e backup de progresso são decisões futuras, não ativados em silêncio.

Main/base: 5d7799d55fb19e65575416fc9e5bb328662d49fd. Tag e release v0.5 não foram alteradas. Repo privado, PR existente aberto, sem merge, force push, deploy, custo ou mudanças em outros projetos. Novos commits e estado final são conferidos no relatório de entrega e na página do PR.

## Fontes

- https://github.com/addyosmani/web-quality-skills
- https://github.com/trailofbits/skills
- https://github.com/anthropics/skills
- https://github.com/garrytan/gstack
- https://github.com/agentskills/agentskills
- https://agentskills.io/specification
- https://docs.github.com/en/billing/reference/product-usage-included
- https://docs.github.com/en/actions/concepts/billing-and-usage
- https://docs.github.com/billing/concepts/budgets-and-alerts
