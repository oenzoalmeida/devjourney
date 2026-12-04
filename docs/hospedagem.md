# Avaliação de hospedagem gratuita

Consultado em 04/12/2026 nas páginas oficiais (links ao final). Nada foi contratado, nenhum cartão foi cadastrado, nenhum outro projeto foi tocado. Custo adicional: R$ 0,00. Os limites mudam; conferir antes de publicar.

## Tamanho do site
Pasta publicada: app (cerca de 0,4 MB) mais `vendor/` com Pyodide e sql.js (cerca de 19 MB, maior arquivo `pyodide.asm.wasm` com 8,6 MB). Menos de 40 arquivos.

| Critério | Cloudflare Pages (Free) | Vercel (Hobby) | Firebase Hosting (sem custo) |
|---|---|---|---|
| Arquivo máximo | 25 MiB por arquivo (maior aqui: 8,6 MB, cabe) | upload via CLI até 100 MB no total (cabe, 19 MB) | 2 GB por arquivo |
| Arquivos por site | 20 000 | 15 000 por deploy via CLI | não verificado nesta consulta |
| Armazenamento | não há cota de armazenamento listada na página de limites | n/d | 10 GB sem custo |
| Banda | sem limite listado na página de limites | 100 GB de Fast Data Transfer incluídos no Hobby | 10 GB por mês sem custo |
| Builds | 500 por mês, 1 por vez | n/d | n/d |
| `_headers` | arquivo `_headers` (100 regras, linha até 2 000 caracteres) | `vercel.json` | `firebase.json` |
| WASM | servido como arquivo estático com `application/wasm`; precisa de `'wasm-unsafe-eval'` na CSP do worker | idem | idem |

## Recomendação
1. Cloudflare Pages (primeira da ordem pedida): cumpre todos os limites com folga e é o único em que a banda não tem teto listado. Atenção: no `_headers`, "uma requisição que casa com várias regras herda todos os cabeçalhos". Por isso a CSP da página fica no `<meta>` do `index.html` e o `_headers` só define a CSP dos três workers e cabeçalhos gerais, sem duas CSPs concorrentes. Se uma regra precisar mudar um valor já definido, usar `! Nome-Do-Cabeçalho` antes (a página da Cloudflare descreve esse recurso).
2. Vercel Hobby: viável, 19 MB cabe nos 100 MB. Verificar os termos do plano Hobby (uso pessoal ou comercial) antes de usar.
3. Firebase Hosting: viável (19 MB, 10 GB de transferência por mês). Exige projeto Firebase; a conta é uma decisão do dono.

## Pré-requisito de publicação
O pacote de runtimes `vendor/4-devjourney-runtimes.zip` (cerca de 5,8 MB, SHA-256 fixado em `prepare_vendor.py`) está versionado no Git. Os arquivos expandidos (`vendor/*.js`, `*.wasm` etc.) são ignorados pelo Git e gerados por `python3 prepare_vendor.py`. O build de publicação (`bash scripts/build-pages.sh`) faz isso sozinho. Passo a passo e rollback: `docs/cloudflare-pages.md`. Nada será publicado antes da aprovação definitiva.

## Não verificado
- Comportamento de `Content-Type` do `.wasm` na Cloudflare e a aplicação real dos cabeçalhos: só serão confirmados num deploy, que ainda não foi feito. Os cabeçalhos foram testados apenas em um servidor local que imita o `_headers`.

## Fontes
- https://developers.cloudflare.com/pages/platform/limits/
- https://developers.cloudflare.com/pages/configuration/headers/
- https://vercel.com/docs/limits
- https://vercel.com/docs/pricing
- https://firebase.google.com/docs/hosting/usage-quotas-pricing
