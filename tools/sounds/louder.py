"""Makes the animals as loud as the voice.

    python louder.py [name …]        works on out/fx/<name>.*.mp3, run it after clean.py

A phone or tablet speaker hardly plays low tones, and most of a moo is low. So
the loudness is measured as such a small speaker plays it, and the overtones
that the speaker can play are lifted a little.
"""
import glob
import sys

import librosa
import numpy as np
import scipy.signal as sig

from mix import SR, mp3

ANIMALS = ['sapi', 'kucing', 'ayam', 'bebek', 'domba', 'gajah', 'jago', 'anakAyam', 'dino']
LOUDNESS = -14.5  # decibels on a small speaker; the voice is at about -15
LOUDEST = -10.5  # decibels, for the loudest moment; a cluck must not make anybody jump
SMALL_SPEAKER = sig.butter(2, 450 / (SR / 2), 'high', output='sos')
LIFT = 0.8  # how much of the overtones is added
SOFT_FROM = 0.6  # peaks above this are rounded off
HIGHEST = 0.95


def heard(y):
    """Loudness of the loud parts, as a small speaker plays them."""
    z = sig.sosfilt(SMALL_SPEAKER, y)
    e = librosa.feature.rms(y=z, frame_length=2048, hop_length=512)[0]
    return 20 * np.log10(np.sqrt((e[e > e.max() * 0.3] ** 2).mean()) + 1e-9)


def loudest(y):
    """The loudest twentieth of a second."""
    return 20 * np.log10(librosa.feature.rms(y=y, frame_length=2048, hop_length=256)[0].max() + 1e-9)


def rounded(y):
    over = HIGHEST - SOFT_FROM
    a = np.abs(y)
    return np.where(a > SOFT_FROM, np.sign(y) * (SOFT_FROM + over * np.tanh((a - SOFT_FROM) / over)), y)


def louder(y):
    y = y + LIFT * sig.sosfiltfilt(SMALL_SPEAKER, y)
    for _ in range(4):  # rounding the peaks takes a little away, so do it a few times
        y = rounded(y * 10 ** (min(LOUDNESS - heard(y), LOUDEST - loudest(y)) / 20))
    return y


for name in sys.argv[1:] or ANIMALS:
    for path in sorted(glob.glob(f'out/fx/{name}.*.mp3')):
        y = librosa.load(path, sr=SR)[0]
        before = heard(y)
        y = louder(y)
        mp3(y, path, '80k')
        print(f'{path:28} {before:6.1f} -> {heard(y):6.1f} dB, loudest moment {loudest(y):.1f}')
