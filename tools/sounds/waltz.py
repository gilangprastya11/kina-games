"""The song of the home screen: "The more we get together", an old tune (1788 or
earlier) that belongs to everybody, as a merry waltz for the toy orchestra.

    python waltz.py            writes out/music/together.mp3
"""
import json

import numpy as np

from mix import Mix, loud, mp3, rng
from music import CH, shaker
from notes import SR, play

BEAT = 60 / 138
INTRO = 4  # bars of rhythm before the tune
# One chord for every bar of the tune.
CHORDS = 'C C G C C C G C G C G C C C G C'.split()
LOUDNESS = -20

jitter = lambda: rng.normal() * 0.006


def rhythm(mix, at, chord, bar, full):
    """Oom-pah-pah: bass on one, guitar on two and three."""
    root, triad = CH[chord]
    low = root - 12 if root > 45 else root
    mix.add(play('bass', low if bar % 2 == 0 else low + 7, 0.7), at + jitter(), 0.6, 0, 0.08)
    for beat in (1, 2):
        for i, note in enumerate(triad):
            mix.add(play('strum', note, 0.5), at + beat * BEAT + i * 0.012, 0.17, -0.35, 0.18)
        if full:
            for note in triad:
                mix.add(play('pizz', note + 12, 0.4), at + beat * BEAT + jitter(), 0.1, 0.4, 0.25)
    for beat in range(3):
        mix.add(SHAKER[(bar * 3 + beat) % len(SHAKER)], at + beat * BEAT, 0.13 if beat else 0.07, 0.5, 0.1)


def tune(mix, start, voices):
    at = start
    for note in TUNE:
        length = note['beats'] * BEAT
        strong = 1.1 if abs((at - start) / BEAT % 3) < 0.1 else 0.92
        for name, up, rest, volume, side in voices:
            mix.add(play(name, note['midi'] + up, length + rest), at + jitter(), volume * strong, side, 0.28)
        at += length


VERSES = [
    [('marimba', 12, 0.6, 0.62, 0.05), ('glock', 24, 1.0, 0.1, 0.25)],
    [('flute', 12, 0.05, 0.34, -0.1), ('kalimba', 12, 0.6, 0.38, 0.15), ('glock', 24, 1.0, 0.06, 0.3)],
    [('marimba', 12, 0.6, 0.5, 0.05), ('flute', 12, 0.05, 0.22, -0.2), ('glock', 24, 1.0, 0.11, 0.25)],
]

if __name__ == '__main__':
    TUNE = json.load(open('tunes.json'))['together']
    SHAKER = shaker()
    bar = 3 * BEAT
    bars = INTRO + len(VERSES) * len(CHORDS)
    mix = Mix((bars + 2) * bar + 2)
    for i, chord in enumerate(['C', 'G', 'C', 'G']):
        rhythm(mix, i * bar, chord, i, False)
    for i, note in enumerate([79, 84, 88, 91]):
        mix.add(play('glock', note, 1.5), (INTRO - 1) * bar + i * BEAT * 0.75, 0.1, 0.2, 0.4)
    for verse, voices in enumerate(VERSES):
        start = (INTRO + verse * len(CHORDS)) * bar
        for i, chord in enumerate(CHORDS):
            rhythm(mix, start + i * bar, chord, i, verse > 0)
        tune(mix, start, voices)
    for i, note in enumerate([72, 76, 79, 84]):
        mix.add(play('harp', note, 3), bars * bar + i * 0.07, 0.3, -0.2 + 0.15 * i, 0.4)
    mix.add(play('bass', 36, 1.8), bars * bar, 0.55)
    x = mix.out()
    x[:, -int(1.5 * SR) :] *= np.linspace(1, 0, int(1.5 * SR))
    mp3(loud(x, LOUDNESS), 'out/music/together.mp3')
    print(round(x.shape[1] / SR, 1), 's')
