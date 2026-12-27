"""Listens to every clip in a folder and writes down what it notices.

    python tools/voice/listen.py <work folder> <folder with clips>

Writes <folder>/heard.json: the words heard, how much it sounds like the real
person (work/real) and how lively the melody is. Clips already in the list are
skipped. Needs faster-whisper, librosa and transformers.
"""
import json
import os
import sys
from pathlib import Path

import torch

lib = os.path.join(os.path.dirname(torch.__file__), 'lib')
os.add_dll_directory(lib)
os.environ['PATH'] = lib + os.pathsep + os.environ['PATH']
import librosa
import numpy as np
from faster_whisper import WhisperModel
from transformers import AutoFeatureExtractor, WavLMForXVector

RATE = 16000
SPEAKER = 'microsoft/wavlm-base-plus-sv'


class Listener:
    def __init__(self, real_folder):
        self.words = WhisperModel('medium', device='cuda', compute_type='int8_float16')
        self.prepare = AutoFeatureExtractor.from_pretrained(SPEAKER)
        self.who = WavLMForXVector.from_pretrained(SPEAKER).cuda().eval()
        real = [self.speaker(load(f)) for f in sorted(real_folder.glob('*.wav'))]
        self.wanted = torch.nn.functional.normalize(sum(real), dim=0)

    @torch.no_grad()
    def speaker(self, y):
        y = np.pad(y, (0, max(0, RATE // 2 - len(y))))  # the model needs a little length
        v = self.who(**self.prepare(y, sampling_rate=RATE, return_tensors='pt').to('cuda')).embeddings[0]
        return torch.nn.functional.normalize(v, dim=0)

    def note(self, y):
        padded = np.concatenate([np.zeros(4000, 'float32'), y, np.zeros(6000, 'float32')])
        said, _ = self.words.transcribe(padded, language='id', beam_size=3, without_timestamps=True)
        said = list(said)
        return {
            'heard': ' '.join(s.text.strip() for s in said),
            'sure': round(float(np.mean([s.avg_logprob for s in said])), 2) if said else -9,
            'like': round(float(self.speaker(y) @ self.wanted), 3),
            **melody(y),
        }


def load(path):
    return librosa.effects.trim(librosa.load(path, sr=RATE)[0], top_db=38)[0]


def melody(y):
    """The middle of the pitch (Hz) and how far it moves (half notes)."""
    pitch, voiced, _ = librosa.pyin(y, fmin=120, fmax=800, sr=RATE, frame_length=1024, hop_length=256)
    notes = 12 * np.log2(pitch[voiced]) if voiced.any() else np.zeros(1)
    low, middle, high = np.percentile(notes, [5, 50, 95])
    return {
        'pitch': round(float(2 ** (middle / 12))),
        'moves': round(float(high - low), 1),
        'seconds': round(len(y) / RATE, 2),
    }


def listen(work, folder):
    notes_file = folder / 'heard.json'
    notes = json.loads(notes_file.read_text(encoding='utf8')) if notes_file.exists() else {}
    todo = [f for f in sorted(folder.glob('*.wav')) if f.stem not in notes]
    if todo:
        listener = Listener(work / 'real')
        for f in todo:
            notes[f.stem] = listener.note(load(f))
        notes_file.write_text(json.dumps(notes, indent=1, ensure_ascii=False), encoding='utf8')
    return notes


if __name__ == '__main__':
    for name, n in listen(Path(sys.argv[1]), Path(sys.argv[2])).items():
        print(f'{name:32}', *(f'{k} {v}' for k, v in n.items()))
