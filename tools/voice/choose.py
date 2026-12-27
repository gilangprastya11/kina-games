"""Listens to every take and keeps the best of each line.

    python tools/voice/choose.py <work folder>

Takes come from cut_groups.py. Writes chosen.json, { key: [takes, best first] },
and again.txt: the lines without a good take, for another round of speak.py.
"""
import json
import sys
from pathlib import Path

from groups import groups
from listen import listen, load
from melody import Melody, is_word
from moods import mood
from words import distance, plain, wrong

GOOD = 0.75  # a take below this has the right words, the right voice and a real melody
SECOND_BEST = 0.5  # so good that it may be a second version; only for praise, which is heard so often
MOST_RISE = 1.5  # half notes; a sentence that goes up more at the end sounds like a question
REAL_LIKENESS = 0.92  # measured on the real recordings
TOGETHER = ['angka']  # counting sounds best when all numbers come from one take


def misheard(key, text, note, group, others):
    """0 when the words are right. A short word is only understood well inside its group."""
    alone = wrong(key, text, note['heard'])
    if not is_word(text) or alone == 0:
        return alone
    if any(distance(plain(note['heard']), plain(o)) < 0.2 for o in others):
        return 1  # cut in the wrong place
    # Still, of two takes the one that is also understood alone is better.
    return min(alone, 0.05 if group['wrong'] < 0.05 else group['wrong'] * 2) + 0.2 * min(alone, 1)


def cost(key, text, note, group, others):
    # One word is too short to recognise a voice, so there the whole group counts.
    like = group['like'] if is_word(text) else note['like']
    broken = 0 if is_word(text) else max(0, len(note['heard'].split()) - len(text.split()))  # "di no" for "dino"
    rise = 0 if '?' in text or is_word(text) else max(0, note['rise'] - MOST_RISE)
    question = '?' in note['heard'] and '?' not in text and not is_word(text)
    return round(
        3 * misheard(key, text, note, group, others)
        + 3 * max(0, REAL_LIKENESS - like)
        + 0.5 * note['melody']
        + 0.15 * max(0, -note['sure'] - 0.6)
        + (0.15 if question else 0)
        + 0.2 * broken
        + 0.15 * rise,
        3,
    )


def add_melody(work, notes, lines):
    """Measures the melody of every new take against the real recordings."""
    todo = [name for name in notes if 'rise' not in notes[name] and name.split('.')[0] in lines]
    if not todo:
        return
    heard = json.loads((work / 'real' / 'heard.json').read_text(encoding='utf8'))
    names = json.loads((work / 'real' / 'texts.json').read_text(encoding='utf8'))
    text = lambda key: names.get(key) or lines.get(key) or heard[key]['heard']
    real = Melody([(load(f), text(f.stem)) for f in sorted((work / 'real').glob('*.wav'))])
    for name in todo:
        key = name.split('.')[0]
        far, rise = real.judge(load(work / 'takes' / f'{name}.wav'), lines[key])
        notes[name] |= {'melody': round(far, 2), 'rise': round(rise, 1)}
    (work / 'takes' / 'heard.json').write_text(json.dumps(notes, indent=1, ensure_ascii=False), encoding='utf8')


def main(work):
    lines = json.loads((work / 'lines.json').read_text(encoding='utf8'))
    notes = listen(work, work / 'takes')
    add_melody(work, notes, lines)
    from_group = json.loads((work / 'takes' / 'groups.json').read_text(encoding='utf8'))
    real = {f.stem for f in (work / 'real').glob('*.wav')}
    members = groups(lines, real)
    chosen, again, costs = {}, [], {}
    for name, keys in members.items():
        for key in keys:
            others = [lines[k] for k in keys if k != key]
            costs[key] = sorted(
                (cost(key, lines[key], n, from_group[take.split('.', 1)[1]], others), take)
                for take, n in notes.items()
                if take.split('.')[0] == key and take.split('.', 1)[1] in from_group
            )
        if name in TOGETHER:
            one_take(keys, costs)
        for key in keys:
            takes = costs[key]
            if not takes or takes[0][0] > GOOD:
                again.append(key)
            if not takes:
                continue
            spare = [t for c, t in takes[1:2] if c < SECOND_BEST and mood(lines[key]) == 'happy']
            chosen[key] = [takes[0][1], *spare]
            n = notes[takes[0][1]]
            mark = 'AGAIN' if takes[0][0] > GOOD else ''
            print(f'{takes[0][0]:5.2f} {takes[0][1]:44} of {len(takes)}', *(f'{k} {v}' for k, v in n.items()), mark)
    (work / 'chosen.json').write_text(json.dumps(chosen, indent=1), encoding='utf8')
    (work / 'again.txt').write_text(','.join(again), encoding='utf8')
    print(f'{len(chosen)} lines chosen, {len(again)} need another round: {",".join(again)}')


def one_take(keys, costs):
    """Puts the round that is best for all these lines in front."""
    rounds = {take.rsplit('.', 1)[1] for key in keys for _, take in costs[key]}
    total = {}
    for r in rounds:
        mine = [next((c for c, take in costs[key] if take.endswith(f'.{r}')), 9) for key in keys]
        if max(mine) <= GOOD:
            total[r] = sum(mine)
    if total:
        best = min(total, key=total.get)
        for key in keys:
            costs[key].sort(key=lambda item: not item[1].endswith(f'.{best}'))


if __name__ == '__main__':
    main(Path(sys.argv[1]))
