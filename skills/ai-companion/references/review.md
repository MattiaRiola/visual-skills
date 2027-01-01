# Profilo review

Per una spiegazione complessa mantieni tutti i passaggi significativi. Usa `"profile":"review"`, `title`, `goal` (structure, process o decision), `actors`, `sources`, `views`. Facoltativi `subtitle`, `date`, `portraits` (nome → alt o third) ed `emblems`. Usa il generatore standard. In auto il goal sceglie la prima vista. Le altre viste preparate restano raggiungibili. Un filtro esplicito può produrre una vista isolata.

Ogni attore ha [tipo, nome, funzione, approfondimento], tutti e quattro obbligatori. Ogni fonte ha [titolo, URL o percorso relativo al JSON, sezione e pertinenza]; il percorso è obbligatorio anche se non si vede e non può iniziare con `/`. Usa fonti reali, anche un riferimento al messaggio fornito salvato con autorizzazione. Nella pagina diventano link solo HTTP e HTTPS; di un percorso locale restano titolo e sezione, senza percorso. Per simboli e tipi vedi [formato base](format.md).

Alla radice sono obbligatori `profile`, `title`, `goal`, `actors`, `sources`, `views`. `views` accetta solo schema, [luoghi](luoghi.md), [livelli](livelli.md), storia e simula e deve contenere quella del goal (structure → schema, luoghi o livelli, la prima scritta; process → storia; decision → simula): è la vista di ingresso. Per chi parte da zero usa `process`, così la pagina si apre sulla storia. Il goal brief non è ammesso. `intro` e `also` non servono.

Le etichette dei comandi sono neutre. Si cambiano solo se serve, con `"labels": {…}` e una o più chiavi tra `guided` (pulsante in alto), `read` (pulsante nella mappa), `outcome` (titolo sopra l’esito), `trade` (titolo sopra `trade`), `end` (ultimo passaggio), `sources` (nota nelle fonti), `places`, `whole`, `absent`, `stop` (vedi [vista luoghi](luoghi.md)), `levels` ([vista livelli](livelli.md)).

`emblems` distingue robot uguali tra loro: `{"id attore": "icona"}`, per esempio `{"media":"disk","rete":"server"}`. Vale in tutte le viste, solo per attori bot, personal, global, review e specialist; l’icona è uno dei tipi di attore. Mettilo quando due o più robot compaiono insieme, non su uno solo.

Sul telefono il racconto di storia e luoghi resta fisso in basso (al massimo metà schermo, poi scorre al suo interno). Tieni `text` entro circa 200 caratteri: il resto va in `detail`.

## Gerarchia e confronto

Esempio minimo per una mappa. Sostituisci la fonte e il contenuto. Aggiungi righe, rami e alternative secondo il caso.

```json
{
 "profile":"review","title":"Chi decide?","goal":"structure",
 "actors":{"p":["user","Ada","Autrice","Prepara una proposta."],"v":["review","Revisore","Verifica","Controlla le prove."]},
 "sources":{"r":["Procedura","procedura.md","Sezione 2, controllo"]},
 "views":{"schema":{
  "title":"Chi verifica la proposta?","conclusion":"Ipotesi di lavoro","why":"Criterio","detail":"Una verifica esterna può intercettare errori.","refs":["r"],
  "layout":[{"label":"A","icon":"review","heading":"Revisione","trade":"Richiede un turno di verifica.","columns":4,"nodes":[["a","p",1,1,4],["b","v",2,1,4]],"links":[["a","b","review"]]}],
  "cases":[{"label":"Prova mancante","question":"Si può proseguire?","outcomes":[{"summary":"Manca la prova","text":"Il revisore chiede un allegato.","notice":["wait","In attesa"],"status":{"a":"wait"},"returns":[["b","a","chat","Allega la prova"]]}]}]
 }}
}
```

- Un layout per alternativa. Nodo = [id locale, id attore, riga, colonna iniziale, ampiezza]. Coordinate da 1. Usa la stessa posizione per lo stesso attore nelle alternative. Anche più di tre attori per riga. I collegamenti in discesa sono [id locale, id locale, simbolo]. Usa righe adiacenti per evitare incroci.
- Ogni caso contiene un esito per layout, nello stesso ordine. Oltre a summary, text e notice (ok, wait o danger e spiegazione) usa solo le differenze necessarie. status associa nodi a idle, wait, alert o ok. tail aggiunge nodi, extra collegamenti, inactive elenca gli indici dei collegamenti attenuati, changes contiene [indice, nuovo simbolo]. Indici da zero. returns traccia le richieste di ritorno ai destinatari originali, con quarto campo per il testo.
- Fai corrispondere l’azione al problema. L’assenza di prove non dimostra l’assenza di problemi. Non assegnare alle alternative miglioramenti non misurati.

## Campi della mappa

Obbligatori in `views.schema`: title, conclusion, why, detail, refs (almeno una), layout, cases. In ogni layout: label, icon (un tipo di attore), heading, trade, columns, nodes, links (anche `[]`). In ogni caso: label, question, outcomes. In ogni esito: summary, text, notice.

Limiti del disegno:

- I nodi non possono sovrapporsi né uscire da `columns`. Sul telefono stanno bene 6 colonne e fino a tre nodi per riga; oltre 6 colonne la mappa scorre.
- I collegamenti partono dal basso del primo nodo e arrivano in cima al secondo: vanno solo verso il basso. Per risalire usa `returns` [origine, destinazione, simbolo, testo], tratteggiato ai lati (rosso con simbolo alert, altrimenti ambra).
- `links` e `extra` hanno tre elementi [da, a, simbolo].

## Stati e avvisi

| Valore | Effetto |
| --- | --- |
| status `ok` | nodo evidenziato in verde |
| status `wait` | nodo ambra con bollino di pausa |
| status `alert` | nodo rosso con «!», rosso anche il collegamento in arrivo |
| status `idle` | nodo attenuato |
| notice `ok`, `wait`, `danger` | fascia sotto il disegno, verde ✓, ambra Ⅱ, rossa ⚠ |

`status` vale solo nella mappa. Nella storia l’allarme è il quarto valore di un collegamento: il nodo di arrivo prende il bollino, rosso se il notice è danger.

## Lettura guidata

`views.storia` è una lista di passaggi. Ogni passaggio richiede tutti questi campi: chapter, title, text, why, detail, refs (almeno una), variants (almeno una). Usa chapter per raggruppare i passaggi. Ogni variante richiede label, caption e una sola rappresentazione (columns con links, oppure bars); notice è facoltativo.

`why` non è una spiegazione: è un titolo breve. Compare nel pulsante «Approfondisci · why» e in cima al dettaglio, il cui testo è `detail`. `title` e `text` si vedono subito; `detail` e le fonti solo a richiesta, quindi ciò che conta va in `text` o nella caption.

```json
{"chapter":"Avvio","title":"Ada consegna","text":"Ada affida il controllo al revisore.","why":"Perché un revisore","detail":"Una verifica esterna intercetta errori.","refs":["r"],
 "variants":[{"label":"Consegna","caption":"La prova passa di mano.","columns":[["p"],["v"]],"links":[[0,1,"review",false]]}]}
```

- Diagramma locale con columns (1–3 colonne con 1–3 ID attore ciascuna) e links (anche `[]`; lista di [indice origine, indice arrivo, simbolo, booleano di allarme], tutti e quattro). Le linee sono rette da figura a figura: evita di unire la prima e la terza colonna, o due figure non vicine della stessa colonna, perché attraversano quella in mezzo. Conta gli attori da zero, dall’alto in basso per colonna. Il diagramma locale illustra un punto della mappa. Usa il layout gerarchico per la struttura estesa.
- Grafico con bars, una lista di [etichetta con valore e unità, lunghezza percentuale, spiegazione]. Indica denominatore, limiti e significato. Usa notice per eventuali avvisi.

## Simulazione a due autori

Il componente `views.simula` di questo profilo è specializzato. Usalo solo se corrispondono due autori, un lavoro indipendente, due attività incompatibili, tre strategie di coordinamento e una decisione con due esiti. Per altri casi usa i rami del formato base o un componente apposito. Non forzare analogie.

Limiti: `choices` del formato base qui non esiste e i due formati non si mescolano. Per far provare un’altra decisione serve il formato base, che però non ha mappa né capitoli. Le quantità sono fisse: parts 5; modes, tabs, explanations 3; options, messages, who 2; processors e lines 2 coppie; work 3 terne [codice, consegna, proprietario, esito] con proprietari 0, 0, 1; più tutti i testi di `copy`.

Consulta solo l’oggetto `views.simula` di [`review-completa.json`](../../../examples/review-completa.json) per il tracciato. Sostituisci i dati. scenario e model indicano il caso e il layout di rientro (da zero). who elenca gli autori, work le tre assegnazioni [codice, consegna, indice persona, esito], con proprietari 0, 0, 1. lines contiene domanda e risposta. modes, tabs, processors, messages ed explanations descrivono le alternative nel punto di interruzione. parts, copy e options contengono le tappe, i testi e le due decisioni. Verifica entrambe le risoluzioni e il ritorno alla mappa.

## Verifica della copertura

Associa mentalmente ogni elemento del messaggio a un passaggio preciso. Controlla la mappa completa e ogni coppia caso/alternativa, poi segui la lettura fino in fondo. Entra in un attore, approfondisci, raggiungi la fonte e torna alla stessa variante. Nel profilo a due autori verifica inoltre attività indipendente, scambio tra colleghi, confronto locale e controllo finale. Il test di migrazione del repository confronta la struttura osservabile con la pagina di riferimento del festival. La comprensibilità va verificata anche con il lettore.
