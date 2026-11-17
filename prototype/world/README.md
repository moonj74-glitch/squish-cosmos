# Squish Cosmos world prototype (WORLDv1 to WORLDv12 BEST4)

This file is a history: the newest build is described in the last section, and `FEATURES.md` lists everything in it.

A separate, playable test of a 3D Squish Cosmos world, with an explore → experiment → reward loop. It is **not** part of the game:

- It lives outside the deploy folder (`squish-cosmos-site/`), so dragging that folder to Netlify does not include it.
- It shares no code with `play/index.html`. Its only shared file is a copy of the same three.js r158 build.
- It saves only under its own key, `sqcw1.proto`. It never reads or writes the game's `sqc2.*` or `squishCosmos.*` saves.

The game's 55 lessons, 244 questions, 165 transfer checks, creatures, saves, rewards, Egg Exams, bosses and offline support are untouched.

## What you can do

1. **Start at home.** You start beside your home pod and the launch pad, with Moon Mochi hopping after you.
2. **Walk to the Star Nursery.**
   - Follow the lamp-lit path north and collect ✦ sparkles on the way.
   - Trees, lamps, rocks and buildings block you.
   - You can jump up the rock steps to the east; a sparkle waits at the top.
3. **Walk through the Nursery's glowing doorway** and you are inside. Walk out the same door to leave.
4. **Use the Star Forge.**
   - Three gas taps feed a gas cloud in a glass chamber: Puff +0.05, Stream +0.5 and Flood +5 Sun-masses. You watch the gas flow in and the cloud grow.
   - Pull the **Gravity lever**. The cloud collapses and visibly spins faster as it shrinks, then becomes whatever its mass makes:

| Cloud | Result | What you see |
|---|---|---|
| under 0.08 | **Brown dwarf** (failed star) | dim red ember; the card says fusion needs about 0.08 and suggests more gas |
| 0.08–0.6 | **Red dwarf** (under 0.45), **orange dwarf** (0.45–0.6) | red or orange-red star, the room glows red-orange (one Star Log entry: Red/orange dwarf) |
| 0.6–1.6 | **Sun-like star** | yellow-white star |
| 1.6–8 | **Bright white star** | white star, bright room |
| 8–60 | **Blue giant** | big blue star, very bright blue room; it will explode as a supernova |

   - A short card gives the temperature, brightness and lifetime. **Why does that happen?** opens the deeper explanation and the **Model vs real sky** note.
   - **Clear** empties the chamber.
5. **Rewards.**
   - Your first real star warms the cold egg on the pad. It hatches a **Starling**, a glowing pet in that star's colour, which then follows you everywhere.
   - Each new star type goes into the **Star Log** shelf and the gauge's colour bar, and pays ✦.
   - Making all five types earns "Star Forger" and +100 ✦.
   - Press Use next to your pets to pet them.
6. **Fly to the Moon Base (WORLDv2).** Use the rocket on the neighbourhood launch pad. It lifts off with you and your pets aboard and lands on the Moon. The Moon rocket flies everyone home.
   - **Feel the gravity.** The Moon pulls exactly 1/6 as hard as the neighbourhood, with the same jump button. A full jump goes about 6 times higher (about 9 m instead of 1.5 m) and you float down slowly. Back home, the original physics return exactly.
   - **Three Moon crystals**, each with a light beam, and each needs a different way to use the low gravity:
     - one on top of a 5 m mesa;
     - one at the top of a path of rock pillars (2, 3.5, 5 and 6.5 m);
     - one floating high above the big crater's central peak, which only a full jump from the peak can reach.
     There's no order and no tutorial. A missed jump just lands you safely on the ground, and nothing is lost. All three earn "Moon Hopper" (+10 each, +30 bonus).
   - **Lunar Drop Tower.** Press Use at the console to release a hammer (1.32 kg) and a feather (0.03 kg) together from 6 m.
     - They fall side by side and land with one thunk at the same moment, after 1.7 s.
     - Press Use again to lift them back up, then drop them again as often as you like, for free.
     - A short line under the top bar says what happened. There's no card, question or required reading.
     - The **Why? (optional)** sign explains it, with a "Model vs reality" note.
   - The location label under the top bar always reads where you are: Neighbourhood, Star Nursery, or "Moon Base · gravity ⅙ · ◆ n/3".
7. **More to do on the Moon (WORLDv3, after the first playtest).**
   - **Using things is easy now.**
     - Every usable object can be used from anywhere around its edge, not from one exact spot. When several are near, the one you face wins.
     - Usable objects have a faint ring on the ground. The one in focus gets a bright ring and a ▼ marker.
     - Pets never take the prompt away from a machine.
   - **Carrying.** Use picks up apples, rubber balls and rock samples. Use again puts them down. Doors and rockets drop what you carry first.
   - **Gravity Playground**, inside a glowing field:
     - **Gravity dial:** Moon, then Earth, then 3× Earth (marked "game only"). It changes gravity inside the field only, for falling objects and for your own jumps. Step out and it's Moon gravity again.
     - **Apples and balls:** an apple crate and a ball bin, both free and unlimited.
     - **Drop platform:** walkable 0.35 m stairs (they work in any gravity) lead up to a 3.5 m drop platform.
     - **What happens to a dropped apple** depends on how fast it hits, which depends on the height and the gravity:
       - fine: under 2.5 m/s;
       - bruised: 2.5–6 m/s;
       - split: 6–10 m/s;
       - splat: over 10 m/s.
       From your hands, an apple is fine on the Moon and bruised on Earth. From the platform it splits on Earth and splats at 3× Earth. Rubber balls bounce.
     - **Scale:** shows an apple's weight in newtons for the current setting: 0.32 N on the Moon, 1.96 N on Earth, 5.89 N at 3× Earth. The apple is never crushed by its own weight.
     - **Squeeze Press:** set Gentle, Firm or Crushing. A gentle squeeze springs back, a firm one bruises, a crushing one flattens. Then load a fresh apple.
     - An optional **Why?** sign explains weight and crushing, and which settings are real and which are game-only.
   - **Moon rock expedition.** Three real kinds of lunar rock lie on matching ground, three samples each:
     - **mare basalt** on a dark lava plain;
     - **anorthosite** in the bright highlands;
     - **impact breccia** around the big crater.
     Rocks look like rocks, not crystals. Pick one up (its kind isn't given away) and carry it to the **Sample Lab** bench: it is magnified, turns slowly, and joins the rack. A short card says what you can see and where it came from, and points to the kinds you haven't found yet. There's no quiz.
   - **Apollo Evidence Trail.** A recreation built from evidence across several Apollo missions, not an exact copy of one landing site:
     - a recreated astronaut bootprint trail, with your own prints staying behind you;
     - an Apollo 11 landing area with the lander's descent stage, a plaque replica, a laser reflector and a seismometer;
     - a flag to twist, with a top rod you can pull in;
     - a camera that takes short- and long-exposure photos;
     - a "view from orbit" diagram based on NASA's LRO images, labelled as a diagram and not a photograph.
     Each clue is found by doing something first. The **Evidence board** at the entrance then explains only the clues you've found, each common doubt answered with what you saw and why, plus true history. Apollo 15's hammer-and-feather drop was from about 1.6 m; this base's tower is 6 m so it's easier to watch.

## Controls

| | iPhone / iPad | Keyboard and mouse |
|---|---|---|
| Walk | drag anywhere on the left 45% of the screen (a joystick appears under your thumb) | W A S D or arrow keys |
| Jump | **JUMP** (hold for a higher jump) | Space (hold for higher) |
| Use (taps, lever, Clear, Star Log, pets, rockets, drop tower, dial, press, crates; pick up / put down) | **USE** (lights up green when something is in reach) | E or Enter |
| Turn the camera | drag on the right side (works while the left thumb walks) | drag with the mouse, or the , and . keys |
| Zoom | pinch with two fingers on the right side | mouse wheel, or - and = |
| Camera view | 🎥 button (in the ☰ menu on a phone): **Follow** (behind you, shows the horizon; the default since WORLDv11) → **Close** (5 m) → **High** (13 m, from above) | C |
| Ride your pet | **🐾 Ride** / **Hop off** | R |
| Squish a pet | tap it | click it |
| Work a station | the card that appears when you walk up to it: a button for each dial, TEST and the lesson | the same card, or E on the 3D knobs |
| Pet Book, Learning Atlas | 🐾, 📘 | B, L |
| Music | 🎵 (in the ☰ menu on a phone) | 🎵 |
| Help | ? (in the ☰ menu on a phone) | H |

Walls, roofs and tree tops between the camera and the captain fade out, so you can see inside the Nursery from any angle.

## Science model (simplified, and labelled as simplified in the game)

- **Star types and colours.** The mass ranges, temperatures, brightness and lifetimes are rounded textbook main-sequence values, interpolated in a small table (`TEMP`, `LUM`, `LIFE` in `index.html`). Colour comes from the surface temperature.
- **Cut-offs.**
  - Fusion begins at about 0.08 Sun-masses, about 80 Jupiters.
  - Supernova progenitors start at about 8 Sun-masses.
- **Lifetime examples:**
  - 0.5 Sun-masses: about 80 billion years.
  - 1 Sun-mass: about 10 billion years.
  - 10 Sun-masses: about 25 million years.
- **Simplifications.** The card's "Model vs real sky" note says what the model leaves out:
  - Real stars form inside clouds thousands of times bigger, which fragment into clusters, mostly small red dwarfs.
  - Collapse takes hundreds of thousands of years, not 3 seconds.
  - One clump makes one star here.
- **Brown dwarfs:** the explanation also notes that heavier ones briefly fuse a little deuterium.
- **Moon gravity.** The game's gravity is tuned for fun: the neighbourhood uses 24 m/s², stronger than Earth's real 9.81, so jumps feel snappy. The Moon Base uses exactly 1/6 of that (`GRAV_MOON = GRAV_HOME / 6`), the same ratio as the real Moon (1.62 vs 9.81 m/s²).
  - With the same jump speed, jumps go 6 times higher.
  - The captain falls a little faster than he rises in both places (a game-feel tweak), so the 1/6 ratio holds for both.
- **Drop tower.**
  - Each object's acceleration is computed as its weight divided by its mass, so 1.32 kg and 0.03 kg get the identical value and land together. There's no air on this Moon.
  - The optional card gives the times: 1.7 s here, 0.7 s with neighbourhood gravity, about 2.7 s on the real Moon.
  - It mentions the Apollo 15 hammer-and-feather demonstration (1971).

## Files

- `index.html`: the whole prototype (HTML, CSS and JS in one file).
- `three.min.js`: a copy of `squish-cosmos-site/play/three.min.js` (three.js r158), so this folder runs on its own.
- `screenshots/`: produced by the test.
- The test is `tools/test-world-proto.js`.
- Generated from the original game (never edit; rebuild): `curriculum.js`, `legacy.js`, `arena.js`, `lessons.js` and `speech.js` (`tools/build-world-*.js`). `benches.js` is hand-written. `sw.js` is the offline cache.

## Running it

- **On a computer:** open `index.html` in Chrome or Edge (double-click works). Add `#perf` to the address to see frame rate, draw calls and triangles.
- **On an iPhone:** it needs to be on the web. See "iPhone playtest" below.

## Tested (automated, actually run)

`node tools/test-world-proto.js` (130 checks; see the WORLDv6 results below) drives the real page in headless Chromium 141 with software WebGL (SwiftShader). It counts:
- the original 46;
- 37 for the Moon Base;
- 3 for doorways added after Vibe's review;
- 38 for WORLDv3;
- 6 for WORLDv6:
  - carry hint;
  - Sample Lab compare (2 checks);
  - camera view kept across a reload;
  - an older save starts in High;
  - walking up to a resting pet.

**WORLDv6 results:**
- The 5 checks that relied on fixed waits now wait on the game's own state.
- Final code (game file SHA-256 `f6cb48a6…`, test `7f39f426…`), two full runs in a row on Nov 9, 2026: **130 passed, 0 failed** both times, 0 page errors, 0 retries.

The test serves the prototype from a local web server (http://127.0.0.1), as a real site would be. It waits for the game to really update after each move or Use press, because this software renderer runs at only about 8 frames per second.

- **Desktop, 960×600:**
  - Walking, jumping, and collisions (a tree blocks you; you can stand on and jump up rock steps).
  - The camera: turning with keys and mouse, wheel zoom, and both modes, with real camera distance and height measured (High about 13 m, Close about 5 m).
  - The Close camera swings behind the captain as he turns.
  - The doorway in and out, with the pets following.
  - Every Star Forge outcome, with its card text and room light colour.
  - The 60 Sun-mass limit, the egg hatching the Starling, the Star Log 5/5 and the Star Forger bonus.
  - Petting, wall fading, retro pixels, and that only the `sqcw1.proto` key is written.
  - No page errors.
- **Moon Base (desktop):**
  - The rocket boards, lifts off with the captain and pets hidden aboard, and lands. Both pets arrive exactly once each, visible and nearby, and the camera mode is kept.
  - Moon gravity is exactly 1/6 of home. The same jump measured 9.2 m on the Moon against 1.5 m at home, and stays in the air more than twice as long.
  - The Close camera works on the Moon too.
  - A real running moon-jump lands on the 5 m mesa and walking over collects crystal 1. Crystal 2 is collected on the top pillar.
  - Walking off the 6.5 m pillar, or a short hop at the mesa wall, lands safely with no loss and no failure screen.
  - The high crystal can't be reached from the ground but can from the crater's peak; all three pay exactly 60 ✦.
  - Drop tower:
    - The hammer and feather are at the same height at every sample and land at the same moment, after 1.73 s, which is √(2h/g).
    - There's a short reaction and no card.
    - Lifting them back is free, and three drops cost nothing.
    - The Why? sign opens only when asked.
  - The pets can be petted on the Moon.
  - The rocket home lands everyone at the neighbourhood pad. Gravity is back to 24 m/s², with the same jump height as before.
  - A second round trip works, with no pet duplicated or left behind.
- **WORLDv3 Moon Base gameplay (fresh player):**
  - **Reaching machines:** walking up to each of the 16 Moon machines brings up its prompt. Standing beside the rocket pad or the drop console, even facing away, works too, and a pet at the console doesn't take the prompt. The focus ring and marker show.
  - **Gravity dial:** it cycles Moon, Earth and 3× Earth in the field only, and the label says so. Measured jumps: Earth ≈1.5 m and 3× Earth ≈0.5 m inside the field, Moon ≈9 m outside.
  - **Apples:** taken from the crate and put down.
    - From your hands: fine on the Moon, bruised on Earth.
    - Carried up the stairs and dropped off the 3.5 m platform: split on Earth, splat at 3× Earth, bruised on the Moon.
    - Unlimited, with at most 8 lying around.
  - **Scale:** 0.32, 1.96 and 5.89 N, and the resting apple is never crushed.
  - **Ball:** bounces several times, then rests.
  - **Press:** gentle springs back, firm bruises, crushing flattens, and reloading is free.
  - **Rocks:** found on the dark plain by walking, the kind not given away, carried to the Sample Lab and magnified. All three kinds earn Rock Hound.
  - **Apollo trail:**
    - Your own bootprints stay.
    - The flag still swings 3 s after a twist, and the top rod makes it droop.
    - Short and long exposure photos behave as expected.
    - The LRO view is labelled a diagram, with NASA/GSFC/ASU credit.
    - The plaque replica and Apollo 11 history check out.
    - The Evidence board shows 4/4 clues, each with "what you saw".
    - The hammer-feather history says 1.6 m.
  - **Save:** rocks, clues and Moon progress survive a real reopen of the page, and collected rocks don't come back. Only `sqcw1.proto` is used.
- **Old save and game-save isolation:**
  - A prototype save from before the Moon Base loads (stardust, Star Log, Starling).
  - Moon progress is added to the same key, keeping the old fields, and survives a reload.
  - Planted game keys (`sqc2.reg`, `squishCosmos.players`) are left exactly as they were.
- **Emulated iPhone 13 (Playwright profile, real multi-touch events through CDP):**
  - The touch controls show, at 44 px or more.
  - The joystick walks, and a second finger turns the camera at the same time.
  - Letting go stops the captain, and pinch zooms.
  - JUMP jumps and 🎥 switches camera mode.
  - Walking in with the joystick enters the Nursery, and USE at a tap feeds the cloud.
  - On the Moon: USE at the rocket flies there, a held JUMP goes over 6 m, the joystick walks, and USE at the drop tower drops both objects, which land together.
  - WORLDv3: the joystick walks to the gravity dial and USE turns it; USE takes an apple from the crate and puts it down again.
  - No page errors.

**Performance seen here** (software rendering on the CPU, so far slower than any phone GPU; useful only for comparing scenes):
- **Frame rate:** 8–18 fps.
- **Draw calls and triangles:** 63–156 draw calls and 11–19 thousand triangles.
- **The Moon Base** is the lightest outdoor scene: 76 draw calls on the phone, about 92–98 on desktop, and 11.7–14.7 thousand triangles. Its boulders are drawn as two instanced meshes.

The prototype lowers its render size by itself if frames average over 34 ms.

## Not tested yet

- The NASA pages listed in the WORLDv3 brief could not be opened from the build container (its network blocks nasa.gov). No NASA images are bundled. The orbit view is a drawn diagram, labelled as one, with credit and a pointer to the real LROC images. The history in the game follows NASA's published accounts as given in the brief.

- A real iPhone, iPad or Mac, and Safari or WebKit at all (no WebKit engine in the build container).
- Real touch latency, iOS audio unlock and Safari's gesture handling.
- Frame rate on a real GPU.
- Phone held sideways; only portrait iPhone 13 was emulated.
- Reduced-motion settings and screen readers (the 3D view is a canvas; the cards and buttons are HTML).
- Whether it is fun and whether players learn from it. Only a playtest can say.

## WORLDv6 BUILD: all eight orbits and the original pets

- **Cosmic Gateway:** the purple portal in the neighbourhood leads to a plaza with eight arches, one per orbit, and the eight original eggs.
- **Every orbit zone has experiment benches**, one per lesson (55 in all, Orbit 1 in the Solar Walk). At a bench:
  1. Turn its dials with USE and watch the model change.
  2. Press the red TEST button to check the bench's goal.
  3. A miss gives a hint; nothing is lost. Each goal solved pays +5 ✦ once.
- **The lesson's own text** is on the 📘 post beside each bench.
- **Eggs:** walk up to an egg, take its Egg Exam (5 original questions) and hatch an original creature. A better score gives better odds; your first Solar Egg is free.
- **🐾 Pet Book** (button or B): shows the creatures you have found. Pick one to follow you in 3D.
- **Bosses:** each orbit's original boss waits in its zone. It opens once about 60% of the orbit is done, after the previous orbit's boss is beaten.
  - Battle: answer the orbit's questions. Each right answer is a hit; each miss costs a shield.
  - Losing costs nothing.
  - A first win pays the original rewards: +300 ✦, the next orbit's free egg, and a scientist card. The Orbit 8 boss also gives the Cuddle Fox.
- **Missions:** each zone has a Mission Control terminal. It runs 10 questions; questions you miss come back more often.
  - Each right answer earns ⚛ Hydrogen, and streaks earn bonus Hydrogen.
  - After a miss, it tells you where in the world to practise.
- **Fusion Core** (Orbit 2 Stellar Garden): load Hydrogen and press FUSE to make Helium, then Carbon, Oxygen, Silicon and Iron, then a Supernova (neutron star) and a Kilonova (gold). Wrong mixes give everything back.
- **Pet needs:** your following pet sometimes needs something; the 🐾 chip says where to take it. Each need met pays 25 ✦ and helps the pet grow up.
- **Boutique** (neighbourhood, near the purple portal): the 12 original outfits.
  - Buy one once, and any pet can wear it.
  - Your following pet shows it in 3D.
- **Hatching:** tap the egg three times. The second tap glows in the colour of the pet's rarity. Rare pulls charge longer and flash.
- **Nova Lab** (Stellar Garden): four Full Grown pets of one kind make a glowing Nova; four Novas make a Mega Nova.
- **3D boss arena:** each boss offers "⚔ Battle in 3D!", the original first-person arena: move, look, dodge the target rings and shockwaves, fire photon shots, and answer at the treasure chest for an extra shield. The Classic battle is still there too.
- **Scientist cards:** clearing lessons and beating bosses unlocks real scientists (🐾 Pet Book → 🃏).
- **Diploma:** beat all eight bosses.
- **⚙ Settings:**
  - Music: the original public-domain classics.
  - Save Code: make one to keep a copy or move to another browser; restoring keeps a backup you can undo.
- **Offline:** after one visit over https, the world opens with no network.

## WORLDv5: the original lessons in the world (checkpoints A and B)

Three lessons from three orbits now have a 📘 post next to a matching experiment:
- **Gravity and Orbits** (Orbit 1): at the Moon's Drop Tower.
- **A Star Is Born** (Orbit 2): at the Star Forge.
- **Gravity Has Rules** (Orbit 4): at the Gravity Playground scale.

Walk up to a post and USE it. You can read the original lesson word for word, try its 3 quick checks, or test out. The 📘 button (or L) opens the Learning Atlas with all 55 lessons. Everything is optional, and a wrong answer never costs anything.

See `INTEGRATION.md` for the design and `CURRICULUM-LEDGER.md` for the lesson-by-lesson status.

## WORLDv5 C1: Solar Walk (isolated build; browser review pending)

Orbit 1 now has a new connected 3D Solar Walk with six distinct hands-on models:

- Move a sunlight probe to measure inverse-square intensity at three distances.
- Change between four rocky planets and compare atmospheres and conditions.
- Inspect four gas/ice giants and the differences between their rings.
- Turn and tilt an Earth model to compare days and northern seasons.
- Align the Moon in new, full and node positions to discover when eclipses become possible.
- Examine an asteroid, dwarf planet and comet, including a tail that points away from the Sun.

The seventh Orbit 1 lesson, gravity, remains at the Moon Drop Tower. The original lesson text, checks, question IDs and reward rules are unchanged. Each experiment connects to its optional nearby lesson post; no quiz gates exploration.

Checkpoint C1 passed static integrity and syntax checks but has NOT passed a browser or real-device playtest. The Site v4 optional Moon-mission journal and solar-panel tilt experiment are preserved as a source-only patch in `references/site-v4-mission-solar.patch`, not yet integrated. See `INTEGRATION.md` for the verified results and remaining milestones.

## WORLDv6 additions

- **Carry hint:** while holding an apple or ball near the Gravity Playground, the put-down prompt quietly adds "or carry it into the gravity field". Inside the field, it names the field's gravity. Nothing is required.
- **Sample Lab:** once two different rock kinds are found, the collection card offers "Compare". It puts both rocks under the magnifier, with their observations side by side.
- **Camera:** the High/Close view is remembered in the prototype save.
- **Fixes:**
  - Changing places fades again. The fade had been switched off by mistake.
  - Pets wait while you walk up to pet them. Before, turning toward a pet sent it running behind you.

## Known limits (prototype scope)

- Explorable places: the neighbourhood, the Star Nursery, the Moon Base, the Cosmic Gateway and all eight orbit zones (Solar Walk, Stellar Garden, Light Observatory, Orbital Lab, Galaxy Hub, Cosmic Horizon, Math and Engineering Lab, Research Station).
- Boss battles: the original first-person 3D arena (WORLDv8) or the Classic question battle.
- The camera fades blocking walls instead of moving in front of them.
- Pets don't pathfind. They slide around obstacles, and jump to you if they fall more than 14 m behind.
- Stardust and the Starling stay in this prototype and do not carry over to the game.

## iPhone playtest (when Jason chooses)

This folder has to be on the web for an iPhone to open it. GPT publishes the approved GitHub commit to the temporary playtest address. Claude Code does not deploy it. squishcosmos.netlify.app does not change. On a Windows computer the folder also runs straight from disk: open `index.html` in Chrome or Edge.

Steps for the WORLDv12 BEST4 build (the ring map):

1. Open the playtest address on the iPhone in Safari.
2. Make sure the page is the new version: the top bar shows 🐾, 📘 and ☰, and a purple chip with a gold arrow sits under the place name.
3. Try these in order and note what happened at each:
   1. Read the first tip. Walk with the left thumb and look around with the right thumb.
   2. Follow the gold arrow to the Solar Egg (beside the Orbit 1 entrance). Take the Egg Exam and hatch a pet.
   3. Tap **🐾 Ride**. Ride around, jump while riding, then tap **Hop off**. Tap your pet to squish it.
   4. Walk into the **Home** door beside the start. Your pet lives there. Walk out again.
   5. Follow the arrow into Orbit 1 (Solar Walk) and do the stations it points to.
   6. When the arrow says the boss is ready, battle it (3D or Classic). Lose once on purpose (nothing is lost), then win.
   7. Follow the arrow into Orbit 2. At a station, use the buttons on the card, press **TEST**, read the hint after a miss, then finish all its goals. The lesson should open with "What you found". Do its quick check.
   8. Open 📘, pick a lesson whose station is not done, and tap **🧪 Do the experiment**. The arrow should lead you there.
   9. Tap ☰, then 🎥, and try the three camera views (Follow, Close, High). Which feels best?
   10. Tap ☰, then 🎵 for music. Tap ☰, then ⚙: make a Save Code and copy it somewhere safe.
   11. Make a star in the Star Nursery, and fly the rocket to the Moon Base.
   12. Turn on Airplane Mode and reopen the page: does the world still open?
   13. Tap a pet: it should squish and say a space fact. Walk around for a minute: Moon Mochi and your pet chat now and then.
   14. Come back the next day: a 🌟 Daily Star message should give a free egg.
   15. In Safari: Share → Add to Home Screen. Open Squish World from the icon. It starts fresh: restore your Save Code there (☰ ⚙).
   16. If anything goes wrong: ☰, ⚙, **📋 Make a device report**, **Copy**, and send the text.
4. Report back:
   - Did anything feel slow or jerky, or freeze?
   - Was anything hard to tap or hidden behind something else?
   - Did the camera ever hide the captain?
   - Was it always clear what to do next?
   - Were the stations fun to work from the card? Which were confusing?
   - Is riding fun? Is Home worth visiting?
   - Would the player want more of the game to work this way?

## WORLDv9: faster start, and the original lesson pictures and labs

- **Faster start (E4):** orbit zones are built the first time you go there, not at start-up. First frame went from about 1.26 s to
  0.47 s here (desktop and emulated iPhone 13; `node tools/measure-world-startup.js`). The first trip into each zone has a short
  build behind the fade; later trips are instant.
- **Lesson pictures and labs (E5):** the Learning Atlas reader now shows the original game's picture for every slide (with the
  "Chart data" text under charts), the Try-it sliders, the probe launch simulator (Orbit 4 lesson 3) and all 54 interactive labs,
  copied unchanged from the game. The 3D stations stay as they are; a lab slide also says where its station is.
- **Read aloud:** formulas and symbols are read as words, as in the original game (for example "F equals G times m one times m two,
  divided by r squared").
- **Tests:** `tools/test-world-zones.js` (E4) and `tools/test-world-lessons.js` (E5).
- **Release candidate `73f9a62`:** all 13 world suites passed on the unchanged commit (878 checks, 0 failed), and the four
  bridges match the original game. Emulated iPhone 13 journey start: 479 ms. Chromium only; not Safari or a real phone.

## WORLDv10 NAVv2: finding the Gateway, and scientist cards you can see

After Jason's WORLDv9 playtest: the Cosmic Gateway was too hard to find, and the Sally Ride card earned for "The Rocky
Planets" had no visible place to look at it.

- **Finding the Gateway:**
  - The portal is now a big glowing purple ring facing the path, with a light beacon into the sky and a large overhead
    sign ("🌌 COSMIC GATEWAY · All 8 orbits · eggs · bosses").
  - A signpost at the start says "follow the glowing path"; purple chevrons, with lights running along them, lead from the
    start to the portal.
  - Until the Gateway has been entered once, a chip under the place name points along the path with the distance
    ("Cosmic Gateway · 38 m"). It is saved as `hubSeen`, so it goes away after the first visit.
- **Inside the Gateway:**
  - Walking in, Orbits 1–4 are on the LEFT and 5–8 on the RIGHT, nearest first. Each arch has an "ORBIT n" plate in its own
    colour, its zone name and a coloured floor strip; each egg stands beside its arch.
  - Eye-level signposts ("◀ ORBITS 1–4", "ORBITS 5–8 ▶") stand where the aisle starts, with large banners above each side.
  - ★ NEXT (a gold marker and a pulsing floor ring) shows the lowest open orbit whose boss isn't beaten yet.
  - Every arch can always be entered. The Gateway camera looks a little flatter so the arches are in view.
- **Scientist cards:**
  - A 🃏 Scientist Cards tab sits next to Lessons, Missions and Elements in the journal (📘 button).
  - The collection shows all 22 cards; locked ones show "???" and how to earn them.
  - Each card opens as a collectible card with the original game's emblem art, name, dates, biography, facts and quote.
    Nothing is invented.
  - The lesson and boss reward screens show a big **VIEW YOUR NEW CARD** button that opens the card just earned.
  - The card has ◀ All cards and Keep exploring. Saves are unchanged (`lum` as before).
- **Test:** `tools/test-world-nav.js`. The player finds the Gateway by following only the pointer, checks left/right on
  screen with the real camera, enters all 8 arches, earns Sally Ride through the real quick check, views her card,
  reopens it after a reload, and the 22-card mapping is compared with the original game.
- **Results:** all 14 world suites passed (nav 46/46, lessons 539/539, proto 130/130 and the rest). Bosses, nav and proto
  were rerun after the last change (a hint on locked cards); the other 11 ran just before it. Chromium only.

## WORLDv11 BEST: built on the ring map (steps 1–3)

Jason asked for the best game this can be. This build starts from GPT's ring main map (eight orbit entrances around the
neighbourhood, no separate Gateway room) and adds six things in three steps. Nothing here is merged into `main` or deployed.

**Step 1: smooth and safe, camera, phone screen**
- **Follow camera (new default).** It sits behind the captain and shows the horizon, so the Nursery, the Boutique and the
  orbit entrances are in view from the start. The old view from above is still there as High; 🎥 or C cycles Follow → Close → High.
- **Phone buttons.** Pet Book, Atlas and ☰ stay on screen. Camera, sound, music, settings and help open from ☰.
- **Freeze protection.**
  - While a panel covers the world, the picture is redrawn at most 4 times a second.
  - Resolution drops quickly when frames are slow and comes back slowly. It never goes under half.
  - Hearts share one texture and are freed. Removed apples and balls free their shapes.
  - If the browser drops the graphics context, a card offers to reload. The screen no longer just freezes.
- **Device report.** Settings → "📋 Make a device report" gives a short text to copy: device, screen, graphics chip,
  frame rate, scene size, progress counts and recent errors. It has no name and no answers.

**Step 2: one next step, and pets as the heart**
- **Next-step chip.** Under the place name: what to do next, an arrow and the distance. Hatch the free egg → the next
  station of your orbit → the boss when it opens → the next orbit. It leads you through doors, rockets and return pads.
- **Ride your pet.** 🐾 Ride or R. The pet grows, carries you at 1.75× walking speed and can jump.
- **Squish your pet.** Tap or click any pet: it squashes, bounces back and gives a heart.
- **Home.** The Home door beside the start leads to a room where up to 16 of your hatched pets live (rarest first).

**Step 3: stations as hands-on toys, each orbit its own place, sound**
- **Station card.** Walk up to a station and a card shows the goal, the readout and a big button for every dial, plus
  TEST and the lesson. The models are 1.3× larger and the readout board is higher.
- **Do first.** A lesson opened before its station is done offers "🧪 Do the experiment" first. After you finish the
  station by hand, the lesson opens with "What you found" and the quick check first. Reading, clearing and rewards are as before.
- **Orbit looks.** Each zone has its own sky, floor tint, edge crystals and a far landmark.
- **Sound.** Footsteps, hops, squish and mount sounds, and a one-tap 🎵 music button.

**Tests:** `tools/test-world-best.js` (run with `step1`, `step2` or `step3`), and `tools/test-world-nav.js` rewritten for
the ring map and the guide. The other suites were adapted to the ring map (no `hub` world) and the ☰ menu.
Tests use the old High camera unless the address has `-adv` (`#wtest-adv`, `#wtest-fresh-adv`), which gives the player's
Follow camera.

**Fixes after the first full run** (`b06f850`):
- The captain's feet swing again when walking. A `//` comment had switched that code off; a test and a static check now guard against it.
- On a phone, the open ☰ menu sits above the station card, so Settings can be tapped at a station.
- At a station, the TEST result shows once, in the card. Other messages sit under the card, and phone messages use the full width.
- The phone prompt sits clear of the Ride button.

**Results (Nov 13, 2026), full run on the unchanged commit `b06f850`, each suite alone, on a frozen copy:** bridges `--check` OK (curriculum 55/244/165/55, legacy 99 creatures, arena, lessons), 0 files with the child's name. best 93/93 · nav 42/42 · solar-static 9/9 · zones 26/26 · benches 18/18 · bosses 14/14 · missions 29/29 · settings 14/14 · arena 14/14 · outfits 13/13 · pets 16/16 · curriculum 44/44 · iPhone journey 12/12 (start 450 ms) · lessons 539/539 · proto 130/130 = 1,013 checks, 0 failed. index.html sha256 `5e1c1672c249…`, benches.js `93e6d87dc72c…`, arena.js `45e4358ef881…`, lessons.js `d7ea04604231…`. Chromium with software WebGL, desktop window and emulated iPhones; not Safari, not a real phone or graphics chip.

## WORLDv12 BEST4: Daily Star, pet chat, Home Screen app, backups, vibration

Built on Nov 15 while GPT was down, to use the remaining usage. All from the original game's rules and lines.

- **Daily Star.** Once a day, a free egg of the newest orbit you have opened, with a message. A brand-new player's first
  day counts the starting Solar Egg. An egg shelf now holds up to 99 of each egg (before, more than 5 was lost on reload).
- **Pet chat.** Now and then Moon Mochi says hi and your pet answers with a real space fact in a speech bubble. Tapping
  a pet squishes it and makes it say a fact. The lines are the original game's.
- **Wild critters.** Six of the original galaxy's critters (Asteroid Nugget, Photon Puff, Red Dwarf Dot and others) wander
  the main map. Bump into one and it hops away with "Boing! +4 ✦" (the original reward). A critter near you starts a chat
  with your pet. Tap one to squish it and hear a fact.
- **Home Screen app.** The world has its own icon and full-screen launch. Settings → "Play full screen on iPhone" gives the
  steps. The Home Screen app keeps its own progress, so make a Save Code first. A one-time tip appears on iPhone Safari.
- **Backups.** Settings shows "Last backup". Copying a Save Code counts as a backup. With 3 or more pets or a boss beaten,
  and no backup in 14 days, a reminder appears (at most every 5 days).
- **Vibration.** A light tap for a solved goal, a miss, a hatch, a squish, riding and a boss win. Settings → Vibration turns
  it off. Android phones vibrate; an iPhone gives one light tap on iOS 18 or newer.
- **Tests:** `node tools/test-world-best.js step4` (27 checks) and `step5` (critters, 17 checks).

**Results (Nov 15, 2026), full run on the unchanged commit `1fbac9a`, each suite alone, on a frozen copy:** bridges `--check` OK, 0 files with the child's name. best 134/135 · nav 42/42 · solar-static 9/9 · zones 26/26 · benches 18/18 · bosses 14/14 · missions 29/29 · settings 14/14 · arena 14/14 · outfits 13/13 · pets 16/16 · curriculum 44/44 · iPhone journey 12/12 · lessons 539/539 · proto 130/130 = 1,054 of 1,055. The one failure was a test reading the squish timer late (the pet did squish and speak); the check now reads the cheer timer, and `step4` then gave 27/27. Game files unchanged since that run (index.html sha256 `4161cf403fb0…`). The earlier run on `3bba612` (BEST4 without critters) passed every suite except one old pets check that used 99 as an impossible egg count. Chromium emulation only; not Safari or a real phone.

