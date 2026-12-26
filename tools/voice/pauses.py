"""Cuts "Uti! Uti! Uti!" into its pieces, at the silences."""
import librosa

QUIET = 32  # decibels below the loudest moment
PAUSE = 0.12  # seconds; shorter silences belong to the word itself, as in "sikat"
SHORTEST, LONGEST = 0.25, 2.5
MARGIN = 0.03


def pieces(y, rate):
    joined = []
    for start, end in librosa.effects.split(y, top_db=QUIET, frame_length=1024, hop_length=256):
        if joined and start - joined[-1][1] < PAUSE * rate:
            joined[-1][1] = end
        else:
            joined.append([start, end])
    margin = int(MARGIN * rate)
    good = [(a, b) for a, b in joined if SHORTEST < (b - a) / rate < LONGEST]
    return [y[max(0, a - margin) : b + margin] for a, b in good]
