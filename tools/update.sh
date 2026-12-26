#!/usr/bin/env bash
# Run on the server: gets the newest game from GitHub and builds it.
# If a step fails, the website keeps showing the old game.
set -euo pipefail

update() {
  cd "$(dirname "$0")/.."
  if ! ls family-photos/*.jpg family-voice/voice-*.bin family-voice/voice.json > /dev/null; then
    echo "The family photos or voice are missing. Copy them first, see docs/server.md."
    exit 1
  fi
  git pull --ff-only
  docker run --rm -v "$PWD":/app -w /app node:24-slim \
    sh -c 'npm ci --no-audit --no-fund && npm run build'
  chmod -R a+rX dist
  echo "Done. The new game is online."
}

update
exit
