#!/usr/bin/env python3
"""CI only: baixa os tarballs oficiais fixados (Pyodide 0.29.3, sql.js 1.14.2) e extrai somente os
arquivos de execucao, verificando tamanho e SHA-256 de cada um. Falha sem escrever nada se algo divergir.
Nao substitui prepare_vendor.py (uso local, sem rede, com o pacote fixado por hash)."""
import hashlib, io, sys, tarfile, urllib.request
from pathlib import Path

SOURCES = {
    "pyodide": "https://github.com/pyodide/pyodide/releases/download/0.29.3/pyodide-core-0.29.3.tar.bz2",
    "sqljs": "https://registry.npmjs.org/sql.js/-/sql.js-1.14.2.tgz",
}
# arquivo -> (origem, caminho no tarball, bytes, sha256)
FILES = {
    "pyodide-lock.json": ("pyodide", "pyodide/pyodide-lock.json", 120010, "3256ffc76388de0e37f4b34d42ab484268d1afc675179ff97b2a5bb14f84ccac"),
    "pyodide.asm.js": ("pyodide", "pyodide/pyodide.asm.js", 1074322, "1263f02b5b26099b96112378156f242dd98b39a8201ba7765e5fe3d455c5ce91"),
    "pyodide.asm.wasm": ("pyodide", "pyodide/pyodide.asm.wasm", 8647684, "e2f4ee75b325e35eb31bfb8c613d4dd5098f5502c156a97847686875b5025480"),
    "pyodide.js": ("pyodide", "pyodide/pyodide.js", 18597, "718d40f1c015dd25ec724cc8fc4e2325d6a45a92ae225121ff6953f224a16f72"),
    "python_stdlib.zip": ("pyodide", "pyodide/python_stdlib.zip", 2423989, "4298b6ee445cb724c3973437da47789752b9e6ff4e26619026b283ec801fc46b"),
    "sql-wasm.js": ("sqljs", "package/dist/sql-wasm.js", 46535, "f1c84000dbc856c9d87f4f3aabc4d3654bd436165db4be3da13751db3a9c20d7"),
    "sql-wasm.wasm": ("sqljs", "package/dist/sql-wasm.wasm", 658410, "38c14f6e379210bc942bdc4ebca44e7bfdb4318ecc1c72ca666a28fdce96670a"),
}

def fetch(url):
    if not url.startswith("https://"):
        raise RuntimeError("somente https")
    with urllib.request.urlopen(url, timeout=120) as r:
        return r.read()

def main(dest="vendor"):
    dest = Path(dest)
    blobs = {k: fetch(u) for k, u in SOURCES.items()}
    out = {}
    for name, (origin, member, size, digest) in FILES.items():
        with tarfile.open(fileobj=io.BytesIO(blobs[origin])) as t:
            f = t.extractfile(member)
            if f is None:
                raise RuntimeError("ausente no tarball: " + member)
            data = f.read()
        if len(data) != size or hashlib.sha256(data).hexdigest() != digest:
            raise RuntimeError("integridade nao confere: " + name)
        out[name] = data
    dest.mkdir(exist_ok=True)
    for name, data in out.items():
        (dest / name).write_bytes(data)
    print(str(len(out)) + " arquivos de execucao verificados por SHA-256.")

if __name__ == "__main__":
    try:
        main(*sys.argv[1:2])
    except Exception as e:
        print("ERRO: " + str(e), file=sys.stderr)
        sys.exit(1)
