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
own computer (an NVIDIA card with 6 GB is enough):

    node tools/voice/lines.mjs > work/lines.json     # every line the games say
    python tools/voice/speak.py work                 # a few takes of each line
    python tools/voice/choose.py work                # keeps the best, fills family-voice/

`work/` needs `refA.wav`/`refA.txt` and `refB.wav`/`refB.txt`: 5 to 10 seconds of
clear speech and the words in it. Real recordings of whole lines go in
`work/real/<key>.wav` and are used as they are. Ask the person first; the voice
model (OmniVoice) is for non-commercial use only.

## Sounds

Effects, music and nature are free (CC0) recordings and real instruments in
`public/sounds/` ([credits](public/sounds/CREDITS.md)). `tools/sounds/` has the
scripts and its own README. In the code, `src/core/sfx.js` lists every effect,
`music.js` the songs and `ambience.js` the birds, waves and crickets.

    node tests/browser/sounds.mjs                    # plays and measures each sound

## Put it on a server

The build is plain files, so any web server works. Build on the computer that
has the photos, then copy `dist/`:

    npm run build
    scp -r dist/* user@your-server:/var/www/kina/

Use **https**: the microphone, offline play and "Add to Home Screen" need it.
The photos are part of the website, so a password is a good idea. With
[Caddy](https://caddyserver.com), which arranges https by itself:

    kina.example.com {
        root * /var/www/kina
        basic_auth {
            family <output of: caddy hash-password>
        }
        encode gzip
        header /sw.js Cache-Control no-cache
        file_server
    }

Then open it on the tablet and choose "Add to Home Screen". After the first
visit it also works without internet.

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

    npm run pack:models   # .art/*.glb  -> public/models
    npm run pack:worlds   # .art/world-*.png -> public/worlds

## Tests

    npm test                 # rules: letters, tracing, tunes, game list
    npm run test:browser     # with `npm run dev` open: a robot plays every game
    npm run test:app         # with `npm run build` and `npm run preview`: offline, recording, rest timer
