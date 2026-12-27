"""Says every line in the family's voice, in groups, a few times each.

    python tools/voice/speak.py <work folder> <VoxCPM2 folder> <rounds, e.g. 1,2,3> [groups or keys, e.g. angka,lucu-sekali]

The work folder holds lines.json (from lines.mjs), examples.json and examples/
(from examples.py). Lines with a real recording (real/<key>.wav) are left out.
Writes groups/<group>.<round>.wav; what exists is kept, so you can stop and go
on later. Runs only on this computer. Needs the package `voxcpm`.
"""
import json
import sys
import time
from pathlib import Path

import soundfile as sf
import torch
from groups import groups, mood_of, text_of
from small_model import load, remember, speak

# Even rounds follow the example more closely.
# Some lines come out better one way, some the other; choose.py decides.
STRENGTH = {1: 2.0, 0: 2.5}
STEPS = 20  # more steps, cleaner sound


def main(work, model_folder, rounds, only):
    out = work / 'groups'
    out.mkdir(exist_ok=True)
    lines = json.loads((work / 'lines.json').read_text(encoding='utf8'))
    examples = json.loads((work / 'examples.json').read_text(encoding='utf8'))
    real = {f.stem for f in (work / 'real').glob('*.wav')}
    wanted = groups(lines, real)
    if only:
        wanted = {name: keys for name, keys in wanted.items() if name in only or set(keys) & set(only)}
    model = load(model_folder)
    voices = {}
    start = time.time()
    for r in rounds:
        for name, keys in wanted.items():
            file = out / f'{name}.{r}.wav'
            if file.exists():
                continue
            feeling = mood_of(keys, lines)
            if feeling not in voices:
                # The new lines carry on where the real recording ends, in its melody.
                clip = str(work / 'examples' / f'{feeling}.wav')
                voices[feeling] = remember(model, clip, examples[feeling]['text'])
            y = speak(model, text_of(keys, lines), voices[feeling], seed=r, steps=STEPS, strength=STRENGTH[r % 2])
            sf.write(file, y, model.sample_rate)
        torch.cuda.empty_cache()
        print(f'round {r} done, {time.time() - start:.0f} s so far', flush=True)


main(
    Path(sys.argv[1]),
    sys.argv[2],
    [int(n) for n in sys.argv[3].split(',')],
    sys.argv[4].split(',') if len(sys.argv) > 4 else None,
)
