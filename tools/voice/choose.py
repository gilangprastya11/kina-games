"""Listens to every take, keeps the best one of each line and packs them.

    python tools/voice/choose.py <work folder>

Takes come from speak.py (work/takes). Real recordings of a line, if any, are
work/real/<key>.wav and always win. Writes family-voice/voice.bin and .json.
Needs `faster-whisper`, `librosa`, `transformers` and ffmpeg.
"""
import json
import os
import re
import subprocess
import sys
from pathlib import Path

import torch

lib = os.path.join(os.path.dirname(torch.__file__), 'lib')
os.add_dll_directory(lib)
os.environ['PATH'] = lib + os.pathsep + os.environ['PATH']
import librosa
import numpy as np

work = Path(sys.argv[1])
out = Path(__file__).parents[2] / 'family-voice'
lines = json.loads((work / 'lines.json').read_text(encoding='utf8'))
notes_file = work / 'heard.json'
notes = json.loads(notes_file.read_text(encoding='utf8')) if notes_file.exists() else {}

# The listener does not know the family, and writes numbers as digits.
SAME = {
    'gina': 'kina', 'kena': 'kina', 'gena': 'kina', 'kino': 'kina', 'qina': 'kina', 'akong': 'akung', 'aya': 'ayah',
    'mama': 'mamah', 'ralin': 'raline', 'jiluk': 'ciluk', 'cilok': 'ciluk', 'hooray': 'hore', 'horay': 'hore',
    'nyamnyam': 'nyam nyam', 'mua': 'muah', 'mwah': 'muah', 'asik': 'asyik', 'doma': 'domba', 'yah': 'ya',
    '1': 'satu', '2': 'dua', '3': 'tiga', '4': 'empat', '5': 'lima', '6': 'enam', '7': 'tujuh', '8': 'delapan',
    '9': 'sembilan', '10': 'sepuluh',
}  # fmt: skip


# What a letter should sound like to the listener.
LETTER = {
    'k': 'ka', 'i': 'i|e$|ee', 'n': 'n$|en', 'a': 'a', 'm': 'm$|em', 'h': 'ha', 'y': 'ye|ya', 'b': 'b', 'u': 'u|w?uu',
    'e': 'e', 'r': 'r$|er|air', 'g': 'g[^t]*$', 't': 't', 'l': 'l$|el',
}  # fmt: skip


def plain(text):
    words = re.sub(r'[^a-z0-9 ]+', ' ', text.lower().replace('é', 'e')).split()
    return ''.join(SAME.get(w, w) for w in words).replace(' ', '')


def distance(a, b):
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        last, row[0] = row[0], i
        for j, y in enumerate(b, 1):
            last, row[j] = row[j], min(row[j] + 1, row[j - 1] + 1, last + (x != y))
    return row[-1] / max(1, len(b))


def listen():
    todo = [f for f in sorted((work / 'takes').glob('*.wav')) if f.stem not in notes]
    if not todo:
        return
    from faster_whisper import WhisperModel
    from transformers import AutoFeatureExtractor, WavLMForXVector

    ear = WhisperModel('medium', device='cuda', compute_type='int8_float16')
    name = 'microsoft/wavlm-base-plus-sv'
    prepare = AutoFeatureExtractor.from_pretrained(name)
    who = WavLMForXVector.from_pretrained(name).cuda().eval()

    def speaker(y):
        with torch.no_grad():
            v = who(**prepare(y, sampling_rate=16000, return_tensors='pt').to('cuda')).embeddings[0]
        return torch.nn.functional.normalize(v, dim=0)

    wanted = sum(speaker(librosa.load(work / f'ref{r}.wav', sr=16000)[0]) for r in 'AB') / 2
    for f in todo:
        y = librosa.load(f, sr=16000)[0]
        padded = np.concatenate([np.zeros(4000, 'float32'), y, np.zeros(6000, 'float32')])
        said, _ = ear.transcribe(padded, language='id', beam_size=3, without_timestamps=True)
        loud = librosa.feature.rms(y=y, frame_length=1024, hop_length=256)[0]
        pitch = librosa.yin(y, fmin=130, fmax=700, sr=16000, frame_length=1024)[: len(loud)]
        notes[f.stem] = {
            'heard': ' '.join(s.text.strip() for s in said),
            'like': round(float(speaker(y) @ wanted), 3),
            'pitch': round(float(np.median(pitch[loud[: len(pitch)] > loud.max() * 0.25]))),
            'seconds': round(len(y) / 16000, 2),
        }
    notes_file.write_text(json.dumps(notes, indent=1), encoding='utf8')


def cost(key, note):
    if len(key) == 1:
        wrong = 0 if re.match(LETTER[key], note['heard'].lower()) else 0.3
    else:
        wrong = distance(plain(note['heard']), plain(lines[key]))
    return wrong * 3 + (1 - note['like']) + abs(np.log2(note['pitch'] / 350)) * 0.5


def tidy(path):
    """Trim the silence, make every line equally loud, and pack it as mp3."""
    y = librosa.load(path, sr=24000)[0]
    _, (a, b) = librosa.effects.trim(y, top_db=38, frame_length=512, hop_length=128)
    y = y[max(0, a - 480) : b + 2400]
    fade = min(1200, len(y) // 4)
    y[:120] *= np.linspace(0, 1, 120)
    y[-fade:] *= np.linspace(1, 0, fade)
    frames = librosa.feature.rms(y=y, frame_length=1024, hop_length=256)[0]
    y = y * (0.2 / np.sqrt((frames[frames > frames.max() * 0.3] ** 2).mean()))
    y = np.where(np.abs(y) > 0.7, np.sign(y) * (0.7 + 0.28 * np.tanh((np.abs(y) - 0.7) / 0.28)), y)
    return subprocess.run(
        'ffmpeg -v error -f f32le -ar 24000 -ac 1 -i - -c:a libmp3lame -b:a 64k -f mp3 -'.split(),
        input=y.astype('<f4').tobytes(), capture_output=True, check=True,
    ).stdout  # fmt: skip


listen()
places, sounds, at, doubtful = {}, [], 0, []
for key, text in lines.items():
    real = work / 'real' / f'{key}.wav'
    takes = [(cost(key, n), stem) for stem, n in notes.items() if stem.rsplit('.', 1)[0] == key]
    if not real.exists() and not takes:
        doubtful.append(f'{key}: no takes')
        continue
    best = min(takes, default=(0, ''))
    if not real.exists() and (best[0] > 0.75 or len(key) == 1):
        n = notes[best[1]]
        doubtful.append(f'{best[0]:.2f} {best[1]:42} {n["heard"]!r} like {n["like"]} pitch {n["pitch"]} {n["seconds"]} s')
    mp3 = tidy(real if real.exists() else work / 'takes' / f'{best[1]}.wav')
    places[key] = [at, len(mp3)]
    sounds.append(mp3)
    at += len(mp3)
out.mkdir(exist_ok=True)
(out / 'voice.bin').write_bytes(b''.join(sounds))
(out / 'voice.json').write_text(json.dumps(places), encoding='utf8')
print(len(places), 'lines', at // 1024, 'KB. Check these by ear:', *sorted(doubtful, reverse=True), sep='\n')
