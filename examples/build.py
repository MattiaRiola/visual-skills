"""Rigenera tutte le pagine di esempio: festival, museo e rifugio (profilo review), biblioteca (presentazione)."""
import json
from pathlib import Path
import sys

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from engine import companion, core, presentation
from learning.page import page

GUIDE = HERE.parent / 'skills/presentazioni-interattive/assets/guida.json'


def build(name='review-completa'):
    source = HERE / f'{name}.json'
    data = json.loads(source.read_text(encoding='utf8'))
    companion.validate(data)
    original = companion.page
    try:
        companion.page = page
        return companion.render(data, companion.choose(data, 'auto'), source)
    finally:
        companion.page = original


def guide():
    data = json.loads(GUIDE.read_text(encoding='utf8'))
    presentation.validate(data)
    return page('presentation.html', data, presentation.SCRIPTS, 'presentation')


if __name__ == '__main__':
    for name in ('review-completa', 'museo', 'rifugio'):
        core.atomic(HERE / f'{name}.html', build(name))
    core.atomic(HERE / 'guida.html', guide())
