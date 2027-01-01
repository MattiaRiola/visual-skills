# Vista livelli

Una mappa che si apre per gruppi fino al singolo componente, con zone colorate e poche linee ordinate. Solo nel [profilo review](review.md), chiave `views.livelli`. Niente coordinate: i posti li sceglie la vista in base ai collegamenti. Esempio completo: [`rifugio.json`](../../../examples/rifugio.json).

Usala quando gli elementi sono tanti (oltre la ventina di [luoghi](luoghi.md)) e ha senso dire «questo sta dentro quello», o quando si confronta com’è oggi con una proposta. Per pochi elementi e tanti casi a passi resta `luoghi`.

## Esempio minimo

```json
{
 "profile":"review","title":"Il forno","goal":"structure",
 "actors":{
  "fuori":["globe","Fuori","clienti e fornitori","Chi arriva dalla strada."],
  "cli":["user","Clienti","comprano il pane","Ordinano al banco o dal sito."],
  "forno":["home","Forno","bottega e laboratorio","Tutto ciò che sta dietro la vetrina."],
  "sito":["globe","Sito","ordini","Raccoglie gli ordini della sera."],
  "cassa":["coins","Cassa","incassi","Il registratore del banco."]
 },
 "sources":{},
 "views":{"livelli":{
  "title":"Come arriva un ordine","text":"Tocca un gruppo per entrarci.","root":"Tutto il forno",
  "zones":[["strada","Fuori"],["dentro","Nel forno"]],
  "nodes":{"fuori":{"zone":"strada"},"cli":{"in":"fuori"},"forno":{"zone":"dentro"},"sito":{"in":"forno","state":"wait","note":"Risponde lentamente."},"cassa":{"in":"forno","state":"ok"}},
  "links":[["cli","sito","ordine della sera",{"main":true,"guard":"serve un account"}],["sito","cassa","totale da incassare"]]
 }}
}
```

## Campi

| Dove | Obbligatori | Facoltativi |
| --- | --- | --- |
| `livelli` | title, text, root (nome dell’insieme), nodes, links | zones, gate, compare, paths, sheets, refs, words, legend |
| componente in `nodes` | | in, zone, state, note, tech |
| versione in `compare` | id (minuscolo), label | heading, lines (riassunto mostrato nella vista d’insieme) |
| percorso in `paths` | label, steps | icon, text, where |
| scheda in `sheets` | label, title, blocks | icon, text |
| riquadro in `blocks` | title | text, state, tag, icon, node, rows, items, wide |

- **nodes:** id dell’attore → posizione. Nome, funzione, spiegazione e icona vengono da `actors`. `in` è il gruppo che lo contiene; senza, sta al livello più alto.
- **state:** ok (a posto), wait (da migliorare), alert (da sistemare), new (nuovo o cambiato), idle (spento). Le parole si cambiano con `words`. Un gruppo senza stato proprio prende il più serio tra i suoi componenti; i totali stanno nel testo a lato.
- **zones:** da due a tre [id, nome], dall’alto in basso. La prima è azzurra (l’esterno), la seconda verde (l’interno), la terza sabbia: l’ordine dà il significato, uguale in tutti i temi. Con le zone ogni componente del livello più alto ha `zone`; chi sta dentro un gruppo eredita la sua.
- **gate:** il componente del livello più alto che fa da varco tra due zone (router, portineria), disegnato sul confine e senza `zone`. I collegamenti tra una zona e l’altra passano da lì.
- **note:** perché ha quello stato. **tech:** dati tecnici, visibili solo nel dettaglio Tecnico.
- **compare:** due o più versioni. Con le versioni, `in`, `state` e `note` accettano un oggetto versione → valore. In `in` vanno scritte tutte, e `null` vuol dire «in questa versione non c’è».
- **links:** [da, a, che cosa passa, opzioni]. Opzioni: `in` (una sola versione), `kind` (`risk` non protetto, `new` nuovo), `main` (`true`: flusso principale), `guard` (come è protetto o, con risk, perché non lo è), `signal` (simbolo del messaggio). Scrivi i collegamenti tra i componenti veri: a raggrupparli pensa la vista. Senza `guard` la pagina dice «Nessun rischio segnalato», non «protetto».
- **paths:** `steps` è una lista di passi, oppure versione → lista. Un passo è [da, a, testo, esito], poi se servono il simbolo e, per ultimo, un oggetto con le eccezioni. Esiti: ok, wait, alert (rischio: passa), stop (la strada è chiusa).
  - **Continuità:** ogni passo parte da un componente già raggiunto e usa un collegamento che c’è in mappa. Non saltare passaggi e non inventarli: se manca un dato, chiedilo.
  - `{"start":"perché si riparte da qui"}`: il passo ricomincia davvero da un altro punto (un controllo periodico, un secondo dispositivo). La pagina lo racconta come nuova partenza.
  - `{"attempt":"che cosa si tenta"}`: il passo non è un collegamento normale, per esempio un attacco o una prova. La pagina lo racconta come tentativo.
  - `where`: componente → testo breve (o versione → testo) quando in quel caso il posto va spiegato. Esempio: un telefono fuori con la VPN, «con la VPN entra come se fosse in casa». Se il dispositivo sta davvero in un altro posto usa un altro componente.
- **sheets:** altre schede nella stessa pagina (cambiamenti, piano, scelte, limiti). In un riquadro `rows` è una lista di [etichetta, testo], `items` un elenco, `tag` un’etichetta libera, `node` aggiunge «Vedi sulla mappa», `wide` occupa tutta la riga.

`labels.levels` cambia il pulsante in alto.

## Comportamento

- Entrando, il riquadro toccato si allarga fino a diventare il contenitore; uscendo ci si richiude dentro e resta evidenziato. Vale per tocco, percorso in alto, Esc, Indietro e ricerca; saltando più livelli si attraversano uno per uno. Con movimento ridotto resta solo l’evidenza.
- A riposo si vedono tutte le linee, quando stanno in ordine. Dove non ci stanno passano prima quelle a rischio, nuove e `main`, poi almeno una per ogni componente, poi le altre finché c’è posto. Vale per l’insieme, i gruppi e i singoli componenti.
- Ciò che manca è nominato sotto il disegno («Non disegnate qui»); un riquadro che ha collegamenti ma nessuna linea porta la scritta «linee elencate sotto». Solo in questi casi compare «Qui vedi le linee principali».
- Scegliendo un componente o una linea non scompare e non si sposta nulla: le sue linee si accendono, le altre restano un po’ più tenui, quelle che mancavano si aggiungono, se c’è posto (possono incrociare le altre, mai corrervi sopra). Si lascia toccando un punto vuoto, ritoccando il componente o con Esc; un secondo Esc sale di livello. Trascinare e scorrere non lasciano la scelta.
- Un gruppo dentro la vista si apre al primo tocco. Uno fuori dalla cornice prima si sceglie, poi si apre con un secondo tocco o con «Entra in …». Un componente singolo si apre con «Apri il dettaglio di …», nel testo a lato. Passando il mouse non cambia nulla.
- Due linee hanno un tratto in comune solo se partono tutte dallo stesso componente o ci arrivano tutte; una a doppio senso resta sempre separata.
- Una linea ha al massimo due curve, non passa sotto un riquadro e a riposo non ne incrocia altre. Se non ci sta non si disegna: resta nell’elenco a lato, e da lì si può sempre scegliere.
- **Percorsi:** una scena sola e ferma per tutto il percorso, con i soli componenti coinvolti dentro i loro gruppi e le loro zone; da sinistra a destra su PC, dall’alto in basso sul telefono. Il passo attuale è acceso e animato, i fatti restano disegnati, i futuri sono appena accennati. A lato c’è l’elenco dei passi, da toccare. Toccare un componente ne apre la scheda senza muovere la scena; «Vedi nella mappa» porta alla mappa e Indietro riporta allo stesso passo. Tra le versioni i componenti comuni restano fermi, se sono almeno la metà.
- Sui riquadri niente numeri: un gruppo mostra in piccolo le figure di ciò che contiene. Una linea scelta dice a parole che cosa passa.
- La pagina si apre su Essenziale (nomi e stati). Normale aggiunge le funzioni, Tecnico i dati.
- Indirizzi: `#livelli-versione-componente` (versione da 0, `0` = tutto), con `/+da.a` per una linea aperta o `/+componente` per un componente scelto; `#percorso-numero-versione-passo`, con `/+componente` per la sua scheda; `#scheda-numero`. Cambiare versione, dettaglio o passo non aggiunge voci alla cronologia.

## Scelte che aiutano

- Metti `main` su pochi collegamenti, quelli che raccontano a che cosa serve il sistema: due o tre per gruppo. Meglio poche e tutte visibili: se compare «Non disegnate qui», togli qualche `main` o dividi il gruppo. Non togliere mai `risk` per fare spazio. Il resto si disegna dove c’è posto.
- Da tre a otto componenti per gruppo, al massimo tre o quattro livelli. Oltre, le linee si incrociano troppo sul telefono.
- Un percorso con quattro–sette componenti si legge bene anche sul telefono.
- `verifica.cjs` apre ogni componente in ogni versione, tutti i percorsi e le schede. Sono errori: una linea che manca senza avviso, un riquadro senza linee e senza scritta, una scelta che toglie o sposta qualcosa, un tratto condiviso che farebbe leggere un collegamento inesistente, una scena che si muove tra un passo e l’altro, un passo che parte da un componente mai raggiunto senza `start`, un passo senza collegamento in mappa senza `attempt`. Le linee a rischio, nuove o `main` avvisate ma non disegnate le elenca: vanno riferite.
