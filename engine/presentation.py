"""Generate an offline team guide from project-owned JSON."""
import argparse
import hashlib
import json
from pathlib import Path

from .core import ICONS, SIGNALS, atomic, check, check_versions, page, string

SCRIPTS = ['panel.css', 'panel.js', 'graphics.js', 'presentation.js']


def fields(obj, names, context):
    for key in names.split():
        check(string(obj.get(key)), f'{context} · manca {key}')


def validate(data):
    fields(data, 'name record initial', 'Guida')
    check_versions(data)
    release = data.get('release', {})
    check(isinstance(release, dict) and set(release) <= {'version', 'services'},
          'Usa release.version e release.services')
    if 'release' in data:
        fields(release, 'version', 'release')
    services = release.get('services', {})
    check(isinstance(services, dict) and all(string(k) and string(v) for k, v in services.items()),
          'Specifica nome e versione per ogni servizio')
    nodes = data.get('nodes')
    check(isinstance(nodes, dict) and nodes, 'Nodi mancanti')
    for key, n in nodes.items():
        check(string(key) and isinstance(n, list) and len(n) in (3, 4)
              and all(map(string, n)) and n[1] in ICONS
              and (len(n) == 3 or n[3] in ('alt', 'third')), 'Nodo non valido · ' + key)
    scenes = data.get('scenes')
    check(isinstance(scenes, list) and scenes, 'Scene mancanti')
    for i, scene in enumerate(scenes, 1):
        where = f'Scena {i}'
        fields(scene, 'phase title intro from to kind signal message work detail', where)
        refs = scene.get('services', [])
        check(isinstance(refs, list) and all(string(k) and k in services for k in refs)
              and len(refs) == len(set(refs)), where + ' · servizi sconosciuti o ripetuti')
        a, b = scene['from'], scene['to']
        check(a in nodes and b in nodes and a != b and scene['signal'] in SIGNALS,
              where + ' · verifica attori e segnale')
        if 'choices' not in scene:
            fields(scene, 'state', where)
            continue
        choices = scene['choices']
        check('state' not in scene and isinstance(choices, list) and len(choices) >= 2,
              where + ' · specifica almeno due scelte al posto di state')
        for choice in choices:
            fields(choice, 'label result', where)
            check(type(choice.get('ok', False)) is bool, where + ' · ok richiede un booleano')
        check(sum(c.get('ok', False) for c in choices) == 1, where + ' · attesa una scelta corretta')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('--check', action='store_true', help='Validate without writing')
    args = parser.parse_args()
    src = args.source.absolute()
    out = src.with_suffix('.html')
    check(src.suffix == '.json' and not src.is_symlink() and not out.is_symlink(),
          'Usa file regolari con sorgente .json')
    data = json.loads(src.read_text(encoding='utf-8-sig'))
    validate(data)
    if out.exists():
        body, _, stamp = out.read_text(encoding='utf8').rpartition('<!-- presentation ')
        check(stamp == hashlib.sha256(body.encode()).hexdigest() + ' -->\n',
              'Pagina esterna o modificata manualmente. Usa un nuovo nome.')
    html = page('presentation.html', data, SCRIPTS, 'presentation')
    if not args.check:
        atomic(out, html)
    print(len(data['scenes']), 'scene', out)
