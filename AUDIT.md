# DevJourney: auditoria e evolução de interface

12 de novembro de 2026. Base: v0.5 / main em `5d7799d55fb19e65575416fc9e5bb328662d49fd`. Trabalho: `feature/skills-ui-ux-audit`. Sem merge, hospedagem, custos, credenciais novas ou alteração de outros projetos.

## Resumo

A proposta preserva HTML, CSS e JavaScript puros, as cinco missões e seus 15 desafios, o terminal simulado, os 650 XP possíveis e os formatos de progresso v1/v2/v3. A mudança elimina camadas repetidas de CSS e melhora contraste, leitura, estados bloqueados, foco, recuperação de progresso e coerência do laboratório. Os arquivos são mantidos no repositório privado para revisão.

## Diagnóstico inicial e correções

| Prioridade | Evidência inicial | Impacto | Correção |
| --- | --- | --- | --- |
| P1 | JSON inválido em v3 fazia `read()` abandonar a leitura de v2 válido; navegador mostrou 0 em vez de 200 XP | Progresso antigo parecia perdido | Leitura isolada por chave, validação e aviso de recuperação; registros não são apagados na inicialização |
| P1 | Falha de `localStorage.setItem` era ignorada | Jogador acreditava ter salvo o progresso | Aviso persistente de sessão sem gravação |
| P1 | Axe identificou contraste 3,1:1 em quatro estados de bloqueio | Texto pequeno difícil de ler | Removida opacidade de cartão inteiro; texto e cores explícitos |
| P2 | Rótulo de etapa em `div` sem papel válido | Semântica ARIA incorreta | Papel `img` para o indicador composto e rótulo de etapa |
| P2 | Foco continuava no botão inicial ao abrir missão | Teclado ficava distante do desafio | Foco no título, retorno ao gatilho, Escape e respostas com `aria-pressed` |
| P2 | Abrir uma missão com laboratório aberto mantinha ambos visíveis | Dois contextos de jogo concorrentes | Abertura de missão fecha laboratório |
| P2 | Ler regras após corrigir ainda mostrava `false/true` antigo | Feedback contradizia a ação | Leitura e grep refletem a correção simulada da sessão |
| P2 | Conquista de três missões contava laboratório como missão | Recompensa antecipada | Contagem separada para missões e laboratório |
| P2 | CSS de v0.3/v0.4/v0.5 se sobrepunha | Manutenção arriscada, tipografia e movimento inconsistentes | Uma folha de estilo coerente no mesmo HTML, código formatado |
| P3 | Cartões reapareciam com animação escalonada a cada atualização | Distração recorrente | Conteúdo visível sem entrada atrasada; pressão de botão de 140 ms, sem animação no terminal |
| P3 | `grep` e histórico sem distinção visual suficiente; comandos extensos | Diagnóstico menos claro | Terminal legível, quebra de texto e histórico limitado a 100 comandos |

Nenhum P0 foi demonstrado. Não se trata de certificação de segurança ou de acessibilidade.

## Direção visual e experiência

A identidade escura com destaque cobre foi preservada. Foram retirados brilhos, rotação decorativa e gradientes de superfície. A composição mantém uma abertura educativa com exemplo de código, mapa de missões e laboratório próprio. Cartões bloqueados continuam legíveis e explicam qual missão falta. O resumo da jornada informa missões, laboratório e XP sem exigir que o jogador encontre o painel lateral no celular. Números de progresso usam algarismos tabulares. Botões têm altura mínima de 44 px; respostas, comandos e foco têm contraste e separação próprios.

Não foram criados desafios, login, backend, pagamento, sincronização ou integrações. A recompensa não cresce ao revisar missões ou entregar novamente o laboratório. As cinco histórias, alternativas, respostas e explicações em `DATA` continuam iguais como dados JavaScript. A formatação mudou, não o conteúdo educativo.

## Sete referências: matriz comparativa

Foram lidos README, licenças disponíveis, instruções relevantes e código de ferramentas antes de considerar execução. Commits abaixo são a fotografia consultada, não promessa de suporte futuro. Todos os repositórios solicitados estavam acessíveis. O URL solicitado para Taste Skill não é o projeto LeonxLnx que apareceu na busca; apenas o repositório solicitado foi usado como referência.

| Referência / versão consultada | Tipo e capacidades | Dependências e instalação oficial | Compatibilidade e risco | Aplicação no DevJourney |
| --- | --- | --- | --- | --- |
| Impeccable `b4bff16` (11/11), 4.8.2, Apache-2.0 | Skill, playbooks de auditoria, hierarquia, tipografia, layout; detector executável | CLI via npx, Node >=18.19; engine binária baixada; hooks opcionais e instalações por editor | Z Code não confirmado. Hook e download binário ampliam a superfície; não instalados | Documentação consultada; checklist seletivo de contraste, ritmo, estados e revisão visual. Engine e detector não executados |
| Taste Skill `37c8c37` (24/05), MIT | Coleção de instruções, inclusive redesign de projetos existentes e direção visual | Arquivos Markdown podem ser copiados; instalador npx opcional; React/Tailwind/Motion são defaults de parte da coleção | Z Code não demonstrado. Recomendações de movimento contínuo e framework conflitam com este escopo | Consultada a variante de redesign; preservar stack, reduzir efeitos, organizar hierarquia. Sem instalador ou geração de imagens |
| Emil Kowalski `4061b67` (12/11), MIT | Skills de design engineering, revisão de animação e microinterações | Markdown; `npx skills add` opcional; bibliotecas são exemplos, não obrigatórias | Aplicável conceitualmente ao CSS puro. Z Code não demonstrado | Documentação consultada; feedback de pressão curto, curva `.23,1,.32,1`, redução de movimento e remoção de animações frequentes |
| UI UX Pro Max `6ae86f6` (10/11), MIT | Skills, banco CSV e busca BM25 em Python; design system e acessibilidade | Python 3 sem pacotes externos para busca; CLI npm opcional. README documenta `uipro init --ai zcode` | ZCode é documentado, mas integração real não foi testada. Scripts de busca inspecionados; execução local, sem rede e sem persistência | Única ferramenta das sete executada: busca `keyboard focus management --domain ux`, três resultados sobre foco visível e não obstruído, aplicada à revisão |
| Vercel agent-skills `1a2c79d` (27/10), README declara MIT | `web-design-guidelines` é skill revisora; outras skills incluem React/Next não necessários aqui | Markdown e fetch das regras atuais; instalador opcional | Revisão compatível com vanilla. Sem comprovação de instalação em Z Code. Regras remotas mudam | Skill e regras consultadas; labels, foco, live regions, overflow, motion e nomes de controles verificados; sem instalar |
| Superpowers `22f0b46` (03/11), 7.0.2, MIT | Planejamento, investigação, TDD, revisão e gate de evidência | Plugins por editor; Markdown e fluxos específicos por harness | Z Code não confirmado. Automação do harness não instalada; prescrições de fluxo não são permissão para alterar o projeto | Documentação consultada; reprodução de falhas antes da correção e validação antes do commit. TDD integral NÃO foi realizado e não é alegado |
| Agent Browser `f88c40b` (11/11), 0.42.0, Apache-2.0 | CLI Rust/CDP, snapshots, navegação, capturas, viewport, erros e acessibilidade; não biblioteca do jogo | Pacote Node >=22, binários por plataforma e Chrome; build de fonte exige Node >=24, pnpm >=11 e Rust | CLI poderia ser local; Z Code não testado. Instalação/postinstall e download dispensáveis neste ambiente | Apenas documentação consultada. Não executado nem instalado. Alternativa real utilizada: Chrome com Playwright Core já disponível |

### Conflitos e escolhas

- Taste recomenda React/Tailwind e movimento contínuo em certas variantes; o pedido manda preservar a arquitetura. Foram mantidos vanilla, zero dependência no jogo e movimento discreto.
- Taste sugere `transition: all` em uma seção; Emil e Vercel recomendam propriedades explícitas. A implementação usa somente `transform` na pressão.
- Algumas referências pedem fontes externas, ícones ou imagem de destaque. O jogo deve continuar autônomo e sem rede. Foi mantida fonte de sistema, código monoespaçado e marcadores textuais, sem instalar fontes ou bibliotecas.
- Impeccable tem prescrições estéticas mais rígidas que a identidade existente. Foram tratadas como recomendações seletivas, não como aprovação para redesenhar a proposta inteira.
- Alguns guias pedem animação suave ao rolar; teclado e movimento reduzido pedem previsibilidade. O foco e a navegação deste jogo usam rolagem imediata.
- Notas arbitrárias e pontuação genérica de 0 a 10 foram evitadas. As avaliações abaixo se apoiam em testes específicos.

## Uso efetivo versus consulta

Executado: script de busca UI UX Pro Max, após inspeção de código e imports. Sem instalação global e sem arquivos de configuração permanentes. Consultados, não executados como ferramentas: Impeccable, Taste, Emil, Web Design Guidelines, Superpowers e Agent Browser. Práticas desses documentos foram adaptadas ao pedido. Nenhuma afirmação de execução dos respectivos plugins, hooks, engine, detector, CLI ou fluxo integral de TDD é feita.

## Validação real

Chrome 156.0.8078.47, contextos isolados de teste. Aplicação servida por interceptação de origem local fictícia, sem hospedagem pública, sem acessar progresso de produção. Uma abertura adicional `file://` foi testada com rede desativada. Desktop 1440, tablet 768, celulares 390 e 320 CSS px. Estas são emulações de viewport, não aparelhos físicos.

A suíte `tests.cjs` passou em **93 verificações**: inicialização, cinco missões, 15 etapas corretas, resposta incorreta, dica, bloqueios, revisão sem XP duplicado, laboratório completo, pré-condições de correção/entrega, todos os comandos existentes, erros de caminho, entrada não reconhecida e texto HTML tratado como texto, histórico, retorno de foco, Escape, teclado, armazenamento v1/v2/v3, JSON inválido, fallback, valores inesperados, negação de gravação, reload, 650 XP e quatro conquistas, layouts sem overflow, reduced motion e ausência de requisições externas ou erros JavaScript.

A comparação inicial reproduziu o fallback quebrado: v3 malformado + v2 válido retornava 0 XP. O resultado corrigido é 200 XP. A verificação de foco inicial permaneceu no botão `start`; agora vai ao título. A suíte de regressão completa foi escrita durante a implementação, não em TDD integral.

Axe Core 4.10.3 foi executado em quatro estados (mapa, missão, erro de resposta e laboratório) a 390 px, com regras WCAG A/AA 2.0/2.1/2.2. Antes: contraste insuficiente em bloqueios e ARIA inválido no indicador de etapa. Depois: **zero violações automáticas nesses quatro estados**. Axe retornou verificações incompletas de contraste e ARIA que continuam exigindo julgamento humano; zero violações não certifica WCAG. Não foi feita sessão com leitor de tela nem em Safari/Firefox ou dispositivo físico.

Capturas antes/depois foram feitas com movimento reduzido para comparação estável, e capturas de missão e terminal registram os estados reais. A captura inicial sem esperar animação não foi usada como comparação final. O relatório visual separado inclui as evidências.

### Como repetir

Instale `playwright-core` somente no ambiente de desenvolvimento de sua escolha, se ainda não disponível, e use um Chrome local. Não há dependência de runtime no jogo.

```sh
PLAYWRIGHT_MODULE=/caminho/para/playwright-core CHROME_PATH=/caminho/para/chrome node tests.cjs
```

A suíte grava `test-evidence/` ou o diretório dado por `DJ_EVIDENCE`. Não cria usuário, não acessa produção, não usa credenciais e não publica nada. O teste de storage bloqueado sobrescreve `Storage.setItem` apenas no contexto temporário de teste. A verificação Axe foi uma ferramenta de auditoria local temporária; não foi incorporada ao jogo.

## Avaliação fundamentada

| Critério | Resultado observado | Limite |
| --- | --- | --- |
| Interface | Hierarquia, estados e telas inspecionados a 320/390/768/1440, sem overflow de página | Preferência estética é do autor; não houve teste com jogadores |
| Usabilidade | Cinco missões e terminal concluídos por automação; dicas e fluxo de revisão funcionam | Dificuldade progressiva e aprendizagem não foram medidas com iniciantes |
| Acessibilidade | Foco, teclado, estados e contraste melhorados; Axe sem violações nos quatro estados testados | Sem certificação, leitor de tela, hardware ou cobertura de todas as combinações |
| Performance | Zero dependência e zero requisição externa do jogo; removidos efeitos repetidos | Sem benchmark comparável de CPU/rede ou pontuação Lighthouse |
| Estabilidade | 93 verificações passam; compatibilidade de progresso e erros de storage cobertos | Um engine; nenhum software é garantido livre de falhas |
| Código | CSS consolidado, funções pequenas de foco/storage/leitura de arquivo e código formatado | Arquivo único continua grande; separação em módulos é opção futura, não migração automática |

## Dependências e segurança

Nenhuma dependência adicionada à aplicação. Ferramentas locais de validação: Chrome e Playwright Core existentes, Prettier existente; Axe 4.10.3 baixado temporariamente para auditoria, licença MPL-2.0, não distribuído no jogo. UI UX Pro Max executa busca local em CSV com biblioteca padrão Python. Não foram rodados instaladores de terceiros, hooks, scripts de shell baixados, postinstall ou binários das sete referências. Repositórios de referência foram apenas clonados para leitura. Não há backend, `eval`, execução de Python/SQL/shell ou envio de dados no jogo. Entrada do terminal é renderizada por `textContent`. Não foram encontradas credenciais no conteúdo revisado.

## Próxima versão

1. Sessão com iniciantes e leitores de tela para medir clareza e dificuldade real, sem criar novas missões automaticamente.
2. Safari/iOS e Firefox reais, zoom de texto e alto contraste do sistema.
3. Backups/exportação explícita de progresso e recuperação assistida, mediante decisão de produto.
4. Separação opcional de CSS e JavaScript e testes em CI, após definir ambiente e orçamento. Não ativados nesta entrega.
5. Se desejar terminal com execução real ou novas missões, tratar como projeto separado com isolamento e aprovação.

## Fontes oficiais consultadas

- https://github.com/pbakaus/impeccable
- https://github.com/tasteskill/tasteskill
- https://github.com/emilkowalski/skills
- https://github.com/nextlevelbuilder/ui-ux-pro-max-skill
- https://github.com/vercel-labs/agent-skills
- https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md
- https://github.com/obra/superpowers
- https://github.com/vercel-labs/agent-browser
- https://cdn.jsdelivr.net/npm/axe-core@4.10.3/axe.js

## Entrega e preservação

Arquivos: `index.html` modificado; `tests.cjs` e `AUDIT.md` adicionados. README e .gitignore originais preservados. `main`, release e tag v0.5 preservadas. Commits e link de PR aparecem no relatório consolidado e na própria comparação do GitHub. Não foi feito merge.


## Auditoria independente adicional

A segunda rodada está em [AUDIT-FINAL.md](AUDIT-FINAL.md), com reprodução das 93 verificações, 42 extras, Lighthouse, fontes adicionais e limites. A proposta de CI está em [CI-PROPOSAL.md](CI-PROPOSAL.md), sem ativação. O texto acima é o registro da primeira rodada, não deve ser lido como resultado novo.
