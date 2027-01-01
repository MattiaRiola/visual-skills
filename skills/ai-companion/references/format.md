# Formato JSON 1.0

Esempio minimo. Una sola vista, un solo passaggio.

```json
{"title":"Ripresa","goal":"brief","views":{"essenziale":[{"title":"Bozza pronta","text":"Manca la verifica degli allegati."}]}}
```

Campi facoltativi alla radice

- `intro` per il contesto condiviso. `also` è una lista con al massimo una seconda modalità utile in auto.
- `sources` associa un ID a `["Titolo · sezione","URL"]`. Ometti l’URL per un messaggio senza link. Nella pagina diventano link solo HTTP e HTTPS; di un file locale restano titolo e sezione (scrivili nel titolo), senza percorso.
- `actors` associa un ID a `["tipo","Nome","Funzione","Dettaglio facoltativo"]`. ID per attori e fonti con lettera ASCII iniziale, poi lettere, numeri, trattini o underscore.
- `versions` e `custom` per la riga di versione in fondo alla pagina, anche nel profilo review: vedi [SKILL.md](../SKILL.md).
- `views` contiene liste non vuote di scene. Le chiavi sono essenziale, schema, storia, simula. In schema usa una scena per alternativa sullo stesso caso e un breve `summary` per mostrarne la conseguenza nel selettore. In storia l’ordine è cronologico. In simula la prima scena è l’ingresso.

Esempio di simulazione

```json
{
 "title":"Una richiesta","goal":"decision",
 "actors":{"t":["ticket","T-1","Controllo"],"a":["user","Ada","Responsabile"]},
 "sources":{"n":["Nota del team"]},
 "views":{"simula":[
  {"title":"Consegna","text":"Affida il controllo ad Ada.","nodes":[["t"],["a"]],"choices":[["Consegna",1,"t","a"]]},
  {"title":"Ricevuto","text":"Ada può iniziare.","detail":"La consegna è simulata.","refs":["n"],"nodes":[["t"],["a"]],"edges":[["t","a","ticket","T-1 ricevuto"]],"status":{"t":"ok"}}
 ]}
}
```

Ogni scena richiede `title` e `text`. Campi facoltativi

- `detail`, `refs` (lista di ID), `summary`, `action` (testo del pulsante Avanti).
- `nodes` è una lista di righe di ID (preferisci fino a tre per la lettura su telefono, le righe più larghe scorrono). Ogni attore appare una volta. `edges` contiene liste [mittente, destinatario, simbolo, descrizione facoltativa]. `status` associa un attore a ok, wait, alert o idle. Mostra solo ciò che è vero in quella scena. Ripeti gli esiti già ottenuti se devono rimanere visibili.
- Tipi di attore: user, team, bot, personal, global, specialist, review, project, session, ticket, file, git, jira, service, rule, machine, queue, test, wait, lock, alert, hand, phone, pc, server, router, cloud, disk, handheld (console portatile), game (gioco), film, home (casa). Rete e servizi: globe, factory, door, wifi, wall (firewall), link, bridge, container, gear, filter, search, sync, download, gauge, chart, compass, signpost, brain, patch (correzioni), spy (sconosciuto), magnet, wand. Casa e oggetti: tv, tablet, visor, printer, bulb, blind (tapparella), speaker, snow (clima), plug, vacuum, paw, washer, bell. Contenuti: music, disc, headphones, mic, photo, play, folder, coins, bank, receipt.
- Simboli dei messaggi: request, ticket, chat, alert, test, file, git, ok, hand, key, lock, queue, review, wait, rule, user.
- `chart` è una lista di coppie [etichetta, percentuale da 0 a 100]. Spiega il denominatore e i limiti nel testo.
- Solo simula usa `choices`. Ogni azione ha [testo, indice di destinazione a partire da zero] e può aggiungere un ID da attivare o due ID per trascinare dal primo al secondo. Salta sempre in avanti. Una scena senza scelte è un esito. Indietro ripercorre il ramo.

Per `--extend` fornisci solo `views` nuove ed eventuali `actors` e `sources` aggiuntivi. Riusa quelli esistenti per ID. Nessuna sovrascrittura di ID esistenti. Per controllare senza scrivere aggiungi `--check`.
