# Segurança

## Modelo de ameaça
O aluno executa código que ele mesmo escreve, no próprio navegador. Não há servidor, conta nem dado de terceiros. Os riscos tratados: código travando a aba, exfiltração por rede, XSS pelo conteúdo importado ou digitado, e arquivo de importação malicioso.

## Controles
- CSP da página (meta em `index.html`): `default-src 'self'; script-src 'self'; style-src 'self'` sem inline, `object-src 'none'`, `base-uri 'self'`, `form-action 'none'`. O código não usa `innerHTML` nem `style=` em atributos; todo texto entra por `textContent`.
- Workers: `_headers` define CSP própria. `js-worker.js` tem `'unsafe-eval'` (necessário para `new Function`) e `connect-src 'none'`; Python e SQL têm só `'wasm-unsafe-eval'`. Além disso, o worker JS anula `fetch`, `XMLHttpRequest`, `WebSocket`, `importScripts` e similares.
- Limites: tamanho do código 12 000 caracteres, tempo por execução (3 s, 8 s, 5 s), cancelamento pelo botão ou ao sair da tela, worker descartado após timeout.
- SQL: um único `SELECT` ou `WITH` por consulta; DDL, PRAGMA, ATTACH, múltiplas instruções são recusados antes de chegar ao SQLite; banco em memória descartado a cada execução.
- Pré-visualização HTML/CSS: iframe com `sandbox="allow-scripts"` sem `allow-same-origin` (origem opaca) que carrega `preview.html` com CSP `default-src 'none'`. O script da moldura remove `script`, `iframe`, `object`, `form`, `link`, `meta`, atributos `on*`, `href`/`src` externos e `url()` remotos. Testado no E2E: sem acesso ao `parent` nem ao `localStorage`.
- Importação: limite de 1 MB, JSON estrito, ids validados contra o catálogo, números e textos limitados, objetos com protótipo seguro; conteúdo inválido é descartado e contado, nunca executado.
- Terminal e Git: simulados, sem acesso ao sistema; entrada limitada a 300 a 400 caracteres.
- Sem credenciais, tokens, analytics ou chamadas externas. Runtimes servidos do próprio site.

## Limites honestos
- Web Worker não é uma sandbox de segurança absoluta. Reduz riscos, não os elimina. Laços de CPU só são interrompidos pelo `terminate()` do thread principal; alocação extrema de memória pode travar a aba.
- `'unsafe-eval'` no worker JS é uma troca consciente, restrita àquele arquivo e sem rede.
- Isolamento real não foi comprovado apenas com testes locais: os testes cobrem comportamento em Chromium, Firefox e WebKit, mas não são uma auditoria de sandbox. Falta revisão independente.
- O preview mantém `allow-scripts` só para a moldura receber o conteúdo; a origem opaca e a CSP impedem execução do código do aluno, mas isso depende do comportamento de cada navegador (testado em três).

## Revisão de segurança da 1.0 final (achados e correções)
- Service worker: reescrito. Pré-cache de todo o shell, só respostas 200 do mesmo domínio entram no cache, navegação offline cai em `index.html`, qualquer outro recurso ausente retorna erro (antes devolvia HTML no lugar de script).
- Cache do vendor: `immutable` por 1 ano removido (nomes sem versão); agora 1 dia com revalidação em segundo plano.
- CSP dos workers só existe via `_headers`. Em host sem suporte a esse arquivo os workers ficam sem CSP; `<meta>` não vale para workers.
- `frame-ancestors` não pode ser definido por `<meta>`; `X-Frame-Options: SAMEORIGIN` fica no `_headers`.
- Teste novo `tests/security.cjs` (Chromium, Firefox, WebKit, 23 verificações cada): 10 tentativas de rede a partir do worker JS (fetch, XHR, WebSocket, beacon, importScripts, eval, Function, Worker, Blob worker), preview HTML hostil (script, onerror, svg, link, meta refresh, @import, url(), form, iframe, object, embed, base) e importação com `__proto__`, valores fora de faixa e ids desconhecidos. Um servidor isca em outra origem conta qualquer requisição que escape: 0 nos três navegadores, com controle positivo mostrando que o contador funciona.
- Continua valendo: isolamento real não foi provado só com testes locais.
