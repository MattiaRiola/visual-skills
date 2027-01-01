from concurrent.futures import ThreadPoolExecutor
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
C, P = 'ai-companion', 'presentazioni-interattive'


class Collection(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.tools = self.root / 'repo'
        for folder in ('engine', 'learning'):
            shutil.copytree(ROOT / folder, self.tools / folder,
                            ignore=shutil.ignore_patterns('__pycache__'))
        for skill in (C, P):
            shutil.copytree(ROOT / 'skills' / skill, self.root / 'repo/skills' / skill,
                            ignore=shutil.ignore_patterns('__pycache__'))
        self.log = self.root / 'data'
        self.log.mkdir()
        self.src = self.root / 'private-example.json'

    def invoke(self, skill, *args, ok=True):
        cmd = self.root / 'repo/skills' / skill / 'scripts/build.py'
        result = subprocess.run([sys.executable, cmd, *args], text=True, capture_output=True,
                                env=dict(os.environ, VISUAL_SKILLS_DATA=str(self.log)))
        self.assertEqual(result.returncode == 0, ok, result.stderr)
        self.assertNotIn('Traceback', result.stderr)
        return result

    def test_build_and_feedback(self):
        self.src.write_text(json.dumps(dict(title='PRIVATE', goal='brief',
            views={'essenziale':[dict(title='PRIVATE', text='PRIVATE')]})), encoding='utf8')
        self.invoke(C, self.src)
        self.assertFalse(list(self.log.iterdir()))
        self.invoke(C, self.src, '--observe', 'zoom:positive:preserve:both', '--check')
        self.assertFalse(list(self.log.iterdir()))
        out = self.src.with_suffix('.html')
        original = out.read_bytes()
        self.invoke(C, self.src, '--observe', 'zoom:positive:preserve:both')
        self.assertEqual(original, out.read_bytes())
        self.invoke(P, '--observe', 'zoom:negative+visual:css:both',
                    '--observe', 'context:loss+instructions:clarify:both')
        self.assertFalse(any('PRIVATE' in f.read_text(encoding='utf8') or 'private-example' in f.read_text(encoding='utf8')
                             for f in self.log.glob('*.json')))
        self.assertEqual(len(json.loads((self.log/'zoom.json').read_text(encoding='utf8'))['evidence']), 2)
        self.assertEqual(original, out.read_bytes())

    def test_no_arbitrary_text(self):
        for bad in ['../PRIVATE:test:css:both', 'zoom:PRIVATE:css:both',
                    'zoom:test:PRIVATE:both', 'zoom:test:css:PRIVATE']:
            result = self.invoke(P, '--observe', bad, ok=False)
            self.assertNotIn('PRIVATE', result.stderr)
        self.assertFalse(list(self.log.iterdir()))

    def test_concurrent_dedup(self):
        def send(i):
            tags = 'test+regression' if i < 4 else 'regression+test'
            self.invoke([C,P][i%2], '--observe', 'navigation:'+tags+':retry:both')
        with ThreadPoolExecutor(max_workers=4) as pool:
            list(pool.map(send, range(8)))
        path = self.log / 'navigation.json'
        events = json.loads(path.read_text(encoding='utf8'))['evidence']
        self.assertEqual(len(events), 2)
        self.assertEqual({e['skill'] for e in events}, {C,P})
        before = path.stat().st_mtime_ns
        send(0)
        self.assertEqual(before, path.stat().st_mtime_ns)

    def repository(self):
        return {str(f.relative_to(self.root)): f.read_bytes()
                for f in (self.root / 'repo').rglob('*') if f.is_file()}

    def test_normal_use_records_nothing(self):
        before = self.repository()
        data = json.loads((ROOT/'skills'/P/'assets/guida.json').read_text(encoding='utf8'))
        self.src.write_text(json.dumps(data), encoding='utf8')
        self.invoke(P, self.src)
        # I due errori di validazione che il generatore registrava da solo.
        data['scenes'][3]['choices'][0]['ok'] = True
        self.src.write_text(json.dumps(data), encoding='utf8')
        self.invoke(P, self.src, ok=False)
        data = json.loads((ROOT/'docs/architecture/architecture.json').read_text(encoding='utf8'))
        data['views']['storia'][0]['variants'][0]['columns'] = [['ai']]*4
        self.src = self.root / 'grid.json'
        self.src.write_text(json.dumps(data), encoding='utf8')
        self.invoke(C, self.src, ok=False)
        self.assertFalse(list(self.log.iterdir()))
        self.invoke(C, '--observe', 'zoom:positive:preserve:both')
        self.assertTrue((self.log/'zoom.json').exists())
        self.assertEqual(before, self.repository())

    def test_skill_link(self):
        """La cartella delle skill può essere un link: la radice si trova dal percorso reale."""
        link = self.root / 'claude-skills'
        try:
            link.symlink_to(self.root / 'repo/skills', target_is_directory=True)
        except OSError:
            self.skipTest('link simbolici non disponibili')
        self.src.write_bytes((ROOT/'skills'/P/'assets/guida.json').read_bytes())
        result = subprocess.run([sys.executable, link/P/'scripts/build.py', self.src],
                                capture_output=True, text=True, cwd=self.root)
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_failure_does_not_destroy_page_or_record(self):
        path = self.log/'signals.json'
        path.write_text('broken', encoding='utf8')
        self.src.write_bytes((ROOT/'skills'/P/'assets/guida.json').read_bytes())
        result = self.invoke(P, self.src, '--observe', 'signals:test:pending:both')
        self.assertIn('non registrata', result.stderr)
        self.assertTrue(self.src.with_suffix('.html').exists())
        self.assertEqual(path.read_text(encoding='utf8'), 'broken')
