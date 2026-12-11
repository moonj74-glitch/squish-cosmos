# Squish Cosmos: project guide for Claude Code

Claude Code reads this file automatically. It covers what the game is, where everything lives, how it's built and tested, what's finished, what's waiting, and how Jason likes to work.

## What it is

Squish Cosmos is an Adopt Me–style astrophysics learning game Jason Moon built for his daughter Penny (13). She wants a PhD in astrophysics and loves squishies and ultra-rare rewards. She walks a space world with her pet, rides pets, enters buildings, earns stardust, and hatches new pets by passing an **Egg Exam**. A better score gives better rarity odds. The rarest pet is the **Cuddle Fox**, the prize for beating the orbit 8 boss. The content starts at middle-school level (ages 12+) and climbs to PhD-level ideas across 8 orbits. There's no grade picker.

- **Live site:** https://squishcosmos.netlify.app (promo page). The game is at `/play/`. Do not rename the site. (Atom Underground is a separate game with its own site; nothing in this project belongs to it.)
- **Devices:** Penny plays on iPhone first, iPad second. Jason uses Windows.
- **Privacy:** Penny's name must never appear on public promo. The public credit line is "Made by Jason Moon for his favorite future astrophysicist."

## Repo layout

```
squish-cosmos-site/          <- THE DEPLOY FOLDER (exactly what goes on Netlify)
  index.html                 promo landing page (button links to play/)
  play/index.html            the whole game: one self-contained HTML/CSS/JS file (~530 KB)
  play/three.min.js          three.js r158 UMD build, lazy-loaded only for 3D boss battles
  play/manifest.webmanifest + icon-180/192/512.png   Home Screen app icon and full-screen launch (v4)
  play/sw.js                 offline support for the Home Screen app (v5/v6): page network-first, used only once fully downloaded, saved copy after 5 s; engine/icons/fonts cached
docs/
  v7-design-packet.md                 the complete-game design packet (55 lessons, Parts 1–13); the spec for v6.2 (Part 5) and v7
  v6.2-changes.md                     plain-language list of what v6.2 changed (auto-next off, locked saves, probe timing)
  v6.2-receipt.md                     v6.2 receipt: tests, hashes, exact final Orbit 4 text, limits
  v6-changes.md                       plain-language list of what v6 changed (Orbit 4 lessons, save/offline evidence)
  v6-completion-pass-1-receipt.md     v6 receipt: lesson status, exact Orbit 4 text/questions/feedback/sources, coverage map, tests, evidence A–F
  v5-changes.md                       plain-language list of what v5 changed and why (merge + review fixes)
  v4-changes.md                       plain-language list of what v4 changed and why
  v3-implementation-receipt.md        status of every punchlist item (F01–R03), test evidence, Appendix A/B of question repairs
  v3-repair-punchlist-from-gpt.txt    GPT's "Repair Punchlist and Learning Plan" (the v3 spec, incl. the Section I lesson map)
  family-boss-models-likeness-review.png   the 4 family 3D boss models for Jason to approve
  squish-cosmos-facebook.png          2160×2160 Facebook promo graphic
  bandzoogle-promo-snippet.html       promo block for jasonmoon.org (Bandzoogle → Add feature → HTML code; classes prefixed .sqc-)
  luminaries-source.json              source data for the scientist cards (already inlined in the game)
tools/
  test-regression.js         v2 features: lessons, Learn Zone, test-out, music, PIN, unequip, profiles
  test-arena-chest-pilot.js  v3 suite: 3D arena, chest, knowledge nodes, pilot lesson, probe sim
  test-touch-and-cast.js     iPhone 13 emulation with real multi-touch, plus family-cast renders
  test-v4-saves-voice-quiz.js  v4: welcome-screen restore, backup reminder, iPhone save tip, narration chunks, quiz balance, adaptive 3D
  test-v4-ghost-tap.js       v4: tapping Open at the chest on iPhone must not also answer a question
  test-juice.js              v5: streak meter, egg reveal phases, mash guards, sound/haptic hooks (iPhone-size screen)
  test-v5-saves.js           v5: two tabs can't overwrite each other, Settings restore adds a player, egg refund, reset, blocked-storage warning
  test-v5-fixes.js           v5: music scheduler, lessons (failing voice, background pause, probe slide), Galaxy layout/joystick, eggs/Hydrogen/Nova/Daily Star
  test-offline.js            v5/v6: serves the site on localhost; first visit offline, offline reopen, new upload, cut-off/slow/500 downloads
  test-v6-evidence.js        v6: same-moment saves from two tabs, one active window, reset/delete elsewhere, Egg Exam reload refunds, exact stardust, rapid taps
  test-v6-lessons.js         v6: Orbit 4 coverage map and question integrity, play-through of all six lessons and labs, auto-next, boss access for pre-v6 saves
  test-v62-saves.js          v6.2: forced save races (a third tab holds the lock), real v6.1 page next to v6.2, delete/reset/restore, no-lock and storage-failure modes, journal, boss access through the move
  test-v62-probe.js          v6.2: probe at 30/60/120 fps and uneven frames, background/other-window/stall pauses, lesson + arena launch pad, v6.1 comparison
  test-v62-devices.js        v6.2: emulated iPhone SE / 13 (portrait, landscape) / iPad mini / desktop, every Orbit 4 slide, lab and quick check; keyboard-only lessons
  fixtures/v6.1-play-index.html   the unmodified v6.1 game page (SHA-256 a72f3c8a…), served by the v6.2 tests as the "old app"
  make-facebook-graphic.js   rebuilds docs/squish-cosmos-facebook.png from live game art
  v4-distractor-rewrite.json the 141 rewritten wrong-answer sets (Q03), keyed by question id
  science-repairs.py + science-repair-log.json   record of the 54 question repairs (+29 parallel edits)
  out/                       screenshots from test runs land here (gitignored)
```

**Edit `squish-cosmos-site/play/index.html` directly.** It's the only source of truth. The earlier separate `mod_*.js` files were inlined into it and aren't kept.

## Deploying

Right now Jason deploys by hand. He opens the Netlify site's **Deploys** page and drags the whole `squish-cosmos-site` folder onto the drop area. Dragging only `index.html` gives a 404 at /play/.

Optional upgrade: link the Netlify site to this GitHub repo (Netlify → Site configuration → Build & deploy → Link repository) with **publish directory `squish-cosmos-site`** and no build command. Every push to `main` then deploys automatically.

When a zip is needed, it contains **only** the `squish-cosmos-site` folder. Nothing else goes in.

## How the game is built

**Core (v1)**
- **Questions:** `Q` holds 244 questions across orbits 1–8 (37/39/38/26/26/26/26/26). `ORBITS` run from Solar System to PhD level. Spaced repetition uses box levels 0–5 (learned ≥2, mastered ≥3).
- **Never change question IDs, their array order or keyed answers' identity.** Saves (`S.q`) depend on them.
- **Eggs:** `EGGS` are solar 100, star 200, light 300, gravity 400, galaxy 500, cosmos 600, formula 700 and phd 800 stardust. `ODDS_BY_SCORE` maps the exam score to rarity odds (common → cosmic).
- **Creatures:** `CR` has 111 book entries, each with a fact and an `ABOUT` text. Art is drawn by `squish(c,{size})` as SVG. The pet book has a pseudo-3D turntable (`open3D`/`draw3D`).
- **Bosses:** `BOSSES` per orbit are 1 Smogtron, 2 Grayout, 3 both, 4 junk, 5 fog, 6 static, 7 eraser and 8 Gloom Mega-Mech. Boss HP = 7 + orbit. Villains stay kid-friendly.
- **Family:** `humanSVG(spec)` draws `HUMANS {dad, mom, bro}` and `pennySpec()`, cartoon humans based on family photos. Crew recruitment is Dad after orbit 1, Mom after 2, Bro after 3. Penny is the Captain.
- **World:** the canvas module `G` (galaxy 2400×1700, house 1400×1000) handles steering, jumping, rides, critters, comets and crew chat. Also: station modules `MODS`, 11 galaxy `LOCS`, `NEEDS`, constellations, fusion `RECIPES`, pet ages, and the **Nova Lab** (combine 4 of the same creature into a neon/super version).

**v2 additions**
- **Learn Zone:** 55 animated, narrated lessons since v7 (orbits 1–8; see **v7.0** below). Scenes are SVG/SMIL (`SCN`, `renderScene`). Narration uses the free device voice via the Web Speech API (`speak`). You can test out of a lesson, or watch it.
- **Other v2 features:**
  - **Luminary cards:** real scientists, deliberately diverse (BIPOC, women, LGBTQ), with encouraging quotes.
  - **Pets:** unequip a pet. Outfits cover 80s, retro and other styles.
  - **Chat:** teen-slang creature chat.
  - **Music:** free public-domain classical made with a WebAudio synth (`MUSIC_TRACKS`: Bach Prelude in C, Pachelbel Canon, Ode to Joy, Mozart's Twinkle variations).
  - **PIN:** a simple per-player PIN. Lose it and you restart; that's intentional.

**v3 additions** (inserted just before `/* ================= BOOT ================= */`)
- **First-person 3D boss arena:**
  - Entry and exit: `arenaStart(o)` / `arenaTeardown()`.
  - Engine: `arenaBuild`, `arStep`, `arRender`, `arFire` (aim comes from `p.yaw`/`p.pitch`, not the camera matrix).
  - Camera and controls: eye height 1.6 m, YXZ rotation, circle/AABB collision. Pointer Lock with a drag-look fallback. On touch, a left-45% joystick and right-side look using dual Pointer Events.
  - Cleanup: AbortController teardown. If there's no WebGL, the player falls back to the **Classic quiz battle** (`bossclassic` → `showQ`).
  - Layout: obstacles in `AR_OBS`. Difficulty `AR_DIFF` = chill/normal/challenge.
  - The fight: 3 phases (single shots → triple shots → shockwaves).
  - Pause and settings: pause menu, settings `set.ar={sens,inv,calm}`.
- **Treasure chest:** answer 3 questions correctly for +1 shield (`arInteract`, `arOpenPanel('chest'|'node')`, `arPanelAnswer`, `arPanelClose` → `arResume`). Knowledge nodes use the same panel.
- **Family bosses:** `bossModel(T,kind)` and `familyModel(T,who)`. `BOSS_CAST = {}` maps orbit → 'dad'|'mom'|'bro'|'penny'. It's **empty** until Jason picks. `AR.name`/`AR.cast` make the boss text cast-aware.
- **Pilot lesson O4-L3 "Falling Around a World"** (`PILOT`, id `o4-falling`): a probe simulator using Velocity Verlet with analytic crash/orbit/escape classification (`probeMount`, `probeClassify`, `PROBE={GM:1,R:1,r0:1.6}`). Checkpoint answers go in `S.xq` (ids `x-o4l3-a/b/c`), **not** `S.q`. Orbit 4 also has a launch pad (`arOpenGate`/`arGateLaunch`).
- **Science repairs:** 54 question repairs and clarifications plus 29 matching edits elsewhere. Term 6-7 is now "CMB temperature".

**v4 additions**
- **Q03 balance:** wrong answers were rewritten on 141 questions so answer length gives no clue. The right answer is now the longest choice in 16% of questions, down from 62%. Keep it that way when adding questions: write distractors of similar length, built from real misconceptions.
- **Save protection:**
  - Home Screen manifest and icons, plus `navigator.storage.persist()` at boot.
  - `S.bk` stores the last backup time and appears in Settings ("Last backup"); `bkMark()` updates it.
  - `bkNudge()` reminds a player with progress if there's no backup in 14 days, at most every 5 days (`S.bkNag`).
  - iPhone/iPad Safari users get an Add to Home Screen tip (`isIOS()`, `isStandalone()`).
  - The welcome screen has a Restore button (`obrestore` / `obrestorego`, using `decodeSave()`).
  - **Home Screen apps on iOS have separate storage from Safari.** Moving over requires a Save Code.
- **Audio:** `audioUnlock()` runs on every tap and key press, resumes an iOS "interrupted" AudioContext and restarts music if it should be on.
- **Narration:** `speakChunks()` queues sentence pieces of at most about 160 characters, because Chrome's voices stop long utterances at about 15 s.
- **Arena:**
  - `arAdapt()` drops the render pixel ratio by 20% steps (floor 0.6) when frames average over about 38 ms.
  - `a.swallow` ignores the stray click that follows a pointerdown on Fire or Open. That click used to auto-answer chest questions on iPhone.

**v5 engagement ("juice") additions**
- **Streak meter:** `streakMeter()` replaces the old "Streak N" chip in missions and also shows in classic boss battles. Tiers `STK`: Spark (1), Hot streak (3, +1 H), Blazing (5, +2 H), Supernova (8, +3 H), then +3 H every 4 more (`STK_AGAIN`). Bonus goes into `R.hBonus`. Per-answer flags `R.streakFx/streakMsg/pbMsg/endMsg` are cleared in `showQ()`. Personal-best callout once per round when beating `S.stats.bestStreak` (if it was 3+).
- **Egg reveal:** `renderHatch()` has three phases. Taps 1–2 glow (tap 2 uses the hidden pet's rarity colour as a tell), then `HX.phase='charge'` (rays and rumble, 0.9 s normal, 1.8 s ultra/legendary/shiny, 2.6 s Cuddle Fox; tap to skip via `eggskip`), then `hatchReveal()` with particle burst, banner slam and a screen flash for big pulls. `HX.shown` stops re-renders (e.g. Equip) replaying the burst.
- **Sound:** correct-answer chime climbs a major scale with the streak (`sfx('good',n)`). New sounds: `crack`, `charge` (stoppable via `stopCharge()`), `boom`, `tier`, `fizzle`.
- **Haptics:** `buzz(kind)` uses `navigator.vibrate` (Android). iPhone Safari has no vibrate, so it falls back to toggling a hidden native switch, which gives one light tap on iOS 18+ and only during a tap. Setting `S.set.haptic` (Settings → Vibration), default on.

**v5 review fixes** (from a four-area audit; each has a test)
- **Saves (v5; the rev/stale-reload part was replaced in v6.2, see below):** Settings → Restore always creates a NEW player (`freeName()` gives unique "Name 2/3"). `S.pendEgg` refunds an Egg Exam that was left part-way (`refundEgg()` in `selectPlayer`); if the score screen was reached it hatches with that score instead. `saveFail()` toasts once when storage throws. Backups count only on Copy, not on Make Save Code.
- **Quiz/eggs/pets:** answers ignore taps within 400 ms of a question appearing (`R/EX/LQ.shownAt`), so a double-tap can't answer blind. Pet age-up shows a toast instead of a popup when another overlay is open. Nova uses plain pets before shiny/named ones. `bankRound()` pays Hydrogen already earned when leaving a mission/boss quiz (only if something was answered). Daily Star is also checked when the app is resumed.
- **Egg mashing:** `eggskip` ignored for 500 ms after the 3rd tap; reveal buttons locked 700 ms.
- **Music/lessons:** `musTick` only catches up when the next note is >1 s late (it used to restart every track each second); `musLoad` sorts events (bass lines were skipped). `VOX.gen` stops stale utterances un-ducking music. `lpPlay` keeps reading time if speech fails early, pauses on background, global `LPTOK`, `LP.autoAt` stops a Next tap skipping a slide. Probe slide no longer shows a stray "Try it" slider.
- **Galaxy/iPhone:** `fitWorld()` sizes the world to the screen and lifts `#hud`/`#loccard` above the tab bar on short phones. Joystick: one finger owns it, screen-coordinate direction, window-level release. Jump also fires on pointerdown. World loop and starfield rest while a popup or the arena is open; starfield is 1x and keeps its stars when only the height changes. Save Code boxes are 16 px (no iOS zoom). Landscape notch padding.
- **Offline:** `sw.js` registered on https/localhost only. Bump `CACHE` in sw.js when three.min.js or the icons change.

**v6 additions**
- **Orbit 4 lessons** (inserted just before the 3D arena block): `o4-gravity`, `o4-orbits`, the pilot `o4-falling`, `o4-tides`, `o4-routes`, `o4-relativity`, in that order (`O4_LESSONS`, then `LESSONS` is reordered).
  - Each lesson has `objective`, `prereq`, `guided`, `slides`, `check` (ids `x-o4lN-a/b/c`, `fb` for every wrong option), `limits`, `sources` (`{t,u}`) and `checked`.
  - Slide captions are the exact narration. `sl[1].more` adds an "Optional math" box that isn't read aloud.
- **Labs:** `LABS` with an engine: `labPanelHTML`, `labAct`, `labInput`.
  - A lab slide is `['lab',{},caption,{lab:id}]`.
  - Task kinds:
    - `predict`: pick a prediction, then `need(st)` must hold before Measure.
    - `choose`: retry until right; `fb` on each wrong pick.
    - `build`: set controls, then Test; `check(st)` returns `{ok,msgs}`.
  - `task.view` overrides the stage. `tag` is 'Guided practice' or 'New situation'.
  - Finishing a lab sets `S.learn[id].lab=1`. Labs never decide clearing; the quick check does (2 of 3).
- **Auto-next:** `S.set.lpAuto`. Since v6.2 it is on only when `S.set.lpAuto===true` (a player's explicit choice); missing means off, and the slide shows "Tap Next ▶ when you're ready". When on, a labelled switch and a filling bar show before the lesson moves on. Lab and probe slides never auto-advance.
- **Boss gate:** v6 made the Orbit 4 gate need all six lessons.
  - `gateMigrate()` (inside `migrate()` and `loadStored`) runs once on any save without `gate6`. If the old gate was open (≥60% learned and `o4-falling` cleared), it sets `S.bossKeep[4]=1`; `bossOpen` honours `bossKeep`.
  - New saves start with `gate6:1`, and `mergeState` keeps `gate6` only if the save had it.
  - When adding lessons to another orbit later, use the same pattern: a new flag, and keep the boss open for saves whose old gate was open.
- **Saves (v6, replaced in v6.2):** `rev` + `w` checks without a lock. See v6.2 below.

**v6.2 changes** (spec: `docs/v7-design-packet.md` Part 5)
- **Saves: locked transactions in their own namespace.** One save per player in localStorage under `sqc2.*`:
  - `sqc2.reg`: `{v:2, players:[{id,name,color,pets,last,lock,rev,gen}], dead:{id:time}, legacy:{at, seen:{id:rev}}}`. `dead` holds tombstones of deleted players. `legacy` records the one-time import.
  - `sqc2.p.<id>`: the player's state, with `rev` (version), `gen` (reset count) and `w` (the window that wrote it).
  - `sqc2.rec.<id>`: up to 3 "unsaved copies" kept after a conflict.
  - `sqc2.j.<window>`: that window's write-ahead journal.
  - `sqc2.tab.<window>`: a lock held while that window is open.
  - `sqc2.active`: which window is in use.
- **Every authoritative write runs inside the one origin-wide Web Lock `sqc2.write`.** That covers `save()`, create, reset, delete, both restores, the legacy import, journal replay and list repair (`repairReg`).
  - `save(mode)` queues the snapshot (`SQ`), writes the journal at once, then `saveKick()` commits under the lock.
  - Modes: `normal`, `create` (import), `replace` (welcome restore) and `reset`.
  - `commit()` re-checks inside the lock: tombstone, then `gen`, then `rev`+`w`.
  - `atomic(fn)` runs other locked changes (delete, legacy keep).
  - `flushSaves()` resolves when the queue has been written. Toasts that announce a save come after it.
- **Recovery semantics.** A window whose copy is out of date never overwrites the stored copy:
  - If it has unsaved changes (`isDirty` against `CLEAN`), they go to `sqc2.rec.<id>` (`keepCopy`). Saving for that player pauses (`PAUSED[id]`), and `conflictModal` offers "Load the saved progress" or "Save Code of my changes". Settings → Unsaved copies (`recList`) can export a kept copy as a Save Code or add it as a separate player.
  - If it has no unsaved changes, it just loads the stored copy (`loadStored`).
  - Deleted → `goneElsewhere`. A tombstone stops both resurrection and orphan repair.
  - Nothing is ever merged automatically.
- **Mixed versions.** v5–v6.1 code writes `squishCosmos.*` and does not know the lock.
  - v6.2 imports those keys once (`importLegacy`, inside the lock, only when `sqc2.reg` is missing) and never writes them.
  - Progress an older copy saves afterwards is detected (`legacyNewer`: legacy `rev` above `reg.legacy.seen`). It is offered as "Add it as a separate player" or "Ignore" (`legacyCheck`, at start and every 3 s).
  - **Rollback warning:** going back to v6.1 shows v6.1's own older copy (the old keys). It cannot overwrite v6.2 progress, and progress made in v6.1 during a rollback comes back to v6.2 only as a separate player. Tell Jason to make a Save Code before rolling back.
- **Journal.** If a window closes before its locked write runs, the next start replays the journal under the lock (`replayJournals`), with the same checks. Journals of windows still open (their `sqc2.tab.*` lock is held) are skipped.
- **Degraded mode.** With no Web Locks (`!LOCKS`, e.g. iOS before 15.4) or no working storage, nothing is written (`SAFE()` false). `unsafeBar()` explains, and the Save Code still works. There is no unlocked fallback writer.
- **Browser limits.**
  - Web Locks need a secure context (https or localhost; Chromium also allows file://) and Safari 15.4+.
  - Locks only coordinate cooperating v6.2 code; that is why the namespace is separate.
  - localStorage has no transactions. A crash between the record write and the list write leaves an orphan that `repairReg` re-lists (unless tombstoned).
- **Probe timing.** `probeMount` runs on elapsed time (`PROBE_RATE`=3.3 model units per real second near launch height), in fixed real-time substeps `PROBE_SUB`=1/240 s.
  - `probeAdvance` keeps the leftover time (in steps) in `st.rem`, so splitting time differently never adds steps.
  - Far out, the model clock runs faster by `(r/r0)^1.5` (`probeWarp`). The canvas discloses it as "Far out: clock sped up ×N".
  - Hidden tab or passive window (`probeHold`) → holds still. A frame gap over `PROBE_GAP`=0.25 s restarts the clock (no catch-up).
  - The lesson probe and the arena launch pad share it. The Kepler scene is untouched.
- **Buttons:** every `#overlay .btn` and the auto-next switch are at least 44 px tall.

**v7.0: the complete curriculum** (spec: `docs/v7-design-packet.md`, Part 13 binding; authoring guide: `docs/v7-authoring-guide.md`)
- **55 lessons:** 23 upgraded Orbit 1–3 lessons (same ids, so cleared states still apply), the six Orbit 4 lessons as built in v6.2, and 26 new Orbit 5–8 lessons. All 244 mission ids keep their order and keyed answers; each belongs to exactly one lesson.
- **Where the text lives:** `tools/v7-content.json`, the normalized fixture. `tools/packet-to-fixture.js` builds it from the packet, the frozen v6.2 baseline (`tools/fixtures/v6.2-baseline.json`) and `tools/v7-overrides.js` (Part 13.4 corrections and recorded build additions, each with provenance). `tools/build-v7-data.js` writes it into the game as `const V7DATA` between `/* V7DATA:BEGIN */` and `/* V7DATA:END */`. **Never edit lesson text in the game file**; change the packet or the overrides, then rebuild both (`--check` verifies).
- **Where the pictures and lab logic live:** one region per orbit, `/* V7-O<n>:BEGIN … */ … /* V7-O<n>:END */`, then `v7Build();` (just before the 3D arena block). `V7SLIDES[lessonId]` lists each slide's scene (`null` = generic goal/lab/limits slide); `V7LAB[labId]` holds the model state, controls, views and per-task logic. `v7Build()` merges them into `LESSONS`, `LESSON` and `LABS`. Scene names in the Orbit 6–8 regions are prefixed (`o6…`, `o7…`) where two orbits would otherwise define the same name.
- **Scene kit `K7`:** tags, arrows, cards, wrapped text, galaxies, `K7.chart` (log axes skip zero/negative values), `K7.pie`, `K7.timeline` (log axis with zero drawn apart), `K7.survey`, `K7.planck`. A chart sets `SCN_ALT`, its text alternative; the player shows it as "Chart data" under the picture, on lesson slides and in labs.
- **Task kinds:** `predict` (with controls and `need`, or reveal-only; ungraded predictions show a reflection), `choose`, `build`, `sort`, `match`, `order` (with Undo) and `keypad` (steps with `lo`/`hi` tolerance, wrong-pattern hints, optional estimate). "Predict, then build" is `pre:true` plus match items. Every control works by tap and by keyboard; nothing needs dragging. A build task's plan line shows its Control text.
- **Transfer checks:** 165 definitions (147 new, 18 Orbit 4) in the registry `XQ`; per-player results go to `S.xq` only when answered (never prefilled). Each check has per-option feedback, an explanation and a "Teaches: slide N" link.
- **Rewards (13.3):** `v7Award` — first normal clear +60, first clear by test-out +40, later normal re-check +10, later test-out 0, fail 0. `S.learn[id].s` never goes back once cleared; `.last` is the latest attempt; `.first` is 'n' or 't'. Each finished attempt has an id kept in `S.att` (last 30), so a double tap, reload or second window can't pay twice.
- **Retry and test-out:** fewer than 2 of 3 shows each missed question's explanation with a **Review this (slide N)** link, **Watch again** and **Try the checks again** (same questions, re-shuffled). Lesson test-out asks one question from group A and one from group B (`L.testout`); orbit test-out does that for every uncleared lesson of Orbits 1–8.
- **Finish/results screen:** the result, the limits list, and the sources with links and provenance tags ([P], [S], [K], [G]).
- **Boss gates (`S.gate7`):** `gateMigrate()` now also runs a one-time v7 step: for Orbits 5–8, a save whose boss isn't beaten and whose `learnedPct(o) ≥ 0.6` gets `S.bossKeep[o]=1` (the old rule, before those orbits had lessons). It returns true when it changed the save, and `loadStored` then saves through the locked path. New saves start with `gate7:1`; `mergeState` keeps it only if the save had it. `bossOpen` is unchanged.
- **`soon:true` flags in `ORBITS`** (first definition, around line 620) control nothing: `ORBITS.splice(3,5,…)` replaces those entries at load. Left as they were.
- **Narration:** `speakClean` turns formulas, units, powers of ten, roots, subscripts and Greek letters into spoken words (for example "F equals G times m one times m two, divided by r squared"); `test-v7-content.js` checks 28 forms.
- **Offline:** `sw.js` cache is `squish-cosmos-v7` (the v6 cache is removed on activation).

**v7.1 polish (after v7.0, at Jason's request: "improve graphics, features, look and feel")**
- **Graduation finale:** `gradDone()` (all eight bosses beaten), `S.grad` (date of the first win that completed them, set in `finishBoss`), `gradOpen()` (diploma overlay with the player's name, journey stats and what is left to collect, confetti), `gradPanel()` (Book → Stats: "Road to graduation" pips, or the diploma button). Saves that finished before v7.1 earn it from `S.beaten`.
- **Mission patches:** `ORB_PATCH` colours and `orbIcon(o)` per orbit. The `goal` scene (slide 1 of every lesson, Orbit 4 included) is a patch with the lesson title and goal; `orbBadge(o)` puts the same patch on the Missions and Learn Zone cards (dimmed while locked). The `limits` scene is a "model vs real sky" picture.
- **Layout fixes:** the no-pet card wraps its button under the text on phones (`.petnote`); the arena objective sits under the shields on phones; pet growth counts are clamped at zero (`tasksLeft`).
- **Lesson graphics polish:** a second pass over every lesson picture and lab view, per orbit region (see `git log`).

**GitHub reconciliation (Nov 5, 2026)**
- GitHub `main` began as an import of the v7.0 game (`03b5c64`, same game file as local `84f3694`) for a private security review, then merged PRs #1–#15: local fonts, portable-save validation and downloadable backups, bounded migration and PIN retries, curriculum-identifier and build-delimiter validation, mobile touch controls (#7), narrow-screen lesson progress (#9), Nova Lab eligibility (#11), framing protection (#12), the promo entry page (#13), maintenance and player-session hardening (#14, #15). Its cache name is `squish-cosmos-v7-security-N`.
- v7.1 (graduation, mission patches, lesson-art polish, widget layout, layout fixes) was built locally on top of v7.0 and is applied on top of GitHub `main` in branch `claude/v7.1-on-main` (three conflicts, each resolved by keeping both sides).
- **Nov 7, 2026:** at Jason's request, GitHub `main` was fast-forwarded to `claude/v7.1-on-main` (71602d8), so `main` now holds v7.1 with all the passes below. Not deployed; Netlify still updates only when Jason drags the folder in.
- The GitHub repository deliberately leaves out `docs/` (the design packet, receipts, family likeness images, promo material) and `claude/`; keep it that way. Those files are in the delivered repo ZIPs.

**First-minutes and answer-feedback pass (Nov 2026, branch `claude/squish-cosmos-first-minutes-feedback`)**
- The "No pet yet!" / "pets are resting" cards put the button under the text on a phone. On `claude/v7.1-on-main` this uses v7.1's `.petnote` rules (the same fix, made earlier); the cards also carry the class `empty` that this pass's test looks for, and the duplicate `.petbar.empty` CSS was left out.
- After a miss in a mission, boss quiz or Egg Exam, `.rightans` says "The right answer: …" (in 215 of 244 questions the bold topic word is not the answer, so it was shown only by colour). Wrong-answer verdicts are "Not quite." or "Good try!" ("Close one!" is gone). The lesson line reads "📘 Learn more in the Learn Zone lesson “…” (Learn tab)."
- `go()` fits the world again after it scrolls to the top. `fitWorld()` had run while the old scroll position was still in place, so coming back to the Galaxy from a scrolled-down screen left Jump (and the place card) behind the tab bar on a phone. `test-v5-fixes.js` caught this on main too; it now passes.
- `revealFb(box, btnSel, scroller)` scrolls the feedback box into view between the sticky header and the tab bar (or inside `#overlay` for the Egg Exam) and focuses its Next button. Key repeats (a held Enter or Space) never press Next.
- No save-format, question-id or creature-id change. `tools/test-first-minutes.js` checks it on emulated iPhone 13, iPhone SE and iPad Mini, and compares question/creature ids with `tools/fixtures/ids-7304ce7.json` (from main 7304ce7).

**First ten minutes, second pass (Nov 5, 2026, on `claude/v7.1-on-main`, on top of the pass above)**
- **Welcome:** the toast says only "Welcome aboard, Captain <name>!" (it repeated the no-pet card, said "Fly" where the card said "Walk", and covered the first Egg Exam question). The card says "Walk to the Star Nursery and hatch your free egg. Score well on its Egg Exam for a rarer pet!" ("bottom right" is gone: the camera follows the captain, and the button walks there).
- **Place card (`updateLocCard`):** name, then the action button, then the description and space fact. The button used to sit below the fact, hidden until the card was scrolled (iPhone 13 and SE). The Nursery button says "Hatch your free egg" while the player has no pet and a free Solar Egg. `#loccard` may use 62% of the world height (was 55%). `fitWorld()` also runs while the page scrolls (rAF-throttled), because the lift above the tab bar depends on the scroll position: on a phone held sideways, scrolling down to see the galaxy left Jump and the card stuck at its top.
- **Answers everywhere (missions, boss quiz, Egg Exam, quick check, Star School, arena chest/node):** answered buttons show ✓ / ✗ in place of the letter (`.ans.right/.wrong .key::after`, so not by colour only) and carry screen-reader text (`ansSR()`, `.sronly`). "The right answer: …" (`.rightans`) is also shown in the quick check, Star School and the arena panel; the quick check no longer says "Close one!". `revealFb()` is used for the quick check, Star School and the arena panel too; the Egg Exam and quick check start each next question at the top of the pop-up (`scrollTop=0`), and the arena panel resets `#arLayer`.
- **Egg Exam:** the "better your chance at a super rare pet" tip shows on question 1 only; a miss points to its Learn Zone lesson like missions do.
- **Star School (pet quiz):** the 400 ms double-tap guard (`PQ.shownAt`) the other quizzes have.
- **First hatch:** when the new pet is the active one, the reveal offers "Go to the Galaxy ▶" (`hatchworld`) where Equip would be; before, it said "Head to the Galaxy map" while Done left the player on the egg shop.
- **Rewards shown:** uncleared lesson rows say "+60 ✦" (the first-clear reward); the Star Nursery and Hatchery now say stardust comes from pet care, lessons and bosses (they said "missions", which pay Hydrogen). "Test out of Orbit N" is a secondary (ghost) button, so Lesson 1 is the obvious first step.
- **Narrow and short phones:** at 320 px the header stays on one row (it wrapped to 104 px and cut the music button); below 680 px tall the feedback box is tighter. `revealFb` also pins the feedback's Next button (`.fb .btn.stick`, `position:sticky`, bottom = tab bar height + 12 px, or 12 px inside `#overlay`), so it stays above the tab bar while a long explanation is read and never leaves its feedback box. On an emulated iPhone SE all 244 misses now leave Next on screen (27 did not, before this pass); `test-first-minutes.js` checks the longest case, 4-7, on three devices.
- `tools/test-first-minutes.js` has a second part for this (place card on iPhone SE, 13, 13 landscape and iPad Mini; welcome toast; exam tip, lesson pointer, marks, top of next question; first hatch; lesson stardust and test-out style; Star School guard). It is in `run-all.sh`.
- **Picture labels and device fonts:** GitHub #1 removed the Google web fonts, so lesson pictures draw "Baloo 2" text in the device's own font. Some devices' fonts are wider; in the test browser it is DejaVu Sans, one of the widest. v7.1's art was laid out with Baloo, and 5 labels crossed the 320-unit edge. Fixes:
  - The `goal` patch slide's text starts at x 150. Title lines over 19 letters are 12.5 (was 14). Goal lines are 10 (was 10.5), wrapped at 29 letters, with room to y 194. Widest is now 311 of 320, and only o4-routes' goal ends in "…" (was 3 lessons).
  - Three labels are split, with the words kept: o3-spectra's "Same lines, same element: / the dark gaps are hydrogen's fingerprint" (scene and lab view), o5-starmaking's Sun distance (three lines), and o7-starlight's "λpeak ≈ / 2,900 ÷ T" (two rows).
  - When adding picture text, leave about 10% spare width.
- **`test-v62-saves.js` S5 updated for GitHub #15:** "New player" now writes the current player's queued save first (`switchPlayer` → `flushSaves`), so the welcome screen waits for the save lock. The test checks that the switch waits, then releases the lock before typing the new name. Before this update, the test timed out at line 143 and S6–S10 never ran.

**World prototype (Nov 7, 2026, branch `claude/world-prototype`, draft PR; not merged, not deployed)**
- `prototype/world/index.html` (+ a copy of `three.min.js`): an isolated 3D neighbourhood with a follow camera (High 13 m / Close 5 m), walking, jumping, collisions, a walk-in Star Nursery, and a Star Forge where gas mass decides the star (brown dwarf → blue giant). Its first real star hatches a Starling pet. It saves only under `sqcw1.proto` and is outside the deploy folder. See `prototype/world/README.md`.
- Test: `node tools/test-world-proto.js` (46 checks: desktop plus emulated iPhone 13 multi-touch; screenshots in `prototype/world/screenshots/`). It is not in `run-all.sh`, because it is separate from the game.
- **WORLDv2 Moon Base (Nov 7):** the launch-pad rockets travel both ways (`travel()` → `stepRockets` → `fadeSwitch`, each world has `entries[from]` spawn points). Gravity is per world (`W.grav`): the Moon is `GRAV_HOME/6`, and home is unchanged at 24. Three Moon crystals are in `SAVE.moon.got`. The Lunar Drop Tower (`W.drop`, `stepDrop`) has an optional "Why?" sign. The save is the same key, `sqcw1.proto`, plus a `moon` field; older prototype saves load. The test has 86 checks (3 added after Vibe's review: jumping through doorways, so the Nursery's empty outer shell is never reachable). A 0.45–0.6 Sun-mass star is called an orange dwarf (Star Log: "Red/orange dwarf").
- **WORLDv3 Moon Base gameplay (Nov 7, after Jason's playtest: E was hard to find on the Moon, not much to do):**
  - **Interaction:** `pickNear()` measures reach from each object's edge (`size`, `reach`). Facing breaks ties, and pets come last. Fixed items get faint rings (`cueRings`, one instanced mesh); the focused one gets a bright ring and a ▼ marker.
  - **Carrying:** `HELD`, `addProp`, `stepProps` for apples, balls and rock samples.
  - **Gravity Playground** (`W.gp`): a dial sets the field to Moon, Earth or 3× Earth (game only). `gravAt()` applies to the player and to props inside the field, and the real value goes into the apple's impact speed. It also has the stairs and platform, the scale and the Squeeze Press.
  - **Rocks:** `ROCKS` and `ROCK_SPOTS` (basalt, anorthosite, breccia ×3 each) and the Sample Lab bench.
  - **Apollo Evidence Trail:** prints, flag, camera, LRO diagram and Evidence board; clues are stored in `SAVE.moon.clues`.
  - **Save:** `SAVE.moon.rocks` and `.clues` were added; older saves load. NASA sites are blocked from the container, so no NASA images are bundled and the LRO view is a labelled diagram.
- **Cartoon visual pass (Nov 8):** in the style of the approved Little Doctors reference (read-only, `moonj74-glitch/little-doctors@ca03b80`, `cartoon-demo.html`):
  - **Look:** toon shading everywhere (`TM()`, `TOON_GRAD`), rounded bevelled blocks (`rboxGeo` in `solid()`), soft painterly ground textures (`softTex`), and dark outlines on the captain and Mochi (`outline()`).
  - **Draw calls:** fixed scenery is merged per material (`mergeStatic`, with `DYN()` marking moving meshes), and multi-part items are baked into vertex-coloured meshes (`bake()`). Draw calls dropped by about a third (neighbourhood 109 → 78, Moon 118 → 84, Apollo area 120 → 69).
  - **Other changes:**
    - signs never grow beyond their 6 m on-screen size (`fadeLabels`);
    - adaptive resolution now recovers;
    - retro-pixel mode was removed;
    - pets settle near you instead of sliding away (`p.follow`);
    - a buffered Use press is cleared on travel.
  - Its 5 failing checks were repaired in WORLDv6 (below).
- **WORLDv6 (Nov 9, after Vibe's review of adb39a4):**
  - **Tests:** the 5 failing checks now wait on game state, not sleeps.
    - Nursery entry: the captain's position is recorded by a 4 ms timer the moment the Nursery loads, and must equal `W.door`.
    - Starling: the test waits for `starling() && pets.length===2 && SAVE.hatched`.
    - Rocket lift: a frame watcher records the highest rocket y during launch.
    - Moon pet: the test waits for `near==='pet'` and then for `cheer>0`.
    - Rocket home: the test waits for the prompt text before reading it.
  - **Real defects fixed:**
    - A `//` comment in `fadeSwitch` hid the `#fade` line, so place changes had no fade. It is now a `/* */` comment.
    - Pets: a resting pet sits about 1.9 m behind you, but petting reach is about 1.25 m. Turning to walk up to one moved its follow spot, so it ran behind you again.
      - Now a resting pet starts following only once you are 2.6 m away (`dc`).
      - New check: "walking up to a resting pet reaches it".
  - **Added:**
    - **Carry hint (`carryHint()`):** the put-down prompt adds "· or carry it into the gravity field" within 6 m of the field, and "· <Moon/Earth/3× Earth> gravity here" inside it. Apples and balls only.
    - **Sample Lab compare:** with 2+ kinds found, the collection card offers each pair (`rockPairs`). `compareRocks` shows both magnified on the bench (`L.shown.userData.pair`) with the observations side by side. Single-rock inspection is unchanged.
    - **Camera view saved:** `SAVE.cam` ('high'|'close') in `sqcw1.proto`, written by `setMode`. Older saves have none and start High.
  - **Not done:**
    - Haptics (deferred by the brief).
    - WORLDv5 items: creatures and collections, outfits, the 55-lesson Learning Atlas, testing challenges, cosmetic rewards, separate exploration and mastery progression. The WORLDv5 brief itself was never received in this session.
  - `test-world-proto.js` has 130 checks. Two full runs in a row on the final code (game `f6cb48a6…`, test `7f39f426…`) gave 130 passed, 0 failed both times, with 0 page errors.

- **WORLDv5 checkpoints A+B (Nov 9, issue #18):** the original v7 curriculum inside the 3D world. Design: `prototype/world/INTEGRATION.md`; generated ledger: `prototype/world/CURRICULUM-LEDGER.md`.
  - **Bridge:** `tools/build-world-curriculum.js` copies `tools/v7-content.json` lessons and question bank **unchanged** into `prototype/world/curriculum.js`.
    - It enforces 55/244/165, the question ids and order against `fixtures/ids-7304ce7.json`, single ownership of each question, and the test-out groups.
    - `--check` verifies the copy. Never edit `curriculum.js`; rebuild it.
  - **Stations:** `tools/world-stations.json` (lesson, world, x, z, place, activity, try, why). There are 3 so far:
    - `o1-gravity`: Moon Drop Tower, activity `drop`;
    - `o2-birth`: Star Forge, activity `star`;
    - `o4-gravity`: Gravity Playground scale, activity `weigh`.
  - **Runtime** (block "WORLDv5 curriculum bridge" in the prototype):
    - `buildPosts` (📘 posts, gem colour shows the state);
    - `learnAct(kind)` (doing the activity marks the lesson "tried");
    - `lxOpen(id,view)`, with views home, read, check, test, done, about and atlas. Text is word for word, with no auto-next;
    - `learnAward` uses the same rules as `v7Award`; attempts are de-duplicated in `SAVE.att`.
    - The Atlas (📘 button or L) opens all 55 lessons.
    - The world waits while the panel is open (`tick` returns while `LX` is set).
  - **Save:** `learn`, `xq` and `att` in `sqcw1.proto`, shaped like the original `S.learn`/`S.xq`/`S.att`, and validated against the curriculum ids on load. The world never touches `sqc2.*`.
  - **Bug found during this work:** Orbits 1–3 and 5–8 store `refresher` as a string, Orbit 4 as `{title,text}`. `lxPages` handles both.
  - **Not ported yet:** slide pictures and 2D labs, `speakClean`, luminary unlocks, missions/spaced repetition, eggs and creatures, outfits, bosses, music, graduation, offline. The playtest Site's source commit `5c038b55…` is not in the repo.
  - **Tests:**
    - `node tools/test-world-curriculum.js`: 35 checks (desktop plus emulated iPhone 13; an Atlas sweep of all 55 lessons against the fixture). 35/35.
    - `node tools/test-world-proto.js`: 130/130 on this code.

- **WORLDv6 BUILDv1 (Nov 9, the full remake in the 3D world; branch `claude/world-prototype`):**
  - **GPT's PR #19 (Solar Walk, six Orbit 1 stations) is integrated** by fast-forward. One outdated assertion was fixed (posts read by the Atlas sweep are mint).
  - **All 55 lessons now have a physical station** (`tools/world-stations.json`; the build script checks slots, and each bench activity must be `bench-<lesson>`).
  - **Cosmic Gateway (`buildHub`)**, reached from the neighbourhood portal at (-11,-13): eight arches, one per orbit zone, with the eight original egg pedestals in front of them.
  - **Orbit zones (`ZONES`, `buildZone`):**
    - `stars` (Orbit 2), `light` (3), `orbital` (4), `galaxy` (5), `horizon` (6), `mathlab` (7), `research` (8).
    - Benches sit at `SLOTS`, with the 📘 post at bench + (3.4, 0.4).
    - Orbit 1 stays in GPT's Solar Walk. The original Drop Tower, Star Forge and scale stations stay where they are.
  - **Experiment benches** (`prototype/world/benches.js`, `window.SQC_BENCHES(KIT)`): 46 apparatus, one per lesson in Orbits 2–8.
    - Each has `ctrls` (dials with `v` values and an optional `start`, or custom `act`), `build(K,g)`, `view(st,R)` (two readout lines), optional `anim`, and `goals` (`ask`, `ok`, `hint`, `yes`).
    - Helpers: `sortBench` (file cards into bins) and `orderBench` (put cards in order).
    - Engine: `buildBench`, `benchCtrl`, `benchTest`, `benchView`. A wrong TEST gives a hint and costs nothing; each new goal pays +5 ✦ once (`SAVE.bench[id]` = goals solved).
    - When you are near a bench, `#benchCard` mirrors its readout as page text, and the camera turns to the bench once (`camBench`).
    - Test helper: `__w.benchSolve(id)` reaches the current goal through the bench's own dials (it searches dial settings, or uses `D.solve`).
  - **Original collection data:** `tools/build-world-legacy.js` opens the real game (adding the data tables to `__sc` in its in-memory copy only) and writes `prototype/world/legacy.js`.
    - It contains 99 creatures with their original `squish()` SVG art, 8 eggs with `eggSVG`, `TIERS`, `RAR`, `ODDS_BY_SCORE`, shiny odds, `ABOUT`, `BOSSES`, `ORBITS`, 22 `LUMS` and 4 `MUSIC_TRACKS` (events).
    - Crew/family entries are left out, and the build fails if a family or child name appears. `--check` compares everything except the SVG ids.
  - **Eggs and pets:**
    - Gateway pedestals (`egg-<key>`) → egg panel (odds table) → Egg Exam (5 random original questions of that orbit) → `rollHatch` (original odds) → hatch panel.
    - The 🐾 Pet Book (button or B) shows the original art and silhouettes. Equipping a pet builds a 3D follower from its data (`makeCreature3D`, `petsRefresh`).
    - Save fields: `pets`, `cr`, `nu`, `active`, `free` (a new player gets one free Solar Egg), `pendEgg`. All are validated on load.
    - An exam closed part-way, or a page closed during one, refunds the egg.
  - **Tests (Chromium emulation, desktop and iPhone 13):** `test-world-benches.js`, `test-world-pets.js`, `test-world-curriculum.js` and `test-world-proto.js`. Results are in the commit messages and the PR.
  - **Bosses and progression (D2, original rules):**
    - A boss pod in every zone (`buildBossPod`; Orbit 1 is in the Solar Walk at (0,-16), the others at (0,-27)).
    - `orbitOpen(o)`: Orbit o's egg and boss open when the Orbit o−1 boss is beaten.
    - `bossOpen(o)` also needs `orbitProgress(o)` ≥ 60%. A lesson counts as done when its bench is fully solved, it is cleared, or (for stations without a bench) it has been tried.
    - Battle (`startBossBattle`, LX view `boss`): the orbit's mission questions, HP = 7 + orbit, 4 shields. A loss costs nothing.
    - First win (`finishBossBattle`): +300 ✦, a free egg for the next orbit, `LUM_BOSS` card (Orbits 4–8). Orbit 8 also gives 2 PhD Eggs and the Cuddle Fox (`prize`).
    - Crew/family joining is left out (privacy).
  - **Scientist cards:** `LUMC` (22 from legacy.js). A lesson clear unlocks `LES[id].lum`, as in the original. The 🃏 list is reached from the Pet Book.
  - **Graduation:** all 8 bosses → `SAVE.grad`, and the 🎓 diploma (no player name).
  - **Settings (⚙):**
    - Original music: `MUS`, `musicPlay`; off unless chosen; stops when hidden or muted.
    - Save Code: `SQW1:` + base64 JSON (`makeSaveCode`, `readSaveCode`). Restoring keeps the old save in `sqcw1.proto.bak` (Undo restore), then reloads; the normal loader validates it.
  - **Offline:** `prototype/world/sw.js` (network first, cache `sqc-world-v6-1`), registered on https or localhost, and not in `#wtest` modes unless `#wtest-sw`. Bump `CACHE` when files are added.
  - **Narrow phones:** the top-right buttons wrap into two rows of three, and a long place name gets an ellipsis.
  - **Save fields added:** `bench`, `pets`, `cr`, `nu`, `active`, `free`, `pendEgg`, `eggTip`, `beaten`, `lum`, `grad`, `music`. All are validated in the loader; old saves load.
  - **Tests:** `test-world-settings.js` and `test-world-bosses.js`.
- **WORLDv7 BUILDv1 E1 (Nov 9):** missions, spaced repetition, Hydrogen, Fusion Core, Nova Lab, pet needs and ages, all with the original rules. Details are in `prototype/world/INTEGRATION.md` §8.
  - `legacy.js` now also carries `elements` (with art), `recipes`, `needs`, `ages`, `ageAt`, `stk` and `stkAgain`.
  - Review fixes:
    - `test-world-solar-static.js` now expects 55 stations (7/8/8/6/6/6/7/7) and 46 benches.
    - The docs and labels describe 55 stations and 8 zones.
    - The four screen-only benches got real 3D models, and all 46 models are distinct builds.
  - Tests: `test-world-missions.js`, and `test-world-iphone.js` (a full iPhone journey: Gateway → egg → Solar Walk → boss → a bench per zone → Save Code → offline → restore on a second phone).
- **WORLDv7 BUILDv1 E2 (Nov 9):** outfits and the egg reveal, with the original rules.
  - `legacy.js` adds `fits`: the 12 originals, each with art pre-rendered by `squish()` on a Moon Mochi. Eggs gain `svgs` (cracked-egg art, frames 0–2).
  - **Boutique** (`buildBoutique`, neighbourhood at (-7,6)):
    - Buy an outfit once (original prices); it goes on the active pet at once. Any pet can then wear it. Slots are head, face and neck. "Take off" removes one outfit.
    - Save: `fits` and pet `fit`, validated on load.
  - **3D outfits:** `fitAccessory(fit,sh)` dresses the follower.
  - **Egg reveal** (LX view `reveal`):
    - Taps 1–2 glow; the 2nd glows in the hidden pet's rarity colour.
    - Tap 3 starts the charge (`chargeMs`: 900 / 1800 for ultra, legendary or shiny / 2600 for the Cuddle Fox). A skip within 500 ms is ignored.
    - Then `hatchShow`, with a screen flash (`#flash`) for big pulls.
  - Test: `test-world-outfits.js`.
  - **Still missing from the original game (resumption point):**
    - the family boss cast (`BOSS_CAST`, waiting on Jason);
    - the original per-slide pictures (`V7SLIDES`/SCN SVG) and 2D labs (`V7LAB`);
    - `speakClean` formula narration;
    - a tested migration plan between `sqcw1.proto` and the game's `sqc2.*` saves (not started; needs Jason's approval).
  - **Performance:** start-up builds every zone, about 2 s in this container's software renderer. Building zones only when first visited is a later performance step.
- **WORLDv8 E3 (Nov 9): the original first-person 3D boss arena in the world.**
  - **The copy:** `tools/build-world-arena.js` copies the game's arena block, the probe simulator (Orbit 4 launch pad), `ansSR`, `revealFb`, `shieldSVG` and the arena CSS, unchanged, into `prototype/world/arena.js`.
    - Shared UI rules are scoped under `.arena`. The source sha256 is recorded, and `--check` verifies the copy.
    - The build fails if `BOSS_CAST` is ever non-empty: family likenesses need Jason's approval.
    - The wrapper `SQC_ARENA(host)` supplies only `REDUCE` and the host services.
  - **The adapter (`arenaHost`, `arenaGo`):**
    - Questions come from `CUR.bank` by orbit. `recordQ` goes through `questionAnswered` (boxes and stats).
    - `finishBoss` goes through `finishBossBattle` (original rewards, Hydrogen, +150 rematch).
    - `showQ` is the Classic battle (also the original's no-WebGL fallback).
    - Arena settings are saved as `SAVE.arSet` (validated).
  - **Rendering:** while `body.in-arena` is set, `frame()` neither ticks nor draws the world. `arenaTeardown` disposes the arena's renderer, geometry and textures.
  - **Boss panel:** "⚔ Battle in 3D!" first, then "Classic battle". `sw.js` caches `arena.js` (cache `sqc-world-v8-1`).
  - **Test:** `test-world-arena.js` (14 checks).
    - A real win by aiming and firing, then first-win rewards; a rematch +150; the chest gives +1 shield for 3 right answers.
    - A loss by hits (nothing taken); all 8 bosses open and close (heap flat).
    - Save/reload; iPhone Fire, pause and leave.
- **WORLDv9 E4 (Nov 9): orbit zones are built on the first visit.**
  - Start-up builds only outdoor, nursery, moon, solar and hub. `ensureWorld(name)` (called by `goWorld`, behind the fade) runs `buildZone`, then `buildPosts(name)`, `petItem`, `cueRings`, `mergeStatic`, `zoneRefresh` (and `fcPaint` for Orbit 2). `ZONE_NAMES` lists the zones; `zonesBuilt` counts them. Never built twice.
  - `stepNeeds` also offers needs whose place is an unbuilt zone. `fcPaint` waits for the Fusion Core to exist.
  - Test-only `__w.buildAllZones()`; the benches, bosses, missions, curriculum, iPhone-signature and settings-offline suites call it after start (they check every zone's contents).
  - Measured (`node tools/measure-world-startup.js`, 5 fresh loads, SwiftShader): first frame 1255 → 475 ms desktop, 1253 → 462 ms emulated iPhone 13; meshes at start 2011 → 484; heap 41 → 22–25 MB.
  - Test: `tools/test-world-zones.js` (26 checks: two rounds through all eight orbits on desktop and iPhone 13, pets, bench save across reload, a need in an unbuilt zone, Fusion Core/Nova Lab, arena from a zone and back, the hook).
- **WORLDv9 E5 (Nov 9): the original lesson pictures, diagrams and 2D labs in the Atlas reader.**
  - `tools/build-world-lessons.js` copies the game's scene kit + Orbit 1–3 lessons, probe + pilot + lab engine + Orbit 4 scenes/lessons, and the whole v7.0 block (to `V7-O8:END`) unchanged into `prototype/world/lessons.js` (`SQC_LESSONART(host)`, CSS scoped under `.lessonart`), and the narration block + `speakChunks` into `speech.js`. Host: sfx, buzz, shuffle, save, learnClear1, renderLP, ALLQ, S={learn}. The game's own `esc` is copied. A `document` proxy maps `getElementById('overlay')` to `#lxBox` (the only redirect). `--check` verifies both files; the build fails on family/child names.
  - World: `artLoad()` loads lessons.js on the first lesson read; `artHTML` shows the stage, Try-it slider, chart text, optional-math box, probe controls and lab panel; a picture is shown only when the original slide's words equal the world's. Clicks on `.lessonart [data-act]` go to `labAct`/`lpProbeAct`; inputs to `labInput`/Try-it/probe speed (the game's handlers). `speak()` uses `speakClean` + `speakChunks`. Loader keeps `learn[id].lab`. `sw.js` cache `sqc-world-v9-1` adds speech.js and lessons.js.
  - Privacy (Nov 9): `build-world-arena.js` now renames the copied family-model identifiers (`pennySpec` → `captainSpec`, `'penny'` → `'captain'`) and fails if the child's name would appear in arena.js; no file in `prototype/world/` contains it. The code cannot run anyway (`BOSS_CAST` empty).
  - Reduced motion: the game's reduced-motion CSS rule is copied (scoped); SVG (SMIL) scene animations run as in the original game.
  - Test: `tools/test-world-lessons.js` (fidelity against the real game page: every slide SVG and lab opening view; all 55 lessons read; every lab task played with the original lab-test steps; probe; narration; iPhone SE/13; keyboard; reduced motion; offline; stations unchanged).
- **WORLDv9 release candidate `73f9a62` (Nov 9), full regression on the unchanged commit:** bridges `--check` OK (curriculum 55/244/165/55, legacy 99 creatures, arena, lessons), 0 files with the child's name; solar-static 9/9 · zones 26/26 · benches 19/19 · bosses 14/14 · missions 29/29 · settings 13/13 · arena 14/14 · outfits 13/13 · pets 16/16 · curriculum 44/44 · iPhone journey 12/12 (start 479 ms) · lessons 539/539 · proto 130/130 = 878 checks, 0 failed. index.html sha256 `bc50921a…`, arena.js `45e4358e…`, lessons.js `d7ea0460…`. Feature inventory: `prototype/world/FEATURES.md`. Playtest zip (9 files, the world folder only) built from these files; not published (GPT publishes).
  - **Next:** Vibe's review (requested on PR #17), then Jason's iPhone playtest. Save migration still needs Jason's approval. Not ported yet: station modules/galaxy places (`MODS`, `LOCS`), creature chat, family boss cast (`BOSS_CAST`, waiting on Jason), the original's player profiles/PIN.

- **WORLDv10 NAVv2 (Nov 10), after Jason's WORLDv9 playtest:** (NAVv1 was never received in this session; NAVv2 was built directly.)
  - **Neighbourhood:** the Gateway portal at (-11,-13) is a 2.5 m ring facing the path (`gry`), with a beacon cylinder, a 1.5 m overhead sign, chevrons along `W.gpath` (start → (0,-8) → portal; `W.gpath.n` counts them; merged at start) and 6 travelling lights, plus a signpost at (-3.4,20). Item `hub-gate` size 2.4; `entries.hub` in front of the portal.
  - **Pointer chip `#gwPtr`** (`gwPtrTick`, every frame and on each place change): shown in the neighbourhood until `SAVE.hubSeen` (set on the first Gateway entry, validated in the loader). The arrow points 5 m along the glowing path (or back to it beyond 6 m); the distance is straight to the portal.
  - **Gateway (`buildHub`):** arches at x = ∓9.5, z = 9, 3, −3, −9 (Orbits 1–4 left, 5–8 right, seen walking in toward −z), angled toward the entrance; plates `ORBIT n` (orbit colour) and zone name; floor strips; eggs at (∓5.8, z+2.5); `entries[zone]` at (∓6.8, z). Signposts at (∓3.4, 14.5) and banners above each side. Spawn z 16.5; `W.camPitch=-.3` (high camera only). `HUBNEXT` (★ label, glow, floor ring) is placed by `hubNextRefresh()` inside `zoneRefresh()`; `nextOrbit()` = lowest open orbit whose boss isn't beaten.
  - **Scientist cards:** `legacy.js` lums now carry the original `lumArt` emblem (`svg`, `svgLocked`) and `init`. The world shows `cardsPanel()` (journal tab `cards`, 22 tiles) and `cardView()` (LX view `card`, `LX.card`, `LX.cardNew`). `viewCardBtn(id)` is on the lesson `done` screen and in `bossDonePanel` (`res.lumNew`). `lumHowW` words the unlock hint for the world. The save is unchanged (`lum`).
  - `label()` keeps its text in `userData.text` (tests read the Gateway signs).
  - Test: `tools/test-world-nav.js` (46 checks; desktop + iPhone 13).
  - Locked tiles show where each card is earned (`lumWhere`: "Orbit n lesson" / "Orbit n boss").
  - **Results (Nov 10):** full world regression on c107aae (index `9df7883b…`): bridges `--check` OK, 0 files with the child's name; nav 46/46 · solar-static 9/9 · zones 26/26 · benches 19/19 · missions 29/29 · settings 13/13 · arena 14/14 · outfits 13/13 · pets 16/16 · curriculum 44/44 · iPhone 12/12 · lessons 539/539; bosses 12/14 (its two card checks still expected the old card wording) and proto 129/130 (a fixed 0.4 s pause). After the fixes (index `8d97ed70…`, which adds only the locked-tile hint): bosses 14/14 · nav 46/46 · proto 130/130 (one rerun also caught a Moon crystal read with a fixed pause; that check now waits on the game too). The other 11 suites were not rerun after the tile-hint change.

**Save Code:** base64 JSON of one player's state. It moves a save between devices or hosts (and between Safari and the iOS Home Screen app, which have separate storage). Any save-format change must stay backward compatible: old Save Codes must import cleanly (`decodeSave`, then `save('create')` as a new player).

**Test hook:** add `#sctest` to the URL to expose `window.__sc`. It has S, Q, ALLQ, ALLC, squish, HUMANS, AR, BOSS_CAST, arenaTeardown, arResume, G, and (v6.2) flushSaves, reg, readRec, recList, PID, PAUSED, SAFE, probeMount, probeAdvance and more. Tests that read storage must `await __sc.flushSaves()` first: saves are asynchronous since v6.2.

## Testing

The tests are Playwright scripts. Run them from `tools/`, for example `node test-regression.js`. Each script tries `require('playwright')` first and then the cloud container's `/opt/npm-tools` copy. For WebGL in headless Chromium, launch with `--use-angle=swiftshader --enable-unsafe-swiftshader`, which the arena tests already do.

- **Speed:** headless software WebGL is slow, so the arena tests use event-based waits and small viewports.
- **Last results on `claude/v7.1-on-main` (Nov 5 2026):**
  - Full run (`run-all.sh final`, then GitHub's security suites) on 432c901, game SHA-256 `d42f6a8e…`.
    - 17 of 21 game suites passed: content 13/13 · numerics 70/70 · progress 47/47 · v7 devices 45/45 · probe 20/20 · v6.2 devices 32/32 · v6 lessons 50/50 · v4 quiz 9/9 · regression 0 errors · arena 20/20 · v5 fixes 19/19 · v5 saves 11/11 · touch 3/3 · ghost-tap clean · juice 19/19 · offline 22/22 · first minutes 62/62.
    - Security suites passed: 116 · 131 · 103 · 81 · 21.
    - 4 suites failed:
      - engine 37/38 and lessons 917+6 failed: picture labels with device fonts.
      - v6.2 saves stopped at S5 (test predates #15).
      - v6 evidence stopped once on timing; a rerun on the same file gave 15/15.
  - After 594c7d9 (game `328020ad…`), the failed suites were rerun: engine 38/38 · lessons (ALL=1) 917/917 · v6.2 saves 31/31. The other suites were not rerun after that commit; it changes only picture text inside the SVGs.
  - After f8f25b1 (pinned Next; game `51e66b8e…`, Nov 6): first minutes 65/65 · juice 19/19 · v4 quiz 9/9 · v5 fixes 19/19 · v6 evidence 15/15 · v7 progress 47/47 · regression 0 errors · ghost-tap clean · iPhone SE sweep of all 244 misses: Next never hidden. Other suites not rerun.
- **Earlier results (v7.1 local, Nov 1 2026; game file SHA-256 `f1ee8575fc4e657f0ca4e1f3b68e21628c8f01674b5b2ac70f23ff827057b8e6`):** all 20 suites exit 0, run with `tools/run-all.sh` (the file was unchanged during the run).
  - v7 content 13/13 · engine 38/38 · numerics 70/70 · progress 47/47 · lessons (all 55, ALL=1) 917/917 · devices (6 emulated screens × 55 lessons, keyboard-only) 45/45.
  - v6.2 saves 31/31 · probe 20/20 · devices 32/32 · v6 lessons 50/50 · v6 evidence 15/15 (3 reruns) · v4 quiz 9/9 · regression 0 errors · arena 20/20 · v5 fixes 19/19 · v5 saves 11/11 · touch 3/3 · ghost-tap clean · juice 19/19 · offline 22/22.
  - Page errors: 0.
- **Run them all:** each suite takes 0.5–5 minutes; together about 20 minutes. Run them one at a time (in parallel they slow each other and timing checks can fail).
- **Saves are asynchronous since v6.2:** read storage only after `await __sc.flushSaves()`. Another tab's write can reach this tab's view of storage a moment later, so cross-tab checks poll briefly.
- **Frame pump:** `test-v62-probe.js` replaces `requestAnimationFrame` with a manual clock (`__pump(ms)`) to drive the game at exact frame rates. Leave the galaxy screen first; its animation is heavy on the software renderer.
- **Galaxy orbs:** stardust orbs drift to the player while the world screen shows, so exact-stardust tests must read the balance immediately or switch orbs off (see `test-v6-evidence.js`, B).
- **Background tabs:** Chromium may delay a hidden tab's timers by up to about 1 s. Tests that check a background tab catching up should poll instead of using a fixed short wait.
- **Answer timing:** tests must wait ~420 ms before tapping an answer (the double-tap guard ignores faster taps).
- **Voices:** headless Chromium has no voices, so lesson slides auto-advance fast. Tests that walk through a lesson turn the voice off first.
- **Devices are emulated only** (Chromium with Playwright iPhone/iPad profiles). No WebKit engine is installed here (only Chromium 141; Playwright 1.56.1), so Safari itself is untested. Not yet tested on a real iPhone, iPad or desktop GPU.
- **Sources:** the build container's network policy blocks openstax.org, nasa.gov and similar hosts. In v6 the lesson sources were checked from search listings only.

## Status

**Done:**
- v1: core game.
- v2: learning features.
- v3: arena, chest, pilot lesson and science repairs.
- v4: Q03 answer balance, save protection, chest stray-tap fix, audio, narration and 3D hardening.
- v5: v4 merged with the engagement work (streak meter, egg reveal drama, sound/haptics), offline Home Screen app, and the fixes from a four-area review (saves, quiz/eggs, Galaxy/touch, lessons/music).
- v6 (Completion Pass 1): all six Orbit 4 lessons with labs; visible auto-next; boss access kept for older saves; save-collision and offline-update fixes with evidence tests; address back to squishcosmos.netlify.app.
- v6.1 (final polish): the lab and probe models stay pinned on phones (`.lp-stage.lab/.sim` sticky when the screen is at least 520 px tall), and `labReveal()` scrolls each next step into view; bigger lesson buttons; a passive window pauses its lesson; 20 science-wording fixes; all sources confirmed from search listings.
- v6.2 (settled repairs, `docs/v7-design-packet.md` Part 5): auto-next off unless chosen; locked save transactions in the `sqc2.*` namespace with recovery copies, tombstones, a journal and a safe no-lock mode; probe on elapsed time; bounded Orbit 4 science corrections; 44 px popup buttons. See `docs/v6.2-changes.md` and `docs/v6.2-receipt.md`.

- v7.0 (complete curriculum, `docs/v7-design-packet.md` with Part 13 binding): all 55 lessons (Orbit 1–3 upgrades, Orbit 4 as built, 26 new Orbit 5–8 lessons), scene kit, sort/order/match/keypad labs, formula narration, the 13.3 reward contract, retry and test-out, `S.gate7` boss-access migration, v7 offline cache. See `docs/v7-corrections.md` and the v7.1 notes above.

**Deploy status:** v7.0 was built on Oct 21, 2026 and NOT deployed (the packet forbids deployment in this build). Confirm with Jason which version is live on Netlify.

**Rollback:** `squish-cosmos-v6.2-site.zip` is the first rollback for v7 (same save format; v7-only fields are kept and come back on rolling forward). `squish-cosmos-v6.1-site.zip` stay usable as rollbacks: drag the older `squish-cosmos-site` folder onto Netlify's Deploys page. **Warning:** v6.1 cannot see v6.2's saves (it reads only the old `squishCosmos.*` keys), so after a rollback a player sees their older progress. Nothing is overwritten: going forward to v6.2 again restores the newer progress, and anything played during the rollback is offered as a separate player. Make a Save Code first.

**Decided Dec 11, 2026 (Jason):** the 3D world becomes the main game, with players' progress copied over. The copy-over is built on `claude/squish-cosmos-3d-main` (`prototype/world/from2d.js`, INTEGRATION.md section 6). Making the website's front door open the 3D world waits for the iPhone playtest and Jason's go-ahead to merge.

**Waiting on Jason:**
1. **Boss cast (B04):** who plays which boss. Fill `BOSS_CAST`. The likeness sheet is in `docs/`.
2. **Music (M01):** his own music files and which scene each goes in (arena, menus, lessons).
3. **Playtest:** a short real-phone playtest with Penny (arena controls, frame rate, pilot lesson).

**Next work:** Jason's real-iPhone playtest of v7.1, then GPT's review of the handoff. If the environment's network is opened to the source sites, run `node tools/check-sources.js`. Handoff for the next session: `claude/squish-cosmos-handoff.md`.

**Later (ideas, not started):**
- An equation-symbols track, where creatures carry symbols that build into equations and college-level problems.
- Ideas from earlier: seasonal events and more pets. Trading with friends would need a server.
- Engagement ideas not yet built: progressive hints instead of plain "Not quite", more question formats (drag-to-match, ordering, tap-the-diagram), a Pet-dex silhouette completion grid, a light story arc across the 8 orbits.

## How Jason works (follow these)

- **Pipeline:** Jason's specs often come from ChatGPT, and research from Perplexity. Execute the prompts he sends; don't stop at a plan or an offer to begin.
- **Small fixes:** when you spot a small fix you can verify, make it and deliver the corrected result. Don't hand him a list to check.
- **"Why" questions:** if he asks *why* something was done, answer the question. Don't start building.
- **Credits:** don't spend credits on unrequested extra work or long test re-runs. Ask before a big re-run.
- **Zips:** a zip contains only what's needed, which is just the deploy folder. He shouldn't have to sort files.
- **Sharing:** don't publish to Claude artifact links unless he asks. Netlify is the game's home.
- **Explaining:** keep explanations plain. He isn't a programmer, so give click-by-click steps for anything he has to do himself.

## Current 3D world build: WORLDv12 BEST4 (Nov 15, 2026; BEST3 was Nov 13)

**Where it is.** Branch `claude/world-prototype`, draft PR #17. This is the build line now. GPT's ring main map (draft PR #20, `codex/world-visual-polish`, commits `d103ee1` and `ebe851a`) was fast-forwarded into it, and the three BEST steps are on top (`a23d950`, `7c84d01`, `ea3aa74`, `665470a`, fixes `b06f850`). Do not continue on `codex/world-visual-polish`. Not merged into `main`, not deployed. GPT's private playtest site (https://squish-cosmos-navv2-playtest.leanclover2.chatgpt.site/) still shows GPT's earlier build (its tested HTML was `12ff762f…`, checked with source adapters only); GPT publishes playtests.

**Why.** Jason (Nov 2026): "You build now. GPT is paused. Go to town making this the best game we can make it." GPT's note said Jason had authorised the main-map change.

**The ring map (GPT).** The main map has a 62 m walking radius and eight orbit entrances around a ring promenade (`buildOrbitEntrances`, `ARCH[{o,film,x,z,entry}]`, items `arch-1..8`). The Gateway room (`hub` world) is gone. Eggs stand beside their own entrances (`egg-<key>` in `outdoor`), and each orbit returns beside its entrance. Start-up builds outdoor, nursery, moon and solar; the seven zones and `home` are built on the first visit (`ensureWorld`).

**BEST step 1: smooth and safe, camera, phone bar**
- **Camera:** `MODES` adv (Follow, the player default), close, high. `CAM0` is `'high'` under `#wtest` unless the hash has `adv`, so old tests keep the High view; use `#wtest-adv` / `#wtest-fresh-adv` for the player's camera. `camNext()` (C / 🎥). Save: `cam`, `camV:2`; a save without `camV` keeps `close`, otherwise gets the default.
- **Phone bar:** `#bMenu` (☰) and `#hudMore` (camera, sound, music, settings, help) at 540 px and under; Pet Book and Atlas stay out. Tests on a phone must open ☰ before `#bCam` or `#bSet`.
- **Freeze protection:**
  - `frame()` draws at most every 250 ms while a panel (`LX`) is open, and not at all in the arena or after a lost context.
  - `qualityStep`: 1.5 s windows; over 34 ms → ×0.8, over 80 ms → ×0.6, floor `QMIN` 0.5; up ×1.12 only after 4 good windows. It is off under `#wtest` (tests call it directly).
  - Hearts share `HEART0` and are freed (`heartGone`). `freeObj` frees removed props; `mat()` marks shared materials so they are never disposed.
  - `webglcontextlost` shows `#ctxlost` with a reload button.
- **Device report:** `deviceReport()` (Settings). No name, no answers.
- **Correction:** REVIEWv25 said apples were unlimited. They were already capped at 7 (balls 4) by `trimProps`; the real defect was that removed ones never freed their shapes.

**BEST step 2: guide, ride, squish, Home**
- **Guide:** `guideStep()` (a pinned lesson first → the free egg → for the current orbit, `nextOrbit()`: its boss as soon as `bossOpen`, otherwise its next station → done), `guideWaypoint()` (the way there through exits, rockets, doors and `ARCH` entrances), `gwPtrTick()` (chip `#gwPtr`), `GUIDE_PIN`.
- **Ride:** `rideToggle()` (R, `#bRide`), `RIDE_SPD` 1.75, `RIDE_SCALE` 1.9; `rideOff()` on travel, arena and pet changes. Save: `rideTip`.
- **Squish:** `tapWorld(x,y)` raycasts short taps and clicks onto pets → `squishPet`.
- **Home:** `buildHome()` (world `home`, door item `home-door` at (-6.75,22)), `homeList()` (rarest first, `HOME_MAX` 16), `homeRefresh` rebuilds only when the collection changes.

**BEST step 3: stations, orbit looks, do first, sound**
- **Station card:** `benchCardShow(B)` renders the goal, readout and buttons (`data-bc` = dial index, `test`, `lesson`); `benchNear()` (within 4.6 m of the front) shows it. `BENCH_SCALE` 1.3. The 3D knobs still work with USE.
- **Do first:** the lesson `home` view offers `goexp` (sets `GUIDE_PIN`) until the station is done; then it shows `.found` (the station's `goals[].yes`) and the quick check first. `benchTest(B,true)` opens the lesson 3.4 s after the last goal is first solved by hand. Clearing and rewards are unchanged.
- **Orbit looks:** `skyDome`, `zoneDress(W,name,Z)` (floor tint, accent rings, edge crystals, a far landmark per zone).
- **Sound:** `SFX.step/hop/squish/mount`; `#bMus` one-tap music (`musUI`).
- `sw.js` cache: `sqc-world-v11-1`.

**Tests.** `tools/test-world-best.js [step1|step2|step3]` (89 checks). `test-world-nav.js` was rewritten for the ring map and the guide (42). The other world suites were adapted to the ring map and the ☰ menu. To run suites without touching the working tree, copy the repo to a scratch folder and run them there (screenshots would otherwise change files in the repo). Run one browser suite at a time.

**Results (Nov 13, 2026), full run on the unchanged commit `b06f850`, each suite alone, on a frozen copy:** bridges `--check` OK (curriculum 55/244/165/55, legacy 99 creatures, arena, lessons), 0 files with the child's name. best 93/93 · nav 42/42 · solar-static 9/9 · zones 26/26 · benches 18/18 · bosses 14/14 · missions 29/29 · settings 14/14 · arena 14/14 · outfits 13/13 · pets 16/16 · curriculum 44/44 · iPhone journey 12/12 (start 450 ms) · lessons 539/539 · proto 130/130 = 1,013 checks, 0 failed. index.html sha256 `5e1c1672c249…`, benches.js `93e6d87dc72c…`, arena.js `45e4358ef881…`, lessons.js `d7ea04604231…`. Chromium with software WebGL, desktop window and emulated iPhones; not Safari, not a real phone or graphics chip.

The first full run, on `665470a`, found three things, all fixed in `b06f850`: the iPhone journey stopped because the station card covered the open ☰ menu; one bench check still expected the old card wording; and a read-through found that a `//` comment had switched off the captain's walking feet (now checked by a test and by a static check for comments that hide code).

**After-run fixes in `b06f850` (details):**
- `toastPlace()` puts `#toast` under `#benchCard` when the card is on; `#toast` is centred with `left:0;right:0;margin:auto;width:max-content` (it was limited to half the screen on phones).
- `benchTest` shows no toast when the station card is up; the card shows `B.msg` and `+5 ✦` (`B.plus`).
- `#hudR.open{z-index:8}`; `body.touch #prompt` bottom 178 px.
- `test-world-best.js` begins with `hiddenCode()`: no `//` comment in `index.html` or `benches.js` may be followed by code on the same line. Use `/* */` for a comment inside a line.

**Playtest packages:** `SC WORLDv12 PLAYTEST - 3D World.zip` (Nov 15, 13 files: the nine game files plus the manifest and three icons) replaces `SC WORLDv11 PLAYTEST - 3D World.zip` (folder `squish-cosmos-world`, the nine game files), built from the tested files and given to Jason on Nov 13. It is not in the repository and not published.

**WORLDv12 BEST4 (Nov 15, 2026, commits `3bba612`, `1fbac9a` critters).** Jason: "Chat GPT is down right now. i want to use up the usage before the Sunday 2pm reset. if you can improve this in any way, please do now."
- **Daily Star:** `today()`, `bestEgg()`, `dailyCheck()` (start and on return to the tab; a new player's first day counts the starting egg). Free eggs are now validated 0–99 (was 0–5, which dropped larger counts on reload).
- **Pet chat:** `LEG.chat.open/fact` (original lines, copied by `build-world-legacy.js`). `CHAT`, `chatStart()` (Mochi's opener, then the follower's fact), `chatTap(p)` (from `tapWorld`), `chatStep(dt)` in `frame()`; bubble `#chat` projected over the pet; ends when a panel, the bench card, travel or the arena opens. `SAVE.chatTip` (one-time "tap a pet" hint).
- **Home Screen app:** `manifest.webmanifest`, `icon-180/192/512.png` (copied from the game), apple meta tags; `a2hsTip()` (iPhone Safari, once, `SAVE.a2hsTip`); `isIOS()`, `isStandalone()`; Settings section "Play full screen on iPhone"; `navigator.storage.persist()`.
- **Backups:** `SAVE.bk` (set when the Save Code is copied), `SAVE.bkNag`, `bkNudge()`, `bkAgo()`; Settings shows "Last backup".
- **Vibration:** `buzz(k)` with `LEG.hap` (original patterns; iPhone switch trick), wrapped onto `SFX.crystal/fizzle/hatch/squish/crack/mount` and the first boss win; `SAVE.hapOff`, Settings switch (`data-lx="hap"`).
- **Wild critters:** `CRIT_IDS` (original `CRITTERS` minus `moon`), `critSpawn()` (6 in `outdoor`, `W.crit`), `critStep(dt,t)` (wander with `collide`, bump within 1.35 m → +4 ✦, `SFX.boing`, `critPop` floating label, 8 s `cd`; not drawn beyond 24 m), `critNear(r)`; a near critter opens the chat (`chatStart`) and makes it come sooner; `tapWorld` includes critters.
- **Test mode:** critters (`critSpawn`), Daily Star, backup reminder, iPhone tip and automatic chat (`CHAT.cd=Infinity`) do not run by themselves under `#wtest`; `test-world-best.js step4` (27 checks) and `step5` (17) call them. `test-world-pets.js` D1 now uses 1,000 as the impossible egg count. `BUILD='WORLDv12 BEST4'`; `sw.js` cache `sqc-world-v12-1`.

**Results (Nov 15, 2026), full run on the unchanged commit `1fbac9a`, each suite alone, on a frozen copy:** bridges `--check` OK, 0 files with the child's name. best 134/135 · nav 42/42 · solar-static 9/9 · zones 26/26 · benches 18/18 · bosses 14/14 · missions 29/29 · settings 14/14 · arena 14/14 · outfits 13/13 · pets 16/16 · curriculum 44/44 · iPhone journey 12/12 · lessons 539/539 · proto 130/130 = 1,054 of 1,055. The one failure was a test reading the squish timer late (the pet did squish and speak); the check now reads the cheer timer, and `step4` then gave 27/27. Game files unchanged since that run (index.html sha256 `4161cf403fb0…`). The earlier run on `3bba612` (BEST4 without critters) passed every suite except one old pets check that used 99 as an impossible egg count. Chromium emulation only; not Safari or a real phone.

**Moving to a local computer (Nov 16, 2026).** Jason is moving this work from the cloud to a Claude Code chat on his Windows computer. Start there with `HANDOFF.md` (repo root, `SQUISH-COSMOS HANDOFFv30`): what is built, where, setup on Windows, rules and next steps. Run the world tests with `npm install`, `npx playwright install chromium`, then `npm run test:world` (`tools/run-world-tests.js`: the four bridge `--check`s, then each suite one at a time with a summary; or name suites, e.g. `node tools/run-world-tests.js best nav`). The cloud scratch runner (`snaprun.sh`) no longer exists.

**Holds (unchanged).** No merge into `main`, no deploy, no migration of real saves, `BOSS_CAST` empty, no family likeness or child's name in `prototype/world/`. Multiplayer and Roblox are discussion and planning only.

**Next.** Jason's real-iPhone playtest of this build (GPT publishes the playtest when Jason says so). Then: his choice on the boss cast and his music; whether the 3D world becomes the game (needs a save plan). Ideas not built: splitting the large single file; the guide does not point to Daily Star eggs (on purpose: learning stays the main path).

**Dec 6, 2026 repairs (branch `claude/squish-cosmos-dec6`, cloud session; not merged).** The five review repairs and two 2D key fixes; plain-language list in `GPT-CLAUDE-LOG.md`.
- **World:** `freshSave()` and `cleanSave(r)` (the load rules as a function; sets `cleanErr` instead of throwing) are used for both the stored save and Save Codes; `readSaveCode` returns `{o,clean,left,sum}` and restore writes `clean`. Loading: an unreadable save goes to `SKEY+'.damaged'` (`loadNote`), blocked storage sets `saveOff`; `persist()` returns false and counts `saveFailN`, `saveWarn()` toasts once. `typingIn(t)` at the top of the world `keydown`; `examBusy()`/`examBlock()` guard `lxOpen` and the need chip, and `lxOpen` calls `lxClose()` first. `__w` adds `cleanSave`, `examBusy`, `saveState`, `mission`.
- **2D:** `typingKey(e)` guards the quiz keys; the world walking keys skip modifiers; the overlay Escape blurs a focused text box first. Generated world files rebuilt (SHA line only).
- **Tests:** `tools/test-world-repairs.js` (Chromium, or `--jsdom`), `tools/test-quiz-keys.js` (jsdom). `tools/world-jsdom-page.js` + `tools/fixtures/three-stub.js` run world pages without a browser (keys, panels, saves only). The Chromium suites still need a run on a computer with Playwright.
