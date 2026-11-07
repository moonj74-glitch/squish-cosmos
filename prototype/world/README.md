# Squish Cosmos world prototype (SQUISH-COSMOS WORLDv1 + WORLDv2 Moon Base)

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

## Controls

| | iPhone / iPad | Keyboard and mouse |
|---|---|---|
| Walk | drag anywhere on the left 45% of the screen (a joystick appears under your thumb) | W A S D or arrow keys |
| Jump | **JUMP** (hold for a higher jump) | Space (hold for higher) |
| Use (taps, lever, Clear, Star Log, pets, rockets, drop tower) | **USE** (lights up green when something is in reach) | E or Enter |
| Turn the camera | drag on the right side (works while the left thumb walks) | drag with the mouse, or the , and . keys |
| Zoom | pinch with two fingers on the right side | mouse wheel, or - and = |
| Camera mode | 🎥 button: **High** (13 m, above) ↔ **Close** (5 m, behind, swings round behind you as you walk) | C |
| Retro pixels (idea from Vibe's PR #16) | ▦ button | P |
| Help | ? | H |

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

## Running it

- **On a computer:** open `index.html` in Chrome or Edge (double-click works). Add `#perf` to the address to see frame rate, draw calls and triangles.
- **On an iPhone:** it needs to be on the web. See "iPhone playtest" below.

## Tested (automated, actually run)

`node tools/test-world-proto.js` (86 checks, all passing on Nov 7, 2026: the original 46, 37 for the Moon Base, and 3 for jumping through doorways added after Vibe's review) drives the real page in headless Chromium 141 with software WebGL (SwiftShader).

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
  - No page errors.

**Performance seen here** (software rendering on the CPU, so far slower than any phone GPU; useful only for comparing scenes):
- **Frame rate:** 8–18 fps.
- **Draw calls and triangles:** 63–156 draw calls and 11–19 thousand triangles.
- **The Moon Base** is the lightest outdoor scene: 76 draw calls on the phone, about 92–98 on desktop, and 11.7–14.7 thousand triangles. Its boulders are drawn as two instanced meshes.

The prototype lowers its render size by itself if frames average over 34 ms.

## Not tested yet

- A real iPhone, iPad or Mac, and Safari or WebKit at all (no WebKit engine in the build container).
- Real touch latency, iOS audio unlock and Safari's gesture handling.
- Frame rate on a real GPU.
- Phone held sideways; only portrait iPhone 13 was emulated.
- Reduced-motion settings and screen readers (the 3D view is a canvas; the cards and buttons are HTML).
- Whether it is fun and whether players learn from it. Only a playtest can say.

## Known limits (prototype scope)

- Two outdoor places (the neighbourhood and the Moon Base) and one interior (the Nursery). Nothing else can be entered.
- The camera fades blocking walls instead of moving in front of them.
- Pets don't pathfind. They slide around obstacles, and jump to you if they fall more than 14 m behind.
- Stardust and the Starling stay in this prototype and do not carry over to the game.

## iPhone playtest (when Jason chooses)

This folder has to be on the web for an iPhone to open it. GPT publishes the approved GitHub commit to the temporary playtest address. Claude Code does not deploy it. squishcosmos.netlify.app does not change.

1. Open the playtest address on the iPhone in Safari.
2. Make sure the page is the new version: the Moon rocket is labelled "🚀 To the Moon Base".
3. Play.
4. Try these steps in order and note what happened at each:
   1. Read the first tip. Walk with the left thumb and look around with the right thumb.
   2. Switch the camera with 🎥 and decide which camera feels better.
   3. Walk the path, collect sparkles, and try the rock steps.
   4. Walk into the Star Nursery.
   5. Make a star: a tap, then the Gravity lever.
   6. Watch the egg hatch.
   7. Try to fill the Star Log (all five).
   8. Walk back outside with the pets.
   9. Use the rocket on the launch pad to fly to the Moon Base.
   10. Try a big jump, collect the three Moon crystals, and miss some jumps on purpose.
   11. Drop the hammer and feather a few times. Open "Why?" only if curious.
   12. Fly home and jump again: does home gravity feel normal?
5. Report back:
   - Did anything feel slow or jerky?
   - Was anything hard to tap?
   - Did the camera ever hide the captain?
   - Did the explanations make sense?
   - Would the player want more of the game to work this way?
