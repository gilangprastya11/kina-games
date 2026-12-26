"""Cuts real recordings into game lines. A real line always wins over a made one.

    python tools/voice/cut.py <work folder>

Reads work/source/*.wav and work/cuts.json: { key: [recording, start, end] }, in
seconds. A key that ends in -2, -3 ... is another version of the same line; the
game picks one of them each time. Writes work/real/<key>.wav.
"""
import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

FADE = 0.012  # seconds, so that a cut never clicks

work = Path(sys.argv[1])
out = work / 'real'
out.mkdir(exist_ok=True)
for key, (recording, start, end) in json.loads((work / 'cuts.json').read_text()).items():
    y, sr = sf.read(work / 'source' / f'{recording}.wav')
    y = y[int(start * sr) : int(end * sr)]
    n = int(FADE * sr)
    y[:n] *= np.linspace(0, 1, n)
    y[-n:] *= np.linspace(1, 0, n)
    sf.write(out / f'{key}.wav', y, sr)
    print(f'{key:30} {len(y) / sr:.2f} s')
