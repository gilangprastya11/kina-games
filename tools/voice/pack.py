"""Packs the voice for the game: family-voice/voice.json and voice-0.bin, voice-1.bin, ...

    python tools/voice/pack.py <work folder>

Real recordings (real/<key>.wav, and real/<key>-2.wav for a second version)
always win. All other lines come from chosen.json. Needs librosa and ffmpeg.

The voice is cut into small parts, so the first words do not have to wait for
all the others. Lines of one game are next to each other in lines.json.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

import librosa
import numpy as np
from melody import is_word, vowels

RATE = 48000
LOUDNESS = 0.2
PART = 300_000  # bytes, about
PEAK = 0.7  # louder peaks are rounded off softly
CALM = 0.36  # seconds for one vowel in a sentence, as in the real recordings
SLOWEST = 1.12  # a made line is never slowed down more than this; more would be heard

work = Path(sys.argv[1])
out = Path(__file__).parents[2] / 'family-voice'
lines = json.loads((work / 'lines.json').read_text(encoding='utf8'))


def sources():
    """{ key: file }; the second version of `hore` is called `hore-2`."""
    found = {f.stem: f for f in sorted((work / 'real').glob('*.wav'))}
    for key, takes in json.loads((work / 'chosen.json').read_text(encoding='utf8')).items():
        if key in found:
            continue
        for i, take in enumerate(takes, 1):
            found[key if i == 1 else f'{key}-{i}'] = work / 'takes' / f'{take}.wav'
    order = list(lines)
    return dict(sorted(found.items(), key=lambda item: order.index(re.sub(r'-\d$', '', item[0]))))


def tidy(path):
    """Cuts the silence and makes every line equally loud."""
    y = librosa.load(path, sr=RATE)[0]
    _, (a, b) = librosa.effects.trim(y, top_db=38, frame_length=1024, hop_length=256)
    y = y[max(0, a - RATE // 50) : b + RATE // 10]
    start, end = RATE // 200, min(RATE // 20, len(y) // 4)
    y[:start] *= np.linspace(0, 1, start)
    y[-end:] *= np.linspace(1, 0, end)
    loud = librosa.feature.rms(y=y, frame_length=2048, hop_length=512)[0]
    y = y * (LOUDNESS / np.sqrt((loud[loud > loud.max() * 0.3] ** 2).mean()))
    over = 0.98 - PEAK
    return np.where(np.abs(y) > PEAK, np.sign(y) * (PEAK + over * np.tanh((np.abs(y) - PEAK) / over)), y)


def calm(key, path):
    """How much slower a made sentence should be. Real recordings stay as they are."""
    text = lines.get(re.sub(r'-\d$', '', key), '')
    if path.parent.name == 'real' or is_word(text):
        return 1
    y = librosa.effects.trim(librosa.load(path, sr=16000)[0], top_db=35)[0]
    return float(np.clip(CALM / (len(y) / 16000 / vowels(text)), 1, SLOWEST))


def mp3(y, slower=1):
    """`rubberband` changes the pace and leaves the pitch and the colour of the voice alone."""
    pace = f'-af rubberband=tempo={1 / slower:.3f}:formant=preserved:pitchq=quality' if slower > 1.02 else ''
    command = f'ffmpeg -v error -f f32le -ar {RATE} -ac 1 -i - {pace} -c:a libmp3lame -b:a 80k -f mp3 -'
    return subprocess.run(command.split(), input=y.astype('<f4').tobytes(), capture_output=True, check=True).stdout


places, parts = {}, [b'']
for key, file in sources().items():
    if len(parts[-1]) > PART:
        parts.append(b'')
    sound = mp3(tidy(file), calm(key, file))
    places[key] = [len(parts) - 1, len(parts[-1]), len(sound)]
    parts[-1] += sound
out.mkdir(exist_ok=True)
for old in out.glob('voice*.bin'):
    old.unlink()
for i, part in enumerate(parts):
    (out / f'voice-{i}.bin').write_bytes(part)
(out / 'voice.json').write_text(json.dumps(places), encoding='utf8')
print(f'{len(places)} clips in {len(parts)} parts, {sum(map(len, parts)) // 1024} KB')
