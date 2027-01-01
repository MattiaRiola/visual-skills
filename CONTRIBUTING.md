# Contribuire

Segnalazioni e proposte sono benvenute, in italiano o in inglese. Per una correzione piccola apri direttamente una pull request; per una vista nuova, un campo nuovo del formato o un cambio di aspetto apri prima una issue con il caso d’uso.

## Preparare una modifica

1. Crea un ramo da `main` e tieni una sola modifica per pull request.
2. Se tocchi `engine/`, `learning/` o i sorgenti degli esempi, rigenera le pagine e includile nello stesso commit:

   ```sh
   python3 -B examples/build.py
   python3 -B docs/architecture/build.py
   ```

   Non modificare a mano gli HTML generati: un test li confronta con i sorgenti.
3. Aggiungi un test per il comportamento nuovo o corretto.
4. Lancia i test.

   ```sh
   python3 -B -m unittest discover -s tests
   demo=$(mktemp -d); tests/browser.sh "$demo"
   ```

   I primi richiedono solo Python e girano anche su GitHub. I secondi richiedono una shell POSIX, Node.js, Playwright e Google Chrome; se Playwright non è nel progetto, indica la sua cartella con `NODE_PATH`. Se non puoi lanciarli, scrivilo nella pull request.
5. Aggiungi una riga in «Non rilasciato» nel [CHANGELOG](CHANGELOG.md).

## Regole

- **Compatibilità:** i JSON già scritti restano validi. Un campo nuovo è facoltativo.
- **Nessuna dipendenza** nel generatore e nelle pagine: solo libreria standard di Python, JavaScript e CSS senza librerie, nessuna richiesta di rete.
- **Portabilità:** percorsi relativi, Linux, macOS e Windows.
- **Accessibilità:** tastiera, schermo da 390 px, movimento ridotto, contrasto in tutti i temi. Il significato non dipende solo dal colore.
- **Dati:** solo esempi inventati. Mai nomi reali, percorsi personali, indirizzi di rete privati, token o trascrizioni.
- **Skill:** le istruzioni sono eseguite da agenti sul computer di chi le installa. Una modifica a `SKILL.md`, `references/` o agli script spiega che cosa farà di diverso l’agente, e non aggiunge azioni che l’utente non ha chiesto.
- **Materiale di terzi:** icone, font e codice solo se originali o con licenza compatibile, indicando la fonte nella pull request.

I contributi sono distribuiti con la [licenza](LICENSE) del progetto.

## Versioni

`engine/VERSION` è la versione del motore, `metadata.version` in `SKILL.md` quella di ciascuna skill, i tag `vX.Y.Z` quella del repository. Le decide chi mantiene il progetto: una pull request non le cambia.
