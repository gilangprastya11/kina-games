"""How a real mother's voice moves, in numbers, and how close a take comes.

A computer voice gives itself away by its pace and melody: single words come
out too fast and jump up and down too much, sentences are too flat and always
fall at the end. So the same few things are measured in the real recordings and
in every take. `Melody(real).distance(...)` is 0 for a take that moves like the
real ones; around 1 is an ordinary difference between two real lines, and from
2 on it sounds strange.
"""
import re

import librosa
import numpy as np

RATE = 16000
HOP = 160
# How much each thing counts, and the smallest spread that is allowed for it.
MEASURES = {
    'pace': (1.5, 0.05),  # seconds for one vowel
    'range': (1.0, 2.0),  # half notes between low and high
    'glide': (1.0, 4.0),  # how fast the pitch moves
    'end': (0.7, 1.5),  # the last part, higher (+) or lower (-) than the middle
    'swell': (0.4, 1.5),  # how much louder and softer it gets
}


def vowels(text):
    return max(1, len(re.findall('[aiueoé]', text.lower())))


def measure(y, text):
    """y at 16000 Hz. None if there is hardly any voice in it."""
    y = librosa.effects.trim(y, top_db=35)[0]
    pitch, _, _ = librosa.pyin(y, fmin=120, fmax=900, sr=RATE, frame_length=1024, hop_length=HOP)
    loud = librosa.amplitude_to_db(librosa.feature.rms(y=y, frame_length=512, hop_length=HOP)[0], ref=np.max)
    voiced = ~np.isnan(pitch)
    if voiced.sum() < 8:
        return None
    notes = 12 * np.log2(pitch[voiced] / 200)
    steps = np.abs(np.diff(notes))
    quarter = max(3, len(notes) // 4)
    return {
        'pace': len(y) / RATE / vowels(text),
        'range': np.percentile(notes, 95) - np.percentile(notes, 5),
        'glide': steps[steps < 3].mean() * 100,
        'end': notes[-quarter:].mean() - notes.mean(),
        'swell': loud[loud > -25].std(),
    }


def is_word(text):
    return len(text.split()) == 1


class Melody:
    """Learns from real lines: [(sound at 16000 Hz, text), …]."""

    def __init__(self, real):
        self.normal = {}
        for word in (True, False):
            found = [m for y, text in real if is_word(text) == word and (m := measure(y, text))]
            self.normal[word] = {
                name: (np.median([m[name] for m in found]), np.clip(np.std([m[name] for m in found]), least, 2 * least))
                for name, (_, least) in MEASURES.items()
            }

    def distance(self, y, text):
        return self.judge(y, text)[0]

    def judge(self, y, text):
        """(distance, how much the voice goes up at the end in half notes)"""
        m = measure(y, text)
        if not m:
            return 3.0, 0.0
        normal = self.normal[is_word(text)]
        far = {name: min(3, abs(m[name] - normal[name][0]) / normal[name][1]) for name in MEASURES}
        weights = {name: weight for name, (weight, _) in MEASURES.items()}
        return float(sum(far[n] * weights[n] for n in far) / sum(weights.values())), float(m['end'])
