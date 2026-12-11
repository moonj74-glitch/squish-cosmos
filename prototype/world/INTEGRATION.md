# WORLDv5 integration: inventory and architecture (checkpoints A–C1)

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
| Mission questions | `const Q=` (519) | Done (WORLDv7): Mission Control in every zone, original spaced repetition (boxes 0–5, weights), Hydrogen per right answer, banking on leave. |
| Orbits | `const ORBITS=` (641) | Orbit numbers and lesson order are used in the Atlas. Orbit unlocking is not used yet. |
| Lessons (v7) | `const V7DATA` (3946), `v7Build` (4232) | All 55 can be read, checked and tested out in the Atlas. Nine have physical stations (all seven Orbit 1, one each in Orbits 2 and 4). |
| Lesson pictures and labs | `V7-O1:BEGIN` (4265) … `V7-O8:END` (8130), `LABS` (3383), `PILOT` (3313) | Done (WORLDv9 E5): copied unchanged into `lessons.js` by `tools/build-world-lessons.js` and shown in the Atlas reader: every slide picture, chart text, Try-it slider, the probe simulator and all 54 labs. The 3D stations stay; a lab slide also points to its station. |
| Reward rules (13.3) | `v7Award` (4256), `lqFinish` (3189) | Same rules in `learnAward()`:<br>• first clear by checks: +60<br>• first clear by test-out: +40<br>• later re-check: +10<br>• later test-out: 0<br>• fail: 0<br>Each attempt pays once (`SAVE.att`). |
| Luminary cards on a clear | `LUM` (3065), `lumUnlock` | Done (WORLDv6): lesson clears and boss wins unlock the original 22 cards. |
| Narration | `speakChunks` (3074), `speakClean` (3972) | Done (WORLDv9 E5): the original `speakClean` and `speakChunks`, copied unchanged into `speech.js`, so "Read aloud" reads formulas, units and symbols as words, in short pieces. |
| Eggs, odds, hatch reveal | `EGGS` (670), `ODDS_BY_SCORE` (669), `renderHatch` (1914) | Done: eggs, Egg Exam, odds (WORLDv6) and the original three-phase reveal (WORLDv7 E2). |
| Creatures (111) | `const CR=` (677) | Done: 99 creatures with original art + 8 elements; the 4 crew (family) entries left out for privacy. |
| Outfits, Nova Lab, needs | v2 block (353), Nova Lab (2005), `RECIPES` (989), `FITS` (3214) | Done (WORLDv7): Nova Lab, needs and ages (E1); the 12 original outfits at the Boutique, worn in 3D (E2). |
| Station modules, galaxy places | `MODS` (998), `LOCS` (1017) | Not yet. |
| Bosses and 3D arena | `BOSSES` (647), `arenaStart` (8201), `BOSS_CAST` (8138, still empty pending Jason) | Done: the original first-person arena (copied by `tools/build-world-arena.js`), with the question battle kept as the Classic battle. Family likenesses not used. |
| Boss gates and migrations | `bossOpen` (1219), `gateMigrate` (1224) | Done: orbit progression (previous boss) + 60% of the orbit. |
| Streak meter | `streakMeter` (1652) | Done in missions and boss battles (original tiers and Hydrogen bonuses). |
| Music | `MUSIC_TRACKS` (2657) | Done: the 4 original tracks in ⚙. |
| Graduation | `gradOpen` (3123) | Done: diploma after all 8 bosses (no player name). |
| Family art | `humanSVG` (1242) | Not yet. Not to be changed without approval. |
| Saves | `save` (1093), `commit` (1113), `importLegacy` (1157), `decodeSave` (2458): `sqc2.*` with Web Locks, plus legacy `squishCosmos.*` | **Never written by the world.** Read only when a player asks to bring their 2D progress over (Dec 11, `from2d.js`). See section 6. |
| Offline | `sw.js` (cache `squish-cosmos-v7…`) | Done: `prototype/world/sw.js`. |

## 3. Missing or unavailable research assets (logged, not invented)

- **The design packet is not on GitHub.** `docs/v7-design-packet.md` and the receipts are left out on purpose (see CLAUDE.md). The fixture keeps the packet's provenance (`provenance`, `about`, `packet`). The world uses the fixture as built, and nothing was reconstructed.
- **The Site v4 source patch has been recovered:** `prototype/world/references/site-v4-mission-solar.patch` contains the optional four-mission journal and Moon solar-panel tilt experiment from commit `5c038b55…`. It targets the separate Site source's `dist/index.html`. Review and adapt it; never apply the patch blindly to this prototype.
- **Source pages could not be opened.** The build container cannot open openstax.org or nasa.gov (as in v6/v7). The world shows the lesson sources and links exactly as the fixture has them.

## 4. Orbit → world plan (presentation only; lessons and ids unchanged)

| Orbit | Planned zone | Lessons | Stations now |
|---|---|---|---|
| 1 | Solar Walk | 7 | Six interactive models in the connected Solar Walk; `o1-gravity` remains at the Moon Drop Tower |
| 2 | Star Nursery | 8 | `o2-birth`, at the Star Forge (gravity squeezes gas into a star) |
| 3 | Light Observatory | 8 | none yet |
| 4 | Orbital and Moon Lab | 6 | `o4-gravity`, at the Gravity Playground scale (mass vs weight) |
| 5 | Galaxy Hub | 6 | none yet |
| 6 | Cosmic Horizon | 6 | none yet |
| 7 | Math and Engineering Lab | 7 | none yet |
| 8 | Research Station | 7 | none yet |

**How this fits the places the world already has:**
- Three destination zones now exist: Solar Walk (Orbit 1), Star Nursery (Orbit 2), and Moon Base (Orbits 4/1 gravity), all accessible from the neighbourhood.
- Build the remaining Orbit 2–8 zones as small connected places under Jason's authorization to complete the full game; hands-on interaction, not a forest of book posts.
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
- The world never writes or removes `sqc2.*` or `squishCosmos.*` keys. The tests check that `sqcw1.proto` (plus its `.bak` and `.damaged` copies) are the only keys it writes.

**Bringing 2D progress into the world (checkpoint E, Dec 11, 2026).** Jason chose the 3D world as the main game, with players' progress copied over. `prototype/world/from2d.js` does it, from ⚙ Settings, "Bring your progress from the 2D game":
- **Same browser:** a button for each player in `sqc2.reg` (deleted players skipped). A player with a PIN is asked for it first; the check is the 2D game's own `pinHash`; five wrong PINs wait a minute.
- **Another browser or the Home Screen app:** paste the 2D game's Save Code into the Save Code box, or choose its backup file. Both are the 2D game's `encodeSaveFile` text (no `SQW1:` prefix).
- **Non-destructive:** the 2D saves are only read. The copy goes through the world's own `cleanSave` (unknown values dropped, and the summary says so), then `restoreSave`, which keeps the old world save in `sqcw1.proto.bak` for "Undo the last restore". The save records the date in `from2d`.
- **What comes over:** stardust, pets (shiny, age, XP, Nova, needs, outfits), creature counts, eggs, bosses beaten, Luminary cards, diploma date, question boxes, elements, outfits owned, stats, lessons (`new` becomes not started), transfer checks (right/wrong counts become right or not), the last 30 attempts, Daily Star date, backup date, sound/vibration/arena settings and the music track.
- **What stays behind:** player name, PIN, family crew names and the three crew creatures, pet names, station modules, squad, map spot, style. The world has no place for them yet, and family names never enter the world.
- **It replaces, it doesn't merge.** A player who already has world progress gets the 2D progress instead, with the world save kept for Undo. Merging two saves is not built.
- Tests: `node tools/test-world-from2d.js` (32 checks; also `--jsdom`).
- **Port note:** Jason's PC copy (WORLDv19, split into parts, with player profiles) is newer than this branch. When it reaches GitHub, `from2d.js` moves over as is; the Settings section and the `cleanSave` line need placing in the split files, and with player profiles the copy should go into the chosen world player.

## 7. Tests (actually run)

- **Claude checkpoint B:** `node tools/test-world-curriculum.js` reported 35/35 at commit `c037ae6`. The suite now has added Solar Walk C1 checks that have NOT been run in a browser.
  - Desktop (keyboard) and emulated iPhone 13 (touch).
  - Covers the bridge's `--check`, 55/244/165 frozen counts, original stations, and newly-added Solar Walk stations after independent browser verification.
  - Covers reading word for word, the check and test-out reward rules, double-tap protection, Review links, and reload and save cleaning.
  - The Atlas sweep opens all 55 lessons and compares every slide, check and test-out with the fixture.
  - Checks iPhone layout: the panel fits the screen, buttons are at least 44 px, and nothing scrolls sideways.
- **`node tools/test-world-proto.js`:** the 3D world regression suite.
- **GPT checkpoint C1:** `node tools/test-world-solar-static.js` passes 7/7 and bridge `--check` passes for nine mapped stations; the inline world JavaScript parses. Chromium launch and cloud browser access were blocked in this workspace. The modified browser tests and world regression were NOT executed on C1. Real Safari, iPhone/iPad, GPU performance and fun remain untested.

## 8. WORLDv7 E1 (missions, Hydrogen, fusion, Nova Lab, pet care)

- **Missions:** each zone has a Mission Control terminal (`buildMissionTerminal`).
  - A round is 10 questions chosen by the original weights (`qWeight`, `pickQs`).
  - A right answer moves the question up one box (to at most 5) and earns 1 Hydrogen; a miss sends it back to box 0.
  - Streak bonuses use `STK` and `STK_AGAIN`.
  - After a miss, the feedback points to the lesson and the world place where it can be practised.
  - Closing a round part-way keeps the Hydrogen earned (`bankMission`).
  - Boss battles use the same rules and add the original +150 ✦ rematch bonus.
- **Fusion Core** (Stellar Garden, slot 7): pick an element, load nuclei, FUSE.
  - An exact match with one of the 7 original `RECIPES` makes the product and records the recipe.
  - Anything else gives everything back, with a hint.
- **Nova Lab** (Stellar Garden): the original `makeNova` rules. 4 Full Grown pets of one kind and level make a Nova; 4 Full Grown Novas make a Mega Nova.
- **Pet needs and ages:** the active pet gains a need (from the original `NEEDS`). Walking it to the matching place (`NEED_PLACE`) pays 25 ✦ and 1 growth point. Ages follow `AGE_AT` (0/2/5/9/14/20).
- **Save fields:** `q`, `el`, `elSeen`, `recipes`, `stats`, and pet `age`/`xp`/`nova`/`needs`. All are validated on load.
- **Tests:** `tools/test-world-missions.js` and `tools/test-world-iphone.js` (one continuous iPhone journey, plus a check that all 46 bench models are distinct).

## 9. WORLDv9 E4 (zones built on first visit) and E5 (original lesson pictures and labs)

**E4.** At start-up only the five home worlds are built (neighbourhood, Star Nursery, Moon Base, Solar Walk, Cosmic Gateway).
An orbit zone is built the first time the player goes there (`ensureWorld`, called by `goWorld` behind the fade): benches, 📘 posts,
boss pod, Mission Control, and in Orbit 2 the Fusion Core and Nova Lab, then petting, cue rings and merged scenery, exactly what the
start-up build used to do. A zone is never built twice. A pet need in a zone that is not built yet can still be given (`ZONE_NAMES`).
Test-only: `__w.buildAllZones()` (suites that check every bench, boss pod or terminal call it after start). Measured with
`node tools/measure-world-startup.js` (5 fresh loads each, this container's software renderer): first frame 1255 → 475 ms on desktop,
1253 → 462 ms on an emulated iPhone 13; meshes at start 2011 → 484; JS heap 41 → 22–25 MB. Test: `tools/test-world-zones.js`.

**E5.** `tools/build-world-lessons.js` copies, unchanged, the game's scene kit, Orbit 1–3 lessons, probe model and pilot lesson, lab
engine, Orbit 4 scenes and lessons, and the whole v7.0 block (V7DATA, narration, K7, task kinds, V7LAB, V7SLIDES, Orbits 1–8) into
`lessons.js`, inside `SQC_LESSONART(host)`; the lesson-player CSS is scoped under `.lessonart`. The host gives only sfx, buzz, shuffle,
the save, renderLP and the question bank; `esc` is the game's own. One redirect outside the copied code: `#lxBox` stands in for the
game's `#overlay` scroller. `lessons.js` (1.1 MB) loads the first time a lesson is read; `speech.js` (narration only, 6 KB) at start.
The reader shows a picture only when the original slide's words equal the world's slide words (all 55 lessons do). The lab's
"done" mark is saved as `learn[id].lab`. Labs remain practice; clearing is still the quick check. Test: `tools/test-world-lessons.js`.

## 10. WORLDv11 BEST (ring map, guide, pets, stations): what changed for integration

**Places.** The Cosmic Gateway world (`hub`) no longer exists. The eight orbits open from entrances on the main map (GPT's ring
map), and the eggs stand beside them in the neighbourhood (`outdoor`). Start-up builds four worlds (neighbourhood, Star Nursery,
Moon Base, Solar Walk). The seven zones and the new Home room are built on the first visit. Section 9's "five home worlds" describes
the earlier layout.

**Content contract.** Unchanged. The lessons, questions, checks, creatures, odds, rewards and the copied arena, lesson pictures and
labs are the same generated files; all four bridge checks pass on this build. The "do first" order only changes which button a lesson
panel shows first. A lesson is still cleared by its quick check (2 of 3) or test-out, and pays by the original 13.3 rules. A station
still pays +5 ✦ per new goal.

**Save (`sqcw1.proto`).** Two small fields were added, both validated on load: `camV` (2 once the camera choice uses the new names;
`cam` may now be `adv`, `close` or `high`) and `rideTip` (the ride hint was shown). `hubSeen` is still read from older saves and
no longer used. Older prototype saves load. The world still never reads or writes `sqc2.*`.

**Tests.** `tools/test-world-best.js` (the three steps) and the rewritten `tools/test-world-nav.js`. See README.md, last section.

## 11. WORLDv12 BEST4: what changed for integration

- **Copied from the original game (legacy.js, rebuilt and `--check`ed):** the creature chat lines (`chat.open`, `chat.fact`)
  and the vibration patterns (`hap`). The build fails if they are missing or empty.
- **Original rules followed:** Daily Star (`dailyCheck`, `bestEgg`, `today`) and the backup reminder (`bkNudge`). One
  difference: a brand-new player's first day counts the starting Solar Egg, so a new player does not get two Solar Eggs.
- **Critters:** `CRIT_IDS` follows the original `CRITTERS` list without `moon` (Moon Mochi is the companion); bump reward +4 ✦ and an 8 s cool-down, as the original's two 2-✦ orbs. Not saved.
- **Save (`sqcw1.proto`):** new fields `lastDaily`, `bk`, `bkNag`, `a2hsTip`, `chatTip`, `hapOff`, all validated on load.
  Free eggs may now be 0–99 each (was 0–5, which dropped larger counts). Older saves load.
- **Test mode:** under `#wtest` the Daily Star, backup reminder, iPhone tip and automatic chat do not run by themselves;
  `test-world-best.js step4` calls them directly.

