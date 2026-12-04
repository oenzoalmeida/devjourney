# Publicação no Cloudflare Pages (configuração reproduzível, plano gratuito)

Nada foi publicado. Esta página descreve como publicar depois da aprovação definitiva. Custo adicional: R$ 0,00. Não é preciso token: a conexão com o GitHub é feita pelo próprio dono no painel da Cloudflare.

## Configuração (integração com Git)
| Campo | Valor |
|---|---|
| Framework preset | None |
| Build command | `bash scripts/build-pages.sh` |
| Build output directory | `dist` |
| Root directory | (vazio) |
| Variáveis de ambiente | nenhuma |
| Branch de produção | `main` (só depois do merge aprovado) |

Runtimes: `scripts/build-pages.sh` chama `python3 prepare_vendor.py`, que confere o SHA-256 de `vendor/4-devjourney-runtimes.zip` (versionado no Git) e expande Pyodide e sql.js em `vendor/`. Não baixa nada da rede. O build gera `dist/` só com o que o site precisa (sem tests, docs, legacy e sem o zip) e falha se houver arquivo acima de 24 MiB (limite da Cloudflare: 25 MiB) ou padrão de segredo.
Resultado local: 58 arquivos, cerca de 13 200 KiB.

## Cabeçalhos (`_headers`, copiado para `dist/`)
- Todas as rotas: `nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy` restritiva, `COOP same-origin`, `X-Frame-Options: SAMEORIGIN`.
- CSP própria dos três workers (`js-worker` sem rede; `py-worker` e `sql-worker` só com `'wasm-unsafe-eval'`). A CSP da página fica no `<meta>` do `index.html`.
- Se o host não aplicar `_headers`, os workers ficam sem CSP. O worker JS ainda anula `fetch` e similares, mas isso não é sandbox completa.

## Cache
| Caminho | Política | Motivo |
|---|---|---|
| `/sw.js`, `/index.html`, `/preview.html` | `no-cache` | o navegador sempre revalida, então uma nova versão do service worker é achada |
| `/vendor/*` | `max-age=86400, stale-while-revalidate=604800` | os nomes dos arquivos do vendor não têm versão no nome; `immutable` por 1 ano seria inseguro |
| demais (css, js) | padrão da Cloudflare | revalidação por ETag |
Ao mudar qualquer arquivo do shell, subir `V` em `sw.js`.

## Verificação depois do deploy
```
bash scripts/verify-deploy.sh https://SEU-PROJETO.pages.dev
```
Confere status 200, `application/wasm`, CSP dos workers, `nosniff`, COOP e cache. O mesmo script passou contra o servidor local que imita o `_headers` (`tests/serve.mjs`). Contra a Cloudflare real, ainda não foi executado.

## Rollback
1. Painel Cloudflare, projeto, Deployments, escolher um deploy anterior, "Rollback to this deployment".
2. Ou `git revert <commit>` no `main` e novo push (gera novo deploy).
3. Rodar `verify-deploy.sh` de novo. Usuários com o service worker antigo recebem a versão revertida na próxima revalidação de `sw.js`; se o `V` voltou a um valor já usado, subir um `V` novo no revert.

## Não verificado
- Aplicação real do `_headers` e `Content-Type` do `.wasm` na Cloudflare.
- Tempo de build na Cloudflare e cota de 500 builds por mês (dado da página oficial de limites, consultada em 04/12/2026).
- Fontes: https://developers.cloudflare.com/pages/platform/limits/ e https://developers.cloudflare.com/pages/configuration/headers/
