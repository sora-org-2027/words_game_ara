#!/usr/bin/env bash
# Starts the game on this machine and opens it in a browser with sound
# allowed. Double-click this file, or run ./start-game.sh
# Pass --no-open to start the server only.
set -e
cd "$(dirname "$0")"

PORT=4173
URL="http://localhost:$PORT"
PROFILE=".browser-profile/firefox"

# Start the local server unless something already answers on the port.
if ! (exec 3<>"/dev/tcp/127.0.0.1/$PORT") 2>/dev/null; then
  (python3 tools/serve.py > /tmp/sora-server.log 2>&1 &)
  sleep 1
fi

if [ "$1" = "--no-open" ]; then
  echo "$URL"
  exit 0
fi

open_with_chromium_family() {
  local bin="$1"
  "$bin" --autoplay-policy=no-user-gesture-required --start-fullscreen "$URL" >/dev/null 2>&1 &
  echo "Opened with $bin"
  exit 0
}

# Firefox needs a dedicated profile so sound is not blocked until a click.
open_firefox() {
  mkdir -p "$PROFILE"
  cat > "$PROFILE/user.js" <<'PREFS'
user_pref("media.autoplay.default", 0);
user_pref("media.autoplay.blocking_policy", 0);
user_pref("browser.shell.checkDefaultBrowser", false);
PREFS
  firefox -profile "$(cd "$PROFILE" && pwd)" --new-instance "$URL" >/dev/null 2>&1 &
  echo "Opened with firefox"
  exit 0
}

for bin in google-chrome google-chrome-stable chromium chromium-browser brave-browser microsoft-edge; do
  if command -v "$bin" >/dev/null 2>&1; then
    open_with_chromium_family "$bin"
  fi
done

if command -v firefox >/dev/null 2>&1; then
  open_firefox
fi

echo "No known browser found. Open $URL manually."
