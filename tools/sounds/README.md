# How the sounds are made

All material is free (CC0); see `public/sounds/CREDITS.md`. The raw recordings
are large, so they stay outside git in `.art/sounds` (`clips/`, `inst/`, `fsd/`).

Run the scripts from that folder, for example `python ../../tools/sounds/music.py`,
with `tools/sounds` files copied beside the recordings or on `PYTHONPATH`:

| Script                                    | What it does                                                   |
| ----------------------------------------- | -------------------------------------------------------------- |
| `want.py`, `db.py`, `judge.py`, `fast.py` | describe the wanted sounds and rank free recordings            |
| `clean.py` + `picks.json`                 | cut the chosen recordings, soften them, make them equally loud |
| `notes.py`, `mix.py`                      | find the pitch of instrument recordings; mixing, echo, mp3     |
| `music.py` + `tunes.json`                 | arrange the folk tunes for the toy orchestra                   |
| `waltz.py`                                | the song of the home screen                                    |
| `louder.py`                               | animals as loud as the voice, also on a phone's small speaker  |
| `tonal.py`                                | chimes, fanfares, xylophone and violin notes                   |
| `craft.py`, `evolve.py`, `air.py`         | boing, horn, elephant, dinosaur, ticks, chick                  |
| `nature.py`                               | birds, farm, waves, crickets                                   |
| `credits.py`, `pack.py`                   | write the credits and pack everything into `public/sounds`     |

To change one effect: edit its line in `picks.json` (recording, start, length),
then run `clean.py <name>`, `credits.py` and `pack.py`. After `clean.py` for an
animal, run `louder.py <name>` too.
