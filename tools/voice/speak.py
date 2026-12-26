"""Says every line in the family's voice, a few times each.

    python tools/voice/speak.py <work folder> <VoxCPM2 folder> <rounds, e.g. 1,2,3> [keys, e.g. kina,ayah] [thrice]

With `thrice` every line is said three times in a row and then cut up. Very
short words come out much clearer that way.

The work folder holds lines.json (from lines.mjs), examples.json and examples/
(from examples.py). Lines with a real recording (real/<key>.wav) are left out.
Takes that exist are kept, so you can stop and go on later.
Runs only on this computer. Needs the package `voxcpm`.
"""
import json
import sys
import time
from pathlib import Path

import soundfile as sf
import torch
from moods import mood, written
from pauses import pieces
from small_model import load, remember, speak

work, model_folder = Path(sys.argv[1]), sys.argv[2]
rounds = [int(n) for n in sys.argv[3].split(',')]
only = sys.argv[4].split(',') if len(sys.argv) > 4 else None
thrice = 'thrice' in sys.argv
takes = work / 'takes'
takes.mkdir(exist_ok=True)
lines = json.loads((work / 'lines.json').read_text(encoding='utf8'))
examples = json.loads((work / 'examples.json').read_text(encoding='utf8'))
wanted = [k for k in lines if (k in only if only else not (work / 'real' / f'{k}.wav').exists())]

model = load(model_folder)
voices = {}


def voice(name, carry_on):
    """Even rounds copy only the voice; odd rounds also carry on in the example's melody."""
    if (name, carry_on) not in voices:
        clip = str(work / 'examples' / f'{name}.wav')
        voices[name, carry_on] = remember(model, clip, examples[name]['text'] if carry_on else None)
    return voices[name, carry_on]


def save(name, y):
    """One file, or with `thrice` one file for every piece: uti.3a, uti.3b, uti.3c."""
    if not thrice:
        return sf.write(takes / f'{name}.wav', y, model.sample_rate)
    for letter, piece in zip('abcd', pieces(y, model.sample_rate)):
        sf.write(takes / f'{name}{letter}.wav', piece, model.sample_rate)


start = time.time()
for r in rounds:
    made = 0
    for key in wanted:
        name = f'{key}.{r}'
        if list(takes.glob(f'{name}*.wav')):
            continue
        text = ' '.join([written(key, lines[key])] * (3 if thrice else 1))
        save(name, speak(model, text, voice(mood(lines[key]), r % 2 == 1), seed=r))
        made += 1
    torch.cuda.empty_cache()
    print(f'round {r}: {made} takes, {time.time() - start:.0f} s so far', flush=True)
