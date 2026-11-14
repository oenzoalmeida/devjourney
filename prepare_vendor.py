#!/usr/bin/env python3
"""Verify and expand the vendored runtime bundle locally. Never downloads files."""
import hashlib
import json
from pathlib import Path
import zipfile

BUNDLE_SHA256 = "884660e289d26e6cd87425fb98e9c1444708cdcd8062a074922a64018796a4fc"

def prepare(root=None):
    root = Path(root) if root is not None else Path(__file__).resolve().parent
    vendor = root / 'vendor'
    bundles = list(vendor.glob('*devjourney-runtimes.zip'))
    if len(bundles) != 1:
        raise RuntimeError('Mantenha exatamente um arquivo *devjourney-runtimes.zip em vendor/.')
    archive = bundles[0]
    if hashlib.sha256(archive.read_bytes()).hexdigest() != BUNDLE_SHA256:
        raise RuntimeError('SHA-256 do pacote de interpretadores não confere. Nada foi extraído.')
    with zipfile.ZipFile(archive) as z:
        manifest_bytes = z.read('manifest.json')
        manifest = json.loads(manifest_bytes)
        entries = manifest['files']
        names = [item['file'] for item in entries]
        if len(set(names)) != len(names) or set(z.namelist()) != set(names + ['manifest.json']):
            raise RuntimeError('Lista de arquivos do pacote é inválida.')
        if sum(item['bytes'] for item in entries) > 20000000:
            raise RuntimeError('Tamanho expandido não permitido.')
        payload = []
        for item in entries:
            name = item['file']
            if Path(name).name != name or name in ('.', '..') or '/' in name or '\\' in name:
                raise RuntimeError('Caminho inválido no pacote.')
            data = z.read(name)
            if len(data) != item['bytes'] or hashlib.sha256(data).hexdigest() != item['sha256']:
                raise RuntimeError('Integridade não confere: ' + name)
            payload.append((name, data))
        payload.append(('manifest.json', manifest_bytes))
        for name, data in payload:
            target = vendor / name
            if target.is_symlink():
                raise RuntimeError('Não sobrescrever link simbólico: ' + name)
            if not target.exists() or target.read_bytes() != data:
                temp = vendor / ('.' + name + '.tmp')
                if temp.is_symlink():
                    raise RuntimeError('Arquivo temporário é link simbólico.')
                temp.write_bytes(data)
                temp.replace(target)
    return len(payload)

if __name__ == '__main__':
    print(str(prepare()) + ' arquivos verificados e preparados, sem rede.')
