"""Nella pagina restano solo i link web."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / 'skills/ai-companion/scripts/build.py'


class Links(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name)

    def build(self, data):
        source = self.folder / 'pagina.json'
        source.write_text(json.dumps(data), encoding='utf8')
        result = subprocess.run([sys.executable, SCRIPT, source], capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stderr)
        html = source.with_suffix('.html').read_text(encoding='utf8')
        self.assertNotIn('file:/', html)
        self.assertNotIn(str(self.folder), html)
        return json.loads(html.split('type="application/json">')[1].split('</script>')[0])['sources']

    def test_base_profile(self):
        sources = self.build(dict(title='T', goal='brief', sources={
            'web': ['Sito · uno', 'https://example.org/a'],
            'local': ['Nota · due', 'file:///home/qualcuno/nota.md'],
            'none': ['Messaggio']},
            views={'essenziale': [dict(title='T', text='x', refs=['web', 'local', 'none'])]}))
        self.assertEqual(sources, {'web': ['Sito · uno', 'https://example.org/a'],
                                   'local': ['Nota · due'], 'none': ['Messaggio']})

    def test_review_profile(self):
        data = json.loads((ROOT / 'examples/review-completa.json').read_text(encoding='utf8'))
        first, second, third = list(data['sources'])[:3]
        data['sources'][first][1] = 'file:///home/qualcuno/nota.md#due'
        data['sources'][second][1] = 'note/procedura.md'
        data['sources'][third][1] = 'https://example.org/b'
        sources = self.build(data)
        for key, url in ((first, ''), (second, ''), (third, 'https://example.org/b')):
            title, _, note = data['sources'][key]
            self.assertEqual(sources[key], [title, url, note])


if __name__ == '__main__':
    unittest.main()
