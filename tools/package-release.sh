#!/usr/bin/env bash
# Build the downloadable release packages.
#
# Each package holds the game, a small local server for that OS, a
# double-click launcher and a plain-language readme. No Python or Node is
# needed on the player's machine.
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$PWD"
OUT="$ROOT/dist/release"
BIN="$OUT/bin"

rm -rf "$OUT"
mkdir -p "$BIN"

build() {
  local goos="$1" goarch="$2" name="$3"
  ( cd tools/server && GOOS="$goos" GOARCH="$goarch" CGO_ENABLED=0 \
      go build -trimpath -ldflags "-s -w" -o "$BIN/$name" . )
}

build windows amd64 serve.exe
build linux amd64 serve-linux
build darwin arm64 serve-macos
build darwin amd64 serve-macos-intel

stage() {
  local name="$1"
  local dest="$OUT/$name"
  mkdir -p "$dest/game"
  cp index.html styles.css "$dest/game/"
  cp -r src public "$dest/game/"
  cp packaging/README.txt "$dest/README.txt"
  printf '%s\n' "$dest"
}

to_crlf() {
  sed -i 's/$/\r/' "$1"
}

WINDOWS="$(stage words-game-windows-x64)"
cp "$BIN/serve.exe" "$WINDOWS/serve.exe"
cp "packaging/windows/Start Game.bat" "$WINDOWS/Start Game.bat"
to_crlf "$WINDOWS/Start Game.bat"
to_crlf "$WINDOWS/README.txt"

LINUX="$(stage words-game-linux-x64)"
cp "$BIN/serve-linux" "$LINUX/serve-linux"
cp "packaging/linux/start-game.sh" "$LINUX/start-game.sh"
cp "packaging/linux/Start Game.desktop" "$LINUX/Start Game.desktop"
chmod +x "$LINUX/serve-linux" "$LINUX/start-game.sh" "$LINUX/Start Game.desktop"

MAC_ARM="$(stage words-game-macos-arm64)"
cp "$BIN/serve-macos" "$MAC_ARM/serve-macos"
cp "packaging/macos/Start Game.command" "$MAC_ARM/Start Game.command"
chmod +x "$MAC_ARM/serve-macos" "$MAC_ARM/Start Game.command"

MAC_INTEL="$(stage words-game-macos-x64)"
cp "$BIN/serve-macos-intel" "$MAC_INTEL/serve-macos"
cp "packaging/macos/Start Game.command" "$MAC_INTEL/Start Game.command"
chmod +x "$MAC_INTEL/serve-macos" "$MAC_INTEL/Start Game.command"

cd "$OUT"
for dir in words-game-*; do
  [ -d "$dir" ] || continue
  zip -qr "$dir.zip" "$dir"
done
rm -rf "$BIN" words-game-*/
ls -lh ./*.zip
