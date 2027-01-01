"""Shared graphics, offline HTML assembly and safe file replacement."""
from contextlib import contextmanager
from datetime import date
import hashlib
import json
import os
from pathlib import Path
import sys
import tempfile

ROOT = Path(__file__).resolve().parent
VERSION = (ROOT / 'VERSION').read_text().strip()
ICONS = set('user team bot personal global project session ticket file git service specialist review rule machine queue lock alert chat hand test wait key ok jira request phone pc server router cloud disk handheld game film home'.split())
# Servizi, oggetti e apparecchi: stesse regole dei luoghi (graphics.js, `sites`).
ICONS |= set('globe tv spy factory door wifi wall wand signpost music brain folder coins chart gear filter play search magnet disc headphones download bridge link mic photo sync bank compass gauge receipt container patch tablet visor printer bulb blind speaker snow plug vacuum paw washer bell'.split())
SIGNALS = set('request ticket chat alert test file git ok hand key lock queue review wait rule user'.split())

def check(condition, message):
    if not condition:
        raise ValueError(message)


def string(value):
    return isinstance(value, str) and bool(value.strip())


def utf8_console():
    """La console di Windows non è UTF-8: senza, frecce e apostrofi fanno fallire print."""
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, 'reconfigure'):
            stream.reconfigure(encoding='utf-8', errors='replace')


@contextmanager
def locked(path):
    """Blocco esclusivo tra processi, su POSIX (flock) e Windows (msvcrt)."""
    with open(path, 'a+b') as lock:
        if os.name == 'nt':
            import msvcrt
            lock.seek(0)
            for attempt in range(1, 13):
                try:
                    # LK_LOCK riprova per circa 10 secondi, poi alza OSError.
                    msvcrt.locking(lock.fileno(), msvcrt.LK_LOCK, 1)
                    break
                except OSError:
                    if attempt == 12:
                        raise
            try:
                yield
            finally:
                lock.seek(0)
                msvcrt.locking(lock.fileno(), msvcrt.LK_UNLCK, 1)
        else:
            import fcntl
            fcntl.flock(lock, fcntl.LOCK_EX)
            yield


def atomic(path, text, mode=None):
    fd,tmp=tempfile.mkstemp(dir=path.parent)
    try:
        with os.fdopen(fd,'w',encoding='utf8') as f:
            f.write(text)
        if mode is not None:
            os.chmod(tmp,mode)
        os.replace(tmp,path)
    finally:
        Path(tmp).unlink(missing_ok=True)



# Presenti in ogni pagina: colori e pulsante del tema, cronologia, versione in fondo.
BASE = ['theme.css', 'theme.js', 'nav.js', 'version.js']


def check_versions(data):
    """Campi facoltativi alla radice: `versions` (dalla più recente) e `custom` (personalizzazioni)."""
    if 'versions' in data:
        rows = data['versions']
        check(isinstance(rows, list) and rows, 'versions · serve una lista con almeno una versione')
        previous = None
        for i, row in enumerate(rows, 1):
            where = f'versions, voce {i}'
            check(isinstance(row, dict) and set(row) == {'version', 'date', 'changes'},
                  where + ' · servono version, date e changes')
            version, day = row['version'], row['date']
            check(string(version) or type(version) is int and version > 0, where + ' · version non valida')
            try:
                valid = isinstance(day, str) and date.fromisoformat(day).isoformat() == day
            except ValueError:
                valid = False
            check(valid, where + ' · date: serve AAAA-MM-GG')
            check(isinstance(row['changes'], list) and row['changes'] and all(map(string, row['changes'])),
                  where + ' · changes: serve una lista di testi')
            if previous:
                check(day <= previous['date'] and version != previous['version'],
                      where + ' · le versioni vanno dalla più recente, senza ripetizioni')
            previous = row
    if 'custom' in data:
        check(isinstance(data['custom'], list) and all(map(string, data['custom'])),
              'custom · serve una lista di testi, uno per personalizzazione')


def page(template, model, scripts, marker):
    def asset(name):
        return (ROOT / 'assets' / name).read_text(encoding='utf8')
    scripts = BASE + scripts
    model = {**model, 'engineVersion': VERSION}
    content = json.dumps(model, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
    # Un modulo .css entra in coda allo stile della pagina, solo dove serve.
    styles = [name for name in scripts if name.endswith('.css')]
    html = asset(template).replace('</style>', ''.join(map(asset, styles)) + '</style>', 1)
    html = html.replace('<style>', '<script>' + asset('theme-head.js').strip() + '</script>\n<style>', 1)
    html = html.replace('/*ENGINE*/', '\n'.join(asset(name) for name in scripts if name not in styles))
    html = html.replace('<!--CONTENT-->', content)
    return html + f'<!-- {marker} {hashlib.sha256(html.encode()).hexdigest()} -->\n'
