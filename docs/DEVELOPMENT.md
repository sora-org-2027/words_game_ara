# Development notes

Technical details for working on the game. The user-facing instructions
are in the [README](../README.md).

## Stack

- Plain HTML, CSS and JavaScript ES modules. No framework, no bundler and
  no build step for the game itself.
- Hand tracking uses MediaPipe Tasks Vision 1.3.0. The library, WebAssembly
  files and model are vendored in `public/mediapipe`, so the game works
  offline.
- The Cairo font is vendored with its OFL licence in `public/assets/fonts`.
- Tests use Vitest; linting uses ESLint; formatting uses Prettier;
  `tsc` checks the JSDoc types.

## Structure

- `src/core` — level data, game state machine, rules and leaf distribution
- `src/scenes` — splash, calibration, menu, play, final
- `src/input` — MediaPipe hand tracking, gesture state, calibration
- `src/render` — canvas helpers, hand cursor, wooden overlays, image loader
- `src/audio.js` — decoded voice clips and synthesized effects
- `tests` — unit tests
- `tools/serve.py` — development server with no-store headers
- `tools/server` — tiny Go server bundled with release packages
- `packaging` — launchers and readme for the downloadable packages
- `tools/voice` — voice generation and listening pages

## Running locally

```bash
npm run serve
```

Then open <http://localhost:4173>. The server sends
`Cache-Control: no-store`, so a reload always runs the latest code.

If the browser appears to run old code, remember that this project has no
service worker. Cache entries from an earlier server without cache headers
can survive. Open the page on a fresh port (a different origin has an
empty cache) before debugging.

The game has no clicks, so browsers keep its audio suspended until the
page is allowed to play sound. Use the launcher (`start-game.sh`,
`start-game.desktop`, `start-game.bat`) or pass
`--autoplay-policy=no-user-gesture-required` to a Chromium browser.
Firefox needs `media.autoplay.default=0` in its profile.

## Checks

```bash
npm test          # Vitest unit tests
npm run lint      # ESLint
npm run typecheck # tsc in check mode (JSDoc types)
npm run format    # Prettier write
```

All four must pass before a release.

## Building the static site

```bash
npm run build
```

`tools/build-site.mjs` copies only the runtime files (`index.html`,
`styles.css`, `src`, `public`) into `dist/`. Tests, tools, documentation
and Node dependencies are not published.

Netlify builds from `netlify.toml`: command `npm run build`, publish
directory `dist`. The deployed site is automatic on every push to `main`.
The Netlify free plan shows its badge; it is injected by Netlify and cannot
be removed with CSS.

## Release packages

The downloadable packages need no Python, Node or any other runtime on the
player's machine:

- `tools/server/main.go` — a small static server that starts on
  `127.0.0.1:4173`, moves to the next free port when that one is busy,
  waits until it serves the first page, then writes its URL for the
  launcher. On Windows it also opens the browser itself. It sets explicit
  MIME types (`.mjs`, `.wasm`, `.task`) and no-store headers, and serves
  only the game folder.
- `tools/package-release.sh` — cross-compiles the server for Windows,
  Linux, macOS (arm64 and x64), stages the game, launchers and readme, and
  writes the zips into `dist/release`.
- `packaging/` — the launchers and the player-facing readme.
- `.github/workflows/release.yml` — on a `v*` tag, runs the checks, builds
  the packages and publishes them to GitHub Releases.

Build the packages locally:

```bash
bash tools/package-release.sh
```

Packages:

- `words-game-windows-x64.zip` — a single `Start Game.exe` plus the game
  files; no batch file
- `words-game-linux-x64.zip`
- `words-game-macos-arm64.zip`
- `words-game-macos-x64.zip`

The Windows executable serves the game and opens Edge (guaranteed on
Windows 10/11) or Chrome with a dedicated profile and the autoplay flag.
It is unsigned, so SmartScreen or antivirus software may ask for
confirmation on first run; code signing is the long-term fix. The Linux
and macOS packages use their own launchers.

## Artwork

The three level scenes are composed from the client's clean design: the
zoo background, the animal of each level and the word board. The UI screens
extracted from the clean design are the title board splash, the levels
board with three unlock variants, and the clean wooden board used behind
every overlay, with text and buttons drawn on the wood. The falling leaves
use the clean leaf image. The progress highlight is a golden glow using
the exact per-letter boxes extracted from the design PDF. The hand cursor
is the natural back-of-hand pair from the developer's `gemini_assets`
(open hand and fist).

The calibration screen (`calibration.js`) is an original canvas layout
drawn in the game's own zoo/cream/gold/wood palette with Cairo and the hand
artwork. It replaces the earlier pages that had been built from another
game's reference screenshots; those reference images are not part of the
repository or build. Runtime images are WebP (down from about 8.4 MB to 1.4 MB of game
artwork) and the canvas fills the whole viewport instead of letterboxing.
Every launch, including from the hub, shows the splash then calibration
(open hand -> close fist -> open again) then the levels menu. The separate
text-heavy welcome screen and the corner-star reach screen were removed by
client request. Each calibration step has a short hold and a praise state
(«أحسنت!» / «ممتاز!») with sparkles and a chime. A slower intro demo (3s)
plays once before the first level starts. Without a reach area the central
half of the camera frame maps onto the full screen so the edges stay
reachable.

When Game 1 is launched from the Sora hub, the hub stores a small
same-origin handoff in sessionStorage so the game knows where to return on
«خروج من اللعبة». The game still shows its splash and runs its own open /
fist / reopen calibration before the levels menu, and starts the camera and
MediaPipe in parallel with the first frame. Camera permission is asked
once on the hub origin because `/arabic/` is served on that same origin
(local server rewrites to the sibling repo; Netlify `_redirects` handles
the deployed hub). The game no longer waits for voice clips or camera
startup before drawing the splash, and static media/fonts/audio cache
headers are set in `netlify.toml`.

Exit options are separate: the existing levels-menu buttons stay as they
are, while «خروج من اللعبة» on pause, game over and the final screen returns
to the hub when `hub` was provided (or when running under `/arabic/`);
without a hub URL it falls back to resetting the session to the splash
screen. The artwork belongs to the client and is not licensed for reuse.


## Wall lab (without a projector)

`wall.html` is an internal test page for the projected-wall version. It
works without a projector or camera in simulation mode: a synthetic camera
warps the expected projected frame into a perspective quad, applies a
weak projector/camera color response and sensor noise, and simulates ball
hits and a persistent arm. The page also supports a real camera device
picker, four draggable calibration corners, a color calibration gradient
and a debug overlay. Core code lives in `src/wall/` (`homography.js`
for the four-corner mapping, `detector.js` for color fitting and patch
tracking, `imaging.js` for sampling, and the lab scene/synthetic helpers)
with tests in `tests/homography.test.js` and `tests/wallDetector.test.js`.
Run `npm run serve` and open `/wall.html`; the lab is intentionally not
included in the public build until wall mode is ready.

## Voice

The 18 clips in `public/assets/audio/voice` were generated with SILMA TTS
from hand-written vocalized Arabic text. See `tools/voice/README.md`. The
important rule: the pipeline applies its own tashkeel to any text with fewer
than three harakat, which can change short names; every clip disables that
(`force_tashkeel=False`) and spells the harakat out.

The short effects are synthesized with the Web Audio API. Gameplay music
starts with the splash and has two CC0 tracks that alternate by level:
"Children's March Theme" by Cleyton Kauffman and "Banana Track" by skrjablin.
On level complete and the final screen the gameplay track fades out quickly
(0.35s) while the separate celebration loop, "Happy Loop" by wipics (CC0),
fades in (0.25s) as the audible winner with recorded applause. On game over
the gameplay track crossfades to a looped sad-trombone "wah wah" clip by
kirbydx (Freesound, CC0), while wrong picks play a game-show wrong-answer
buzzer by -Andreas (Freesound, CC0), followed by the game-over sound. A short recorded clap plays on each
correct letter. The pause menu mutes or unmutes all music only; voices and
effects are unaffected.

## Hidden test switch

Adding `?test=1` to the page address installs `window.__handTest` and
`window.__testProbe`. It is used by automated browser tests and is
invisible to players. It changes nothing for a normal visit.
