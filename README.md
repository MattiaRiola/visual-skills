# Visual Skills

Due skill per agenti di programmazione (Claude Code, Codex, OpenCode e altri che leggono i file `SKILL.md`) che trasformano una spiegazione in una pagina web animata e interattiva. Ogni pagina è **un solo file HTML**, si apre offline e non contatta nessun servizio.

*Two agent skills that turn an explanation into a single, offline, interactive HTML page. Documentation and page controls are in Italian.*

| Skill | Per chi legge | Esempi di richiesta |
| --- | --- | --- |
| [`ai-companion`](skills/ai-companion/SKILL.md) | chi sta lavorando con l’agente | «fammi capire con una pagina», «confronta le alternative», «dove sta cosa» |
| [`presentazioni-interattive`](skills/presentazioni-interattive/SKILL.md) | chi non ha seguito il lavoro | «presentami questo progetto», «guida animata per il team» |

L’agente scrive i contenuti in un file JSON; un generatore Python li controlla e li unisce al motore grafico. Per aggiornare una pagina si modifica il JSON e si rigenera.

## Esempi

GitHub mostra il codice degli HTML: per vederli scarica il repository e apri i file nel browser. Persone e dati sono inventati.

| Pagina | Cosa mostra |
| --- | --- |
| [Festival](examples/review-completa.html) | Confronto di tre strategie di coordinamento, con simulazione |
| [Museo](examples/museo.html) | Mappa di luoghi: un quadro in prestito, chi raggiunge il deposito, un allarme |
| [Rifugio](examples/rifugio.html) | Mappa a livelli: una stazione meteo oggi e nella proposta, dal gruppo al singolo sensore |
| [Biblioteca](examples/guida.html) | Presentazione per un gruppo: due richieste per l’ultima copia |
| [Architettura](docs/architecture/index.html) | Come funzionano le due skill, con un esempio JSON modificabile |

## Requisiti

- Python 3.9 o successivo, senza librerie esterne. Su Windows il comando è `python`.
- Un browser recente per leggere le pagine.
- Solo per la verifica nel browser e i test relativi: Node.js, [Playwright](https://playwright.dev/) e Google Chrome.

## Installazione

Le skill usano il motore che sta nello stesso repository: **collegale, non copiarle da sole**. Scarica il repository dove preferisci:

```sh
git clone https://github.com/MattiaRiola/visual-skills.git
cd visual-skills
```

Poi collega le due cartelle a quella delle skill del tuo agente. Per Claude Code è `~/.claude/skills`; per gli altri consulta la loro documentazione e cambia la prima riga.

**Linux e macOS**

```sh
SKILLS=~/.claude/skills
mkdir -p "$SKILLS"
ln -s "$PWD/skills/ai-companion" "$PWD/skills/presentazioni-interattive" "$SKILLS/"
```

**Windows (PowerShell)**, con giunzioni che non richiedono privilegi:

```powershell
$skills = "$env:USERPROFILE\.claude\skills"
New-Item -ItemType Directory -Force $skills | Out-Null
foreach ($n in 'ai-companion', 'presentazioni-interattive') {
  New-Item -ItemType Junction -Path "$skills\$n" -Target "$PWD\skills\$n"
}
```

Apri una sessione nuova e chiedi, per esempio: «Fammi capire con una pagina come funziona questo modulo». Una skill è un insieme di istruzioni che l’agente segue: leggi le differenze prima di aggiornare il repository.

## Uso senza agente

```sh
python3 skills/ai-companion/scripts/build.py percorso/pagina.json
python3 skills/presentazioni-interattive/scripts/build.py percorso/guida.json
```

Il generatore scrive l’HTML accanto al JSON; `--check` controlla senza scrivere. Formati: [base](skills/ai-companion/references/format.md), [review](skills/ai-companion/references/review.md), [luoghi](skills/ai-companion/references/luoghi.md), [livelli](skills/ai-companion/references/livelli.md) e [modello di presentazione](skills/presentazioni-interattive/assets/guida.json).

`node verifica.cjs <pagina.html o indirizzo> [cartella-schermate]` apre una pagina a 390 e 1366 px, ne percorre le viste e segnala errori, contrasto insufficiente, scritte tagliate e linee ambigue.

## Riservatezza

Una pagina contiene tutto ciò che l’agente ci ha scritto, anche nei dettagli chiusi: controllala prima di condividerla. Il pulsante Feedback prepara un codice senza testi né indirizzi, che si condivide solo copiandolo a mano ([protocollo](learning/README.md)).

## Struttura

| Cartella | Contenuto |
| --- | --- |
| `skills/` | istruzioni delle due skill, formati e comandi di generazione |
| `engine/` | motore: controlli in Python, grafica e interazioni in JavaScript e CSS |
| `learning/` | pannello Feedback e raccolta locale, solo su richiesta |
| `examples/`, `docs/` | pagine di esempio con i loro sorgenti |
| `tests/`, `verifica.cjs` | test e verifica delle pagine nel browser |

Novità nel [CHANGELOG](CHANGELOG.md). Per proporre una modifica leggi [CONTRIBUTING](CONTRIBUTING.md).

## Licenza

[MIT](LICENSE). Icone, personaggi e codice fanno parte del progetto; le pagine usano i caratteri del sistema e non incorporano librerie o font di terzi.
