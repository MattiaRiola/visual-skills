"""Public examples must work independently of their checkout location."""
import json
from pathlib import Path
import unittest
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]


class PortableExamples(unittest.TestCase):
    def test_local_sources(self):
        for relative in ('examples/review-completa.json', 'docs/architecture/architecture.json'):
            src = ROOT / relative
            data = json.loads(src.read_text(encoding='utf8'))
            for title, ref, _ in data['sources'].values():
                with self.subTest(page=relative, source=title):
                    parsed = urlsplit(ref)
                    self.assertFalse(parsed.scheme or parsed.netloc or parsed.path.startswith('/'))
                    target = (src.parent / parsed.path).resolve()
                    self.assertIn(ROOT, target.parents)
                    self.assertTrue(target.is_file(), ref)
                    if parsed.fragment:
                        self.assertIn('id="' + parsed.fragment + '"', target.read_text(encoding='utf8'))

    def test_rendered_sources(self):
        for html in ('examples/review-completa.html', 'docs/architecture/index.html'):
            page = (ROOT / html).read_text(encoding='utf8')
            model = json.loads(page.split('<script id="data" type="application/json">')[1].split('</script>')[0])
            src = json.loads((ROOT / html).with_name(model['source']).read_text(encoding='utf8'))
            for key, ref in model['sources'].items():
                title, _, note = src['sources'][key]
                self.assertEqual(ref, [title, '', note])
