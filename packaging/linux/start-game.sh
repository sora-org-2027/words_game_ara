#!/usr/bin/env bash
# Starts the game with sound allowed. No installation needed.
set -e
cd "$(dirname "$0")"

URL_FILE="$PWD/url.txt"
PROFILE="$PWD/.browser-profile"
mkdir -p "$PROFILE"

rm -f "$URL_FILE"
nohup ./serve-linux -url-file "$URL_FILE" >/dev/null 2>&1 &
for _ in 1 2 3 4 5 6 7 8 9 10; do
  if [ -s "$URL_FILE" ]; then break; fi
  sleep 1
done
if [ ! -s "$URL_FILE" ]; then
  echo "The game server did not start." >&2
  exit 1
fi
URL="$(cat "$URL_FILE")"

for bin in google-chrome google-chrome-stable chromium chromium-browser brave-browser microsoft-edge; do
  if command -v "$bin" >/dev/null 2>&1; then
    "$bin" --user-data-dir="$PROFILE" --no-first-run --no-default-browser-check \
      --autoplay-policy=no-user-gesture-required --start-fullscreen "$URL" >/dev/null 2>&1 &
    exit 0
  fi
done

if command -v firefox >/dev/null 2>&1; then
  PROFILE="${XDG_CACHE_HOME:-$HOME/.cache}/words-game-ara-firefox"
  mkdir -p "$PROFILE"
  cat > "$PROFILE/user.js" <<'PREFS'
user_pref("media.autoplay.default", 0);
user_pref("media.autoplay.blocking_policy", 0);
user_pref("browser.shell.checkDefaultBrowser", false);
PREFS
  firefox -profile "$PROFILE" --new-instance "$URL" >/dev/null 2>&1 &
  exit 0
fi

xdg-open "$URL" >/dev/null 2>&1 || true
