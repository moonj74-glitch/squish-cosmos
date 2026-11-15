# Squish Cosmos 3D world — WORLDv12 BEST4

Branch `claude/world-prototype` (draft PR #17). It includes GPT's ring main map (its commits `d103ee1` and `ebe851a`, from draft PR #20) and, on top of it, the WORLDv11 BEST steps and the WORLDv12 BEST4 additions (Nov 2026). This folder is a separate prototype. It is not the deployed game (`squish-cosmos-site/`), it saves only under `sqcw1.proto` (plus `sqcw1.proto.bak` after a Save Code restore), and it never reads or writes the game's `sqc2.*` saves. "Original" means copied from or following the rules of `squish-cosmos-site/play/index.html`.

## Places

| Place | What is there |
|---|---|
| Neighbourhood | Circular main map with a 62 m walking radius, ring promenade, eight separate numbered orbit entrances and their eggs around the perimeter, Home, Star Nursery, Moon rocket and Boutique. Orbits 1–4 are on the left and 5–8 on the right from the starting view. The ★ NEXT marker stands on the next orbit's entrance. |
| Home | Walk in through the Home door beside the start. Up to 16 of your hatched pets (rarest first) live there and wander; tap or click one to squish it. The Pet Book stands inside. Built on the first visit. |
| Star Nursery | Gas taps, Gravity lever, Star Forge (gas mass decides the star: brown dwarf to blue giant), Star Log, the Starling egg |
| Moon Base | Moon gravity (1/6 of home), Lunar Drop Tower, Gravity Playground (Moon / Earth / 3× Earth dial, scale, stairs, Squeeze Press, apples and balls), rock samples (3 kinds × 3) and the Sample Lab, Apollo Evidence Trail, crystals, rocket home |
| Orbit 1: Solar Walk | Six Solar Walk models and stations (GPT's PR #19), boss pod, Mission Control |
| Orbits 2–8 zones | Stellar Garden, Light Observatory, Orbital Lab, Galaxy Hub, Cosmic Horizon, Math and Engineering Lab, Research Station. Each: experiment stations, 📘 posts, boss pod, Mission Control. Orbit 2 also has the Fusion Core and the Nova Lab. Built on the first visit (WORLDv9 E4). Each zone has its own sky colours, floor tint, edge crystals and a far-off landmark (star cluster, rainbow and prism, ringed planet, spiral galaxy, first-light band, floating solids, telescope dish). |

## Learning

| Feature | Status |
|---|---|
| 55 lessons, 244 mission questions, 165 transfer checks | All, copied unchanged (`curriculum.js`, checked against the fixture and question ids) |
| 55 physical stations | All (9 outside the zones, 46 experiment benches inside them) |
| 46 experiment stations | Larger models (1.3×) with a raised readout board. Walk up and a card on screen shows the goal, the readout and big buttons for every dial, TEST and the lesson, so nothing needs a small 3D knob (USE on the knobs still works). Goals with hints, +5 ✦ per new goal |
| Do first, then recap, then questions | A lesson opened before its station is done offers "🧪 Do the experiment" first (the guide then points to the station). When the station is finished by hand, the lesson opens with "What you found" (the station's own results) and the quick check first. Reading, clearing and rewards are unchanged |
| Learning Atlas reader | All 55 lessons: slides, refresher, quick check (2 of 3), test-out, results, limits, sources |
| Original slide pictures and diagrams | All slides (WORLDv9 E5), the same SVG the game draws; "Chart data" text under charts |
| Original 2D labs | All 54 labs, every task kind (predict, choose, build, sort, match, order, keypad), Try-it sliders, the probe launch simulator (O4-L3) |
| Read aloud | Original `speakClean` + `speakChunks`: formulas, units and symbols read as words |
| Rewards | Original 13.3 rules (+60 / +40 / +10 / 0 / 0), each attempt paid once |
| Scientist cards | 22 original cards, unlocked by lesson clears and boss wins. A 🃏 Scientist Cards tab in the journal; collectible card view with the original emblem art; VIEW YOUR NEW CARD on reward screens |
| Missions and spaced repetition | Mission Control in every orbit, original boxes 0–5 and weights, streak tiers, Hydrogen |

## Collecting and pets

| Feature | Status |
|---|---|
| Eggs and Egg Exam | 8 original eggs, odds by exam score, shiny odds, refund if an exam is left part-way |
| Egg reveal | Original three phases (glow, charge, reveal; flash for big pulls) |
| Creatures | 99 original creatures with original art (the 4 family crew entries are left out for privacy); Pet Book with silhouettes |
| Pet follower | The active pet follows in 3D, dressed in its outfits |
| Ride your pet | 🐾 Ride button or R: the active pet grows and carries the captain, 1.75× walking speed, and it can jump. You hop off for place changes and the arena |
| Squish your pet | Tap or click any pet: it squashes, bounces back and gives a heart, with a sound, and says a space fact |
| Pet chat (BEST4) | The original game's chat lines: now and then Moon Mochi says hi and your pet answers with a real space fact in a bubble |
| Wild critters (BEST4) | Six of the original galaxy's critters wander the main map. Bump one: "Boing!", it hops away and you get +4 ✦ (original), then 8 s before it pays again. A near critter starts a chat with your pet; tap one to squish it and hear a fact. Far ones (over 24 m) are not drawn |
| Daily Star (BEST4) | Original rule: once a day, a free egg of the newest orbit you have opened (a new player's first day counts the starting Solar Egg) |
| Pet needs and ages | Original 8 needs, met at places in the world; 6 ages |
| Outfits | 12 originals at the Boutique, worn in 3D |
| Fusion Core | 8 elements, 7 recipes (original), Hydrogen from missions and bosses |
| Nova Lab | Combine 4 Full Grown pets of a kind (original rules) |

## Bosses and progression

| Feature | Status |
|---|---|
| Bosses | 8 original villains. The original first-person 3D arena (WORLDv8) or the Classic question battle |
| Progression | Orbit n opens when the Orbit n−1 boss is beaten; a boss opens at 60% of its orbit's lessons done |
| First-win rewards | +300 ✦, the next orbit's egg, a scientist card (Orbits 4–8); Orbit 8: 2 PhD Eggs and the Cuddle Fox; rematch +150 |
| Graduation | All 8 bosses: diploma (no player name) |

## Finding your way and feel (WORLDv11 BEST)

| Feature | Status |
|---|---|
| One next step, always on screen | A chip under the place name names the next thing to do, with an arrow and the distance: hatch the free egg → the next station of the current orbit → its boss when open → the next orbit. It leads through doors, rockets and return pads when the target is in another place, and says "✓ Step done!" when a step is finished |
| Camera | Three views on 🎥 / C: **Follow** (new default: behind the captain, shows the horizon), **Close** and **High** (the old view from above). The choice is saved; an older save that never chose keeps Close if it had it, otherwise gets Follow |
| Phone screen | Pet Book, Atlas and ☰ stay on screen; camera, sound, music, settings and help are in the ☰ menu on narrow screens |
| Sound | Footsteps, hops, squish and mount sounds; a one-tap 🎵 music button |
| Smooth and safe | The picture is drawn at most 4 times a second while a panel covers it; resolution drops quickly on slow frames and recovers slowly (never under half); hearts share one texture and are freed; removed apples and balls free their shapes; a lost graphics context shows a reload card instead of a frozen screen |
| Device report | Settings → "📋 Make a device report": device, screen, graphics chip, frame rate, scene size, progress counts and recent errors, to copy and send. No name and no answers |

## Settings and safety

- Music: the 4 original public-domain tracks, off unless chosen (🎵 button, or Settings for the track).
- Save Code (`SQW1:`), restore with Undo, all save fields validated on load; old prototype saves load.
- Backups (BEST4, original rule): Settings shows when the Save Code was last copied; with 3+ pets or a boss beaten and no backup in 14 days, a reminder at most every 5 days.
- Home Screen app (BEST4): manifest, icons and iPhone tags; Settings explains full-screen play and that the Home Screen app keeps its own progress; a one-time tip on iPhone Safari.
- Vibration (BEST4): the original patterns (goal solved, miss, hatch, squish, ride, boss win), with a Settings switch. iPhone gives one light tap on iOS 18 or newer.
- Offline: service worker, network first; includes the lesson pictures; current cache `sqc-world-v12-1` (also caches the manifest and icons).
- Privacy: no child or family names anywhere in the prototype; `BOSS_CAST` stays empty (the build scripts fail otherwise).

## Not in the 3D world yet (from the original game)

- The family boss cast (`BOSS_CAST`): waiting on Jason's choice; the arena uses the original villain models.
- Crew recruitment (Dad, Mom, Bro): left out for privacy.
- Player profiles, PIN and the game's locked multi-tab save system (`sqc2.*`); the prototype has one save per browser.
- Station modules and galaxy places (`MODS`, `LOCS`), constellations, comets and critters of the 2D galaxy.
- A tested migration between `sqcw1.proto` and the game's `sqc2.*` saves (needs Jason's approval; not started).

## Known limits

- Tested in Chromium only (desktop and emulated iPhone SE / 13 / iPad); not in Safari or on a real phone or GPU.
- The first trip into each orbit zone builds it behind the fade (about 0.1–0.3 s here); later trips are instant.
- `lessons.js` is 1.1 MB and loads the first time a lesson is read.
- SVG lesson animations run as in the original game, also with reduced motion (CSS animations inside lessons are turned off).

## Main map and tests

The eight orbit zones open directly from the main map (GPT's ring map; the separate Gateway room is gone). Each return pad leads back beside its own entrance. The seven later zones and Home build only on first entry.

GPT checked the ring map with source adapters in Node (no browser). Since then it has been run in a real browser engine here: the world suites below drive the actual page in Chromium (software WebGL), on a desktop-size window and emulated iPhones. That is still not Safari, a real phone or a real graphics chip.

**Results (Nov 13, 2026), full run on the unchanged commit `b06f850`, each suite alone, on a frozen copy:** bridges `--check` OK (curriculum 55/244/165/55, legacy 99 creatures, arena, lessons), 0 files with the child's name. best 93/93 · nav 42/42 · solar-static 9/9 · zones 26/26 · benches 18/18 · bosses 14/14 · missions 29/29 · settings 14/14 · arena 14/14 · outfits 13/13 · pets 16/16 · curriculum 44/44 · iPhone journey 12/12 (start 450 ms) · lessons 539/539 · proto 130/130 = 1,013 checks, 0 failed. index.html sha256 `5e1c1672c249…`, benches.js `93e6d87dc72c…`, arena.js `45e4358ef881…`, lessons.js `d7ea04604231…`. Chromium with software WebGL, desktop window and emulated iPhones; not Safari, not a real phone or graphics chip.

The first full run, on `665470a`, found three things, all fixed in `b06f850`: the iPhone journey stopped because the station card covered the open ☰ menu; one bench check still expected the old card wording; and a read-through found that a `//` comment had switched off the captain's walking feet (now checked by a test and by a static check for comments that hide code).

Playtest package: the nine game files of this folder (`index.html`, `three.min.js`, `curriculum.js`, `legacy.js`, `benches.js`, `arena.js`, `lessons.js`, `speech.js`, `sw.js`), built from the tested files. A fresh unzip opened straight from disk starts, shows the next-step chip, loads lesson pictures and saves only under `sqcw1.proto`.

Multiplayer and Roblox are discussion and planning topics only. Not merged into `main`, not deployed. GPT's playtest site (https://squish-cosmos-navv2-playtest.leanclover2.chatgpt.site/) still shows GPT's earlier build, not WORLDv11 BEST3.
