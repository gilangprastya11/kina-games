# Photos and voices

- Photos go in `family-photos/` ([how to name them](../family-photos/README.md)). Git ignores them, so
  copy that folder by hand to any computer that builds the game.
- Hold **Orang tua: tahan** on the menu for the parents' corner: music, voice,
  play time, and recording your own voice for names, numbers and praise.
  Recordings stay on that device.
- Everything else is spoken in the family's own voice from `family-voice/`, which
  Git ignores too. Without that folder the device's Indonesian voice speaks.

## Making the family voice again

After changing any spoken line, or with a better recording. It all runs on your
own computer; an NVIDIA card with 6 GB is enough. `tools/voice/` has one small
script per step, and `work` is a private folder such as `.art/voice`:

    node tools/voice/lines.mjs > work/lines.json       # every line the games say
    python tools/voice/cut.py work                     # real lines out of the recordings
    python tools/voice/examples.py work                # one short example per mood
    python tools/voice/speak.py work <VoxCPM2> 1,2,3   # says all other lines, a few times
    python tools/voice/cut_groups.py work              # cuts what was said into lines
    python tools/voice/choose.py work                  # keeps the takes closest to the real voice
    python tools/voice/pack.py work                    # fills family-voice/
    python tools/voice/page.py work                    # work/listen.html, to hear every line

What makes it sound like a person and not like a computer:

- Words that belong together are said together (`groups.py`): "Satu! Dua! Tiga!"
  in one breath gets the melody of somebody who counts. A word said all alone
  comes out hurried.
- Sentences are said as they are written. Stretched vowels and a slower pace were
  tried and sounded like a robot. Real recordings always sound best.
- `melody.py` measures pace, melody and endings of the real recordings, and
  every take is compared with them.
- `choose.py` writes `again.txt`, the lines that are not good enough yet. Say
  those again with other numbers: `speak.py work <VoxCPM2> 4,5,6 $(cat work/again.txt)`.

A real recording always wins: put it in `work/real/<key>.wav`, and a second way
to say it in `<key>-2.wav`. Ask the person first. The voice program is
[VoxCPM2](https://huggingface.co/openbmb/VoxCPM2).

## Sounds

Effects, music and nature are free (CC0) recordings and real instruments in
`public/sounds/` ([credits](../public/sounds/CREDITS.md)). `tools/sounds/` has the
scripts and its own README. In the code, `src/core/sfx.js` lists every effect,
`music.js` the songs and `ambience.js` the birds, waves and crickets.

    node tests/browser/sounds.mjs                    # plays and measures each sound
