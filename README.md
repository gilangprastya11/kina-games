# Main Bareng Kina

Thirty-two small 3D games for a child under three, starring Kina and her
family. Only tapping, dragging and holding; nobody can lose, there is no clock,
no ads, and no links out. When the child stops for a few seconds, a small hand
shows what to do.

| Family                           | Learning                       | Just for fun                |
| -------------------------------- | ------------------------------ | --------------------------- |
| Ciluk ba! (peekaboo with photos) | Huruf keluarga (family names)  | Tarik tisu                  |
| Ambil hidung (got your nose)     | Tulis angka (trace 1–9)        | Gelembung sabun             |
| Salon cantik (make-up)           | Suara hewan                    | Bunga kapas                 |
| Suapi aku (feeding)              | Cocokkan bentuk                | Telur ayam                  |
| Peluk jauh (long hugs)           | Hitung balon                   | Makan semangka              |
| Topi lucu                        | Teman planet                   | Petik brokoli               |
| Lepas plester                    | Piano pelangi                  | Mandi gajah                 |
| Tiup lilin                       | Sikat gigi                     | Taman musik                 |
| Selamat tidur                    | Antar makanan                  | Naik dino (count the coins) |
| Makan mi                         | Pakai baju (buttons)           | Ayunan                      |
|                                  | Halo, Matahari (night and day) | Hias donat                  |

## Run it

    npm install
    npm run dev        # http://localhost:5199
    npm run build      # finished website in dist/

## Photos and voices

- Photos go in `family-photos/` (see the README there). Git ignores them, so
  copy that folder by hand to any computer that builds the game.
- Hold **Orang tua: tahan** on the menu for the parents' corner: music, voice,
  play time, and recording your own voice for names, numbers and praise.
  Recordings stay on that device.
- Everything else is spoken in the family's own voice from `family-voice/`, which
  Git ignores too. Without that folder the device's Indonesian voice speaks.

### Making the family voice again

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
`public/sounds/` ([credits](public/sounds/CREDITS.md)). `tools/sounds/` has the
scripts and its own README. In the code, `src/core/sfx.js` lists every effect,
`music.js` the songs and `ambience.js` the birds, waves and crickets.

    node tests/browser/sounds.mjs                    # plays and measures each sound

## Put it on a server

The server needs git, Docker and a web server. It gets the game from GitHub and
builds it there. The photos and the voice are not on GitHub, so copy those once.

First time, on the server:

    mkdir -p /opt/games/kina && cd /opt/games/kina
    git init -b main
    git remote add origin https://github.com/gilangprastya11/kina-games.git
    git pull origin main && git branch -u origin/main

Then on the computer that has the photos (again only when they change):

    scp family-photos/*.jpg user@your-server:/opt/games/kina/family-photos/
    scp family-voice/voice* user@your-server:/opt/games/kina/family-voice/

And after every `git push`, on the server:

    bash /opt/games/kina/tools/update.sh

Use **https**: the microphone, offline play and "Add to Home Screen" need it.
[Caddy](https://caddyserver.com) arranges https by itself:

    kina.example.com {
        root * /opt/games/kina/dist
        encode gzip
        header X-Robots-Tag noindex
        header /sw.js Cache-Control no-cache
        file_server
    }

Everybody who knows the address can see the photos. To ask for a password, add
`basicauth` (`basic_auth` from Caddy 2.8) with the output of `caddy hash-password`.

Open it on the tablet and choose "Add to Home Screen". After the first visit it
also works without internet.

## Change things

- `src/games/` has one file per game; `src/games/index.js` is the menu order.
- `src/characters/family.js` describes how everybody looks and is named.
- `src/kit/` holds the toys (food, animals, letters), `src/core/` the engine.

## Change the 3D art

The people, animals, food and toys (`public/models/`) and the places behind
the games (`public/worlds/`) are made by small Python scripts in
`tools/blender/`. You only need [Blender](https://www.blender.org) 5 if you want
to change them. Work in a folder called `.art/` (git ignores it) and give
Blender full paths:

    blender -b -P tools/blender/people.py  -- kina   <full path>/.art/kina.glb
    blender -b -P tools/blender/animals.py -- kucing <full path>/.art/kucing.glb
    blender -b -P tools/blender/food.py    --        <full path>/.art/food.glb
    blender -b -P tools/blender/props.py   --        <full path>/.art/garden.glb garden   # or: toys
    blender -b -P tools/blender/fun.py     --        <full path>/.art/fun.glb fun
    blender -b -P tools/blender/places.py  -- meadow <full path>/.art/world-meadow.png 1920 64

Then shrink the results for the web:

    npm run pack:models   # .art/*.glb -> art/models (full detail) -> public/models (small)
    npm run pack:worlds   # .art/world-*.png -> public/worlds
    npm run pictures      # the menu pictures, with `npm run dev` open

## Quick to open

The menu comes first and everything else downloads behind it. A game waits only
for its own files, listed in `src/games/needs.js`. After adding a game or new
toys, play it with the robot and renew that list with `npm run needs`.

## Tests

    npm test                 # rules: letters, tracing, tunes, game list
    npm run test:browser     # with `npm run dev` open: a robot plays every game
    npm run test:app         # with `npm run build` and `npm run preview`: offline, sound, updates
    npm run test:speed       # the first visit on a middling phone; build and preview as well
    node tests/browser/live.mjs https://kina.example.com/   # is the website the same as dist/?
