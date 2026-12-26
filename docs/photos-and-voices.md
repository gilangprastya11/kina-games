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
    python tools/voice/speak.py work <VoxCPM2> 1,2,3   # some takes of every other line
    python tools/voice/choose.py work                  # listens and keeps the best takes
    python tools/voice/pack.py work                    # fills family-voice/
    python tools/voice/page.py work                    # work/listen.html, to hear every line

A real recording always wins: put it in `work/real/<key>.wav`, and a second way
to say it in `<key>-2.wav`. Ask the person first. The voice program is
[VoxCPM2](https://huggingface.co/openbmb/VoxCPM2).

## Sounds

Effects, music and nature are free (CC0) recordings and real instruments in
`public/sounds/` ([credits](../public/sounds/CREDITS.md)). `tools/sounds/` has the
scripts and its own README. In the code, `src/core/sfx.js` lists every effect,
`music.js` the songs and `ambience.js` the birds, waves and crickets.

    node tests/browser/sounds.mjs                    # plays and measures each sound
