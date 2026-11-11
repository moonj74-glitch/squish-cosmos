# Squish Cosmos 3D world — main-map candidate

Candidate branch `codex/world-visual-polish` (draft PR #20), based on `claude/world-prototype` (draft PR #17). This folder is a separate prototype. It is not the deployed game (`squish-cosmos-site/`), it saves only under `sqcw1.proto` (plus `sqcw1.proto.bak` after a Save Code restore), and it never reads or writes the game's `sqc2.*` saves. "Original" means copied from or following the rules of `squish-cosmos-site/play/index.html`.

## Places

| Place | What is there |
|---|---|
| Neighbourhood | Circular main map with a 62 m walking radius, ring promenade, eight separate numbered orbit entrances and their eggs around the perimeter, Home, Star Nursery, Moon rocket and Boutique. Orbits 1–4 are on the left and 5–8 on the right from the starting view. The pointer and NEXT marker identify the next orbit. |
| Star Nursery | Gas taps, Gravity lever, Star Forge (gas mass decides the star: brown dwarf to blue giant), Star Log, the Starling egg |
| Moon Base | Moon gravity (1/6 of home), Lunar Drop Tower, Gravity Playground (Moon / Earth / 3× Earth dial, scale, stairs, Squeeze Press, apples and balls), rock samples (3 kinds × 3) and the Sample Lab, Apollo Evidence Trail, crystals, rocket home |
| Orbit 1: Solar Walk | Six Solar Walk models and stations (GPT's PR #19), boss pod, Mission Control |
| Orbits 2–8 zones | Stellar Garden, Light Observatory, Orbital Lab, Galaxy Hub, Cosmic Horizon, Math and Engineering Lab, Research Station. Each: experiment benches, 📘 posts, boss pod, Mission Control. Orbit 2 also has the Fusion Core and the Nova Lab. Built on the first visit (WORLDv9 E4). |

## Learning

| Feature | Status |
|---|---|
| 55 lessons, 244 mission questions, 165 transfer checks | All, copied unchanged (`curriculum.js`, checked against the fixture and question ids) |
| 55 physical stations | All (9 outside the zones, 46 experiment benches inside them) |
| 46 experiment benches | Dials, goals with hints, +5 ✦ per new goal, readout mirrored as page text |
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

## Settings and safety

- Music: the 4 original public-domain tracks, off unless chosen.
- Save Code (`SQW1:`), restore with Undo, all save fields validated on load; old prototype saves load.
- Offline: service worker (`sqc-world-v9-1`), network first; includes the lesson pictures; current cache `sqc-world-main-map-1`.
- Privacy: no child or family names anywhere in the prototype; `BOSS_CAST` stays empty (the build scripts fail otherwise).

## Not in the 3D world yet (from the original game)

- The family boss cast (`BOSS_CAST`): waiting on Jason's choice; the arena uses the original villain models.
- Crew recruitment (Dad, Mom, Bro): left out for privacy.
- Player profiles, PIN and the game's locked multi-tab save system (`sqc2.*`); the prototype has one save per browser.
- Station modules and galaxy places (`MODS`, `LOCS`), constellations, comets and critters of the 2D galaxy.
- Creature chat (teen-slang chat).
- Daily Star, backup reminder, Add to Home Screen tip, Home Screen manifest and icons.
- Haptics (deferred).
- A tested migration between `sqcw1.proto` and the game's `sqc2.*` saves (needs Jason's approval; not started).

## Known limits

- Tested in Chromium only (desktop and emulated iPhone SE / 13 / iPad); not in Safari or on a real phone or GPU.
- The first trip into each orbit zone builds it behind the fade (about 0.1–0.3 s here); later trips are instant.
- `lessons.js` is 1.1 MB and loads the first time a lesson is read.
- SVG lesson animations run as in the original game, also with reduced motion (CSS animations inside lessons are turned off).

## Main-map navigation check

The eight orbit zones now open directly from the main map. Each return pad leads back beside its own main-map entrance. The separate Gateway room has been removed from this candidate. The seven later zones still build only on first entry. Floor stars, drifting lights and occasional shooting stars remain.

Source-adapter checks passed in Node using the real Three.js geometry and game functions with renderer/DOM adapters. They exercised walking, USE and return for all eight orbits, collider samples around the full ring and all eight approaches, Moon rocket round trips, Nursery entry/exit, phone configuration, the Solar Egg handler, lazy loading, pre-change save loading, Save Code export and fresh-profile restoration, invalid-code preservation, and exact curriculum equality. These checks do not establish WebGL appearance, touch-hardware behavior or physical Safari performance. Historical Gateway navigation browser checks belong to the earlier layout.

Multiplayer and Roblox are discussion and planning topics only. Jason's next playtest is the larger main map at https://squish-cosmos-navv2-playtest.leanclover2.chatgpt.site/ .
