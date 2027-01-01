"""Le pagine nel repository sono esattamente quelle generate dai sorgenti: niente modifiche a mano né codice nascosto."""
from pathlib import Path
import runpy
import unittest

ROOT = Path(__file__).resolve().parents[1]
MANUAL = {'examples/festival.html'}


class Generated(unittest.TestCase):
    def test_pages_match_sources(self):
        examples = runpy.run_path(str(ROOT / 'examples/build.py'))
        pages = {f'examples/{name}.html': examples['build'](name) for name in ('review-completa', 'museo', 'rifugio')}
        pages['examples/guida.html'] = examples['guide']()
        pages['docs/architecture/index.html'] = runpy.run_path(str(ROOT / 'docs/architecture/build.py'))['build']()
        for name, page in pages.items():
            with self.subTest(name):
                self.assertTrue((ROOT / name).read_text(encoding='utf8') == page, name + ': rigenera la pagina')
        known = {f.relative_to(ROOT).as_posix() for folder in ('examples', 'docs') for f in (ROOT / folder).rglob('*.html')}
        self.assertEqual(known, set(pages) | MANUAL)


if __name__ == '__main__':
    unittest.main()
