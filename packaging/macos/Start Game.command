#!/bin/bash
# Starts the game with sound allowed. Double-click this file.
cd "$(dirname "$0")"

URL="http://127.0.0.1:4173/"
PROFILE="$PWD/.browser-profile"
mkdir -p "$PROFILE"

nohup ./serve-macos -root game >/dev/null 2>&1 &
sleep 1

if [ -d "/Applications/Google Chrome.app" ]; then
  open -a "Google Chrome" --args --user-data-dir="$PROFILE" --no-first-run --no-default-browser-check --autoplay-policy=no-user-gesture-required --start-fullscreen "$URL"
elif [ -d "/Applications/Microsoft Edge.app" ]; then
  open -a "Microsoft Edge" --args --user-data-dir="$PROFILE" --no-first-run --no-default-browser-check --autoplay-policy=no-user-gesture-required --start-fullscreen "$URL"
else
  open "$URL"
fi
