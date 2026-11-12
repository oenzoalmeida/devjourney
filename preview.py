#!/usr/bin/env python3
"""DevJourney private local preview. Python 3, no external packages."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser
import argparse
from prepare_vendor import prepare

class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.wasm': 'application/wasm', '.js': 'application/javascript', '.zip': 'application/zip'}
    def end_headers(self):
        self.send_header('X-Content-Type-Options', 'nosniff')
        # Applied by the server to the document AND Worker response.
        # Inline script and WASM compilation are needed by this static app.
        self.send_header('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; connect-src 'self'; worker-src 'self' blob:; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'")
        super().end_headers()

if __name__ == '__main__':
    prepare()
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--no-open', action='store_true', help='Não abrir o navegador automaticamente')
    parser.add_argument('--port', type=int, default=8765, help='Porta local (padrão: 8765)')
    args = parser.parse_args()
    handler = partial(Handler, directory=str(Path(__file__).resolve().parent))
    with ThreadingHTTPServer(('127.0.0.1', args.port), handler) as server:
        url = 'http://127.0.0.1:%d/' % server.server_port
        print('DevJourney local: ' + url, flush=True)
        print('Somente neste computador. Ctrl+C para encerrar.', flush=True)
        if not args.no_open:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
