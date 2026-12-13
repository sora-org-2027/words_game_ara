# Sora: Sprint 1 Plan (Game 1, Arabic Animal Words)

Last updated: 2026-12-11

## 1. Project context

- **Client:** a private client. The end user is a children's cultural center in Amman.
- **Contract:** "عقد عمل" dated 5/12/2026, signed by the developer and sent to the client on 4/12/2026. The client's signed copy is still outstanding.
- **Contract terms that shape the work:**
  - Three interactive games in HTML, CSS and JavaScript, using the MediaPipe library.
  - Each game is delivered within one to two weeks of receiving its assets.
  - Total payment is 150 JOD, paid as 50 JOD after each game is delivered and tested.
  - Each game must run smoothly on a phone or laptop camera.
  - For the projected version, the mobile camera is tested first in a dark room. Depth camera support becomes required only if that camera fails.
  - Bug fixes are free for seven days after each game is delivered.
  - Changes outside the agreed designs need a separate agreement.
  - The games may be shown in a portfolio only with the client's written consent.
- **Sprint 1 goal:** game 1 in two versions, finished to a high standard: the version played in front of the camera, and the DataShow version.
- **Each game is built separately.** Each game has its own splash screen.
- **The design slides explain the game. They are a guide, not exact pictures of the game.** The result must feel like a real game, not a row of slides.
- **Projector:** the client provides it. Expected in the week of 14 December.
- **Repositories** (GitHub organization `sora-org-2027`):

| Sprint | Game | Repository |
|---|---|---|
| 1 (current) | Game 1: Arabic animal words | `words_game_ara` |
| 2 | Game 2: multiples of numbers | `numbers_multiplications` |
| 3 | Game 3: English word memory game | `words_game_en` |

## 2. Current state (2026-12-11)

- Project tooling is in place and all quality checks pass.
- The game core (levels, state machine) and 11 unit tests exist.
- A first version of the scenes and of hand tracking exists. It was built from text positions, does not follow the design, and its cursor shakes. It is replaced by the work in this plan.
- The portfolio permission document was sent to the client.
- The first voice samples sounded mechanical and were rejected.
- The developer reports these problems with the first version:
  - the cursor shakes when the camera sees the hand;
  - the leaves sway sideways instead of falling;
  - the screens feel like pasted slides.

## 3. Decisions

| Topic | Decision | Status |
|---|---|---|
| Levels | Three levels can be played in this sprint. The level screen shows six, with three locked | Agreed |
| Levels in game 1 | غزال، قرد، كلب | Agreed |
| Players | One player in the camera version | Agreed |
| Input | Hand gestures only. No clicks, no touch, no keyboard | Agreed |
| Gesture to choose | Catch: close the hand on the target | Agreed. Catch is the preferred gesture |
| Gesture to move | An open hand moves the cursor | Proposed |
| Cursor | Follows the whole hand, not the fingertip. Drawn as a cartoon white glove that closes when the player closes the hand | Proposed, awaiting confirmation |
| Cursor stability | The cursor is smoothed so it does not shake | Agreed. This fixes the reported problem |
| Letter rule | Letters are collected in word order. The signboard highlights the next letter. Any other letter counts as wrong | Agreed |
| Leaves | Fall from top to bottom and return at the top | Agreed |
| Choosing indicator | The leaf under the cursor lights up and grows | Agreed |
| Correct letter | The leaf flies to the signboard, the letter lights up, and its name is spoken | Agreed |
| Wrong letter | The leaf shakes, and the game says "حاول مرة أخرى" | Agreed |
| Back button | Top corner. Catching it goes back | Agreed |
| Calibration | Happens in front of the player. The player performs each gesture the game uses, and the game checks each one | Agreed |
| Instruction language | Arabic | Agreed |
| Test switch | A hidden switch lets automated tests simulate hand positions. Players cannot reach it | Agreed |
| Game technology | HTML, CSS and JavaScript with MediaPipe, exactly as the contract says | Agreed |
| Launcher | A double-click launcher starts the game. Nobody types commands | Agreed |
| Camera for the DataShow version | The Aukey webcam, connected to the laptop by USB | Agreed |
| Game font | Cairo, bundled under its open licence | Agreed |
| Background music | None | Agreed |
| Artwork | The assets in the design PDF carry a Canva watermark and cannot be used. The developer made an editable copy in Canva. It is checked first. If its export is clean, it is used. Otherwise licensed free artwork replaces it, and the developer chooses the style from options | To be checked |
| Logo | There is no shared logo splash. Each game has its own splash | Agreed |
| Voice | Made with the free local voice model. The generation settings are improved before the next listening test | Agreed |
| Scoring | Each letter is a separate chance. A correct catch on the first try for that letter earns 5 points. Otherwise that letter earns 1 point | Agreed |
| Hearts | The player starts each level with five hearts. Each wrong catch costs one heart | Agreed |
| Out of hearts | Game over. The player chooses to repeat the level or to quit to the menu | Agreed |
| Commits | Handled later, at the developer's request | Deferred |

## 4. Tech stack

The game uses only what the contract lists. Versions were checked against the npm registry on 2026-12-09.

| Part | Choice | Version |
|---|---|---|
| Game technology | HTML, CSS and JavaScript, using ES modules | Built into the browser |
| Hand tracking | MediaPipe Tasks Vision, Hand Landmarker | 1.3.0 |
| Drawing | Canvas 2D | Built into the browser |
| Sound | Web Audio API | Built into the browser |
| Unit tests | Vitest | 5.1.2 |
| Linting | ESLint with `@eslint/js` | 10.16.0 and 10.0.1 |
| Formatting | Prettier | 3.10.2 |
| Type checker | `tsc` in check mode, installed globally | 6.0.3 |

- **No framework and no bundler.** The game folder is a static site with no build step.
- **Running the game:** the double-click launcher starts a small local file server and opens the game in the browser. Browsers refuse the camera when a page is opened straight from a folder, which is why the server is needed. It is not part of the game.
- **MediaPipe files** are stored inside the project, so the game works offline.
- **Interface quality:** the interface polish applies the `impeccable` skill for motion, transitions and feedback, together with standard game-feel practice.

## 5. Gameplay design: the camera version

### Screens, in order

1. **Game splash:** the game's own title card, shown briefly. It continues by itself.
2. **Instructions:** short written steps in Arabic. For example: place the device on a steady surface, step back one or two steps, make sure the room is lit, and show your hand to the camera. The camera starts. When the game sees the player's hand, it continues by itself.
3. **Calibration:** happens in front of the player.
   - A hand outline appears. The player puts an open hand inside it and holds still for two seconds.
   - The game then asks for a closed hand, and checks it the same way.
   - When every gesture is recognized, the game continues.
   - If a gesture is not recognized after a few seconds, a hint appears, such as moving closer to the camera or improving the light.
4. **Game menu:** the level screen on the wooden signboard. It shows six levels. Levels 1, 2 and 3 are open. Levels 4, 5 and 6 show a padlock.
5. **Gameplay:** described below.
6. **Next level:** when a level is completed, the next one starts.
7. **Game over:** when the hearts run out, the level stops. The game offers two choices: repeat the level, or quit to the menu. The player chooses by catching.
8. **Score and celebration:** after level 3, the game shows the score, congratulations and a celebration.

A back button sits in the top corner of the screens after the instructions. Catching it goes back.

### Controls

- **Moving:** an open hand moves the cursor. The cursor follows the center of the hand, which is steadier than a fingertip, and it is smoothed so it does not shake.
- **Cursor:** a cartoon white glove. It is open while the hand is open, and it closes when the player closes the hand.
- **Choosing:** the player closes the hand on a target to catch it. This works on leaves, level numbers, the back button and the continue action.
- **One catch per close-and-open:** the player must open the hand again before the next catch. This stops one closed hand from choosing several things in a row.

### The play screen

- The small signboard shows the word, with the next letter highlighted.
- Ten leaves fall slowly from the top of the screen to the bottom. A leaf that reaches the bottom returns at the top.
- Each level shows the letters of its word plus four or five extra letters.
- When the cursor is on a leaf, the leaf lights up and grows. This shows the player which letter they are choosing.
- The player catches a leaf by closing the hand on it.
- The caught leaf is compared with the next letter of the word.
  - **Match:** the leaf flies to the signboard, the letter lights up in the word, and its name is spoken.
  - **No match:** the leaf shakes, and the game says "حاول مرة أخرى".
- When the word is complete, the level ends.

### Score, hearts and failing

- Each letter of the word is a separate chance.
- A correct catch on the first try for a letter earns **5 points**.
- If the player makes a wrong catch first, that letter earns **1 point** when it is finally caught.
- Each wrong catch costs **one heart**. The player starts each level with **five hearts**.
- When no hearts are left, it is **game over**. The player chooses one of two options by catching it:
  - **Repeat the level:** the level starts again from the first letter, with five hearts. Its points start from zero. Points earned in earlier levels are kept.
  - **Quit:** the game returns to the level menu.
- The final score is the sum of the three levels. The highest possible score is 50 points: 20 for غزال, 15 for قرد and 15 for كلب.

### What can go wrong, and what the game does

| Situation | What the game does |
|---|---|
| The hand leaves the camera view | The cursor fades out. Nothing can be chosen until the hand is seen again. |
| Two hands are in view | The game follows one hand and ignores the other. |
| The camera is blocked or not allowed | A message asks for the camera to be allowed. The game keeps trying and continues by itself once the camera works. |
| A gesture is not recognized in calibration | A hint appears after a few seconds. |
| The cursor touches two leaves | The game uses the leaf nearest the cursor. |
| The player closes the hand between targets | Nothing happens. A catch only counts on a target. |
| The player runs out of hearts | Game over. The player can repeat the level or quit to the menu. |
| The player goes back during a level | The game returns to the menu. That level starts from the beginning next time. |
| The browser tab is hidden | The game pauses. |
| The game runs on a slow device | The camera image is made smaller to keep the movement smooth. |
| Sound does not start | Some browsers wait for a click before playing sound. The launcher starts the browser in a way that allows sound. This is tested first. |

### Hidden test switch

- The switch is turned on only by a marker in the page address used during testing.
- It lets a test report simulated hand positions.
- It is invisible to players and changes nothing for them.

## 6. Gameplay design: the DataShow version

This version starts when the camera version is finished and the projector is available.

**Setup**

- The laptop runs the game and connects to the projector by HDMI.
- The webcam stands on a small tripod beside the projector lens, facing the wall. Its USB cable runs to the laptop.
- Players stand behind a line 2 to 3 metres from the wall.

**Detection**

1. A one-time calibration maps the four corners of the projected picture to the game's coordinates.
2. The game compares each camera frame with the projected picture. A patch that differs is something blocking the projector's light.
3. A small patch that arrives inside a letter and then disappears is a hit.

**Rules for this version**

- The same three levels and the same letter rule.
- Players throw soft balls at the leaves to pick a letter.
- The room is dark or dim.

**Proposed acceptance criteria** (to be written in a document signed by both parties)

- 9 of 10 on-target throws are scored on the right letter.
- There is at most one false hit per minute in normal play.
- The game reacts within a third of a second of the ball touching the wall.
- A regular webcam is tested before any depth camera is considered.

## 7. Work for the camera version

The order was approved on 2026-12-11. It lets the artwork be chosen while the logic is built.

1. **Gesture input:** a steady cursor that follows the hand, the glove cursor, catching, and the hidden test switch. Remove all click and touch input.
2. **Instructions and calibration:** the written steps, the hand outline, and the check of each gesture.
3. **Splash and menu:** the game's own splash and the level screen with six levels, three of them open.
4. **Play screen:** falling leaves, the choosing indicator, catching and the letter rule.
5. **Score, hearts and game over:** points per letter, hearts, the game-over screen with its two choices, and the end screen after level 3.
6. **Artwork:** check the developer's editable Canva copy. If it is clean, use it. Otherwise show two or three sets of free artwork for the developer to choose.
7. **Voice:** test more generation steps, several takes per clip and a slower speed. New samples for listening. Then add the clips and the sound effects.
8. **Launcher and interface polish:** the double-click launcher, transitions between screens, and motion and feedback on every action.
9. **Testing:** every screen and gesture with a real hand, on the laptop and on a phone. Then a demo link.

The version is complete when:

- A player can go from the splash to the end screen using only hand gestures.
- Every rule in section 5 behaves as described.
- It has clean artwork, voice clips, sound effects and a launcher.
- All quality checks pass.

## 8. Assets

**Artwork**

- The design PDF was exported with a Canva watermark, which is part of every image in it. None of it can be used in the game.
- The developer's editable Canva copy is checked first.
- Any replacement artwork must have a licence that allows use in a sold product.

**Fonts**

- Cairo is bundled with its licence.
- The decorative fonts in the design are not free to distribute, so they are not used.

**Cursor**

- The glove cursor is drawn for this project or taken from an open licence. Well-known glove characters from films or games are protected and are not copied.

**Audio**

- **Voice clips:** nine letter names, three words and two phrases, such as "أحسنت" and "حاول مرة أخرى".
- **Letters:** the text sent to the voice model spells out each letter's name, for example "غين".
- **Sound effects:** catch, correct, wrong and level complete. They are synthesized in the browser, so no files or licences are needed.
- **Credit:** the game's notes state that the voice clips were generated by a model.

## 9. Notes on the design document

- **Page 12:** the animal is a giraffe, but the label reads "قرد". If a giraffe level is added later, the word is "زرافة".
- **Placeholder letters:** every play page in the design shows the same nine letters, which do not include all the letters of the words. The game defines its own letter sets.
- **Levels 4 to 6:** shown as locked in this sprint.

## 10. Documents for the client

- **Portfolio permission:** a plain DOCX was generated and sent to the client. Her answer is pending.
- **Artwork change:** needed only if the editable Canva copy is not clean. One message says that the PDF assets carry a watermark, so the same design will be rebuilt with licensed free artwork.
- **DataShow terms (optional):** a short document recording the camera used and the acceptance criteria in section 6.

## 11. Open items

**Waiting for the client**

- The projector.
- The answer on the portfolio permission.
- The answer on audio assets.
- The client's signed copy of the contract.

**Waiting for the developer**

- Listen to the new voice samples.
- Send any remaining feedback.

## 12. Risks

- **Gesture detection in real conditions.** Children's hands are small and move quickly. This is tested with a real hand before the version is called complete.
- **Sound may be blocked until a click.** This is tested early. The launcher is the expected fix.
- **Replacement artwork changes the look.** The client's agreement avoids a dispute under the contract.
- **The voice model may stay unsatisfying.** A recorded human voice is the fallback.
- **The DataShow version is untested on real equipment.** It is measured when the projector arrives.

## 13. First steps in the build session

1. Update the task tracker to match section 7. Reword the tasks that describe the old screens and input.
2. Copy this plan into the `history/` folder of the repository, move the feedback file there, and add a journal entry.
3. Test early whether sound plays without a click.
4. Begin with the gesture input, and check the editable Canva copy in the same session.
