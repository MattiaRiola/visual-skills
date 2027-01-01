"""Validation and assembly for a linked overview, walkthrough and two-author workshop."""
from urllib.parse import urlsplit

from .atlas import check_atlas


def require(ok, label):
    if not ok:
        raise ValueError('Review incompleta o non valida · '+label)


def items(value, label, size=None):
    require(isinstance(value, list) and (len(value)==size if size is not None else len(value)>0), label)
    return value


def text(s):
    return isinstance(s,str) and bool(s.strip())


def fields(obj, keys):
    for k in keys.split():
        require(text(obj.get(k)), k)


def notice(info):
    status, note=items(info,'notice',2)
    require(status in ('ok','wait','danger') and text(note),'notice')


def graph(nodes, columns, actors):
    ids=set()
    cells=set()
    for entry in nodes:
        key,actor,row,start,width=items(entry,'node',5)
        require(text(key) and key not in ids and actor in actors,'nodo '+str(key))
        require(all(type(i) is int and i>0 for i in [row,start,width]) and start+width<=columns+1,'griglia')
        slots={(row,i) for i in range(start,start+width)}
        require(not cells.intersection(slots),'sovrapposizione '+key)
        ids.add(key)
        cells.update(slots)
    return ids


ROBOTS=('bot','personal','global','review','specialist')
STATES=('work','wait','ok','alert','idle')


def check_places(view,actors,sources,icons,signals):
    """Mappa di luoghi: ogni errore dice dove si trova e che cosa manca."""
    def form(obj,where,needed,optional=''):
        require(isinstance(obj,dict),where+' · serve un oggetto')
        extra=set(obj)-set((needed+' '+optional).split())
        require(not extra,where+' · campi sconosciuti: '+', '.join(sorted(map(str,extra))))
        for key in needed.split():
            require(key in obj,where+' · manca '+key)
        for key in ('title','text','label','why','detail','note'):
            require(key not in obj or text(obj[key]),where+' · testo non valido: '+key)
        require(('why' in obj)==('detail' in obj),where+' · why e detail vanno insieme')
        if 'refs' in obj:
            require(isinstance(obj['refs'],list) and obj['refs'],where+' · refs: almeno una fonte')
            for ref in obj['refs']:
                require(isinstance(ref,str) and ref in sources,f'{where} · fonte sconosciuta {ref}')
        require('icon' not in obj or isinstance(obj['icon'],str) and obj['icon'] in icons,where+' · icona sconosciuta')
    def rows(value,where,least=1,most=None):
        require(isinstance(value,list) and len(value)>=least and (most is None or len(value)<=most),
                f'{where} · serve una lista con {least}'+(f'-{most}' if most else ' o più')+' elementi')
        return value
    def states(value,where):
        require(isinstance(value,dict),where+' · status: serve un oggetto attore → [stato, parola]')
        for key,info in value.items():
            require(key in placed,f'{where} · status: {key} non è sulla mappa')
            require(isinstance(info,list) and len(info)==2 and info[0] in STATES and text(info[1]),
                    f'{where} · status di {key}: serve [stato, parola] con stato tra '+', '.join(STATES))
    form(view,'luoghi','title text refs zones places cases','why detail note gate status')
    zones=[]
    for zone in rows(view['zones'],'luoghi · zones',1,3):
        require(isinstance(zone,list) and len(zone)==2 and all(map(text,zone)),'luoghi · zones: serve [id, nome]')
        require(zone[0] not in zones,'luoghi · zones: id ripetuto '+zone[0])
        zones.append(zone[0])
    placed=set()
    def put(key,where):
        require(isinstance(key,str) and key in actors,f'{where} · attore sconosciuto {key}')
        require(key not in placed,f'{where} · {key} compare due volte sulla mappa')
        placed.add(key)
    if 'gate' in view:
        require(len(zones)==2,'luoghi · gate: il varco richiede due zone')
        put(view['gate'],'luoghi · gate')
    used=set()
    for i,place in enumerate(rows(view['places'],'luoghi · places'),1):
        where=f'luoghi · contenitore {i}'
        form(place,where,'actor zone','groups')
        require(isinstance(place['zone'],str) and place['zone'] in zones,f'{where} · zona sconosciuta {place["zone"]}')
        used.add(place['zone'])
        put(place['actor'],where)
        for group in rows(place.get('groups',[]),where+' · groups',0):
            form(group,where+' · groups','actors','label')
            for key in rows(group['actors'],where+' · groups · actors'):
                put(key,where)
    for zone in zones:
        require(zone in used,f'luoghi · la zona {zone} è vuota')
    states(view.get('status',{}),'luoghi')
    for i,case in enumerate(rows(view['cases'],'luoghi · cases'),1):
        where=f'luoghi · caso {i}'
        form(case,where,'label title steps','text icon note')
        for j,step in enumerate(rows(case['steps'],where+' · steps'),1):
            at=f'{where}, passo {j}'
            form(step,at,'title text refs','why detail moves status notice')
            states(step.get('status',{}),at)
            if 'notice' in step:
                info=step['notice']
                require(isinstance(info,list) and len(info)==2 and info[0] in ('ok','wait','danger') and text(info[1]),
                        at+' · notice: serve [ok, wait o danger, testo]')
            for move in rows(step.get('moves',[]),at+' · moves',0,4):
                require(isinstance(move,list) and len(move) in (4,5) and all(map(text,move)),
                        at+' · moves: serve [da, a, simbolo, testo] e, per una strada vietata, "stop"')
                for key in move[:2]:
                    require(key in placed,f'{at} · moves: {key} non è sulla mappa')
                require(move[0]!=move[1],at+' · moves: partenza e arrivo coincidono')
                require(move[2] in signals,f'{at} · moves: simbolo sconosciuto {move[2]}')
                require(len(move)==4 or move[4]=='stop',at+' · moves: il quinto valore può essere solo "stop"')


def check_review(data,icons,signals):
    views=data['views']
    actors=data.get('actors',{})
    sources=data.get('sources',{})
    require(data['goal']!='brief','usa il profilo base per brief')
    require({'structure':{'schema','luoghi','livelli'},'process':{'storia'},'decision':{'simula'}}[data['goal']] & set(views),'vista di ingresso')
    require(set(views)<={'schema','storia','simula','luoghi','livelli'},'viste')
    require(isinstance(data.get('portraits',{}),dict),'ritratti')
    labels=data.get('labels',{})
    require(isinstance(labels,dict) and set(labels)<=set('guided read outcome trade end sources places whole absent stop levels'.split()) and
            all(map(text,labels.values())),'labels')
    for key in ('subtitle','date'):
        require(key not in data or text(data[key]),key)
    for actor in actors.values():
        require(len(actor)==4,'dettaglio attore')
    emblems=data.get('emblems',{})
    require(isinstance(emblems,dict),'emblems · serve un oggetto attore → icona')
    for key,icon in emblems.items():
        require(key in actors,'emblems · attore sconosciuto '+str(key))
        require(actors[key][0] in ROBOTS,f'emblems · {key} non è un robot (tipi ammessi: {", ".join(ROBOTS)})')
        require(isinstance(icon,str) and icon in icons,f'emblems · icona sconosciuta per {key}: {icon}')
    for ref in sources.values():
        title,url,note=items(ref,'fonte',3)
        link=urlsplit(url)
        require(all(map(text,ref)) and (
            (link.scheme in ('https','http') and link.hostname) or
            (link.scheme=='file' and not link.netloc and link.path.startswith('/')) or
            (not link.scheme and not link.netloc and link.path and not link.path.startswith('/'))),'fonte '+title)
    def details(obj):
        fields(obj,'why detail')
        for ref in items(obj.get('refs'),'refs'):
            require(ref in sources,'fonte '+str(ref))
    if 'schema' in views:
        schema=views['schema']
        fields(schema,'title conclusion')
        details(schema)
        layouts=items(schema.get('layout'),'layout')
        for plan in layouts:
            fields(plan,'label heading trade')
            require(plan['icon'] in icons and type(plan['columns']) is int and plan['columns']>0,'layout')
            items(plan.get('nodes'),'nodes')
        for case in items(schema.get('cases'),'cases'):
            fields(case,'label question')
            for plan,out in zip(layouts,items(case.get('outcomes'),'outcomes',len(layouts))):
                fields(out,'summary text')
                notice(out.get('notice'))
                ids=graph(plan['nodes']+out.get('tail',[]),plan['columns'],actors)
                for k,v in out.get('status',{}).items():
                    require(k in ids and v in ('idle','alert','ok','wait'),'status '+k)
                links=plan['links']+out.get('extra',[])
                for edge in links:
                    a,b,signal=items(edge,'link',3)
                    require(a in ids and b in ids and a!=b and signal in signals,'link')
                for edge in out.get('returns',[]):
                    a,b,signal,label=items(edge,'return',4)
                    require(a in ids and b in ids and a!=b and signal in signals and text(label),'return')
                for i,signal in out.get('changes',[]):
                    require(type(i) is int and 0<=i<len(links) and signal in signals,'changes')
                for i in out.get('inactive',[]):
                    require(type(i) is int and 0<=i<len(links),'inactive')
    if 'storia' in views:
        for step in items(views['storia'],'storia'):
            fields(step,'chapter title text')
            details(step)
            for view in items(step.get('variants'),'variants'):
                fields(view,'label caption')
                if 'notice' in view:
                    notice(view['notice'])
                if 'bars' in view:
                    for label,width,note in items(view['bars'],'bars'):
                        require(text(label) and text(note) and type(width) in (float,int) and 0<=width<=100,'bar')
                    continue
                cols=items(view.get('columns'),'columns')
                require(len(cols)<=3 and all(1<=len(c)<=3 for c in cols),'colonne del dettaglio')
                nodes=[a for col in cols for a in col]
                require(all(a in actors for a in nodes),'attore sconosciuto')
                for a,b,signal,warn in view['links']:
                    require(all(type(i) is int and 0<=i<len(nodes) for i in (a,b)) and a!=b and
                            signal in signals and type(warn) is bool,'collegamento nel dettaglio')
    if 'luoghi' in views:
        check_places(views['luoghi'],actors,sources,icons,signals)
    if 'livelli' in views:
        check_atlas(views['livelli'],actors,sources,icons,signals)
    if 'simula' in views:
        w=views['simula']
        fields(w,'title case')
        for k,size in [('parts',5),('modes',3),('tabs',3),('explanations',3),('options',2),('messages',2),('who',2)]:
            require(all(map(text,items(w.get(k),k,size))),k)
        for k in ('processors','lines'):
            for pair in items(w.get(k),k,2):
                require(all(map(text,items(pair,k,2))),k)
        for j,(key,label,i,result) in enumerate(items(w.get('work'),'work',3)):
            require(all(map(text,(key,label,result))) and i==[0,0,1][j],'work')
        fields(w['copy'],'hypothesis agreement replySubject respond ask independentDone independentStatus leftResult rightResult intro instructions order testQuestion testAction testResult progress sample rejection rejectionBadge question questionBody askAction answer answerBody replyAction comparison comparisonBody decision correctFirst correctSecond verify firstEffect secondEffect negative positive retest endFirst endSecond closing compare waiting')
        if 'schema' in views:
            for k,options in [('scenario',schema['cases']),('model',layouts)]:
                require(type(w[k]) is int and 0<=w[k]<len(options),'collegamento alla mappa '+k)


def web_url(url):
    """Nella pagina restano solo i link web: di una fonte locale si vede titolo e sezione."""
    return url if urlsplit(url).scheme in ('https','http') else ''


def select(data,modes):
    model={k:v for k,v in data.items() if k in ('title','date','subtitle','portraits','labels','versions','custom')}
    views={k:data['views'][k] for k in modes}
    ids=set()
    refs=set()
    if 'schema' in views:
        s=views['schema']
        refs.update(s['refs'])
        for layout in s['layout']:
            ids.update(node[1] for node in layout['nodes'])
        for case in s['cases']:
            for out in case['outcomes']:
                ids.update(node[1] for node in out.get('tail',[]))
    if 'luoghi' in views:
        m=views['luoghi']
        refs.update(m['refs'])
        ids.update([m['gate']] if 'gate' in m else [])
        for place in m['places']:
            ids.update([place['actor']],*[g['actors'] for g in place.get('groups',[])])
        for case in m['cases']:
            for step in case['steps']:
                refs.update(step['refs'])
    if 'livelli' in views:
        refs.update(views['livelli'].get('refs',[]))
        ids.update(views['livelli']['nodes'])
    for step in views.get('storia',[]):
        refs.update(step['refs'])
        for v in step['variants']:
            ids.update(n for col in v.get('columns',[]) for n in col)
    sources={}
    for key in sorted(refs):
        label,url,note=data['sources'][key]
        sources[key]=[label,web_url(url),note]
    model.update(views=views,sources=sources,
                 actors={k:data['actors'][k] for k in sorted(ids)})
    emblems={k:v for k,v in data.get('emblems',{}).items() if k in ids}
    if emblems:
        model['emblems']=emblems
    return model
