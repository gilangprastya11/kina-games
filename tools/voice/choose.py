"""Listens to every take and keeps the best of each line.

    python tools/voice/choose.py <work folder>

Takes come from speak.py. Writes chosen.json, { key: [takes, best first] }, and
again.txt: the lines without a good take, for another round of speak.py.
"""
import json
import sys
from pathlib import Path

from listen import listen
from moods import mood
from words import wrong

GOOD = 0.5  # a take below this has the right words, the right voice and a lively melody
SECOND_BEST = 0.35  # so good that it may be a second version; only for praise, which is heard so often

# Measured on the real recordings.
REAL_LIKENESS = 0.9
FLAT = {'short': 4, 'long': 9}  # half notes; less movement sounds like a robot
LETTERS_PER_SECOND = 7.5


def unlike(key, note):
    """How far from the real voice. One letter is too short to recognise anybody."""
    if len(key) == 1:
        return 0.1
    return max(0, REAL_LIKENESS - (note['like'] if note['like'] == note['like'] else 0.5))


def cost(key, text, note):
    letters = max(4, sum(c.isalpha() for c in text))
    flat = FLAT['short' if letters < 10 else 'long']
    slow = note['seconds'] / (0.5 + letters / LETTERS_PER_SECOND)
    return round(
        3 * wrong(key, text, note['heard'])
        + 1.5 * unlike(key, note)
        + 0.5 * max(0, 1 - note['moves'] / flat)
        + 0.5 * max(0, slow - 1.3, 0.55 - slow)
        + 0.15 * max(0, -note['sure'] - 0.4)
        + (0.15 if '?' in note['heard'] and '?' not in text else 0),  # sounds like a question
        3,
    )


def main(work):
    lines = json.loads((work / 'lines.json').read_text(encoding='utf8'))
    notes = listen(work, work / 'takes')
    chosen, again = {}, []
    for key, text in lines.items():
        if (work / 'real' / f'{key}.wav').exists():
            continue
        takes = sorted((cost(key, text, n), name) for name, n in notes.items() if name.rsplit('.', 1)[0] == key)
        if not takes:
            again.append(key)
            continue
        best = takes[0]
        spare = [name for c, name in takes[1:2] if c < SECOND_BEST and mood(text) == 'happy']
        chosen[key] = [best[1], *spare]
        if best[0] > GOOD:
            again.append(key)
        n = notes[best[1]]
        mark = 'AGAIN' if best[0] > GOOD else ''
        print(f'{best[0]:5.2f} {best[1]:42}', *(f'{k} {v}' for k, v in n.items()), mark)
    (work / 'chosen.json').write_text(json.dumps(chosen, indent=1), encoding='utf8')
    (work / 'again.txt').write_text(','.join(again), encoding='utf8')
    print(f'{len(chosen)} lines chosen, {len(again)} need another round')


main(Path(sys.argv[1]))
