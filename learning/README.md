# Raccolta delle osservazioni · skill 1.10.0

È spenta per l'uso normale: nessuna registrazione automatica e nessuna scrittura nel repository. Si registra **solo se l’utente lo chiede**. I dati stanno fuori da git, in `~/.local/share/visual-skills/osservazioni/` (su Windows `%USERPROFILE%\.local\share\visual-skills\osservazioni`); la variabile `VISUAL_SKILLS_DATA` cambia cartella. La scheda in [observations](observations/json-preview.json) è un esempio, non viene letta né aggiornata.

Su richiesta, dalla cartella della skill puoi aggiungere uno o più flag alla generazione oppure registrare senza rigenerare la pagina (`python` al posto di `python3` su Windows).

```sh
python3 scripts/build.py --observe json-preview:missing+custom+schema+component+test:python-js-css:both
python3 scripts/build.py --observe navigation:regression+test:retry:both
python3 scripts/build.py --observe zoom:positive:preserve:both
```

Usa quattro campi separati da due punti.

1. Tema tecnico da [topics.json](topics.json). Le due frasi descrivono esigenza e limite o aspetto da verificare. Se manca un tema preciso, aggiungi nel solo catalogo locale una chiave tecnica generica e due frasi anonime verificabili. Riusa la stessa chiave per sinonimi. Se non puoi generalizzare senza rischi, ometti i dettagli e segnala il limite.
2. Tipi combinabili con +. missing per capacità assente, custom per adattamenti grafici, schema per formato insufficiente, positive e negative solo per feedback espliciti, loss per contenuto perso, visual per qualità ridotta, component per riuso, instructions per istruzioni ambigue, regression per comportamento peggiorato rispetto a una prova precedente, test per copertura necessaria.
3. Soluzione effettiva tra python-js-css, js-css, css, js, python, html, split (suddivisione), simplify, omit, native, preserve, clarify, retry, blocked o pending. In caso di rinuncia esplicita al lettore ciò che manca.
4. Potenziale di riuso tra both, companion, presentation, specific e unknown.

`--check` non registra. Se la scrittura fallisce, riferiscilo e riprova dopo la correzione senza rigenerare la pagina.

## Confini

- Nella cartella dei dati un file per tema riunisce le evidenze distinte per motore, skill, tipi, soluzione e riuso. I duplicati non riscrivono il file. Il generatore legge solo catalogo e singola scheda quando c'è un segnale. Non registra conteggi di utilizzo.
- Non conservare citazioni, nomi, identificativi di attività, percorsi esterni, dati del cliente, log, sorgenti, screenshot o testo della pagina. Usa solo codici ammessi e descrizioni tecniche generiche. Non copiare il registro nei progetti. Nessun invio, commit o rilascio automatico.
- In proposals si elaborano ipotesi distinte dai fatti su richiesta. In decisions si trascrivono soltanto decisioni esplicite del proprietario, citando la proposta e il perimetro autorizzato. Ogni modifica al motore e ogni rilascio richiedono approvazione esplicita. Le regole di completamento del lavoro rimangono nel progetto di appartenenza.

## Feedback contestuale

Apri Feedback nella pagina o in un dettaglio. Il pannello mostra localmente il punto di lettura e suggerisce per primo un motivo pertinente. Il giudizio e il motivo richiedono entrambi una scelta. La pagina si limita a preparare un codice. In caso di blocco degli appunti il testo rimane selezionabile. Un collega può consegnarlo a chi cura la guida, senza installare nulla.

Scegli Problema per un difetto o una difficoltà concreta, Idea per una miglioria facoltativa, Da preservare per un comportamento particolarmente utile che vorresti conservare. Ad esempio, se un cambio di colore ti permette di riconoscere un conflitto prima di leggere, questo è un elemento da proteggere nelle iterazioni successive. Non è richiesto un voto a fine lettura. Aspetto visivo distingue disposizione, contrasto e icone.

Le pagine usano il formato ps2. I sette campi sono formato, motore, skill, tipo di vista, aspetto, giudizio e posizione. ps1 resta leggibile con i primi sei campi. Un esempio fittizio è `ps2:1.4.0:ai-companion:dettaglio:visivo-layout:suggestion:mappa-1-3.nodo-2.zoom-1`.

La posizione è relativa alla stessa pagina e alla stessa edizione. Mappa, passo e luoghi riprendono il frammento di navigazione della guida (`luoghi-caso-passo`, `luoghi-0-0` per la mappa intera, da motore 1.5.0). La mappa a livelli usa `livelli-versione-numero` (numero del componente nell’ordine dei dati, 0 = tutto), `percorsi-percorso-passo` e `schede-numero`, senza nomi. Le altre viste usano l’indice di scena o scheda da 1, oppure avanzamento e alternativa del laboratorio. I dettagli aggiungono, quando disponibile, il numero del nodo o del comando visibile in ordine di documento da 1 e il livello di zoom. Se manca la pagina nella conversazione, chiedi quale prima di attribuire il feedback a un elemento specifico. Dopo un riordino verifica il riferimento. Pagine diverse con identiche coordinate tecniche e segnale possono produrre lo stesso codice. Il registro non identifica file o persone. Nessun percorso locale, URL, titolo o testo libero è incluso.

Quando il lettore consegna un codice, importalo solo se l’utente lo chiede. Verifica che sia un singolo codice con soli caratteri ASCII alfanumerici, punti, trattini e due punti. Passalo come singolo argomento senza valutare testo come comandi. Dalla radice del repository usa `python3 -B -m learning.feedback CODICE`. Il modulo verifica protocollo e valori ammessi prima di scrivere e conserva la versione originale della pagina. Un duplicato è già acquisito. Se l’importazione fallisce non dichiarare il feedback salvato. Per commenti espliciti in linguaggio naturale resta disponibile --observe.

## Analisi su richiesta

Dalla radice del repository usa `python3 -B -m learning.analyze`. Con `--topic json-preview` leggi soltanto quella scheda. Puoi combinare `--engine 1.4.0` e `--json` per limitare il confronto o ottenere dati strutturati. Il comando non viene eseguito durante la generazione.

L’analisi raggruppa le evidenze per tema e versione del motore. L’ordine è una scelta prudenziale per la revisione, senza punteggi di popolarità.

1. Rischio di regressione o perdita di informazioni e qualità.
2. Difficoltà segnalate o istruzioni problematiche.
3. Limiti di formato, codice aggiunto, ipotesi di riuso e prove mancanti.
4. Comportamenti apprezzati da preservare.

Mantieni visibili segnali discordanti, vista e origine. Distingui riscontri in due skill dall’ipotesi di utilità comune. Per il caso JSON, verifica con una seconda prova se l’anteprima è utile anche alla guida di team. Un suggerimento di prova non costituisce una decisione.

## Integrazione

L’adattatore [page.py](page.py) aggiunge il pannello alla pagina assemblata, prima della scrittura atomica, e ricalcola l’impronta di integrità. È attivo nei comandi delle due skill e nella guida di architettura. Il codice in engine resta indipendente. Se cambia il modello HTML verifica gli agganci con i test browser. Le pagine personalizzate esterne e le copie già distribuite non ricevono il pannello automaticamente.
