"""Vista livelli: controllo dei dati. Ogni errore dice dove si trova e che cosa manca."""
import re

STATES = ('ok', 'wait', 'alert', 'new', 'idle')
OUTCOMES = ('ok', 'wait', 'alert', 'stop')


def check_atlas(view, actors, sources, icons, signals):
    def require(ok, label):
        if not ok:
            raise ValueError('Review incompleta o non valida · livelli · ' + label)

    def text(value):
        return isinstance(value, str) and bool(value.strip())

    def form(obj, where, needed, optional=''):
        require(isinstance(obj, dict), where + ' · serve un oggetto')
        extra = set(obj) - set((needed + ' ' + optional).split())
        require(not extra, where + ' · campi sconosciuti: ' + ', '.join(sorted(map(str, extra))))
        for key in needed.split():
            require(key in obj, where + ' · manca ' + key)
        for key in ('title', 'text', 'label', 'root', 'heading', 'tech', 'guard', 'tag', 'legend'):
            require(key not in obj or text(obj[key]), f'{where} · testo non valido: {key}')
        require('icon' not in obj or isinstance(obj['icon'], str) and obj['icon'] in icons, where + ' · icona sconosciuta')

    def rows(value, where, least=1):
        require(isinstance(value, list) and len(value) >= least, f'{where} · serve una lista con {least} o più elementi')
        return value

    def texts(value, where):
        require(all(map(text, rows(value, where))), where + ' · serve una lista di testi')

    form(view, 'vista', 'title text root nodes links', 'refs compare paths sheets words legend zones gate')
    for ref in rows(view['refs'], 'refs') if 'refs' in view else []:
        require(isinstance(ref, str) and ref in sources, f'refs · fonte sconosciuta {ref}')
    sides = []
    for i, side in enumerate(rows(view['compare'], 'compare', 2) if 'compare' in view else [], 1):
        where = f'compare, voce {i}'
        form(side, where, 'id label', 'heading lines')
        require(text(side['id']) and re.fullmatch('[a-z][a-z0-9_-]*', side['id']) and side['id'] not in sides,
                where + ' · id non valido o ripetuto')
        sides.append(side['id'])
        if 'lines' in side:
            texts(side['lines'], where + ' · lines')
    form(view.get('words', {}), 'words', '', ' '.join(STATES + OUTCOMES))
    for key, word in view.get('words', {}).items():
        require(text(word), 'words · testo non valido: ' + key)

    def per_side(value, where, valid, what):
        """Un valore unico, oppure un oggetto versione → valore. Restituisce il valore di ogni versione."""
        if isinstance(value, dict):
            require(sides, where + ' · valori per versione senza compare')
            require(set(value) <= set(sides), f'{where} · versione sconosciuta: ' + ', '.join(map(str, set(value) - set(sides))))
            found = {side: value.get(side) for side in sides}
        else:
            found = dict.fromkeys(sides or [''], value)
        require(all(v is None or valid(v) for v in found.values()), f'{where} · serve {what}')
        return found

    zones = []
    for i, zone in enumerate(rows(view['zones'], 'zones') if 'zones' in view else [], 1):
        require(isinstance(zone, list) and len(zone) == 2 and all(map(text, zone)) and zone[0] not in zones,
                f'zones, voce {i} · serve [id, nome], senza ripetizioni')
        zones.append(zone[0])
    require(len(zones) <= 3, 'zones · al massimo tre')
    nodes = view['nodes']
    require(isinstance(nodes, dict) and nodes, 'nodes · serve un oggetto componente → posizione')
    parents = {}
    for key, node in nodes.items():
        where = 'nodes, ' + str(key)
        require(key in actors, where + ' · attore sconosciuto')
        form(node, where, '', 'in state note tech zone')
        if isinstance(node.get('in'), dict):
            require(set(node['in']) == set(sides), where + ' · in: serve un valore per ogni versione (null = non c’è)')
        parents[key] = per_side(node.get('in', ''), where + ' · in', lambda v: v == '' or isinstance(v, str) and v in nodes,
                                'un componente, "" per il livello più alto o null')
        require('zone' not in node or node['zone'] in zones, where + ' · zone: zona sconosciuta')
        per_side(node.get('state'), where + ' · state', lambda v: isinstance(v, str) and v in STATES, 'uno stato tra ' + ', '.join(STATES))
        per_side(node.get('note'), where + ' · note', text, 'un testo')
    for key in nodes:
        for side in sides or ['']:
            seen, now = [key], parents[key][side]
            while now:
                require(now not in seen, f'nodes, {key} · contiene sé stesso: ' + ' → '.join(seen + [now]))
                require(parents[now][side] is not None, f'nodes, {key} · sta in {now}, che non c’è nella versione {side}')
                seen.append(now)
                now = parents[now][side]

    if 'gate' in view:
        require(len(zones) == 2, 'gate · il varco richiede due zone')
        require(view['gate'] in nodes and set(parents[view['gate']].values()) <= {'', None},
                'gate · serve un componente del livello più alto')
        require('zone' not in nodes[view['gate']], 'gate · il varco sta sul confine, senza zone')
    if zones:
        for key in nodes:
            require('' not in parents[key].values() or 'zone' in nodes[key] or key == view.get('gate'),
                    f'nodes, {key} · manca zone: al livello più alto ogni componente sta in una zona')

    def ends(a, b, where, side):
        for key in (a, b):
            require(isinstance(key, str) and key in nodes, f'{where} · componente sconosciuto {key}')
            require(parents[key][side] is not None, f'{where} · {key} non c’è nella versione {side}')
        require(a != b, where + ' · partenza e arrivo coincidono')
    for i, link in enumerate(rows(view['links'], 'links', 0), 1):
        where = f'links, voce {i}'
        require(isinstance(link, list) and len(link) in (3, 4) and all(map(text, link[:3])),
                where + ' · serve [da, a, cosa passa] e, se serve, un oggetto con in, kind, main, guard, signal')
        more = link[3] if len(link) == 4 else {}
        form(more, where, '', 'in kind guard signal main')
        require('in' not in more or more['in'] in sides, where + ' · in: versione sconosciuta')
        require(more.get('kind', 'new') in ('risk', 'new'), where + ' · kind: solo risk o new')
        require(isinstance(more.get('main', True), bool), where + ' · main: true o false')
        require(more.get('signal', 'request') in signals, where + ' · signal: simbolo sconosciuto')
        for side in [more['in']] if 'in' in more else sides or ['']:
            ends(link[0], link[1], where, side)
    for i, path in enumerate(rows(view['paths'], 'paths') if 'paths' in view else [], 1):
        where = f'percorso {i}'
        form(path, where, 'label steps', 'icon text where')
        require(isinstance(path.get('where', {}), dict), where + ' · where: serve un oggetto componente → testo')
        for key, note in path.get('where', {}).items():
            require(key in nodes, f'{where} · where: componente sconosciuto {key}')
            per_side(note, f'{where} · where, {key}', text, 'un testo')
        found = path['steps'] if isinstance(path['steps'], dict) else dict.fromkeys(sides or [''], path['steps'])
        require(set(found) == set(sides or ['']), where + ' · steps: serve una lista per ogni versione')
        for side, steps in found.items():
            for j, step in enumerate(rows(steps, where + ' · steps'), 1):
                at = f'{where}, passo {j}' + (f' ({side})' if side else '')
                more = step[-1] if isinstance(step, list) and step and isinstance(step[-1], dict) else {}
                step = step[:-1] if more else step
                require(isinstance(step, list) and len(step) in (4, 5) and all(map(text, step)),
                        at + ' · serve [da, a, testo, esito] e, se servono, il simbolo e un oggetto con start o attempt')
                form(more, at, '', 'start attempt')
                require(all(map(text, more.values())), at + ' · start e attempt: serve un testo che dica il perché')
                ends(step[0], step[1], at, side)
                require(step[3] in OUTCOMES, at + ' · esito tra ' + ', '.join(OUTCOMES))
                require(len(step) == 4 or step[4] in signals, at + ' · simbolo sconosciuto ' + step[-1])
    for i, sheet in enumerate(rows(view['sheets'], 'sheets') if 'sheets' in view else [], 1):
        where = f'scheda {i}'
        form(sheet, where, 'label title blocks', 'icon text')
        for j, block in enumerate(rows(sheet['blocks'], where + ' · blocks'), 1):
            at = f'{where}, riquadro {j}'
            form(block, at, 'title', 'text state tag icon node rows items wide')
            require(block.get('state', 'ok') in STATES, at + ' · state sconosciuto')
            require('node' not in block or block['node'] in nodes, at + ' · node: componente sconosciuto')
            require(isinstance(block.get('wide', True), bool), at + ' · wide: true o false')
            for row in rows(block['rows'], at + ' · rows') if 'rows' in block else []:
                require(isinstance(row, list) and len(row) == 2 and all(map(text, row)), at + ' · rows: serve [etichetta, testo]')
            if 'items' in block:
                texts(block['items'], at + ' · items')
