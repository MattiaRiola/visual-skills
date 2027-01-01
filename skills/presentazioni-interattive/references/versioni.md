# Versioni e aggiornamenti

Esempio fittizio di metadati nel JSON della guida

```json
{
  "release": {
    "version": "1.3.0",
    "services": {"Inviti": "4.1.0", "Registro": "2.0.0-rc.1"}
  }
}
```

Nella singola scena aggiungi ad esempio `"services": ["Inviti", "Registro"]`. L'elenco è facoltativo. La sezione espandibile in fondo alla guida mostra le versioni dichiarate ed evidenzia i servizi della scena attiva.

La riga in fondo mostra `release.version`, oppure la prima voce di `versions` se la guida la usa (formato in [SKILL.md](../SKILL.md)).

- Ricava le versioni dai tag, manifesti o riferimenti di rilascio del progetto. Mantieni i nomi e i formati originali, anche quando i servizi hanno cicli indipendenti. Distingui proposta, versione del codice e versione distribuita. Per una proposta esplicitalo nel testo della scena.
- Usa la numerazione della guida stabilita dal progetto. In assenza di convenzioni proponi una versione iniziale per una nuova guida e distingui correzioni, nuovi percorsi e riorganizzazioni incompatibili. Non dedurre la versione della guida da quella di un servizio. Non creare tag di progetto senza richiesta.
- Se mancano dati affidabili ometti i servizi incerti e i loro riferimenti, segnala il limite e lascia fuori release se la guida è ancora senza versione. Per argomenti senza servizi basta release.version. Il generatore accetta anche i sorgenti della 1.3.0.
- Per un aggiornamento richiesto confronta il comportamento mostrato con le fonti della versione di destinazione. Adatta le scene pertinenti, riprova le scelte e controlla i collegamenti. Conserva nel repository i dati e l’HTML autonomo secondo le convenzioni locali. Per pagine personalizzate usa il manifesto o indice già presente e aggiorna le indicazioni visibili senza convertire forzatamente il formato.
- Il comando --check controlla la struttura dei dati e i riferimenti interni. Nessuna scansione del codice, decisione di obsolescenza o modifica automatica delle versioni dei servizi. Il valore engineVersion nell’HTML proviene dal generatore.
