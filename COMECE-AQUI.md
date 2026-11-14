# DevJourney 0.7 - prévia privada, sem CDN

1. Extraia o ZIP inteiro para uma pasta.
2. Tenha Python 3 instalado. Abra o terminal nessa pasta.
3. No Windows: `py preview.py`. No macOS/Linux: `python3 preview.py`.
4. O navegador abre o mapa em `http://127.0.0.1:8765/`. Clique em "Abrir desafios Python e SQL". Se não abrir sozinho, use o endereço mostrado no terminal.
5. Encerre com Ctrl+C no terminal.

Não abra o HTML por duplo clique: os interpretadores precisam de HTTP. Não precisa de Node, npm, cadastro, API paga ou internet para rodar o pacote completo. A primeira preparação apenas extrai e verifica arquivos já incluídos. O servidor aceita conexões somente deste computador. Se a porta estiver ocupada, use `python3 preview.py --port 8766` (no Windows, `py preview.py --port 8766`).

Os rascunhos e conquistas ficam no navegador, separados por origem. Use sempre o mesmo endereço e porta para manter esse progresso. Esta prévia não altera o progresso de uma versão hospedada em outro endereço. Os 650 XP e os desafios anteriores continuam no mapa; as quatro conquistas Python/SQL são independentes do XP original.

O Worker não é uma sandbox de segurança. Não cole programas desconhecidos nem segredos. Há timeout de execução, mas não teto rígido de memória. O servidor da prévia restringe a rede à própria origem por CSP; isso não torna código hostil seguro.

Nada foi publicado. O PR continua rascunho e precisa de decisão separada para merge ou deploy. Detalhes e evidências em `SELFHOST-REPORT.md` e `evidencias/`. Fontes e licenças em `vendor/README.md`.

Para preparar arquivos para uma futura hospedagem estritamente estática: `python3 prepare_vendor.py` (Windows: `py prepare_vendor.py`), sem rede. Só depois envie o app e os arquivos expandidos de `vendor/` para a hospedagem que vier a ser aprovada. Configure MIME WASM e CSP conforme `vendor/README.md`; nenhum deploy está autorizado por este pacote.
