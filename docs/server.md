# Put it on a server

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

A tablet looks for a new version every 15 minutes and when the game opens. It
downloads it quietly and switches by itself, only on the menu and never during a
game (`src/app/updates.js`).
