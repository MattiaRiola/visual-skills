import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
SKILL = ROOT / 'skills/presentazioni-interattive'


class Presentation(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.src = Path(folder.name) / 'guida.json'
        self.out = self.src.with_suffix('.html')
        self.data = json.loads((SKILL / 'assets/guida.json').read_text(encoding='utf8'))

    def build(self, *args, ok=True):
        self.src.write_text(json.dumps(self.data), encoding='utf8')
        run = subprocess.run([sys.executable, SKILL / 'scripts/build.py', self.src, *args],
                             capture_output=True, text=True)
        self.assertEqual(run.returncode == 0, ok, run.stderr)
        self.assertNotIn('Traceback', run.stderr)

    def test_versions(self):
        self.build('--check')
        self.assertFalse(self.out.exists())
        self.build()
        html = self.out.read_text(encoding='utf8')
        self.assertEqual(html, (ROOT / 'examples/guida.html').read_text(encoding='utf8'))
        model = json.loads(html.split('type="application/json">')[1].split('</script>')[0])
        self.assertEqual(model.pop('engineVersion'), (ROOT / 'engine/VERSION').read_text(encoding='utf8').strip())
        self.assertEqual(model, self.data)
        self.assertNotIn('Codex', html)
        self.data['release']['version'] = '</script><img src=x>'
        self.build()
        self.assertNotIn('<img src=x>', self.out.read_text(encoding='utf8'))

    def test_legacy_and_manual(self):
        self.data.pop('release')
        for s in self.data['scenes']:
            s.pop('services')
        self.build()
        self.out.write_text('modifica manuale', encoding='utf8')
        self.build(ok=False)
        self.assertEqual(self.out.read_text(encoding='utf8'), 'modifica manuale')

    def test_bad_release(self):
        for bad in [{}, {'version':' '}, {'version':'1','services':{'x':2}}]:
            self.data['release'] = bad
            self.build(ok=False)

    def test_invalid_scene(self):
        scene = self.data['scenes'][0]
        for k, v in [('services',['unknown']), ('from','missing'), ('signal','bad')]:
            old, scene[k] = scene[k], v
            self.build(ok=False)
            scene[k] = old
        self.data['scenes'][3]['choices'][1].pop('ok')
        self.build('--check', ok=False)
        self.assertFalse(self.out.exists())
