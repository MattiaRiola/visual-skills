"""Temi: stessi ruoli ovunque, contrasto dei testi e tonalità che mantengono il significato."""
import colorsys
import re
import unittest
from pathlib import Path

ASSETS = Path(__file__).parents[1] / 'engine/assets'
CSS = (ASSETS / 'theme.css').read_text(encoding='utf8').split('/* Fine dei colori. */')[0]
THEMES = {re.search(r'data-theme=([a-z-]+)', name)[1]: dict(re.findall(r'--([a-z0-9-]+):([^;}]+)', body))
          for name, body in re.findall(r'^([^\n{]*data-theme=[^{]+)\{(.*?)\}$', CSS, re.S | re.M)}
SURFACES = 'bg card soft raise mint idle zone0 zone1 zone2'.split()
TEXT = [(ink, on) for ink in ('ink', 'text', 'muted', 'pine') for on in SURFACES] + [
    ('pine-ink', 'mint'), ('tip-ink', 'tip')] + [('on-solid', on) for on in ('solid', 'solid-hover', 'wait-solid', 'bad-solid')] + [
    (k + '-ink', on) for k in ('ok', 'wait', 'bad', 'blue') for on in (k + '-bg', 'card', 'soft')] + [
    ('violet-ink', 'violet-bg')] + [(f'zone{n}-ink', f'zone{n}') for n in range(3)]
LINES = [(line, on) for line in ('wire', 'focus', 'ok-edge', 'wait-edge', 'bad-edge', 'blue-edge') for on in ('card', 'zone0', 'zone1')]


def rgb(value):
    value = value.strip().lstrip('#')
    value = ''.join(c * 2 for c in value) if len(value) == 3 else value
    return [int(value[i:i + 2], 16) / 255 for i in (0, 2, 4)]


def light(value):
    r, g, b = (c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in rgb(value))
    return .2126 * r + .7152 * g + .0722 * b


def contrast(a, b):
    a, b = sorted((light(a), light(b)))
    return (b + .05) / (a + .05)


class Themes(unittest.TestCase):
    def test_same_roles_everywhere(self):
        self.assertEqual(list(THEMES), ['light', 'dark', 'pastello', 'pastello-scuro', 'tecnico'])
        for name, tones in THEMES.items():
            self.assertEqual(set(tones), set(THEMES['light']), name)
        for script in ('theme-head.js', 'theme.js'):
            source = (ASSETS / script).read_text(encoding='utf8')
            for name in THEMES:
                self.assertRegex(source, rf"\b{name}\b", script)

    def test_contrast(self):
        low = [f'{name}: {ink} su {on} {contrast(t[ink], t[on]):.2f}' for name, t in THEMES.items()
               for pairs, least in ((TEXT, 4.5), (LINES, 2.9)) for ink, on in pairs if contrast(t[ink], t[on]) < least]
        self.assertEqual(low, [])

    def test_meaning_of_hues(self):
        ranges = {'zone0': (195, 225), 'zone1': (100, 170), 'ok-bg': (95, 165), 'wait-bg': (25, 48), 'blue-bg': (195, 225)}
        for name, tones in THEMES.items():
            for role, (low, high) in ranges.items():
                hue = colorsys.rgb_to_hls(*rgb(tones[role]))[0] * 360
                self.assertTrue(low <= hue <= high, f'{name}: {role} ha tinta {hue:.0f}')
            hue = colorsys.rgb_to_hls(*rgb(tones['bad-bg']))[0] * 360
            self.assertTrue(hue >= 335 or hue <= 15, f'{name}: bad-bg ha tinta {hue:.0f}')


if __name__ == '__main__':
    unittest.main()
