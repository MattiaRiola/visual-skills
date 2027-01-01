# Vista luoghi

Contenitori dentro zone, casi a passi sulla stessa mappa. Solo nel [profilo review](review.md), chiave `views.luoghi`. Niente coordinate: la posizione segue l’ordine in cui scrivi, così il telefono può riordinare la mappa.

## Esempio minimo

```json
{
 "profile":"review","title":"Dove sta il pane","goal":"structure",
 "actors":{
  "f":["project","Fornitore","porta la farina","Consegna all’alba, solo alla porta sul retro."],
  "p":["lock","Porta sul retro","unico ingresso","Chiusa dopo le otto."],
  "l":["project","Laboratorio","si impasta qui","Aperto di notte."],
  "a":["user","Ada","fornaia","Impasta e inforna."],
  "d":["disk","Dispensa","farina e sale","Scorte per tre giorni."]
 },
 "sources":{"r":["Ricettario","ricettario.md","Turni e consegne"]},
 "views":{"luoghi":{
  "title":"La farina entra da una porta sola","text":"Fuori il fornitore, dentro il laboratorio con Ada e la dispensa.","refs":["r"],
  "zones":[["fuori","Fuori"],["dentro","Dentro il forno"]],"gate":"p",
  "places":[{"actor":"f","zone":"fuori"},{"actor":"l","zone":"dentro","groups":[{"actors":["a","d"]}]}],
  "cases":[{"label":"Consegna","title":"Arriva la farina","steps":[
   {"title":"La farina entra","text":"Il fornitore la lascia in dispensa.","refs":["r"],"moves":[["f","d","hand","dieci sacchi"]],"status":{"d":["ok","piena"]}},
   {"title":"Dopo le otto non si entra","text":"La porta è chiusa: la consegna salta.","refs":["r"],"moves":[["f","l","hand","sacchi in ritardo","stop"]],"notice":["wait","Si riprova domani"]}
  ]}]
 }}
}
```

## Campi

| Dove | Obbligatori | Facoltativi |
| --- | --- | --- |
| `luoghi` | title, text, refs, zones, places, cases | gate, note, status, why con detail |
| contenitore in `places` | actor, zone | groups |
| gruppo in `groups` | actors | label |
| caso in `cases` | label (breve, è la scheda), title, steps | text (una riga nell’elenco), icon (tipo di attore), note |
| passo in `steps` | title, text, refs | moves, status, notice, why con detail |

- **zones:** da una a tre coppie [id, nome], dall’alto in basso. Ogni zona ha almeno un contenitore.
- **gate:** attore disegnato sul confine tra le due zone (servono esattamente due zone). Chi cambia zona passa sempre da lì. Non va ripetuto in `places`. Senza gate le linee attraversano il confine dove capita: non disegnare un varco che non esiste.
- **places:** un attore per contenitore, con dentro i suoi elementi. Ogni attore sta sulla mappa una volta sola. Un contenitore senza groups è un riquadro singolo.
- **moves:** da zero a quattro per passo, [da, a, simbolo, testo]. Partono uno dopo l’altro, viaggiano una volta e si fermano. Con il quinto valore `"stop"` la strada è vietata: rossa, tratteggiata, si ferma al bordo dell’arrivo. Il testo deve dire che cosa viene rifiutato.
- **status:** attore → [stato, parola]. Stati: work (lavora), wait (aspetta), ok (riuscito), alert (problema), idle (spento, fuori gioco). La parola è obbligatoria e breve, due o tre parole. Vale anche sui contenitori. Ogni passo elenca **tutti** gli stati veri alla fine: ciò che non ripeti sparisce. Quello di `luoghi` vale nella mappa intera.
- **notice:** [ok, wait o danger, testo], compare a movimento finito.
- **note:** una riga sotto la mappa, per dire che cosa manca o non è disegnato.
- **why** e **detail** vanno insieme, come nella storia, e aggiungono «Approfondisci».

Etichette in `labels`: `places` (pulsante in alto), `whole` (scheda della mappa intera), `absent` (testo prima dei contenitori assenti nel caso), `stop` (parola accanto a una strada vietata, di norma «non permesso»).

## Scelte che aiutano

- Da tre a sei casi, da tre a sette passi ciascuno, al massimo una ventina di elementi. Oltre, la mappa si legge male sul telefono.
- **Chi raggiunge che cosa:** un caso con un passo per punto di partenza. Gli spostamenti mostrano le strade, `"stop"` quelle chiuse, gli stati ok e idle con le parole «raggiunto» e «non raggiunto» gli arrivi; il perché va in text. Così la raggiungibilità sta tutta nei dati.
- **Una persona che usa più dispositivi** non sta dentro uno di questi: segna con uno stato il dispositivo che sta usando in quel passo.
- Sul telefono, nei casi, si vedono solo gli elementi che partecipano: spostamenti e stati decidono chi c’è.
- La posizione di un passo si apre con l’ancora `#luoghi-caso-passo`, da 1; `#luoghi-0-0` è la mappa intera. Dopo `/` c’è l’elemento aperto: `#luoghi-1-3/ada`.

Con [`verifica.cjs`](../../../verifica.cjs) controlla che nessuna linea sia rimasta senza strada: in quel caso la pagina la disegna dritta e la verifica segnala «percorso non trovato». Si risolve togliendo elementi o dividendo il passo.
