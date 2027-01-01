import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT=Path(__file__).resolve().parents[1]
SKILLS=ROOT/'skills'
SCRIPT=SKILLS/'ai-companion/scripts/build.py'


class Companion(unittest.TestCase):
    def setUp(self):
        folder=tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder=Path(folder.name)
        for f in (ROOT/'examples').glob('*.json'):
            shutil.copy(f,self.folder)
        self.src=self.folder/'conflitto.json'
        self.out=self.src.with_suffix('.html')

    def build(self,*flags,ok=True):
        result=subprocess.run([sys.executable,SCRIPT,self.src,*flags],capture_output=True,text=True)
        self.assertEqual(result.returncode==0,ok,result.stderr)
        self.assertNotIn('Traceback',result.stderr)

    def data(self):
        return json.loads(self.out.read_text(encoding='utf8').split('<script id="data" type="application/json">')[1].split('</script>')[0])

    def test_review_coverage(self):
        self.src.write_bytes((self.folder/'review-completa.json').read_bytes())
        self.build()
        data=self.data()
        maps=data['views']['schema']
        self.assertEqual(len(maps['layout']),3)
        self.assertEqual(len(maps['cases']),4)
        self.assertEqual(len(data['sources']),12)
        self.assertEqual(len(data['views']['storia']),17)
        self.assertEqual(sum(len(s['variants']) for s in data['views']['storia']),38)
        self.assertEqual(len(data['views']['simula']['lines']),2)
        for key in ('schema','simula','storia'):
            self.build('--mode',key)
            self.assertEqual(list(self.data()['views']),[key])

    def test_review_missing_branch(self):
        d=json.loads((self.folder/'review-completa.json').read_text(encoding='utf8'))
        d['views']['schema']['cases'][0]['outcomes'].pop()
        self.src.write_text(json.dumps(d),encoding='utf8')
        self.build(ok=False)

    def test_review_layout_with_custom_data(self):
        manual=(SKILLS/'ai-companion/references/review.md').read_text(encoding='utf8')
        d=json.loads(manual.split('```json')[1].split('```')[0])
        plan=d['views']['schema']['layout'][0]
        plan['columns']=8
        plan['nodes'][1][-1]=8
        plan['nodes'][0][-1]=2
        for n in range(3):
            plan['nodes'].append(['writer'+str(n),'p',1,3+2*n,2])
        self.src.write_text(json.dumps(d),encoding='utf8')
        self.build()
        self.assertNotIn('VAR-12',self.out.read_text(encoding='utf8'))
        self.assertNotIn('Elio',self.out.read_text(encoding='utf8'))
        plan['nodes'][0][-1]=3
        self.src.write_text(json.dumps(d),encoding='utf8')
        self.build(ok=False)

    def test_review_story_example_and_labels(self):
        """Gli esempi del manuale bastano a generare; le etichette si cambiano solo con chiavi note."""
        manual=(SKILLS/'ai-companion/references/review.md').read_text(encoding='utf8')
        first,step=[json.loads(part.split('```')[0]) for part in manual.split('```json')[1:3]]
        first['views']['storia']=[step]
        first['labels']={'read':'Vai alla storia'}
        self.src.write_text(json.dumps(first),encoding='utf8')
        self.build()
        self.assertEqual(self.data()['labels'],{'read':'Vai alla storia'})
        first['labels']={'altro':'x'}
        self.src.write_text(json.dumps(first),encoding='utf8')
        self.build(ok=False)

    def test_primary(self):
        self.build()
        self.assertEqual(list(self.data()['views']),['schema'])
        self.assertNotIn('assistant',self.data()['actors'])
        self.build('--mode','storia')
        self.assertEqual(list(self.data()['views']),['storia'])
        self.build('--include','simula')
        self.assertEqual(list(self.data()['views']),['storia','simula'])
        self.build('--mode','completo')
        self.assertEqual(len(self.data()['views']),3)

    def test_goals(self):
        d=json.loads(self.src.read_text(encoding='utf8'))
        d['goal']='process'
        d['also']=['schema']
        self.src.write_text(json.dumps(d),encoding='utf8')
        self.build('--mode','auto')
        self.assertEqual(list(self.data()['views']),['storia','schema'])
        d['goal']='decision'
        d.pop('also')
        self.src.write_text(json.dumps(d),encoding='utf8')
        self.build('--mode','auto')
        self.assertEqual(list(self.data()['views']),['simula'])

    def test_extend(self):
        self.src.write_bytes((self.folder/'ripresa.json').read_bytes())
        self.build()
        first=self.data()['views']['essenziale']
        self.assertNotIn('function sprite',self.out.read_text(encoding='utf8'))
        args=['--extend',self.folder/'estensione.json']
        self.build(*args,'--check')
        self.assertNotIn('storia',self.data()['views'])
        self.build(*args)
        self.build()
        self.assertEqual(self.data()['views']['essenziale'],first)
        self.assertIn('storia',self.data()['views'])
        previous=self.src.read_bytes(),self.out.read_bytes()
        self.build(*args,ok=False)
        self.assertEqual(previous,(self.src.read_bytes(),self.out.read_bytes()))

    def test_manual_changes(self):
        self.build()
        self.out.write_text('<p>Manuale</p>',encoding='utf8')
        self.build(ok=False)
        self.assertEqual(self.out.read_text(encoding='utf8'),'<p>Manuale</p>')

    def test_escaping(self):
        d=json.loads(self.src.read_text(encoding='utf8'))
        d['title']='</script><img src=x>'
        self.src.write_text(json.dumps(d),encoding='utf8')
        self.build()
        self.assertNotIn(d['title'],self.out.read_text(encoding='utf8'))
        self.assertEqual(d['title'],self.data()['title'])

    def test_invalid_inputs(self):
        for key,value in [('refs',['missing']),('status',{'x':'ok'}),('nodes',[['m','m']]),
                          ('edges',[['m','owner','bad']]),('chart',[['x',101]]),('choices',[['x',99]])]:
            d=json.loads((ROOT/'examples/conflitto.json').read_text(encoding='utf8'))
            d['views']['schema'][0][key]=value
            self.src.write_text(json.dumps(d),encoding='utf8')
            self.build(ok=False)

        d=json.loads((ROOT/'examples/conflitto.json').read_text(encoding='utf8'))
        d['sources']['case'].append('javascript:alert(1)')
        self.src.write_text(json.dumps(d),encoding='utf8')
        self.build(ok=False)
        self.assertFalse(self.out.exists())


if __name__=='__main__':
    unittest.main()
