"""Versioni e personalizzazioni in fondo alla pagina: facoltative, controllate, uguali per le due skill."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
SKILLS = ROOT / 'skills'
SOURCES = {'ai-companion': [ROOT / 'examples/conflitto.json', ROOT / 'examples/museo.json'],
           'presentazioni-interattive': [SKILLS / 'presentazioni-interattive/assets/guida.json']}
GOOD = [{'version': 2, 'date': '2026-12-31', 'changes': ['Aggiunta una scena']},
        {'version': 1, 'date': '2026-12-01', 'changes': ['Prima stesura']}]


class Versions(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name)

    def build(self, skill, source, ok=True, **extra):
        data = json.loads(source.read_text(encoding='utf8')) | extra
        src = self.folder / source.name
        src.write_text(json.dumps(data), encoding='utf8')
        run = subprocess.run([sys.executable, SKILLS / skill / 'scripts/build.py', src], capture_output=True, text=True)
        self.assertEqual(run.returncode == 0, ok, run.stderr)
        self.assertNotIn('Traceback', run.stderr)
        if ok:
            html = src.with_suffix('.html').read_text(encoding='utf8')
            return json.loads(html.split('type="application/json">')[1].split('</script>')[0])
        return run.stderr

    def each(self):
        for skill, sources in SOURCES.items():
            for source in sources:
                with self.subTest(skill=skill, source=source.name):
                    yield skill, source

    def test_optional(self):
        for skill, source in self.each():
            model = self.build(skill, source)
            self.assertNotIn('versions', model)
            self.assertEqual(model['engineVersion'], (ROOT / 'engine/VERSION').read_text(encoding='utf8').strip())
            model = self.build(skill, source, versions=GOOD, custom=['Una mappa in più'])
            self.assertEqual((model['versions'], model['custom']), (GOOD, ['Una mappa in più']))

    def test_errors(self):
        first, second = GOOD
        bad = [[], [{'version': 1}], [first | {'date': '31/12/2026'}], [first | {'date': '20261231'}],
               [first | {'version': 0}], [first | {'version': True}], [first | {'changes': []}],
               [second, first], [first, first]]
        for skill, source in self.each():
            for rows in bad:
                self.assertIn('version', self.build(skill, source, ok=False, versions=rows))
            self.assertIn('custom', self.build(skill, source, ok=False, custom=['']))


if __name__ == '__main__':
    unittest.main()
