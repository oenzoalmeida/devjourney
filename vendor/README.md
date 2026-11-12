# Interpretadores locais, sem CDN em operação

Arquivos oficiais não modificados. Não incluir o catálogo completo de pacotes Pyodide: estes desafios usam somente o núcleo e a biblioteca padrão incluída. Não chamar `loadPackage`, `micropip.install` ou `loadPackagesFromImports` sem nova revisão dos arquivos necessários, tamanhos, licenças e rede. A existência do catálogo no lockfile não significa que todos os pacotes estejam incluídos.

## Tamanho confirmado antes da implementação (12/11/2026)

| Arquivo | Bytes |
| --- | ---: |
| pyodide.js | 18.597 |
| pyodide.asm.js | 1.074.322 |
| pyodide.asm.wasm | 8.647.684 |
| python_stdlib.zip | 2.423.989 |
| pyodide-lock.json | 120.010 |
| sql-wasm.js | 46.535 |
| sql-wasm.wasm | 658.410 |
| **Total operacional** | **12.989.547** |

Pyodide: 12.284.602 bytes. SQL: 704.945 bytes. Total sem compressão HTTP: 12,39 MiB, além dos avisos legais e manifesto. O catálogo e arquivos são carregados sob demanda, não na abertura do mapa. O tamanho transferido pode variar com compressão e cache do servidor.

## Origem e integridade

- Pyodide 0.29.3: https://github.com/pyodide/pyodide/releases/tag/0.29.3
- Núcleo: https://github.com/pyodide/pyodide/releases/download/0.29.3/pyodide-core-0.29.3.tar.bz2
- SHA-256 do arquivo baixado: `a83b764fe1a0ab6a2d76dba035fbef7284e06dac945a958be2d6447eced592f5a`
- sql.js 1.14.2: https://github.com/sql-js/sql.js/tree/v1.14.2
- Pacote: https://registry.npmjs.org/sql.js/-/sql.js-1.14.2.tgz
- SHA-256 do pacote: `9d491337e1850df39362be640c23f9751bf0fbd33fc232c2a580bb87b70d62fd`
- Hashes e tamanhos de cada arquivo em `manifest.json`; verificados em `tests-selfhost.cjs`. São verificações de integridade do pacote preparado, não assinaturas criptográficas do fornecedor.
- O lockfile upstream informa `info.version=0.28.0.dev0`, Python 3.13.2 e Emscripten 4.0.9. Esse metadado foi preservado, sem editá-lo para parecer mais novo; o loader e a distribuição selecionada são 0.29.3. As versões dos interpretadores não foram atualizadas nesta alteração.

## Licenças e fonte correspondente

- Pyodide: MPL-2.0, texto em `PYODIDE-LICENSE`. Código-fonte correspondente: https://github.com/pyodide/pyodide/tree/0.29.3 . Alterações futuras nos arquivos cobertos devem observar a MPL. Esta inclusão não relicencia o jogo inteiro.
- CPython 3.13.2: PSF e avisos históricos em `CPYTHON-LICENSE`; licenças adicionais incorporadas em `CPYTHON-LICENSE-DETAILS.rst`. Fonte: https://github.com/python/cpython/tree/v3.13.2 . Configuração e patches da distribuição: https://github.com/pyodide/pyodide/tree/0.29.3 .
- Emscripten 4.0.9: avisos MIT/NCSA em `EMSCRIPTEN-LICENSE`; musl em `MUSL-COPYRIGHT`. Fonte: https://github.com/emscripten-core/emscripten/tree/4.0.9 .
- libffi: MIT, `LIBFFI-LICENSE`. Revisão usada pelo build: https://github.com/libffi/libffi/tree/f08493d249d2067c8b3207ba46693dd858f95db3 .
- hiwire: licença em `HIWIRE-LICENSE`. Fonte: https://github.com/pyodide/hiwire/tree/6a1e67280a15d929ebeceee54a6358c9c8d5f697 .
- sql.js: MIT, `SQLJS-LICENSE`, autores em `SQLJS-AUTHORS`. Fonte: https://github.com/sql-js/sql.js/tree/v1.14.2 . SQLite é disponibilizado em domínio público: https://www.sqlite.org/copyright.html .

Preservar esses avisos e a indicação de fonte em qualquer distribuição. Esta conferência técnica não substitui avaliação jurídica de uma publicação comercial.

## Preparar a distribuição estática

Os binários e avisos são versionados no arquivo `*devjourney-runtimes.zip` nesta pasta, com SHA-256 fixado em `prepare_vendor.py`. Rode `python3 prepare_vendor.py` na raiz para extrair e verificar os arquivos, sem conexão com a internet. No Windows use `py prepare_vendor.py`. O servidor `preview.py` faz isso automaticamente. A prévia distribuída já traz os arquivos expandidos e o arquivo compactado.

Para hospedagem estática futura, publique somente depois do preparo e mantenha o diretório `vendor/` expandido. Um servidor estritamente estático não extrai ZIP por conta própria. Essa etapa é de preparo local, não uma dependência operacional nem um backend.

## Hospedagem estática e segurança

Servir os arquivos com HTTP(S), MIME `.wasm` como `application/wasm`, JS como JavaScript, ZIP como ZIP e JSON como JSON. Manter nomes e caminhos relativos. Não há necessidade de backend. Não usar `file://`. Upstream: https://pyodide.org/en/0.29.3/usage/downloading-and-deploying.html .

`preview.py` aplica CSP ao documento e ao Worker: rede limitada à própria origem, scripts locais e compilação WebAssembly. Uma hospedagem futura deve configurar os cabeçalhos HTTP equivalentes; o arquivo Python não configura cabeçalhos de outros serviços. Testado em Chromium no servidor de prévia e em servidor estático simples, ambos sem acesso externo.

O Worker não é uma sandbox completa. Ele não acessa o DOM diretamente, mas código Python pode usar a ponte JavaScript e APIs do Worker. CSP reduz destinos de rede na prévia, não bloqueia todas as ações na própria origem. Não hospedar junto de sessões autenticadas, APIs privadas ou segredos. Não aceitar programas desconhecidos. Limite de 12 mil caracteres, 45 s para carregar e 3 s para executar; Worker encerrado após conclusão, erro, cancelamento ou timeout. Não há teto rígido de memória, defesa contra toda forma de esgotamento de recursos ou garantia contra falhas do motor WebAssembly. Self-host não torna uma versão antiga atual.
