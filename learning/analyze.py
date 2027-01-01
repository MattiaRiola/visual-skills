"""Read-only, on-demand triage of technical evidence, grouped by engine version."""
import argparse
import json
from engine.core import utf8_console
from . import collect
from .collect import SKILLS, TYPES, ACTIONS, REUSE, topics
from .feedback import ASPECTS, VIEWS, valid_position
import re


def summarize(topic, version, rows):
    tags = {t for row in rows for t in row['types']}
    skills = sorted({row['skill'] for row in rows})
    findings = []
    if tags & {'regression', 'loss', 'visual'}:
        findings.append('Riprodurre la perdita o regressione e confrontare con il riferimento.')
    if {'positive', 'negative'} <= tags:
        findings.append('Confrontare i contesti dei giudizi discordanti prima di intervenire.')
    elif 'negative' in tags:
        findings.append('Verificare la difficoltà nella vista indicata.')
    if 'positive' in tags:
        findings.append('Preservare il comportamento apprezzato nelle prove successive.')
    if 'suggestion' in tags:
        findings.append('Valutare il beneficio del suggerimento separatamente dai difetti.')
    if 'instructions' in tags:
        findings.append('Verificare le istruzioni della skill prima di intervenire sul motore.')
    if 'component' in tags or {'custom', 'missing'} <= tags:
        findings.append('Valutare il riuso della personalizzazione su un secondo caso.')
    if 'schema' in tags or 'missing' in tags:
        findings.append('Verificare il limite del formato con un esempio minimo.')
    if 'test' in tags:
        findings.append('Aggiungere alla valutazione una prova di regressione.')
    if not findings:
        findings.append('Esaminare il caso prima di classificarlo.')
    priority = (0 if tags & {'regression', 'loss', 'visual'} else
                1 if tags & {'negative', 'instructions'} else
                2 if tags & {'custom', 'missing', 'schema', 'test', 'component', 'suggestion'} else 3)
    return dict(topic=topic, engine=version, need=topics()[topic][0],
                focus=['Rischio', 'Comprensione', 'Evoluzione', 'Conservazione'][priority],
                order=priority, skills=skills, signals=sorted(tags),
                reuse=sorted({r['reuse'] for r in rows}), actions=findings,
                evidence=rows)


def report(topic=None, version=None):
    catalog = topics()
    if topic is not None and topic not in catalog:
        raise ValueError('Tema sconosciuto')
    folder = collect.DATA
    paths = [folder / (topic + '.json')] if topic else sorted(folder.glob('*.json'))
    results = []
    for path in paths:
        if path.is_symlink() or path.stem not in catalog:
            raise ValueError('Scheda sconosciuta')
        data = json.loads(path.read_text(encoding='utf8'))
        if data['topic'] != path.stem:
            raise ValueError('Tema incoerente')
        groups = {}
        for row in data['evidence']:
            v = row['engine']
            if (not re.fullmatch(r'[0-9]+\.[0-9]+\.[0-9]+', v)
                    or row['skill'] not in SKILLS or not row['types'] or not set(row['types']) <= TYPES
                    or row['solution'] not in ACTIONS or row['reuse'] not in REUSE
                    or set(row) - {'engine','skill','types','solution','reuse','view','aspect','position'}):
                raise ValueError('Evidenza non valida')
            if 'position' in row and not valid_position(row['skill'], row['view'], row['position']):
                raise ValueError('Posizione non valida')
            if 'view' in row or 'aspect' in row:
                if (row['view'] not in VIEWS[row['skill']] or ASPECTS[row['aspect']][0] != path.stem
                        or row['types'] not in (['positive'], ['negative'], ['suggestion'])):
                    raise ValueError('Contesto non valido')
            if version is None or version == v:
                if row not in groups.setdefault(v, []):
                    groups[v].append(row)
        results.extend(summarize(path.stem, v, rows) for v, rows in groups.items())
    return sorted(results, key=lambda x: (x['order'], x['topic'], x['engine']))


def readable(results):
    if not results:
        return 'Nessuna evidenza per questa selezione.'
    lines = ['Analisi locale · evidenze distinte, senza conteggi di utenti o frequenza']
    for group in results:
        lines.extend(['', f"{group['focus']} · {group['topic']} · motore {group['engine']}", group['need']])
        for row in group['evidence']:
            if 'aspect' in row:
                reason = ASPECTS[row['aspect']][{'positive':1,'negative':2,'suggestion':3}[row['types'][0]]]
                lines.append(f"  {row['skill']} · {row.get('position',row['view'])} · {reason}")
            else:
                lines.append(f"  {row['skill']} · {', '.join(row['types'])} · {row['solution']}")
        if len(group['skills']) > 1:
            lines.append('  Evidenze da entrambe le skill.')
        elif 'both' in group['reuse']:
            lines.append('  Riuso ipotizzato per entrambe, evidenze da una sola skill.')
        lines.extend('  → ' + action for action in group['actions'])
    return '\n'.join(lines)


if __name__ == '__main__':
    utf8_console()
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--topic')
    parser.add_argument('--engine')
    parser.add_argument('--json', action='store_true')
    args = parser.parse_args()
    try:
        results = report(args.topic, args.engine)
        print(json.dumps(results, ensure_ascii=False, indent=2) if args.json else readable(results))
    except (ValueError, KeyError, TypeError, IndexError, OSError):
        raise SystemExit('Analisi interrotta. Verifica tema, formato e accesso alle schede.')
