# DevJourney PR #3 - versão local sem CDN

Conferência e testes em 12/11/2026. Escopo: branch `feature/v0.7-python-sql`, PR rascunho #3 do repositório privado `oenzoalmeida/devjourney`. Nenhum merge, deploy, serviço novo, custo ou publicação do jogo.

## Resultado

- Interpretadores oficiais incluídos no projeto. O Worker só carrega URLs locais em `vendor/`; não busca o CDN em operação.
- Pyodide 0.29.3 mantido para não misturar atualização de versão com a remoção do CDN. sql.js 1.14.2 mantido. Isso não equivale a uma auditoria completa das versões antigas.
- Pacote comprimido versionado: 5.849.459 bytes. SHA-256: `884660e289d26e6cd87425fb98e9c1444708cdcd8062a074922a64018796a4fc`.
- Sete arquivos operacionais expandidos: 12.989.547 bytes (~12,39 MiB). Pyodide: 12.284.602 bytes; SQL: 704.945 bytes. Licenças e manifesto são adicionais.
- `prepare_vendor.py` extrai apenas arquivos previstos e valida SHA-256 e tamanho, sem rede. `preview.py` prepara automaticamente e serve somente em 127.0.0.1. O ZIP entregue já contém os arquivos expandidos.
- Para hospedagem estática futura, é preciso preparar antes os arquivos expandidos e configurar MIME WASM e cabeçalhos. Nenhuma hospedagem foi configurada nesta tarefa.

## Regressões e testes reais

Chromium 156.0.8078.47, contextos descartáveis e localhost; nenhuma execução contra o jogo publicado.

| Suíte | Resultado |
| --- | ---: |
| `tests.cjs` | 93 aprovados |
| `audit-tests.cjs` | 42 aprovados |
| `tests-code.cjs` | 23 aprovados |
| `tests-languages.cjs` | 20 aprovados (19 originais + rede externa) |
| `tests-selfhost.cjs` | 50 aprovados |
| **Total** | **228 verificações aprovadas** |

As quatro soluções corretas rodaram em Python/SQLite reais com rede externa bloqueada e nenhuma solicitação externa. Os novos testes também cobrem: preparação de checkout limpo; recusa de pacote adulterado; hashes; MIME WASM; CSP no documento e no Worker; erro de sintaxe; timeout de loop infinito; recuperação após timeout; SELECT inválido e múltiplos comandos SQL; arquivo WASM ausente; limite de 12 mil caracteres; cancelamento ao trocar desafio; Tab e Ctrl+Enter; preservação de conquistas após erros; layout sem overflow em 320, 390 e 1280 px. Sem pageerrors nas suítes aplicáveis.

Os cinco desafios tradicionais, laboratório de terminal, laboratório JavaScript e 650 XP continuam cobertos pelas regressões. O conteúdo das missões mantém o SHA-256 esperado pela auditoria. As conquistas Python/SQL não alteram o XP original. Capturas inspecionadas nas três larguras, incluindo resultados aprovados e o mapa.

## Segurança: o que mudou e o que não mudou

A remoção do CDN reduz a dependência operacional de terceiros. Os arquivos upstream não foram modificados. Licenças MPL-2.0, PSF, MIT e avisos de componentes acompanham o pacote, com indicação das fontes versionadas em `vendor/README.md`.

O Worker continua descartável, com limite de 12 mil caracteres, 45 segundos para carregamento e 3 segundos para execução. Ele não é uma sandbox de segurança completa. Código Python pode usar a ponte JavaScript e APIs do Worker; não há limite rígido de memória ou garantia contra código hostil. Não colar programas desconhecidos nem segredos. Usar origem dedicada, sem contas autenticadas ou APIs privadas.

O servidor da prévia aplica CSP ao documento e ao Worker, limitando rede à própria origem. Outra hospedagem precisa configurar seus próprios cabeçalhos. A CSP não impede toda ação na própria origem. Cache, compressão, tempo de carga em celular e compatibilidade Safari/Firefox não foram medidos nesta rodada. As capturas móveis são em viewport Chromium, não prova de funcionamento em todo aparelho.

## Como testar e decidir

Instruções curtas em `COMECE-AQUI.md`. Extraia o pacote e execute `py preview.py` no Windows ou `python3 preview.py` no macOS/Linux. Não funciona por `file://`. Requer Python 3 instalado, sem pacotes adicionais. O progresso local fica separado de qualquer versão hospedada.

Pendência de texto resolvida em 13/11/2026: o cartão do mapa agora informa "Interpretadores incluídos no projeto, sem CDN externo.", alinhado ao laboratório e a estas instruções. A prévia local roda sem internet após extraída; a versão hospedada baixa os interpretadores do próprio site, sem CDN externo.

O PR permanece rascunho. A decisão seguinte é revisar a prévia. Merge e publicação continuam dependentes de aprovação separada.
