# WORLDv5 integration: inventory and architecture (checkpoints A and B)

This file covers how the original Squish Cosmos v7 game becomes part of the 3D world without being rewritten.

**Repository state it describes:**
- Repository: `moonj74-glitch/squish-cosmos`.
- Original game: `squish-cosmos-site/play/index.html` on `main` 97b9fc7.
- 3D work line: draft PR #17, `claude/world-prototype`.

Nothing in `squish-cosmos-site/` or on `main` is changed by this work.

## 1. The content contract (enforced by a script, not by hand)

| What | Count | Source of truth | Checked by |
|---|---|---|---|
| Lessons | 55 (7/8/8/6/6/6/7/7 by orbit) | `tools/v7-content.json` → `lessons` | `tools/build-world-curriculum.js` |
| Mission questions | 244 | `tools/v7-content.json` → `bank` (ids and order equal `tools/fixtures/ids-7304ce7.json`, from main 7304ce7) | same script |
| Transfer checks | 165 (3 per lesson) | `lessons[].checks` | same script |
| Question ownership | each of the 244 belongs to exactly one lesson | `lessons[].qs` | same script |
| Test-out groups | A and B, drawn from the lesson's own questions | `lessons[].testout` | same script |

**How the curriculum gets into the world:**
- `node tools/build-world-curriculum.js` copies the lesson objects and the question bank **unchanged** into `prototype/world/curriculum.js`. It also writes `prototype/world/CURRICULUM-LEDGER.md`.
- `--check` fails if either output differs from what the fixture produces.
- The browser test compares the page's data with the fixture byte for byte (`JSON.stringify` equality).
- There is no second, hand-made copy of any lesson text.
- To change lesson text, follow the original route: change the packet or `tools/v7-overrides.js`, rebuild the fixture, then rebuild the game and this world file.

## 2. Where each original system lives (to be reused, not rewritten)

Line numbers are in `squish-cosmos-site/play/index.html` at main 97b9fc7.

| System | Original source | In the 3D world now |
|---|---|---|
| Mission questions | `const Q=` (519) | All 244 are in the world's data. Used for lesson test-out. Missions themselves are not in the world yet. |
| Orbits | `const ORBITS=` (641) | Orbit numbers and lesson order are used in the Atlas. Orbit unlocking is not used yet. |
| Lessons (v7) | `const V7DATA` (3946), `v7Build` (4232) | All 55 can be read, checked and tested out in the Atlas. 3 have physical stations. |
| Lesson pictures and labs | `V7-O1:BEGIN` (4265) … `V7-O8:END` (8130), `LABS` (3383), `PILOT` (3313) | **Not ported.** A slide that has a picture says the original picture is in the game. The lab slide points to the 3D activity, where one exists. |
| Reward rules (13.3) | `v7Award` (4256), `lqFinish` (3189) | Same rules in `learnAward()`:<br>• first clear by checks: +60<br>• first clear by test-out: +40<br>• later re-check: +10<br>• later test-out: 0<br>• fail: 0<br>Each attempt pays once (`SAVE.att`). |
| Luminary cards on a clear | `LUM` (3065), `lumUnlock` | **Not yet.** |
| Narration | `speakChunks` (3074), `speakClean` (3972) | A plain "Read aloud" button using the device voice. `speakClean` (spoken formulas) is **not ported yet**. |
| Eggs, odds, hatch reveal | `EGGS` (670), `ODDS_BY_SCORE` (669), `renderHatch` (1914) | Not yet. The world has its own Starling hatch only. |
| Creatures (111) | `const CR=` (677) | Not yet. |
| Outfits, Nova Lab, needs | v2 block (353), Nova Lab (2005), `RECIPES` (989) | Not yet. |
| Station modules, galaxy places | `MODS` (998), `LOCS` (1017) | Not yet. |
| Bosses and 3D arena | `BOSSES` (647), `arenaStart` (8201), `BOSS_CAST` (8138, still empty pending Jason) | Not yet. |
| Boss gates and migrations | `bossOpen` (1219), `gateMigrate` (1224) | Not yet. |
| Streak meter | `streakMeter` (1652) | Not yet. |
| Music | `MUSIC_TRACKS` (2657) | Not yet. The world has its own small sound effects. |
| Graduation | `gradOpen` (3123) | Not yet. |
| Family art | `humanSVG` (1242) | Not yet. Not to be changed without approval. |
| Saves | `save` (1093), `commit` (1113), `importLegacy` (1157), `decodeSave` (2458): `sqc2.*` with Web Locks, plus legacy `squishCosmos.*` | **Never read or written by the world.** See section 5. |
| Offline | `sw.js` (cache `squish-cosmos-v7…`) | Not yet. The world has no service worker. |

## 3. Missing or unavailable research assets (logged, not invented)

- **The design packet is not on GitHub.** `docs/v7-design-packet.md` and the receipts are left out on purpose (see CLAUDE.md). The fixture keeps the packet's provenance (`provenance`, `about`, `packet`). The world uses the fixture as built, and nothing was reconstructed.
- **The playtest Site's source is missing.** The public playtest Site (v4) was published from commit `5c038b55…`. That commit is not in this repository, so its four-mission journal and solar-panel-tilt experiment could not be reviewed or ported. To port them, the commit has to be pushed (or its files shared).
- **Source pages could not be opened.** The build container cannot open openstax.org or nasa.gov (as in v6/v7). The world shows the lesson sources and links exactly as the fixture has them.

## 4. Orbit → world plan (presentation only; lessons and ids unchanged)

| Orbit | Planned zone | Lessons | Stations now |
|---|---|---|---|
| 1 | Solar Walk | 7 | `o1-gravity`, at the Moon Base Drop Tower (Earth vs Moon gravity) |
| 2 | Star Nursery | 8 | `o2-birth`, at the Star Forge (gravity squeezes gas into a star) |
| 3 | Light Observatory | 8 | none yet |
| 4 | Orbital and Moon Lab | 6 | `o4-gravity`, at the Gravity Playground scale (mass vs weight) |
| 5 | Galaxy Hub | 6 | none yet |
| 6 | Cosmic Horizon | 6 | none yet |
| 7 | Math and Engineering Lab | 7 | none yet |
| 8 | Research Station | 7 | none yet |

**How this fits the places the world already has:**
- Two zones already exist: the Star Nursery (Orbit 2) and the Moon Base (Orbit 4 and the gravity parts of Orbit 1).
- The other zones are new, small, connected places. Following Jason's rule, each one is added only with his go-ahead.
- A lesson may sit in a zone of another orbit when the physical activity fits better. `o1-gravity` at the Moon Base is the example. Its id, text and rewards stay those of Orbit 1.

## 5. The bridge (reusable for all 55)

**Station data:** `tools/world-stations.json`. Each lesson gets one entry: `{lesson, world, x, z, place, activity, try, why}`. `try` and `why` are short pointers written for the world. They are not lesson text.

**Runtime:** `prototype/world/index.html`, the block "WORLDv5 curriculum bridge".
- **Posts:** `buildPosts()` puts a 📘 post at each station. The post's gem colour shows the state: grey = new, blue = tried, mint = read, gold = cleared.
- **"Tried it":** `learnAct(kind)` marks a lesson as tried when the player does the activity next to its post. The current activities are `drop` (Drop Tower), `star` (Star Forge) and `weigh` (scale).
- **Lesson panel:** `lxOpen(id, view)` opens one panel with these views:
  - home: the goal, the state, and the activity pointer;
  - read: the refresher and every slide caption, word for word, with no auto-next, plus Read aloud;
  - check: the 3 original transfer checks, shuffled, with a 400 ms double-tap guard. A wrong answer shows ✓/✗ marks, the right answer, the original "why not" feedback, the explanation and "Review this (slide N)";
  - test: one question from group A and one from group B;
  - done: the result, then the limits and the sources with their links and tags;
  - about: sources and limits only;
  - atlas: all 8 orbits and 55 lessons.
- **While the panel is open, the world waits.**

**Adding a lesson:**
1. Add one entry to `world-stations.json`.
2. If the activity is new, call `learnAct('<kind>')` where it happens in the world.
3. Rebuild with `node tools/build-world-curriculum.js`.

No lesson text is touched.

## 6. Saves

**What the world stores:** everything stays in the prototype's own key, `sqcw1.proto`, in fields shaped like the original game's:
- `learn[id]` = `{s, first, last, at}`, as in the original `S.learn`, plus `act` and `read`;
- `xq[id]` = `{ok, at}`, as in `S.xq`;
- `att` = the last 30 attempt ids, as in `S.att`.

**Loading:** only ids that exist in the generated curriculum, and only known values, are kept. Saves from before WORLDv5 load with empty lesson progress.

**The original game's saves:**
- The world never reads or writes `sqc2.*` or `squishCosmos.*`. The test checks that `sqcw1.proto` is the only key.
- Merging world progress with the game's saves needs its own tested, non-destructive plan, with a backup and rollback first. That is checkpoint E work, and it is not started.

## 7. Tests (actually run)

- **`node tools/test-world-curriculum.js` (new): 35 checks.**
  - Desktop (keyboard) and emulated iPhone 13 (touch).
  - Covers the bridge's `--check`, the verbatim data, the 55/244/165 counts, and all three stations through their real activities.
  - Covers reading word for word, the check and test-out reward rules, double-tap protection, Review links, and reload and save cleaning.
  - The Atlas sweep opens all 55 lessons and compares every slide, check and test-out with the fixture.
  - Checks iPhone layout: the panel fits the screen, buttons are at least 44 px, and nothing scrolls sideways.
- **`node tools/test-world-proto.js`:** the 3D world regression suite.
- **Not tested:** Safari or WebKit, a real iPhone or iPad, a real GPU, and fun. Those still need Jason's and Penny's playtest.
