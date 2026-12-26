"""Joins pieces of the real recordings into examples for the voice program.

    python tools/voice/examples.py <work folder>

One example per mood, 5 to 8 seconds each, because the program copies not only
the voice but also the melody. Reads work/examples.json:
{ mood: { text, parts: [[recording, start, end], ...] } }
Writes work/examples/<mood>.wav.
"""
import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

PAUSE = 0.18  # seconds between two pieces
FADE = 0.01
LOUDNESS = 0.12

work = Path(sys.argv[1])
out = work / 'examples'
out.mkdir(exist_ok=True)


def piece(recording, start, end):
    y, sr = sf.read(work / 'source' / f'{recording}.wav')
    y = y[int(start * sr) : int(end * sr)]
    n = int(FADE * sr)
    y[:n] *= np.linspace(0, 1, n)
    y[-n:] *= np.linspace(1, 0, n)
    loud = np.sqrt((y[np.abs(y) > np.abs(y).max() * 0.1] ** 2).mean())
    return y * (LOUDNESS / loud), sr


for mood, example in json.loads((work / 'examples.json').read_text(encoding='utf8')).items():
    joined = []
    for part in example['parts']:
        y, sr = piece(*part)
        joined += [y, np.zeros(int(PAUSE * sr))]
    y = np.concatenate(joined[:-1])
    y *= min(1, 0.95 / np.abs(y).max())
    sf.write(out / f'{mood}.wav', y, sr)
    print(f'{mood:8} {len(y) / sr:.1f} s  {example["text"]}')
