"""Receive a reader-selected technical signal with a structural position, never page content."""
import argparse
import re
from engine.core import utf8_console
from .collect import SKILLS, parse, record

VIEWS = {
    SKILLS[0]: ('essenziale', 'schema', 'storia', 'simula', 'mappa', 'percorso', 'laboratorio', 'luoghi', 'livelli', 'dettaglio'),
    SKILLS[1]: ('scena', 'scelta', 'dettaglio')
}
# Topic, positive, negative and suggested improvement. The same list drives UI and validation.
ASPECTS = {
    'orientamento': ('context', 'Capisco da dove partire', 'Mi manca il contesto', 'Vorrei una panoramica iniziale'),
    'relazioni': ('map', 'Vedo chi fa cosa', 'Non capisco i collegamenti', 'Vorrei evidenziare i collegamenti'),
    'ritmo': ('motion', 'Il ritmo mi aiuta', 'Non riesco a seguire il ritmo', 'Vorrei regolare la velocità'),
    'esito': ('signals', 'Riconosco subito il risultato', 'Non distinguo successo ed errore', 'Vorrei esiti più evidenti'),
    'lettura': ('mobile', 'Leggo bene sul telefono', 'Sul telefono la scena è tagliata', 'Vorrei una vista per telefono'),
    'termini': ('language', 'I termini sono chiari', 'Ci sono termini senza spiegazione', 'Vorrei definizioni al passaggio'),
    'ritorno': ('navigation', 'Ritrovo il punto di partenza', 'Perdo il punto tornando indietro', 'Vorrei riprendere da qui'),
    'ispezione': ('zoom', 'Il dettaglio chiarisce il passaggio', 'Il dettaglio non basta', 'Vorrei più livelli di dettaglio'),
    'anteprima': ('json-preview', 'Vedo subito cosa cambia nel JSON', 'Non collego il JSON al risultato', 'Vorrei modificare altri campi JSON'),
    'decisione': ('branches', 'Capisco gli effetti della scelta', 'Non capisco gli effetti della scelta', 'Vorrei provare altre scelte'),
    'visivo-layout': ('layout', 'La disposizione mi guida', 'Elementi fuori posto o sovrapposti', 'Vorrei una disposizione diversa'),
    'visivo-contrasto': ('contrast', 'Colori e contrasto aiutano', 'Colori o contrasto poco leggibili', 'Vorrei più contrasto'),
    'visivo-icone': ('icons', 'Riconosco le icone al volo', 'Le icone sono ambigue', 'Vorrei icone più specifiche'),
}

POSITIONS = {
    'mappa': r'mappa-[0-9]{1,4}-[0-9]{1,4}',
    'percorso': r'passo-[1-9][0-9]{0,3}-[1-9][0-9]{0,3}',
    'laboratorio': r'lab-[0-8]-[0-2]',
    # 0-0 è la mappa intera, poi caso e passo contati da 1.
    'luoghi': r'luoghi-(?:0-0|[1-9][0-9]{0,3}-[1-9][0-9]{0,3})',
    # Mappa a livelli: versione da 0 e numero del componente (0 = tutto); percorso e passo; scheda.
    'livelli': r'livelli-[0-9]{1,2}-[0-9]{1,4}|percorsi-[1-9][0-9]{0,3}-[1-9][0-9]{0,3}|schede-[1-9][0-9]{0,3}',
    'scena': r'scena-[1-9][0-9]{0,3}',
    'scelta': r'scelta-[1-9][0-9]{0,3}',
    **{mode: mode + r'-[1-9][0-9]{0,3}' for mode in VIEWS[SKILLS[0]][:4]},
}


def valid_position(skill, view, position):
    if not isinstance(position, str) or len(position) > 64:
        return False
    root, *tail = position.split('.')
    allowed = VIEWS[skill][:-1] if view == 'dettaglio' else (view,)
    if not any(re.fullmatch(POSITIONS[k], root) for k in allowed):
        return False
    if view != 'dettaglio':
        return not tail
    return bool(re.fullmatch(r'(?:(?:nodo|comando)-[1-9][0-9]{0,3}\.)?zoom-[1-3]', '.'.join(tail)))


def receive(token):
    parts = token.split(':')
    if (parts[0], len(parts)) not in (('ps1',6), ('ps2',7)):
        raise ValueError
    protocol, version, skill, view, aspect, sentiment = parts[:6]
    if (not re.fullmatch(r'[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}', version)
            or view not in VIEWS.get(skill, ()) or aspect not in ASPECTS
            or sentiment not in ('positive', 'negative', 'suggestion')
            or (protocol == 'ps1' and sentiment == 'suggestion')
            or (protocol == 'ps2' and not valid_position(skill, view, parts[6]))):
        raise ValueError
    topic = ASPECTS[aspect][0]
    action = 'preserve' if sentiment == 'positive' else 'pending'
    key, desc, signal = parse(f'{topic}:{sentiment}:{action}:unknown')
    signal.update(view=view, aspect=aspect)
    if protocol == 'ps2':
        signal['position'] = parts[6]
    record(skill, (key, desc, signal), engine=version)
    return topic


if __name__ == '__main__':
    utf8_console()
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('token')
    args = parser.parse_args()
    try:
        print('Feedback acquisito o già presente ·', receive(args.token))
    except (ValueError, KeyError, TypeError, IndexError, OSError):
        raise SystemExit('Feedback non acquisito. Controlla codice e registro.')
