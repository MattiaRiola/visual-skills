"""Build offline Companion pages. Python 3.9+, no third-party packages."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import sys
sys.dont_write_bytecode=True
from .review import check_review, select, web_url
from urllib.parse import urlsplit

from .core import ICONS, SIGNALS, check, check_versions, string, atomic, page
MODES = ('essenziale', 'schema', 'storia', 'simula', 'luoghi', 'livelli')
BASE_MODES = MODES[:4]
PRIMARY = dict(brief='essenziale', structure='schema', process='storia', decision='simula')
FIELDS = set('title summary text detail refs nodes edges status choices action chart'.split())


def mapping(value, where):
    check(isinstance(value, dict), where + ' deve essere un oggetto')
    for key in value:
        check(re.fullmatch(r'[a-zA-Z][a-zA-Z0-9_-]*', key) and key not in ('constructor','prototype'),
              'Identificativo non valido ' + key)
    return value


def sequence(value, where, minimum=0, maximum=None):
    check(isinstance(value, list) and len(value)>=minimum and
          (maximum is None or len(value)<=maximum), where + ' ha formato o lunghezza errati')
    return value


def validate(data):
    mapping(data,'Documento')
    advanced=data.get('profile')=='review'
    extra={'profile','date','subtitle','portraits','labels','emblems'} if advanced else set()
    check(not set(data)-extra-{'title','goal','intro','actors','sources','views','also','versions','custom'}, 'Campo documento sconosciuto')
    check(string(data.get('title')) and data.get('goal') in PRIMARY, 'Verifica title e goal')
    check_versions(data)
    check('intro' not in data or string(data['intro']), 'Intro non valida')
    actors=mapping(data.get('actors',{}),'actors')
    sources=mapping(data.get('sources',{}),'sources')
    for key,actor in actors.items():
        sequence(actor,key,3,4)
        check(actor[0] in ICONS and all(map(string,actor)), 'Attore non valido '+key)
    views=mapping(data.get('views'),'views')
    for key in MODES[4:]:
        check(advanced or key not in views,f'La vista {key} richiede "profile": "review"')
    check(views and set(views)<=set(MODES if advanced else BASE_MODES),'Modalità assenti o sconosciute')
    for key in sequence(data.get('also',[]),'also',0,1):
        check(key in views, 'Vista complementare assente')
    if advanced:
        check_review(data,ICONS,SIGNALS)
        return
    for key,ref in sources.items():
        sequence(ref,key,1,2)
        check(all(map(string,ref)), 'Fonte non valida '+key)
        if len(ref)>1:
            link=urlsplit(ref[1])
            check((link.scheme in ('https','http') and link.hostname) or
                  (link.scheme=='file' and not link.netloc and link.path.startswith('/')),
                  'Usa https, http o un file locale per '+key)
    for mode,frames in views.items():
        sequence(frames,mode,1)
        for i,frame in enumerate(frames):
            loc=f'{mode}[{i}]'
            mapping(frame,loc)
            check(set(frame)<=FIELDS and all(string(frame.get(k)) for k in ('title','text')),loc+' verifica campi, title e text')
            for k in ('detail','action','summary'):
                check(k not in frame or string(frame[k]),loc+' campo non valido '+k)
            for ref in sequence(frame.get('refs',[]),loc):
                check(ref in sources,loc+' fonte mancante '+str(ref))
            ids=[]
            for row in sequence(frame.get('nodes',[]),loc):
                for actor in sequence(row,loc,1):
                    check(actor in actors and actor not in ids,loc+' attore assente o ripetuto '+str(actor))
                    ids.append(actor)
            for edge in sequence(frame.get('edges',[]),loc):
                sequence(edge,loc,3,4)
                check(all(map(string,edge)) and edge[0] in ids and edge[1] in ids and
                      edge[0]!=edge[1] and edge[2] in SIGNALS,loc+' collegamento non valido')
            for actor,state in mapping(frame.get('status',{}),loc).items():
                check(actor in ids and state in ('ok','wait','alert','idle'),loc+' stato non valido')
            triggers=set()
            for choice in sequence(frame.get('choices',[]),loc):
                sequence(choice,loc,2,4)
                check(mode=='simula' and string(choice[0]) and type(choice[1]) is int and
                      i<choice[1]<len(frames) and (len(choice)==2 or choice[2] in ids) and
                      (len(choice)<4 or choice[3] in ids and choice[3]!=choice[2]),loc+' scelta non valida')
                if len(choice)>2:
                    check(choice[2] not in triggers,loc+' azione duplicata su un attore')
                    triggers.add(choice[2])
            for bar in sequence(frame.get('chart',[]),loc):
                sequence(bar,loc,2,2)
                check(string(bar[0]) and type(bar[1]) in (float,int) and 0<=bar[1]<=100,loc+' percentuale non valida')


def entry(data):
    """Vista di ingresso. Per una struttura vale lo schema, la mappa dei luoghi o quella a livelli: la prima scritta."""
    if data.get('profile')=='review' and data['goal']=='structure':
        return next((mode for mode in data['views'] if mode in ('schema','luoghi','livelli')),'schema')
    return PRIMARY[data['goal']]


def choose(data, mode):
    views=data['views']
    if mode=='completo':
        return list(views)
    if mode!='auto':
        check(mode in views,'Vista richiesta assente. Aggiungila ai dati prima di generare.')
        return [mode]
    first=entry(data)
    check(first in views,'Manca la vista principale '+first)
    if data.get('profile')=='review':
        # The primary view is the entry point, not a filter on the evidence.
        return [first]+[m for m in views if m!=first]
    return list(dict.fromkeys([first]+data.get('also',[])))


def render(data, modes, source):
    advanced=data.get('profile')=='review'
    if advanced:
        model=select(data,modes)
        model['source']=source.name
    else:
        source=source.name
        frames=[f for m in modes for f in data['views'][m]]
        ids={a for f in frames for row in f.get('nodes',[]) for a in row}
        refs={r for f in frames for r in f.get('refs',[])}
        model=dict(title=data['title'], intro=data.get('intro',''), source=source,
                   actors={k:v for k,v in data.get('actors',{}).items() if k in ids},
                   sources={k:v[:1]+[url for url in map(web_url,v[1:]) if url]
                            for k,v in data.get('sources',{}).items() if k in refs},
                   views={k:data['views'][k] for k in modes},
                   **{k:data[k] for k in ('versions','custom') if k in data})
    scripts=['panel.css','request.js','panel.js']
    if advanced:
        scripts += ['graphics.js','review.js','guide.js']
        if 'schema' in modes:
            scripts.append('panorama.js')
        if {'luoghi','livelli'} & set(modes):
            scripts.append('routes.js')
        if 'luoghi' in modes:
            scripts += ['places.css','places.js']
        if 'livelli' in modes:
            scripts += ['atlas.css','lanes.js','scene.js','atlas.js']
        if 'simula' in modes:
            scripts.append('workshop.js')
        scripts.append('start.js')
    else:
        if ids:
            scripts.append('graphics.js')
        scripts.append('viewer.js')
    return page('review.html' if advanced else 'shell.html', model, scripts, 'companion')


def extend(data,patch):
    check(isinstance(patch,dict) and set(patch)<={'actors','sources','views','emblems'} and patch.get('views'),
          'Estensione attesa con views ed eventuali actors, sources ed emblems')
    for key in patch:
        target=data.setdefault(key,{})
        additions=mapping(patch[key],key)
        check(not target.keys() & additions.keys(),'Estensione in conflitto con '+key)
        target.update(additions)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source',type=Path)
    selection=parser.add_mutually_exclusive_group()
    selection.add_argument('--include',choices=MODES,help='Show an existing view alongside the published ones')
    selection.add_argument('--mode',choices=('auto','completo',*MODES))
    selection.add_argument('--extend',type=Path,help='Append new views from a JSON fragment')
    parser.add_argument('--check',action='store_true')
    args=parser.parse_args()
    path=args.source.absolute()
    check(path.suffix=='.json' and not path.is_symlink(),'Indica un file .json regolare')
    out=path.with_suffix('.html')
    check(not out.is_symlink(),'Destinazione simbolica')
    data=json.loads(path.read_text(encoding='utf-8-sig'))
    validate(data)
    previous=[]
    if out.exists():
        html,_,stamp=out.read_text(encoding='utf8').rpartition('<!-- companion ')
        check(stamp==hashlib.sha256(html.encode()).hexdigest()+' -->\n',
              'Pagina esterna o modificata manualmente. Usa un nuovo nome.')
        old=json.loads(html.split('<script id="data" type="application/json">',1)[1].split('</script>',1)[0])
        check(old['source']==path.name,'Origine della pagina diversa')
        previous=list(old['views'])
    if args.extend:
        patch=json.loads(args.extend.read_text(encoding='utf-8-sig'))
        extend(data,patch)
        validate(data)
        modes=list(dict.fromkeys((previous or choose(data,'auto'))+list(patch['views'])))
    elif args.include:
        modes=list(dict.fromkeys((previous or choose(data,'auto'))+choose(data,args.include)))
    else:
        modes=choose(data,args.mode or 'auto') if args.mode or not previous else previous
    check(set(modes)<=data['views'].keys(),'Manca una vista già pubblicata')
    html=render(data,modes,path)
    if not args.check:
        if args.extend:
            atomic(path,json.dumps(data,ensure_ascii=False,indent=2)+'\n')
        atomic(out,html)
    print(', '.join(modes),out)
