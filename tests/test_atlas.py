"""Vista livelli: errori che dicono dove, contenuto della pagina, posizioni del feedback, icone."""
import copy
import json
from pathlib import Path
import re
import sys
import unittest

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from engine import companion, core
from learning.feedback import valid_position

RIFUGIO=json.loads((ROOT/'examples/rifugio.json').read_text(encoding='utf8'))


class Atlas(unittest.TestCase):
    def setUp(self):
        self.data=copy.deepcopy(RIFUGIO)
        self.view=self.data['views']['livelli']

    def html(self,modes=None):
        companion.validate(self.data)
        return companion.render(self.data,modes or companion.choose(self.data,'auto'),Path('rifugio.json'))

    def test_page(self):
        html=self.html()
        model=json.loads(html.split('<script id="data" type="application/json">')[1].split('</script>')[0])
        self.assertEqual(list(model['views']),['livelli'])
        self.assertEqual(set(model['actors']),set(self.view['nodes']))
        self.assertEqual(model['views']['livelli'],self.view)
        self.assertEqual(model['sources']['q'][1],'')
        self.assertIn('#atlasField{',html)
        self.assertNotIn('#ground{',html)
        self.assertEqual(html.count('function router('),1)

    def test_optional_parts(self):
        """Senza versioni, percorsi, schede e fonti la vista resta valida."""
        nodes={'fuori':{},'escursionista':{'in':'fuori','state':'ok'},'router':{}}
        self.data['views']['livelli']=dict(title='T',text='T',root='Tutto',nodes=nodes,links=[['escursionista','router','sito']])
        self.assertIn('escursionista',self.html())

    def test_with_places(self):
        """Le due mappe stanno nella stessa pagina e condividono le linee."""
        museo=json.loads((ROOT/'examples/museo.json').read_text(encoding='utf8'))
        self.data['actors'].update(museo['actors']);self.data['sources'].update(museo['sources'])
        self.data['views']['luoghi']=museo['views']['luoghi']
        self.assertEqual(self.html().count('function router('),1)

    def test_errors_say_where(self):
        def put(path,value):
            def change(view):
                *head,last=path
                for key in head:
                    view=view[key]
                if value is None:
                    del view[last]
                else:
                    view[last]=value
            return change
        cases=[
            (put(['root'],None),'manca root'),
            (put(['colore'],'x'),'campi sconosciuti: colore'),
            (put(['refs'],['z']),'fonte sconosciuta z'),
            (put(['compare',1,'id'],'oggi'),'compare, voce 2 · id'),
            (put(['words'],{'boh':'x'}),'campi sconosciuti: boh'),
            (put(['nodes','ignoto'],{}),'nodes, ignoto · attore sconosciuto'),
            (put(['nodes','vento','in'],'ignoto'),'nodes, vento · in'),
            (put(['nodes','ospiti','in'],{'oggi':None}),'nodes, ospiti · in: serve un valore per ogni versione'),
            (put(['nodes','stazione','in'],'sensori'),'contiene sé stesso'),
            (put(['nodes','stazione','in'],{'oggi':'','proposta':None}),'che non c’è nella versione proposta'),
            (put(['nodes','vento','state'],'rosso'),'nodes, vento · state'),
            (put(['nodes','vento','state'],{'domani':'ok'}),'versione sconosciuta: domani'),
            (put(['zones'],[['a','A'],['a','B']]),'zones, voce 2'),
            (put(['zones'],[['fuori','A'],['quota','B'],['c','C'],['d','D']]),'al massimo tre'),
            (put(['nodes','fuori','zone'],'boh'),'nodes, fuori · zone'),
            (put(['nodes','fuori','zone'],None),'nodes, fuori · manca zone'),
            (put(['nodes','router','zone'],'fuori'),'gate · il varco sta sul confine'),
            (put(['gate'],'vento'),'gate · serve un componente del livello più alto'),
            (put(['links',0,3],{'main':'sì'}),'links, voce 1 · main'),
            (put(['links',0,1],'ignoto'),'links, voce 1 · componente sconosciuto ignoto'),
            (put(['links',0],['escursionista','ospiti','x']),'links, voce 1 · ospiti non c’è nella versione oggi'),
            (put(['links',0],['vento','vento','x']),'partenza e arrivo coincidono'),
            (put(['links',0,3],{'kind':'boh'}),'links, voce 1 · kind'),
            (put(['paths',0,'steps'],{'oggi':[]}),'percorso 1 · steps'),
            (put(['paths',0,'steps','oggi',1,3],'boh'),'percorso 1, passo 2 (oggi) · esito'),
            (put(['sheets',0,'blocks',0,'node'],'ignoto'),'scheda 1, riquadro 1 · node'),
            (put(['sheets',0,'blocks',0,'rows'],[['a']]),'scheda 1, riquadro 1 · rows'),
            (put(['sheets',1,'blocks',0,'items'],[]),'scheda 2, riquadro 1 · items')]
        for change,message in cases:
            with self.subTest(message):
                data=copy.deepcopy(RIFUGIO)
                change(data['views']['livelli'])
                with self.assertRaises(ValueError) as error:
                    companion.validate(data)
                self.assertIn(message,str(error.exception))

    def test_base_profile_refuses(self):
        with self.assertRaisesRegex(ValueError,'livelli richiede'):
            companion.validate(dict(title='T',goal='structure',views={'livelli':{}}))

    def test_path_exceptions(self):
        """Un passo può dichiarare una nuova partenza o un tentativo; where spiega il posto di un componente."""
        def page(change):
            data=copy.deepcopy(RIFUGIO);path=data['views']['livelli']['paths'][0];change(path,path['steps']['oggi'][0]);return data
        node=RIFUGIO['views']['livelli']['paths'][0]['steps']['oggi'][0][0]
        for more in ({'start':'riparte da qui'},{'attempt':'prova la porta'},{'start':'uno','attempt':'due'}):
            companion.validate(page(lambda path,step:step.append(more)))
        for where in ({node:'con la VPN'},{node:{'oggi':'con la VPN'}}):
            companion.validate(page(lambda path,step:path.update(where=where)))
        for change,message in (
            (lambda path,step:step.append({'start':''}),'percorso 1, passo 1 .oggi. · start e attempt'),
            (lambda path,step:step.append({'perché':'x'}),'percorso 1, passo 1 .oggi.'),
            (lambda path,step:path.update(where={'nessuno':'x'}),'componente sconosciuto nessuno'),
            (lambda path,step:path.update(where={node:3}),'where'),
            (lambda path,step:path.update(where=[]),'where')):
            with self.assertRaisesRegex(ValueError,message):companion.validate(page(change))

    def test_positions(self):
        for good in ('livelli-0-0','livelli-1-75','percorsi-7-4','schede-3'):
            self.assertTrue(valid_position('ai-companion','livelli',good),good)
        for bad in ('livelli-0-server','percorsi-0-1','schede-0','luoghi-1-1'):
            self.assertFalse(valid_position('ai-companion','livelli',bad),bad)
        self.assertTrue(valid_position('ai-companion','dettaglio','livelli-0-3.zoom-3'))

    def test_every_icon_is_drawn(self):
        """Ogni nome in ICONS ha un disegno e nessuno contiene emoji."""
        code=(ROOT/'engine/assets/graphics.js').read_text(encoding='utf8')
        block=code.split('const sites={')[1].split('\n}')[0]
        sites=set(re.findall(r"^ (\w+):\['",block,re.M))
        shapes=set(re.findall(r"(?:^|[ ,{])(\w+):\s*'",code.split('const sites={')[0]))
        shapes|=set(re.findall(r'^shapes\.(\w+)=',code,re.M))
        self.assertEqual(core.ICONS-sites-shapes,set())
        self.assertIsNone(re.search('[\U0001F300-\U0001FAFF]',code))


if __name__=='__main__':
    unittest.main()
