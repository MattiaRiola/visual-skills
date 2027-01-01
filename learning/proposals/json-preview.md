# Anteprima sincronizzata · candidata da valutare

Evidenza [json-preview](../observations/json-preview.json). La guida di architettura usa il profilo review e un’estensione locale. Il caso è riproducibile aprendo i due nodi JSON della [mappa](../../docs/architecture/index.html#mappa-0-0).

Ipotesi per entrambe le skill. Un dettaglio dichiarativo collega un campo JSON a un’anteprima. Una scelta modifica il valore simulato e aggiorna insieme campo evidenziato e risultato. Il ripristino riporta entrambi allo stato iniziale. Nessuna modifica ai dati sorgente.

Prima di proporre l’implementazione verificare portabilità offline, tastiera, schermi stretti, valori trattati come testo e ritorno al dettaglio. Nessuna approvazione del componente o del rilascio è implicita.
