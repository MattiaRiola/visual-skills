"""Vista luoghi, emblemi e icone di luoghi: validazione, scelta delle viste, contenuto della pagina."""
import copy
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
SKILLS=ROOT/'skills'
SCRIPT=SKILLS/'ai-companion/scripts/build.py'
from engine import companion, core
from learning.feedback import valid_position

MUSEO=json.loads((ROOT/'examples/museo.json').read_text(encoding='utf8'))


class Places(unittest.TestCase):
    def setUp(self):
        folder=tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.src=Path(folder.name)/'museo.json'
        self.out=self.src.with_suffix('.html')
        self.data=copy.deepcopy(MUSEO)

    def build(self,*flags,ok=True):
        self.src.write_text(json.dumps(self.data),encoding='utf8')
        result=subprocess.run([sys.executable,SCRIPT,self.src,*flags],capture_output=True,text=True)
        self.assertEqual(result.returncode==0,ok,result.stderr)
        self.assertNotIn('Traceback',result.stderr)
        return result.stderr

    def model(self):
        return json.loads(self.out.read_text(encoding='utf8').split('<script id="data" type="application/json">')[1].split('</script>')[0])

    def test_page(self):
        self.build()
        model=self.model()
        self.assertEqual(list(model['views']),['luoghi'])
        self.assertEqual(model['emblems'],{'carr':'hand','clima':'cloud'})
        self.assertEqual(set(model['actors']),set(self.data['actors']))
        self.assertIn('#ground',self.out.read_text(encoding='utf8'))

    def test_errors_say_where(self):
        """Ogni campo nuovo ha un errore che dice dove si trova il problema."""
        view=lambda d:d['views']['luoghi']
        step=lambda d:view(d)['cases'][0]['steps'][1]
        def put(where,key,value):
            def change(d):
                where(d)[key]=value
            return change
        def drop(where,key):
            def change(d):
                where(d).pop(key)
            return change
        first=lambda d:view(d)['places'][0]
        store=lambda d:view(d)['places'][3]
        root=lambda d:d
        cases=[
            (drop(view,'zones'),'manca zones'),(put(view,'zones',[]),'zones'),(put(view,'zones',[['a']]),'[id, nome]'),
            (put(view,'zones',[['fuori','A'],['fuori','B']]),'id ripetuto'),
            (put(view,'zones',[['fuori','A'],['dentro','B'],['altro','C']]),'due zone'),
            (put(view,'gate','nessuno'),'gate · attore sconosciuto nessuno'),(put(view,'gate','corr'),'compare due volte'),
            (put(view,'mappa','x'),'campi sconosciuti: mappa'),(put(view,'refs',[]),'almeno una fonte'),
            (put(view,'refs',['manca']),'fonte sconosciuta manca'),(drop(view,'detail'),'why e detail'),
            (put(view,'note',''),'testo non valido: note'),(put(view,'status',{'par':['idle']}),'status di par'),
            (put(first,'zone','luna'),'contenitore 1 · zona sconosciuta luna'),(put(first,'actor','manca'),'attore sconosciuto manca'),
            (put(first,'x',1),'contenitore 1 · campi sconosciuti'),(put(store,'groups',[{'actors':[]}]),'groups · actors'),
            (put(store,'groups',[{'actors':['res','res']}]),'res compare due volte'),(put(store,'groups',{}),'serve una lista'),
            (put(view,'cases',[]),'cases'),(put(lambda d:view(d)['cases'][0],'icon','ruota'),'caso 1 · icona sconosciuta'),
            (put(lambda d:view(d)['cases'][1],'steps',[]),'caso 2 · steps'),(drop(step,'text'),'caso 1, passo 2 · manca text'),
            (put(step,'notice',['ok']),'caso 1, passo 2 · notice'),(put(step,'status',{'quad':['done','fatto']}),'stato tra work, wait, ok, alert, idle'),
            (put(step,'status',{'manca':['ok','x']}),'manca non è sulla mappa'),
            (put(step,'moves',[['corr','quad','hand']]),'moves: serve'),(put(step,'moves',[['corr','manca','hand','x']]),'manca non è sulla mappa'),
            (put(step,'moves',[['corr','corr','hand','x']]),'coincidono'),(put(step,'moves',[['corr','quad','razzo','x']]),'simbolo sconosciuto razzo'),
            (put(step,'moves',[['corr','quad','hand','x','ferma']]),'può essere solo "stop"'),(put(step,'moves',[['corr','quad','hand','x']]*5),'0-4'),
            (put(root,'emblems',[]),'emblems'),(put(root,'emblems',{'manca':'pc'}),'attore sconosciuto manca'),
            (put(root,'emblems',{'res':'pc'}),'res non è un robot'),(put(root,'emblems',{'carr':'razzo'}),'icona sconosciuta per carr'),
        ]
        for change,message in cases:
            with self.subTest(message):
                data=copy.deepcopy(MUSEO)
                change(data)
                with self.assertRaises(ValueError) as error:
                    companion.validate(data)
                self.assertIn(message,str(error.exception))
        view(self.data)['gate']='nessuno'
        self.assertIn('attore sconosciuto nessuno',self.build(ok=False))

    def test_optional_fields(self):
        """Senza varco, gruppi, spostamenti, stati ed emblemi la vista resta valida; una zona sola basta."""
        view=self.data['views']['luoghi']
        self.data.pop('emblems')
        for key in ('gate','why','detail','note','status'):
            view.pop(key)
        view['zones']=[['sola','Una stanza']]
        view['places']=[{'actor':'res','zone':'sola'},{'actor':'cust','zone':'sola'}]
        view['cases']=[{'label':'A','title':'Un caso','steps':[{'title':'Fermi','text':'Nessuno si muove.','refs':['man']}]}]
        self.build()
        self.assertEqual(set(self.model()['actors']),{'res','cust'})
        self.assertNotIn('emblems',self.model())

    def test_manual_example(self):
        """L'esempio minimo del manuale genera davvero."""
        text=(SKILLS/'ai-companion/references/luoghi.md').read_text(encoding='utf8')
        self.data=json.loads(text.split('```json')[1].split('```')[0])
        self.build()
        self.assertEqual(list(self.model()['views']),['luoghi'])

    def test_entry_and_modes(self):
        full=json.loads((ROOT/'examples/review-completa.json').read_text(encoding='utf8'))
        self.assertEqual(companion.choose(full,'auto')[0],'schema')
        for first in ('schema','luoghi'):
            data=copy.deepcopy(full)
            data['actors'].update(MUSEO['actors'])
            data['sources'].update(MUSEO['sources'])
            views={**data['views'],'luoghi':MUSEO['views']['luoghi']}
            data['views']={first:views.pop(first),**views}
            companion.validate(data)
            self.assertEqual(companion.choose(data,'auto')[0],first)
        self.data=full
        self.build('--mode','schema')
        self.assertNotIn('#ground{',self.out.read_text(encoding='utf8'))
        patch=self.src.with_name('aggiunta.json')
        patch.write_text(json.dumps({'actors':MUSEO['actors'],'sources':MUSEO['sources'],'emblems':MUSEO['emblems'],
                                     'views':MUSEO['views']}),encoding='utf8')
        self.build('--extend',patch)
        self.assertEqual(list(self.model()['views']),['schema','luoghi'])
        self.data=json.loads(self.src.read_text(encoding='utf8'))
        self.assertEqual(self.data['emblems'],MUSEO['emblems'])
        self.build('--mode','storia')
        self.build('--include','luoghi')
        self.assertEqual(list(self.model()['views']),['storia','luoghi'])
        self.build('--mode','luoghi')
        self.assertEqual(list(self.model()['views']),['luoghi'])

    def test_base_profile_refuses(self):
        self.data={'title':'x','goal':'structure','views':{'luoghi':[{'title':'a','text':'b'}]}}
        self.assertIn('profile',self.build(ok=False))

    def test_icons(self):
        graphics=(ROOT/'engine/assets/graphics.js').read_text(encoding='utf8')
        for icon in ('phone','pc','server','router','cloud','disk','handheld','game','film','home'):
            self.assertIn(icon,core.ICONS)
            self.assertIn(f'\n {icon}:[',graphics)

    def test_generated_example(self):
        """La pagina d'esempio versionata è quella che il motore genera oggi."""
        from examples.build import build
        self.assertEqual((ROOT/'examples/museo.html').read_text(encoding='utf8'),build('museo'))

    def test_feedback_positions(self):
        skill='ai-companion'
        for good in ('luoghi-0-0','luoghi-2-3'):
            self.assertTrue(valid_position(skill,'luoghi',good))
        for bad in ('luoghi-0-1','luoghi-1-0','luoghi-1','luoghi-1-2.nodo-1.zoom-1','mappa-0-0'):
            self.assertFalse(valid_position(skill,'luoghi',bad))
        self.assertTrue(valid_position(skill,'dettaglio','luoghi-2-3.nodo-4.zoom-3'))
        self.assertFalse(valid_position('presentazioni-interattive','dettaglio','luoghi-2-3.zoom-1'))
        # I codici delle pagine già distribuite restano leggibili.
        for view,old in (('mappa','mappa-1-3'),('percorso','passo-2-1'),('laboratorio','lab-3-1'),('storia','storia-2')):
            self.assertTrue(valid_position(skill,view,old))


if __name__=='__main__':
    unittest.main()
