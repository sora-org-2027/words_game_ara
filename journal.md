# Journal

## 2026-12-26 -- Game 1 deployed and hub pushed after meeting approval

### What was done
- Committed Game 1 changes as `eb9902c`, fast-forwarded `main` to `dev`, and pushed both branches to origin. Netlify auto-deployed `main`; live https://words-game-ara.netlify.app now serves WebP assets (old PNG returns 404, Level 1 WebP 200), and a live browser test passed splash -> calibration (open, fist, reopen) -> levels menu.
- Committed hub changes as `6a77e66` and pushed `main` to origin. Hub deployment/domain remains for later per client direction.
- Updated the shared lessons playbook with the live/pushed repo state.

### Interface changes made
- None beyond the already-built commits.

### What I struggled with / broke
- None.

### Test status

```
Game 1: 62 passed (62), lint/typecheck/format/build clean
Hub: 3 passed (3), tsc clean
Live Game 1 browser flow: passed
```

### Handoff to next agent

- Game 1 is live at commit `eb9902c`; hub code is pushed at `6a77e66` but undeployed.
- Client recommended leaving hub for later; continue with her next Game 1 requests.
- Release zips/tags still reference v0.3.0 until a new release is cut.

## 2026-12-26 -- Game 1 HUD, pause/game-over polish, extra leaves and wrong buzzer

### What was done
- Pause audio button changed from text to a drawn speaker icon with sound waves; muted state shows a red X.
- Removed the «اختر مستوى» game-over button; repeat and exit are now the only two buttons, centered. Removed the dead game-over quit branch and unused import from main.js.
- Pause menu buttons moved up (rows y=380 and 468; confirm buttons y=480) so they sit comfortably inside the wooden board.
- HUD aligned: pause button y=18 (same as score/hearts planks, h=64); score/hearts text/icon centers at y=50; hearts centered evenly in the plank at 52px spacing, size 36.
- Leaves: added 4 extra shuffled distractor letters per level (level 1 = 13 leaves, levels 2/3 = 12), still shuffled across letters, lanes and rows.
- Audio: wired the loaded `wrong.mp3` game-show buzzer into `playEffect('wrong')` (0.85 gain), with synth only as fallback; matches docs/credits.
- Tests updated for the new HUD/pause positions, removed game-over button and extra leaves. Browser verified play HUD, pause menu icon/button positions, game over state and 13 leaves.

### Interface changes made
- Pause audio button is icon-only (no label); game-over hit map no longer returns quit.
- Leaves count is letters.length + 4.

### What I struggled with / broke
- The recorded wrong buzzer had been loaded but never used since the earlier commit; found by grepping playback paths. Logged in the lessons ledger.

### Test status

```
Game 1: 62 passed (62), lint/typecheck/format/build clean
Hub: 3 passed (3), tsc clean
```

### Handoff to next agent

- Changes remain uncommitted; live Game 1 v0.3.0 and hub undeployed.
- Confirm with client whether the reported "hitting" sound was the wrong-answer synth now replaced by the buzzer, or another trigger.

## 2026-12-26 -- Calibration prompt enforcement

### What was done
- Calibration now requires the hand cursor inside the dashed frame for every step (open, fist, reopen), matching the prompt; outside the frame resets the hold. Added «داخل الإطار» to fist and reopen titles so wording and rule agree.
- Added two calibration scene tests: outside-frame rejection, and the complete open -> fist -> reopen flow including result thresholds.

### Interface changes made
- Calibration scene update checks cursor bounds against AREA before any gesture phase.

### What I struggled with / broke
- The inside-frame check had been dropped when the stars/reach screen was removed; restored and covered by tests.

### Test status

```
Game 1: 62 passed (62), lint/typecheck/format/build clean
Hub: 3 passed (3), tsc clean
```

### Handoff to next agent

- Changes remain uncommitted; live Game 1 v0.3.0 and hub undeployed, pending approval.
- Keep every prompt and its acceptance condition in sync; add outside-condition tests for future games.

## 2026-12-26 -- Calibration correction: open -> fist -> reopen, no stars

### What was done
- Corrected the onboarding over-cut: restored calibration inside Game 1 with open hand -> fist -> reopen open hand, removed the stars/reach screen and all reach-point collection. Holds are short (open 500ms, fist 420ms, reopen 300ms, praise 320/420ms).
- Calibration now runs on every launch, including from the hub: splash -> calibration -> menu. The hub handoff still supplies `hubUrl` for exiting back to the hub, but no longer skips calibration.
- Result keeps `reach: null`, so input uses the central-50% default mapping for edges.
- Updated the shared playbook, `AGENTS.md`, `docs/DEVELOPMENT.md` and the mistakes ledger to reflect the corrected requirement.

### Interface changes made
- Calibration phases: open -> fist -> confirm -> done.
- Removed `computeReach`/star/demo-from-calibration logic from the calibration scene.
- Hub launches no longer jump from splash to menu; they go through calibration.

### What I struggled with / broke
- Misread the earlier feedback as "remove open step and skip hub calibration"; the client meant reduce steps by removing stars and keeping open/close screens inside the game. Logged in the shared mistakes ledger.

### Test status

```
Game 1: 60 passed (60), lint/typecheck/format/build clean
Hub: 3 passed (3), tsc clean
Browser: direct and hub launches verified splash -> open -> fist -> reopen -> menu
```

### Handoff to next agent

- Changes remain uncommitted; live Game 1 is v0.3.0 and hub undeployed.
- Remember: reduce onboarding steps, never remove calibration itself; verify hub and direct paths.

## 2026-12-26 -- Updated platform PDF layout, alpha hit bounds and lessons playbook

### What was done
- Read the updated 3-page `sora games platform.pdf` (logo, hub, mode; setup and foreign-reference pages removed). Re-extracted all hub UI artwork from the new PDF, converted to WebP and replaced the old assets (logo 1200px, new smaller Arabic card without the old hand logo, updated frames).
- Hub CSS now matches the updated PDF frames exactly: new card positions/sizes, mode title/card positions, brand hidden on the mode screen (PDF page 3 has no logo). Top icons returned to PDF positions, but targeting now uses per-icon/image alpha bounds (`HIT_BOUNDS`) plus a smaller hover pad so audio and settings no longer collide or mis-highlight. Browser-verified hover audio/gear, mode gaps, no brand on mode.
- Game 1 docs updated for hub-launch splash flow.
- Saved durable working memory for future games: `~/my_work/freelance/sora/knowledge/sora-games-lessons.md` (product rules, architecture, same-origin handoff, audio/autoplay, asset pipeline, testing lessons, mistakes ledger), added reusable rules to `words_game_ara/AGENTS.md`, and created `sora_games/AGENTS.md`.

### Interface changes made
- Hub CSS frames updated to PDF 2026-12-26 layouts; `.topbar.is-mode .brand { display:none }`.
- Hub `getHotspots()` uses `HIT_BOUNDS` alpha fractions; hover pad 0.004 x 0.006.
- Updated hub WebP assets from latest PDF (sora-logo 1200px, new game-arabic crop, etc.).

### What I struggled with / broke
- None new; confirmed updated PDF still keeps speaker/gear PDF boxes adjacent, so the real fix was alpha-bounded hit boxes rather than moving icons away from the design.

### Test status

```
Game 1: 60 passed (60), lint/typecheck/format/build clean
Hub: 3 passed (3), tsc clean; browser flows verified
```

### Handoff to next agent

- Both repos remain uncommitted; live Game 1 is v0.3.0 and hub is undeployed pending approval.
- Shared playbook is the first reference for Games 2 and 3; keep it updated.

## 2026-12-26 -- Post-meeting polish: full-bleed UI, lighter assets and hub splash

### What was done
- Converted all runtime images to WebP and removed the old PNG/JPG files: Game 1 artwork 8.4 MB to 1.4 MB, hub UI 4.1 MB to 0.8 MB. Added the `.webp` MIME type to the packaged Go server and updated asset manifests, HTML, CSS and wall-lab paths.
- Full-bleed layout: Game 1 canvas scales to fill the whole viewport with no black bars; hub background now covers the viewport while the 16:9 UI frame stays centered. Game 1 splash also now plays on hub launches before going straight to the levels menu (direct launches still go splash, calibration, menu); splash hold shortened to 2 s.
- Hub Ora splash now uses the same full-screen background as the hub and animates the logo shrinking into the top-centre brand slot over 1.25 s.
- Targeting polish: moved the audio icon away from settings, added gaps between the three mode cards, reduced hover padding, and switched the speaker icon to a dedicated muted WebP with a red slash; aria-label updates too. Restyled the hub hand hint and toast in the blue/white 3D Sora theme.
- Load order: Game 1 loads images before starting non-critical audio fetches.
- Validation: Game 1 60 tests, lint/typecheck/format/build clean; hub 3 tests and tsc clean; browser verified full-bleed hub/game, splash logo shrink, audio hover vs settings no longer overlapping, muted icon swap, hub mode gaps, and game splash on direct and hub launches.

### Interface changes made
- Runtime images use `.webp`; removed `speaker.webp` replaced by `speaker-muted.webp` state.
- Hub `.bg` moved outside `.stage`; stage remains the 16:9 UI frame.
- Game 1 `scaleCanvas` fills viewport non-uniformly; fromHub splash goes to menu after the splash.

### What I struggled with / broke
- Headless test browser blocks audio autoplay so hub music stays paused there; launcher autoplay flag remains required.
- Full-bleed game canvas stretches horizontally on wide browser windows (about 13% at 1280x634); accepted to avoid bars while keeping every button on screen.

### Test status

```
Game 1: 60 passed (60), lint/typecheck/format/build clean
Hub: 3 passed (3), tsc clean
```

### Handoff to next agent

- Changes remain uncommitted; live Game 1 is v0.3.0 and the hub is not deployed.
- PDFs promised by the client are still pending for further theme matching.

## 2026-12-26 -- Urgent feedback round 2: shorter onboarding, hub music, edge reach

### What was done
- Game 1 calibration: removed the open-hand welcome step, header and bottom prompt; now starts with the demo and keeps only stars reach, fist and reopen, with shorter holds and praise timings. Demos slowed: calibration 1.2s to 2.4s, pre-level intro 1.5s to 3.0s.
- Reach fix: without a measured reach area (hub handoff or uncalibrated), `mapPalm` now maps the central 50 percent of the camera frame to the full screen so the edges are reachable; hub pointer mapping widened to the same 0.25 inset. Updated the calibration unit test.
- Hub: removed the camera setup slide after the Sora logo (splash goes straight to the hub; setup asset and styles removed); added a looping two-track background music queue using the Game 1 gameplay tracks, muted/unmuted by the existing speaker icon.
- Validation: Game 1 60 tests, lint, typecheck, format and build clean; hub 3 tests and tsc clean; browser checked splash-to-hub, music track load and mute toggles, calibration demo to reach to fist to confirm to menu.

### Interface changes made
- Removed hub setup screen/state; hub states are splash, hub and mode.
- `mapPalm` maps the central frame onto the screen when no calibration exists.
- Added hub music files under `public/assets/audio/music`.

### What I struggled with / broke
- Headless browser blocks audio autoplay, so hub music loaded and mute state changed but playback stayed paused in the test browser; the launcher autoplay flag is still required, as for Game 1.

### Test status

```
Game 1: 60 passed (60), lint/typecheck/format/build clean
Hub: 3 passed (3), tsc clean
```

### Handoff to next agent

- Changes remain uncommitted; live Game 1 is still v0.3.0 and the hub is not deployed.
- Meeting with the client is at 7:30 pm; collect remaining feedback before pushing/deploying.

## 2026-12-26 -- Urgent hand-only onboarding and hub update

### What was done
- Hub: replaced the background, logo, game cards and mode screen with the updated platform artwork, added the new camera setup screen with a short open-hand hold, praise status and visible hand cursor.
- Hub: mapped a generous central camera inset onto the full stage so the top audio/gear icons stay reachable without lifting the hand to the frame edge; the audio icon now hovers and toggles mute by catch.
- Hub: routed Arabic Animals to same-origin `/arabic/` (local server proxy and Netlify `_redirects` proxy to the live Game 1 site), storing a sessionStorage handoff `{ hubUrl, calibration }` with `?from=hub&hub=...` so Game 1 starts at the levels menu with one camera permission and without waiting on audio/camera before the splash.
- Game 1: removed the separate welcome/instructions scene and `GameState.INSTRUCTIONS`; splash goes straight to calibration with shorter holds, a ghost-hand demo before the star reach step, and a one-time pre-level play demo. Splash auto-advance timing was left unchanged.
- Game 1: «خروج من اللعبة» on pause, game over and final returns to the hub when a hub URL/handoff exists; standalone launches still reset to splash. Levels-menu exits are unchanged.
- Game 1: applied the updated levels board artwork (ZOO sign and flowers removed) to all three unlock states.
- Validation: Game 1 vitest 60 passed, ESLint, typecheck, format and build clean; hub 3 tests and tsc clean. Browser checks covered setup → hub, audio hover/mute, handoff → game menu, calibration prompt/demo/reach/fist/confirm, pre-level intro, pause exit to hub, and standalone reset to splash.

### Interface changes made
- Removed `src/scenes/instructions.js` and `GameState.INSTRUCTIONS`.
- Added hub handoff storage `sora_hub_handoff` and query parameters `from=hub`, `hub=...`.
- Hub game URL is now relative `/arabic/` with Netlify `_redirects` proxy.
- Added calibration phase `demo-reach` and `playScene.startIntro` / `inIntro`.

### What I struggled with / broke
- First calibration browser run mistimed waits against the 2.4 s splash; reran with phase polling and confirmed the full flow.
- The updated Game 1 PDF page 2 difference was small and easy to miss; inspection showed the ZOO sign and flower bush were removed, so the three levels-menu images were regenerated from the new page while keeping the unlock states.

### Test status

```
Game 1: 60 passed (60), lint/typecheck/format/build clean
Hub: 3 passed (3), tsc clean
```

### Handoff to next agent

- Both repos have uncommitted changes (Game 1 on `dev`, hub on `main`); live Game 1 still serves v0.3.0 and the hub is not deployed.
- Push/deploy and rebuild the source/release zips only after approval.
- Custom domain and hub deployment wait on the client's domain/DNS details; wall/projector hardware tuning still waits on hardware.
- Next round follows client feedback from the meeting; splash auto-advance behavior is still awaiting confirmation.

## 2026-12-13 -- Repo boundaries and deployment prep

### What was done
- Moved the portfolio-permission DOCX out of the repo to `/sora/client_docs`; the game repo keeps only game files plus the project's working docs (README, journal, history, AGENTS, beads)
- Rewrote the local history before the first push so the client document never enters the remote; verified no `docs/` path remains in any commit
- The developer made the repository public for Netlify; removed the client name from the public plan before the first push
- Added the Netlify build (`tools/build-site.mjs` + `netlify.toml`): only runtime files go to `dist`, with camera permission and security headers; the built site was served standalone and passed the test probe with all 18 clips
- Deployed to Netlify at https://words-game-ara.netlify.app/; a full live three-level run passed (18 clips, final score 50), the security headers are present, and tests/tools/package files return 404
- Pushed the repository to GitHub over SSH port 443 (port 22 is blocked on this network) and rebased onto the remote initial README; `main` is in sync
- Phone calibration passed on the Honor 200; portrait is too small, landscape is readable
- Open decisions: the Netlify free-plan badge, sound on the deployed link (browser autoplay), and whether mobile gameplay is in scope
- Phone test completed: a full level with sound; mobile is playable in landscape (portrait is too small)
- Removed the temporary `/sora/deploy` export that was made for Netlify Drop; it confused the deliverable with a folder of files
- Added self-contained release packages: a small Go server, per-OS launchers (Windows batch, Linux desktop entry, macOS command), a packaging script and a tag-triggered GitHub Actions release workflow; the Linux package passed a full run and all four zips are in `/sora/releases`
- The first Windows test returned 404: the package put the game in a `game/` subfolder and relied on the `-root` argument. The package is now flat (`index.html` beside the server), the server uses `http.FileServer`, starts on the next free port, waits until it actually answers, then writes its URL for the launcher; the Linux package was re-verified
- The Windows retest passed, but Avast quarantined the batch launcher. The Windows package is now a single `Start Game.exe` that serves the game and opens Edge or Chrome itself; the batch file was removed
- Rewrote the README for non-technical readers (Arabic and English); development notes moved to `docs/DEVELOPMENT.md`

### Interface changes made
- None

### What I struggled with / broke
- `git filter-branch` refused while the deletion was unstaged; committing the deletion first let `--prune-empty` drop the now-empty commit

### Test status

```
Tests  45 passed (45)
lint, typecheck and format clean
```

### Handoff to next agent

- The site is live on Netlify and auto-deploys from `main`
- Decide the sound approach for the deployed link: browsers keep it silent until a tap, and the game has no clicks
- Decide whether the Netlify free-plan badge is acceptable, or upgrade or move the client demo
- Mobile: portrait is too small; landscape is readable. One phone level is still untested
- Client acceptance and the 50 JOD milestone are still open

## 2026-12-12 -- Clean artwork, voice and launcher

### What was done
- Replaced the watermarked artwork with the client's clean design: three level scenes composed from the clean background, the animal and the word board; clean leaf image; per-letter word boxes from the PDF drive the progress highlight; no watermarked file remains
- Built the final voice set: 18 clips (13 letter names, 3 words, 2 phrases) in `public/assets/audio/voice`, generated from hand-written harakat with the model's auto-tashkeel disabled
- Found and fixed the real pronunciation bug: SILMA applies its own tashkeel whenever the text has fewer than three harakat, which re-vocalized short names and changed their vowels; that path also speeds speech up 1.3x
- Letter names ship without the article after listening tests; the word `قرد` was regenerated with a different seed after several takes, chosen by ear
- Added `src/audio.js`: decodes the clips into memory and synthesizes six effects with WebAudio (catch, correct, wrong, level, game over, final); wired the triggers in `src/main.js`
- Added `tests/audio.test.js`: every letter of every level has a clip, every shipped clip exists on disk; 45 tests pass
- Built the double-click launchers `start-game.sh` and `start-game.bat` with autoplay flags, plus README notes and voice credit
- Added `start-game.desktop` after the developer found that GNOME Files opens a `.sh` as text on double-click; the desktop entry is trusted and runs from any folder
- Real-hand test on the developer's Pop!_OS laptop passed: all screens and gestures work
- Comparison pages for listening tests live in `tools/voice/` (compare.html, letters.html, final-check.html, qird.html)

### Interface changes made
- New module `src/audio.js` exporting `AudioBus`, `VOICE_CLIPS`, `LETTER_VOICE`, `WORD_VOICE`
- Test probe now reports `audioClips` (number of decoded clips)

### What I struggled with / broke
- The first clean-art attempt blurred the baked leaves with patches; replaced by composing from the clean background image, which has no leaves
- Assumed manual harakat would always survive; the three-mark threshold proved otherwise
- `import.meta.glob` needed a `@ts-expect-error` line; adding `@types/node` instead dragged a broken JS dependency into the typecheck and was reverted

### Test status

```
Tests  45 passed (45)
lint, typecheck and format clean
```

### Handoff to next agent

- Voice and launcher are built; both need the developer's real test (double-click with sound, hand in front of the camera)
- The launcher `.bat` has never run on Windows; check it on the deck laptop
- Do not commit or push without the developer's permission


## 2026-12-11 -- Design rework after first play test

### What was done
- Read the full design document with the developer and captured the real flow: splash, instructions, calibration, menu, play, score and celebration
- Merged the developer's feedback file into the plan; feedback moved to history/feedback.md
- Scoring and hearts agreed: five hearts per level, 5 points for a first-try letter, 1 point otherwise, one heart lost per wrong catch, game over with repeat or quit
- Gesture model agreed: open hand moves a steady glove cursor, closing the hand catches, catch only
- Tracker reworked: new issues for input, setup, menu, play, score, artwork check and polish; dependencies wired
- Gesture-only input built and verified with the hidden test driver: steady palm-following glove cursor, catch gesture, one catch per close-open cycle, menu to level map to letter collected working end to end; 15 tests passing
- Glove reworked after developer feedback: extended-finger detection (no hand-size assumptions), thresholds measured by calibration, reopen hysteresis, glove resets to open when the hand leaves the frame
- Instructions and calibration screens built and verified end to end: Arabic steps, open-hand hold, four-star reach calibration, fist hold, open-hand confirmation; results applied to input; 30 tests passing
- Splash and levels menu built: game splash before the instructions, six numbered levels with the first three open and padlocks on 4 to 6; catching an open level starts it; verified end to end
- Score, hearts and ending built: five hearts per level, 5 points for a first-try letter and 1 otherwise, one heart per wrong catch, game over with repeat or quit, automatic next level, final screen with the score and a celebration; levels menu alignment corrected; 37 tests passing
- Play screen rebuilt: falling leaves that return at the top, hover highlight, catch against the next letter, flying leaf and shake feedback, wooden word board with right-to-left slots, score and hearts, pause button and auto-pause on hand loss, quit with confirmation; verified in the browser; 41 tests passing
- Client supplied the design without the Canva watermark: all watermarked assets were replaced with her clean artwork. Level scenes are composed from the clean background, the animal and the word board; the word progress highlight uses the exact per-letter boxes from the design; the falling leaves use the clean leaf image
- Signed contract from the client found in the project folder (عقد عمل-حسام الرقاد - موقع.pdf)
- Dev server added (tools/serve.py) with no-store headers after a stale-cache incident; autoplay policy identified as a launcher requirement

### Interface changes made
- None

### What I struggled with / broke
- The first scenes and input were built from text positions instead of the design flow; both are being replaced
- The feedback file initially saved to the repository root instead of history/

### Test status
- Last full run: 11 tests passing, lint, typecheck and format clean

### Handoff to next agent
- Start with the gesture-only input issue (words_game_ara-hja): steady glove cursor, catching and the hidden test switch
- Then instructions and calibration, splash and menu, play screen, score and hearts
- Check the developer's editable Canva copy for the watermark before artwork work
- Do not commit or push without the developer's permission

## 2026-12-10 -- Sprint 1 kickoff: repository preparation

### What was done
- Session moved into the words_game_ara repository
- Task tracker initialized (bd)
- Sprint plan copied into history/sora-sprint-1-plan.md
- This journal started
- Cross-sprint notes created in the shared plan folder
- Portfolio permission document generated as a plain DOCX (docs/) with a verified PDF preview
- Project tooling set up: package.json (Vitest, ESLint, Prettier), jsconfig for the global type checker, Cairo font and MediaPipe files vendored; tests, lint, typecheck and format all green
- Artwork extracted from the design PDF: 185 files deduplicated to 35 unique images, with a page-mapped inventory
- Game core built: three levels as data, validation tests and the state machine; 11 tests passing
- Voice model installed (CPU torch build) and 14 sample clips generated to tools/voice/samples/mp3: nine letter names, three animal words, two phrases; awaiting the developer's listening approval
- Hand tracking input built: MediaPipe Hand Landmarker with hold and pinch gestures, cursor, graceful fallback and camera status indicator; verified in the browser without a camera; live hand test pending
- README expanded with run and development instructions

### Interface changes made
- None

### What I struggled with / broke
- bd init took longer than expected and moved to the background; awaiting completion

### Test status
- No code yet

### Handoff to next agent
- Battery stop: the tree is green (tests 11 passing, lint, typecheck, format all clean).
- Next: (1) user reviews the screenshots in ~/.firefox-mcp/output/sora-*.png and the DOCX preview; (2) finish the input task by testing hand tracking in a real browser with a camera (code is written and wired, untested live); (3) voice install may have completed in the background, then run tools/voice sample generation; (4) then audio, testing, and the wall tasks.
- Rerun the voice install if it failed: UV_HTTP_TIMEOUT=900 uv pip install --python tools/voice/.venv/bin/python silma-tts
- A local static server on port 4173 (python3 -m http.server, started from the repo root) may still be running.
- Known bd issue: use SHORT issue ids after several writes; verify each write
- Do not commit or push without the developer's explicit permission
