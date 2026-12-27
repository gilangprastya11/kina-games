"""Cuts the groups from speak.py into single lines, at the pauses.

    python tools/voice/cut_groups.py <work folder>

The listener writes down when it heard every word. So it is known about where
one line ends and the next begins, and there the longest pause is the cut.
Writes takes/<key>.<group>.<round>.wav and takes/groups.json: what was noticed
about the group each take comes from.
"""
import json
import sys
from difflib import SequenceMatcher
from pathlib import Path

from groups import groups
from listen import RATE, Listener, load
from words import distance, plain

import librosa
import numpy as np
import soundfile as sf

BLOCK = 0.005  # seconds
AROUND = 0.22  # so far from the listener's guess a pause may be
QUIET = 0.05  # part of the usual loudness; below it is a pause
MARGIN = 0.04
SHORTEST = 0.25
MOST_WRONG = 0.12  # a group with more wrong letters is not used


def timed_words(listener, y):
    """[(word, start, end)] in seconds."""
    padded = np.concatenate([np.zeros(RATE // 4, 'float32'), y, np.zeros(RATE // 2, 'float32')])
    said, _ = listener.words.transcribe(padded, language='id', beam_size=3, word_timestamps=True)
    words = [(plain(w.word), w.start - 0.25, w.end - 0.25) for s in said for w in s.words]
    return [w for w in words if w[0]]


def borders(words, texts):
    """For every border between two lines: (end of the word before, start of the word after)."""
    heard = ''.join(w for w, _, _ in words)
    wanted = [plain(t) for t in texts]
    blocks = SequenceMatcher(None, heard, ''.join(wanted), autojunk=False).get_matching_blocks()
    ends = np.cumsum([len(w) for w, _, _ in words])
    found = []
    for at in np.cumsum([len(w) for w in wanted])[:-1]:
        i, j, n = min(blocks, key=lambda b: max(b.b - at, at - b.b - b.size, 0))
        place = i + min(max(at - j, 0), n) + max(at - j - n, 0)
        w = int(np.abs(ends - place).argmin())
        if abs(ends[w] - place) > 2 or w + 1 >= len(words):
            return None  # the border seems to be inside a word
        found.append((words[w][2], words[w + 1][1]))
    return found


def loudness(y, rate):
    hop = int(BLOCK * rate)
    loud = librosa.feature.rms(y=y, frame_length=hop * 4, hop_length=hop)[0]
    return loud / np.percentile(loud, 90)


def pause(loud, before, after):
    """The middle of the longest pause around here, else the quietest moment."""
    a, b = sorted((before, after))
    a, b = max(0, int((a - AROUND) / BLOCK)), min(len(loud) - 1, int((b + AROUND) / BLOCK))
    quiet = np.concatenate([[0], (loud[a:b] < QUIET).astype(int), [0]])
    starts, ends = np.flatnonzero(np.diff(quiet) == 1), np.flatnonzero(np.diff(quiet) == -1)
    if len(starts):
        k = (ends - starts).argmax()
        return (a + (starts[k] + ends[k]) / 2) * BLOCK
    return (a + loud[a:b].argmin()) * BLOCK


def cut(listener, file, texts):
    """One piece for every line, or None; and the rate."""
    y, rate = sf.read(file, dtype='float32')
    loud = loudness(y, rate)
    if max(map(len, texts)) == 1:
        return letters(y, rate, loud, len(texts)), rate
    if len(texts) == 1:
        return slices(y, rate, loud, [0, len(y) / rate]), rate
    words = timed_words(listener, librosa.resample(y, orig_sr=rate, target_sr=RATE))
    places = borders(words, texts) if words else None
    if places is None:
        return None, rate
    return slices(y, rate, loud, [0, *(pause(loud, *p) for p in places), len(y) / rate]), rate


def letters(y, rate, loud, count):
    """Letters have no pauses inside, so the longest pauses are the borders."""
    sound = np.flatnonzero(loud > QUIET)
    gaps = np.diff(sound)
    if (gaps > 0.08 / BLOCK).sum() < count - 1:
        return None
    longest = sorted(np.argsort(gaps)[::-1][: count - 1])
    middles = [(sound[k] + sound[k + 1]) / 2 * BLOCK for k in longest]
    return slices(y, rate, loud, [0, *middles, len(y) / rate])


def slices(y, rate, loud, edges):
    """The sound between the edges, without the silence around it."""
    pieces = []
    for a, b in zip(edges, edges[1:]):
        inside = np.flatnonzero(loud[int(a / BLOCK) : int(b / BLOCK)] > QUIET)
        if not len(inside):
            pieces.append(y[:0])
            continue
        first, last = a + inside[0] * BLOCK - MARGIN, a + inside[-1] * BLOCK + MARGIN * 2
        pieces.append(y[int(max(a, first) * rate) : int(min(b, last) * rate)])
    return pieces


def main(work):
    lines = json.loads((work / 'lines.json').read_text(encoding='utf8'))
    takes = work / 'takes'
    takes.mkdir(exist_ok=True)
    notes_file = takes / 'groups.json'
    notes = json.loads(notes_file.read_text(encoding='utf8')) if notes_file.exists() else {}
    members = groups(lines, {f.stem for f in (work / 'real').glob('*.wav')})
    listener = None
    for file in sorted((work / 'groups').glob('*.wav')):
        name, number = file.stem.rsplit('.', 1)
        if file.stem in notes or name not in members:
            continue
        listener = listener or Listener(work / 'real')
        texts = [lines[k] for k in members[name]]
        whole = listener.note(load(file))
        wrong = min(1, distance(plain(whole['heard']), plain(' '.join(texts))))
        pieces, rate = cut(listener, file, texts) if wrong < MOST_WRONG or len(texts) == 1 or name.startswith('huruf') else (None, 0)
        good = [(k, p) for k, p in zip(members[name], pieces or []) if len(p) > SHORTEST * rate]
        for key, piece in good:
            sf.write(takes / f'{key}.{name}.{number}.wav', piece, rate)
        notes[file.stem] = {'wrong': round(wrong, 2), 'like': whole['like'], 'heard': whole['heard']}
        notes_file.write_text(json.dumps(notes, indent=1, ensure_ascii=False), encoding='utf8')
        print(f'{file.stem:12} wrong {wrong:.2f} like {whole["like"]:.3f} {len(good)}/{len(texts)} lines', flush=True)


if __name__ == '__main__':
    main(Path(sys.argv[1]))
