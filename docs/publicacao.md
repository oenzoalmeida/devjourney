# Publicação (configuração reproduzível)

O site é estático e pode ser publicado em qualquer hospedagem que sirva arquivos com os cabeçalhos de `_headers`. A instância atual está na Netlify (https://devjourney-app.netlify.app/), conectada ao repositório: cada push na `main` gera um novo deploy.

## Build
| Campo | Valor |
|---|---|
| Framework preset | None |
| Comando de build | `bash scripts/build-pages.sh` |
| Diretório de saída | `dist` |
| Variáveis de ambiente | nenhuma |
| Branch de produção | `main` |

`scripts/build-pages.sh` chama `python3 prepare_vendor.py`, que confere o SHA-256 de `vendor/4-devjourney-runtimes.zip` (versionado no Git) e expande Pyodide e sql.js em `vendor/`. Não baixa nada da rede. O build gera `dist/` só com o que o site precisa (sem tests, docs, legacy e sem o zip) e falha se houver arquivo acima de 24 MiB ou padrão de segredo. Resultado local: 58 arquivos, cerca de 13 200 KiB.

## Cabeçalhos (`_headers`, copiado para `dist/`)
- Todas as rotas: `nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy` restritiva, `COOP same-origin`, `X-Frame-Options: SAMEORIGIN`.
- CSP própria dos três workers (`js-worker` sem rede; `py-worker` e `sql-worker` só com `'wasm-unsafe-eval'`). A CSP da página fica no `<meta>` do `index.html`.
- Se o host não aplicar `_headers`, os workers ficam sem CSP. O worker JS ainda anula `fetch` e similares, mas isso não é sandbox completa.

## Cache
| Caminho | Política | Motivo |
|---|---|---|
| `/sw.js`, `/index.html`, `/preview.html` | `no-cache` | o navegador sempre revalida, então uma nova versão do service worker é achada |
| `/vendor/*` | `max-age=86400, stale-while-revalidate=604800` | os nomes dos arquivos do vendor não têm versão no nome; `immutable` por 1 ano seria inseguro |
| demais (css, js) | padrão do host | revalidação por ETag |
Ao mudar qualquer arquivo do shell, subir `V` em `sw.js`.

## Verificação depois do deploy
```
bash scripts/verify-deploy.sh https://devjourney-app.netlify.app
```
Confere status 200, `application/wasm`, CSP dos workers, `nosniff`, COOP e cache. Executado contra a instância publicada na Netlify em 04/12/2026: 17/17 verificações aprovadas.

## Rollback
1. Painel da Netlify, projeto, lista de deploys, escolher um deploy anterior e republicar.
2. Ou `git revert <commit>` na `main` e novo push (gera novo deploy).
3. Rodar `verify-deploy.sh` de novo. Usuários com o service worker antigo recebem a versão revertida na próxima revalidação de `sw.js`; se o `V` voltou a um valor já usado, subir um `V` novo no revert.

## Limites conhecidos
- `frame-ancestors` não pode ser definido por `<meta>`; `X-Frame-Options: SAMEORIGIN` fica no `_headers`.
- A aplicação dos cabeçalhos depende de o host ler `_headers`; na Netlify isso foi verificado no deploy real.
