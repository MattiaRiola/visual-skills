"""Blocco dei file: ramo POSIX reale, ramo Windows con un msvcrt finto."""
import os
from pathlib import Path
import sys
import tempfile
import types
import unittest
from unittest.mock import patch

from engine import core


class Lock(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name) / '.lock'

    def test_reentry_after_release(self):
        for _ in range(2):
            with core.locked(self.path):
                pass

    def windows(self, failures):
        calls = []

        def locking(fd, mode, size):
            calls.append((mode, size))
            if mode == 1 and len(calls) <= failures:
                raise OSError('occupato')

        fake = types.SimpleNamespace(LK_LOCK=1, LK_UNLCK=0, locking=locking)
        lock_path = str(self.path)
        with patch.dict(sys.modules, {'msvcrt': fake}), patch.object(os, 'name', 'nt'):
            with core.locked(lock_path):
                pass
        return calls

    def test_windows_retries_then_releases(self):
        self.assertEqual(self.windows(2), [(1, 1), (1, 1), (1, 1), (0, 1)])

    def test_windows_gives_up(self):
        with self.assertRaises(OSError):
            self.windows(100)

    def test_no_posix_only_import_at_top_level(self):
        for folder in ('engine', 'learning'):
            for file in (core.ROOT.parent / folder).glob('*.py'):
                self.assertNotIn('\nimport fcntl', file.read_text(encoding='utf8'), file)


if __name__ == '__main__':
    unittest.main()
