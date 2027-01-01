"""Generate a private offline Companion page."""
from pathlib import Path
import sys

sys.dont_write_bytecode = True
# resolve() segue i link: la skill può essere collegata da un'altra cartella.
sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
from engine import companion as generator
from learning.collect import run
from learning.page import page

if __name__ == '__main__':
    generator.page = page
    try:
        run('ai-companion', generator.main)
    except (ValueError, TypeError, OSError, KeyError, AttributeError) as exc:
        raise SystemExit(str(exc))
