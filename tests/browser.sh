#!/bin/sh
# Prepara le pagine di prova in una cartella temporanea e lancia in parallelo i test nel browser.
set -eu
demo=${1:?uso: tests/browser.sh CARTELLA_TEMPORANEA}
cd "$(dirname "$0")/.."
skills=skills
cp examples/*.json examples/festival.html "$skills/presentazioni-interattive/assets/guida.json" "$demo/"
cp "$demo/ripresa.json" "$demo/brief.json"
for f in brief ripresa; do python3 -B $skills/ai-companion/scripts/build.py "$demo/$f.json"; done
python3 -B $skills/ai-companion/scripts/build.py "$demo/ripresa.json" --extend "$demo/estensione.json"
python3 -B $skills/ai-companion/scripts/build.py "$demo/conflitto.json" --mode completo
python3 -B $skills/ai-companion/scripts/build.py "$demo/review-completa.json"
python3 -B $skills/ai-companion/scripts/build.py "$demo/museo.json"
python3 -B $skills/ai-companion/scripts/build.py "$demo/rifugio.json"
python3 -B $skills/presentazioni-interattive/scripts/build.py "$demo/guida.json"
python3 -B - "$demo" <<'PY'
import json, pathlib, sys
demo = pathlib.Path(sys.argv[1])
data = json.loads((demo / 'conflitto.json').read_text(encoding='utf8'))
data['versions'] = [dict(version=3, date='2026-12-31', changes=['Aggiunto il confronto']),
                    dict(version=1, date='2026-12-01', changes=['Prima stesura'])]
data['custom'] = ['Legenda a parte', 'Colori del progetto']
(demo / 'versioni.json').write_text(json.dumps(data), encoding='utf8')
PY
python3 -B $skills/ai-companion/scripts/build.py "$demo/versioni.json"

# Tre test alla volta: tutti insieme saturano una macchina piccola e fanno scadere le attese. I più lunghi per primi.
one() {
  name=$1; shift; start=$(date +%s)
  if node "tests/$name.cjs" "$@" >"$demo/$name.log" 2>&1; then echo "OK   $name"; else echo "ERRORE $name"; touch "$demo/fallito"; fi \
    | { read -r line; printf '%s (%s s)\n' "$line" $(($(date +%s) - start)); sed 's/^/     /' "$demo/$name.log"; }
}
rm -f "$demo/fallito"
printf '%s\n' "places $demo" "nav $demo" "levels $demo" "http $demo" "panel $demo" "dialogue $demo/review-completa.html $demo" \
  "feedback $demo" "viewer $demo" "parity examples/review-completa.html $demo/review-completa.html $demo" \
  "architecture" "presentation $demo/guida.html" >"$demo/elenco"
lane() {
  while :; do
    # mkdir è atomico: ogni riga dell'elenco la prende una corsia sola.
    n=0; found=
    while read -r line; do
      n=$((n + 1))
      if mkdir "$demo/turno-$n" 2>/dev/null; then found=$line; break; fi
    done <"$demo/elenco"
    [ -n "$found" ] || return 0
    set -- $found
    one "$@"
  done
}
rm -rf "$demo"/turno-*
lane & lane & lane &
wait
[ ! -e "$demo/fallito" ]
