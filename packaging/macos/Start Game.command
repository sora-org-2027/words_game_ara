#!/bin/bash
# Starts the game with sound allowed. Double-click this file.
cd "$(dirname "$0")"

URL_FILE="$PWD/url.txt"
PROFILE="$PWD/.browser-profile"
mkdir -p "$PROFILE"

rm -f "$URL_FILE"
nohup ./serve-macos -url-file "$URL_FILE" >/dev/null 2>&1 &
for _ in 1 2 3 4 5 6 7 8 9 10; do
  if [ -s "$URL_FILE" ]; then break; fi
  sleep 1
done
if [ ! -s "$URL_FILE" ]; then
  echo "The game server did not start." >&2
  exit 1
fi
URL="$(cat "$URL_FILE")"

if [ -d "/Applications/Google Chrome.app" ]; then
  open -a "Google Chrome" --args --user-data-dir="$PROFILE" --no-first-run --no-default-browser-check --autoplay-policy=no-user-gesture-required --start-fullscreen "$URL"
elif [ -d "/Applications/Microsoft Edge.app" ]; then
  open -a "Microsoft Edge" --args --user-data-dir="$PROFILE" --no-first-run --no-default-browser-check --autoplay-policy=no-user-gesture-required --start-fullscreen "$URL"
else
  open "$URL"
fi
