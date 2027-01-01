import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from learning import analyze, collect, feedback


class Feedback(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.folder = Path(tmp.name) / 'observations'
        self.folder.mkdir()
        active = patch.object(collect, 'DATA', self.folder)
        active.start()
        self.addCleanup(active.stop)
        self.token = 'ps1:1.4.0:ai-companion:mappa:relazioni:positive'

    def test_isolation(self):
        self.assertEqual(analyze.report(), [])
        for bad in ['ps2', '1.2.private', 'project', 'scena', 'PRIVATE', 'ok']:
            fields = self.token.split(':')
            fields[['ps2','1.2.private','project','scena','PRIVATE','ok'].index(bad)] = bad
            with self.assertRaises(ValueError):
                feedback.receive(':'.join(fields))
        self.assertFalse(list(self.folder.iterdir()))

    def test_contrasting_views_and_versions(self):
        feedback.receive(self.token)
        feedback.receive(self.token)
        feedback.receive('ps1:1.4.0:presentazioni-interattive:scena:relazioni:negative')
        feedback.receive(self.token.replace('1.4.0','1.3.0'))
        before = (self.folder/'map.json').read_bytes()
        groups = analyze.report('map')
        self.assertEqual(len(groups), 2)
        self.assertEqual(groups[0]['engine'], '1.4.0')
        self.assertEqual(len(groups[0]['evidence']), 2)
        self.assertIn('discordanti', analyze.readable(groups))
        self.assertEqual(groups[1]['focus'], 'Conservazione')
        self.assertEqual(before, (self.folder/'map.json').read_bytes())
        self.assertEqual(analyze.report(version='1.3.0'), groups[1:])

    def test_priorities(self):
        collect.collect('ai-companion','json-preview:component+test:python-js-css:both')
        collect.collect('ai-companion','signals:regression:pending:both')
        self.assertEqual(analyze.report()[0]['focus'], 'Rischio')
        self.assertIn('una sola skill',analyze.readable(analyze.report('json-preview')))
        (self.folder/'signals.json').write_text('broken', encoding='utf8')
        self.assertEqual(len(analyze.report('json-preview')),1)
        with self.assertRaises(ValueError):
            analyze.report()

    def test_untrusted_record(self):
        feedback.receive(self.token)
        file = self.folder/'map.json'
        record = json.loads(file.read_text(encoding='utf8'))
        record['evidence'][0]['title'] = 'PRIVATE'
        file.write_text(json.dumps(record), encoding='utf8')
        with self.assertRaises(ValueError):
            analyze.report()

    def test_positions_and_suggestions(self):
        code = 'ps2:1.4.0:ai-companion:dettaglio:visivo-layout:suggestion:'
        for node in [1, 2, 1]:
            feedback.receive(code + f'mappa-1-3.nodo-{node}.zoom-1')
        results = analyze.report('layout')
        self.assertEqual(len(results[0]['evidence']), 2)
        self.assertEqual(results[0]['focus'], 'Evoluzione')
        self.assertIn('mappa-1-3.nodo-2.zoom-1', analyze.readable(results))
        self.assertIn('Vorrei una disposizione diversa', analyze.readable(results))
        for bad in ['../SECRET','mappa-1-3','mappa-1-3.nodo-SECRET.zoom-1',
                    'scena-1.zoom-1','passo-1-2.zoom-9','mappa-0-0.zoom-1:abc']:
            with self.assertRaises(ValueError):
                feedback.receive(code + bad)
        feedback.receive('ps2:1.4.0:presentazioni-interattive:scelta:visivo-icone:positive:scelta-4')
        self.assertEqual(analyze.report('icons')[0]['focus'], 'Conservazione')
