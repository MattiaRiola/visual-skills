"""Offline feedback layer for the two CLI processes, outside the graphics engine."""
import hashlib
import json
from pathlib import Path
from engine import core
from .feedback import ASPECTS, SKILLS


def page(template, model, scripts, marker):
    original = core.page(template, model, scripts, marker)
    body, sep, _ = original.rpartition('<!-- ' + marker + ' ')
    if not sep or not body.rstrip().endswith('</script></html>'):
        raise ValueError('Verifica il punto di integrazione del feedback')
    skill = SKILLS[1] if template == 'presentation.html' else SKILLS[0]
    settings = json.dumps([core.VERSION, skill, template, ASPECTS], ensure_ascii=False)
    js = Path(__file__).with_name('feedback.js').read_text(encoding='utf8')
    body = body.rsplit('</html>', 1)[0] + '<script>\n' + js.replace('/*SETTINGS*/', settings) + '</script></html>\n'
    return body + sep + hashlib.sha256(body.encode()).hexdigest() + ' -->\n'
