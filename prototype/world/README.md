# Squish Cosmos world prototype (SQUISH-COSMOS WORLDv1)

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
| 0.08–0.6 | **Red dwarf** | red star, the room glows red-orange |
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

## Controls

| | iPhone / iPad | Keyboard and mouse |
|---|---|---|
| Walk | drag anywhere on the left 45% of the screen (a joystick appears under your thumb) | W A S D or arrow keys |
| Jump | **JUMP** (hold for a higher jump) | Space (hold for higher) |
| Use (taps, lever, Clear, Star Log, pets) | **USE** (lights up green when something is in reach) | E or Enter |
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

## Files

- `index.html`: the whole prototype (HTML, CSS and JS in one file).
- `three.min.js`: a copy of `squish-cosmos-site/play/three.min.js` (three.js r158), so this folder runs on its own.
- `screenshots/`: produced by the test.
- The test is `tools/test-world-proto.js`.

## Running it

- **On a computer:** open `index.html` in Chrome or Edge (double-click works). Add `#perf` to the address to see frame rate, draw calls and triangles.
- **On an iPhone:** it needs to be on the web. See "iPhone playtest" below.

## Tested (automated, actually run)

`node tools/test-world-proto.js` (46 checks, all passing) drives the real page in headless Chromium 141 with software WebGL (SwiftShader).

- **Desktop, 960×600:**
  - Walking, jumping, and collisions (a tree blocks you; you can stand on and jump up rock steps).
  - The camera: turning with keys and mouse, wheel zoom, and both modes, with real camera distance and height measured (High about 13 m, Close about 5 m).
  - The Close camera swings behind the captain as he turns.
  - The doorway in and out, with the pets following.
  - Every Star Forge outcome, with its card text and room light colour.
  - The 60 Sun-mass limit, the egg hatching the Starling, the Star Log 5/5 and the Star Forger bonus.
  - Petting, wall fading, retro pixels, and that only the `sqcw1.proto` key is written.
  - No page errors.
- **Emulated iPhone 13 (Playwright profile, real multi-touch events through CDP):**
  - The touch controls show, at 44 px or more.
  - The joystick walks, and a second finger turns the camera at the same time.
  - Letting go stops the captain, and pinch zooms.
  - JUMP jumps and 🎥 switches camera mode.
  - Walking in with the joystick enters the Nursery, and USE at a tap feeds the cloud.
  - No page errors.

**Performance seen here** (software rendering on the CPU, so far slower than any phone GPU; useful only for comparing scenes):
- **Frame rate:** 8–16 fps.
- **Draw calls and triangles:** 64–156 draw calls and 11–19 thousand triangles.

The prototype lowers its render size by itself if frames average over 34 ms.

## Not tested yet

- A real iPhone, iPad or Mac, and Safari or WebKit at all (no WebKit engine in the build container).
- Real touch latency, iOS audio unlock and Safari's gesture handling.
- Frame rate on a real GPU.
- Phone held sideways; only portrait iPhone 13 was emulated.
- Reduced-motion settings and screen readers (the 3D view is a canvas; the cards and buttons are HTML).
- Whether it is fun and whether players learn from it. Only a playtest can say.

## Known limits (prototype scope)

- One neighbourhood, and only the Nursery can be entered.
- The camera fades blocking walls instead of moving in front of them.
- Pets don't pathfind. They slide around obstacles, and jump to you if they fall more than 14 m behind.
- Stardust and the Starling stay in this prototype and do not carry over to the game.

## iPhone playtest (when Jason chooses)

This folder has to be on the web for an iPhone to open it. The simplest way that leaves the real game alone:

1. On a computer, unzip `squish-cosmos-world-prototype.zip`. It holds just this folder's `index.html` and `three.min.js`, without this README or the screenshots.
2. Go to **app.netlify.com/drop** while signed in to Netlify, and drag the `world` folder onto the page.
   - This makes a **new, separate** Netlify site with its own address. squishcosmos.netlify.app does not change.
   - The new address is public to anyone who has it.
3. Open the new address on the playtest iPhone in Safari.
4. Try these steps in order and note what happened at each:
   1. Read the first tip. Walk with the left thumb and look around with the right thumb.
   2. Switch the camera with 🎥 and decide which camera feels better.
   3. Walk the path, collect sparkles, and try the rock steps.
   4. Walk into the Star Nursery.
   5. Make a star: a tap, then the Gravity lever.
   6. Watch the egg hatch.
   7. Try to fill the Star Log (all five).
   8. Walk back outside with the pets.
5. Report back:
   - Did anything feel slow or jerky?
   - Was anything hard to tap?
   - Did the camera ever hide the captain?
   - Did the explanations make sense?
   - Would she want more of the game to work this way?
6. To take it down afterwards: in Netlify, open that new site, then **Site configuration → Delete this site**.
