"""Cuts a lone number out of each good take of "Tujuh! Pintar!".

    python tools/voice/cut_numbers.py <work folder>

Counting sounds more natural this way than from a number said on its own.
Writes takes/<number>.<round>n.wav for choose.py to judge.
"""
import sys
from pathlib import Path

import soundfile as sf
from pauses import pieces

takes = Path(sys.argv[1]) / 'takes'
for file in sorted(takes.glob('*-pintar.*.wav')):
    key, take = file.stem.replace('-pintar', '').split('.')
    y, rate = sf.read(file, dtype='float32')
    parts = pieces(y, rate)
    if len(parts) == 2:  # otherwise there was no clear pause between the words
        sf.write(takes / f'{key}.{take}n.wav', parts[0], rate)
        print(key, take, f'{len(parts[0]) / rate:.2f} s')
