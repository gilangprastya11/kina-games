"""Says every line in the family's voice, a few times each.

    python tools/voice/speak.py <work folder> [seeds, e.g. 1,2] [keys, e.g. kina,ayah]

The work folder holds lines.json (from lines.mjs) and the references
refA.wav + refA.txt, refB.wav + refB.txt: 5 to 10 seconds of clear speech and
the words in it. Runs only on this computer. Needs the package `omnivoice`.
The model is for non-commercial use.
"""
import json
import os
import sys
import time
from pathlib import Path

os.environ.setdefault('USE_HUB_KERNELS', '0')
import soundfile as sf
import torch
from omnivoice import OmniVoice, VoiceClonePrompt

work = Path(sys.argv[1])
seeds = [int(n) for n in (sys.argv[2] if len(sys.argv) > 2 else '1,2').split(',')]
only = sys.argv[3].split(',') if len(sys.argv) > 3 else None
takes = work / 'takes'
takes.mkdir(exist_ok=True)

# How Indonesian children say the letters.
LETTERS = dict(zip('kinamhybuergtl', 'Ka I En A Em Ha Ye Be U É Er Ge Té El'.split()))
lines = json.loads((work / 'lines.json').read_text(encoding='utf8'))
for key in lines:
    if key in LETTERS:
        lines[key] = LETTERS[key] + '!'
lines = {k: t if t[-1] in '.!?' else t + '!' for k, t in lines.items() if not only or k in only}

model = OmniVoice.from_pretrained('k2-fsa/OmniVoice', device_map='cuda:0', dtype=torch.float16)
start = time.time()
for ref in 'AB':
    saved = work / f'ref{ref}.pt'
    if not saved.exists():
        words = (work / f'ref{ref}.txt').read_text(encoding='utf8').strip()
        model.create_voice_clone_prompt(ref_audio=str(work / f'ref{ref}.wav'), ref_text=words).save(str(saved))
        torch.cuda.empty_cache()
    voice = VoiceClonePrompt.load(str(saved))
    for seed in seeds:
        todo = [k for k in sorted(lines, key=lambda k: len(lines[k])) if not (takes / f'{k}.{ref}{seed}.wav').exists()]
        for i in range(0, len(todo), 4):
            some = todo[i : i + 4]
            torch.manual_seed(seed * 1000 + i)
            sound = model.generate(
                text=[lines[k] for k in some],
                language=['Indonesian'] * len(some),
                voice_clone_prompt=[voice] * len(some),
            )
            for key, y in zip(some, sound):
                sf.write(takes / f'{key}.{ref}{seed}.wav', y, 24000)
        print(ref, seed, len(todo), 'lines', round(time.time() - start), 's', flush=True)
