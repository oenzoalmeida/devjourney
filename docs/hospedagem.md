# Hospedagem

A aplicação está publicada em https://devjourney-app.netlify.app/ (Netlify), com deploy automático a cada push na branch `main` pela integração com o GitHub.

## Requisitos técnicos
- Servir `.wasm` como `application/wasm` e JavaScript como JavaScript.
- Aplicar os cabeçalhos de `_headers` (CSP dos workers, `nosniff`, COOP, cache). A Netlify lê `_headers` do diretório publicado.
- Build: `bash scripts/build-pages.sh` verifica o pacote de runtimes por SHA-256 e gera `dist/`.
- Verificação pós-deploy: `bash scripts/verify-deploy.sh https://devjourney-app.netlify.app` (17 verificações de status, tipos, CSP e cache). Passo a passo completo em `docs/publicacao.md`.

## Tamanho do site
Pasta publicada: app (cerca de 0,4 MB) mais `vendor/` com Pyodide e sql.js (cerca de 19 MB, maior arquivo `pyodide.asm.wasm` com 8,6 MB). Menos de 60 arquivos.

## Alternativas compatíveis
Limites consultados em 04/12/2026 nas páginas oficiais (links ao final). Os limites mudam; conferir antes de migrar.

| Critério | Cloudflare Pages | Vercel (Hobby) | Firebase Hosting |
|---|---|---|---|
| Arquivo máximo | 25 MiB por arquivo (maior aqui: 8,6 MB, cabe) | upload via CLI até 100 MB no total (cabe, 19 MB) | 2 GB por arquivo |
| Arquivos por site | 20 000 | 15 000 por deploy via CLI | não verificado nesta consulta |
| Banda | sem limite listado na página de limites | 100 GB de Fast Data Transfer no Hobby | 10 GB por mês |
| Builds | 500 por mês, 1 por vez | n/d | n/d |
| Cabeçalhos | arquivo `_headers` (100 regras, linha até 2 000 caracteres) | `vercel.json` | `firebase.json` |
| WASM | servido como arquivo estático com `application/wasm`; precisa de `'wasm-unsafe-eval'` na CSP do worker | idem | idem |

Atenção na Cloudflare Pages: no `_headers`, "uma requisição que casa com várias regras herda todos os cabeçalhos". Por isso a CSP da página fica no `<meta>` do `index.html` e o `_headers` só define a CSP dos três workers e cabeçalhos gerais, sem duas CSPs concorrentes.

## Pré-requisito de publicação
O pacote de runtimes `vendor/4-devjourney-runtimes.zip` (cerca de 5,8 MB, SHA-256 fixado em `prepare_vendor.py`) está versionado no Git. Os arquivos expandidos (`vendor/*.js`, `*.wasm` etc.) são ignorados pelo Git e gerados por `python3 prepare_vendor.py`. O build de publicação (`bash scripts/build-pages.sh`) faz isso sozinho.

## Fontes
- https://developers.cloudflare.com/pages/platform/limits/
- https://developers.cloudflare.com/pages/configuration/headers/
- https://vercel.com/docs/limits
- https://vercel.com/docs/pricing
- https://firebase.google.com/docs/hosting/usage-quotas-pricing
