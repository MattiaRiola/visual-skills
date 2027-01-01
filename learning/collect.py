"""Local observations for skill invocations. No page content crosses this boundary."""
from functools import lru_cache
import json
import os
from pathlib import Path
import re
import sys

from engine.core import VERSION, atomic, locked, utf8_console

HOME = Path(__file__).resolve().parent
# I dati raccolti stanno fuori dal repository: qui dentro c'è solo il catalogo dei temi.
DATA = Path(os.environ.get('VISUAL_SKILLS_DATA') or Path.home() / '.local/share/visual-skills/osservazioni')
SKILLS = ('ai-companion', 'presentazioni-interattive')
TYPES = set('missing custom schema positive negative suggestion loss visual component instructions regression test'.split())
ACTIONS = set('python-js-css js-css css js python html split simplify omit native preserve clarify retry blocked pending'.split())
REUSE = {'both', 'companion', 'presentation', 'specific', 'unknown'}


@lru_cache(maxsize=1)
def topics():
    return json.loads((HOME / 'topics.json').read_text(encoding='utf8'))


def parse(code):
    # All persisted strings come from the local vocabulary, never raw arguments.
    parts = code.split(':')
    if len(parts) != 4:
        raise ValueError('Atteso tema:tipi:soluzione:riuso')
    topic, kinds, action, reuse = parts
    tags = sorted(set(kinds.split('+')))
    catalog = topics()
    if (topic not in catalog or not set(tags) <= TYPES or action not in ACTIONS
            or reuse not in REUSE or not re.fullmatch('[a-z0-9-]+', topic)):
        raise ValueError('Codice osservazione non ammesso. Consulta learning/README.md')
    return topic, catalog[topic], dict(types=tags, solution=action, reuse=reuse)


def record(skill, event, *, engine=VERSION):
    topic, description, signal = event
    if skill not in SKILLS or not re.fullmatch(r'[0-9]+\.[0-9]+\.[0-9]+', engine):
        raise ValueError('Skill o versione non riconosciuta')
    DATA.mkdir(parents=True, exist_ok=True)
    path = DATA / (topic + '.json')
    with locked(DATA / '.lock'):
        if path.is_symlink():
            raise ValueError('Percorso del registro non valido')
        data = (json.loads(path.read_text(encoding='utf8')) if path.exists()
                else dict(topic=topic, need=description[0], constraint=description[1], evidence=[]))
        if data['topic'] != topic or not isinstance(data['evidence'], list):
            raise ValueError('Registro incoerente')
        item = dict(engine=engine, skill=skill, **signal)
        if item in data['evidence']:
            return
        data['evidence'].append(item)
        atomic(path, json.dumps(data, ensure_ascii=False, indent=2) + '\n')


def collect(skill, code):
    try:
        record(skill, parse(code))
    except (OSError, ValueError, TypeError, KeyError, IndexError):
        print('Osservazione non registrata. Verifica i codici e la cartella dei dati.', file=sys.stderr)
        return False
    return True


def run(skill, build):
    utf8_console()
    args = sys.argv[1:]
    codes = []
    while '--observe' in args:
        i = args.index('--observe')
        if i + 1 == len(args):
            raise ValueError('Manca il codice di osservazione')
        codes.append(args[i+1])
        del args[i:i+2]
    if '--help' in args or '-h' in args:
        print('Opzione skill: --observe tema:tipi:soluzione:riuso (ripetibile anche senza file)')
    dry = any(k in args for k in ('--check', '--help', '-h', '--c', '--ch', '--che', '--chec'))
    if args or not codes:
        sys.argv[1:] = args
        build()
    if not dry:
        for code in codes:
            if not collect(skill, code) and not args:
                raise SystemExit(1)
