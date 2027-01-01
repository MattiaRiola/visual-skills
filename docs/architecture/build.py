"""Rigenera la guida di architettura con i due esempi interattivi."""
import json
from pathlib import Path
import shutil
import sys
import tempfile

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
SKILLS = ROOT / "skills"
sys.path.insert(0, str(ROOT))
from learning.page import page
from engine import companion, core, presentation, review


def read(path):
    return path.read_text(encoding="utf-8")


def examples():
    guide = json.loads(read(SKILLS / "presentazioni-interattive/assets/guida.json"))
    presentation.validate(guide)
    private = {"title": "Biblioteca", "goal": "brief", "views": {"essenziale": [
        {"title": "Ultima copia", "text": "Una copia disponibile."}
    ]}}
    companion.validate(private)
    scene = guide["scenes"][2]
    sample = {key: scene[key] for key in ("from", "to", "signal", "message", "state")}
    nodes = {key: guide["nodes"][key] for key in (scene["from"], scene["to"])}
    js = read(HERE / "examples.js")
    for key, value in (("PRIVATE_EXAMPLE", private), ("TEAM_EXAMPLE", sample), ("NODE_EXAMPLE", nodes)):
        js = js.replace(key, json.dumps(value).replace("<", r"\u003c"))
    return js


def build():
    source = HERE / "architecture.json"
    data = json.loads(read(source))
    companion.validate(data)
    modes = companion.choose(data, "auto")
    if set(modes) != {"schema", "storia"}:
        raise ValueError("Verifica i moduli richiesti dalle viste della guida")
    for key, ref in data["sources"].items():
        if not (HERE / ref[1].split("#")[0]).is_file():
            raise ValueError("Fonte mancante: " + key)
    model = review.select(data, modes)
    model["source"] = source.name

    with tempfile.TemporaryDirectory() as tmp:
        assets = Path(tmp) / "assets"
        shutil.copytree(core.ROOT / "assets", assets)
        template = assets / "review.html"
        template.write_text(read(template).replace("</style>", read(HERE / "examples.css") + "</style>"), encoding="utf-8")
        script = assets / "review.js"
        js = read(script)
        anchor = " add(detail,'small',v.caption)"
        if anchor not in js:
            raise ValueError("Verifica l’integrazione degli esempi nel dettaglio")
        script.write_text(js.replace(anchor, " jsonDemo(part[0])\n" + anchor, 1), encoding="utf-8")
        (assets / "examples.js").write_text(examples(), encoding="utf-8")
        scripts = ["panel.css", "request.js", "panel.js", "graphics.js", "review.js", "examples.js", "guide.js", "panorama.js", "start.js"]
        original = core.ROOT
        try:
            core.ROOT = Path(tmp)
            return page("review.html", model, scripts, "architecture")
        finally:
            core.ROOT = original


if __name__ == "__main__":
    core.atomic(HERE / "index.html", build())
