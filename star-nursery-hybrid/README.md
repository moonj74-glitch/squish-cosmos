# Squish Cosmos: Star Nursery Hybrid (SC HYBRIDv1)

One offline game file that combines the strongest parts of three independently built prototypes. This is one bounded improvement cycle, waiting for Jason's human playtest. It is not the full Squish Cosmos curriculum.

## Play

1. Download `SC HYBRIDv1 - Star Nursery Hybrid.html` (it is in this folder).
2. Double-click it. It opens in your web browser. Chrome or Edge on Windows is best.
3. Click **Let’s make a little sunshine**. Music and sounds start then. To start silent, click **Music and sounds: on** first, which switches it to off.

No internet, installation, account or server is needed. Hardware acceleration (WebGL) must be on.

**Keyboard and mouse:** W A S D to walk, Shift to walk faster, ← → arrows or drag the view to turn, scroll to zoom, E (or click something nearby) to pick up and use, X to set an H down, Space to hop, M to mute, Escape for help.

**Touch screens:** hold and drag the round joystick to walk (a small tilt walks slowly), use ↶ ↷ to turn, Hop to hop, drag the view with another finger to look, and tap the yellow button to pick up and use.

**The experiment:** carry the four pink H nuclei into the golden chamber. Try it while it's cool and watch the nuclei bounce apart. Turn up the HEAT console (coral) and the SQUEEZE console (blue), try again, and watch fusion make helium. Walk through the three golden energy lights to wake the little sun. Science explains what's real and what the game simplifies.

## Who contributed what

| Source | What it gave the hybrid |
|---|---|
| **Perplexity** (`perplexity-prototype/`, branch `integration/perplexity-source-20261108`) | The foundation, kept intact: movement speeds, smooth camera (same distance, angle, easing and zoom), forgiving 2.15-unit interaction range, rounded squish shapes, HUD, quest panel, map, the four-hydrogen fusion activity and all its rules and messages, the Science text and its qualifications, keyboard help and focus trap, gentle-motion setting, single-file offline build method, and the test hooks (`render_game_to_text`, `advanceTime`). |
| **Rosebud** (inspiration only; no code or assets were exported or used) | The qualities Jason liked, rebuilt as new code: peach and lilac sunset sky with a low sun, soft green meadow with 240 swaying flowers, rounded pastel trees, three friendly animated characters (Bun, Dot and Sunny) who wander, notice Pip and cheer, live-generated warm ambient music in F major that brightens as you progress, gentle bell sound effects, blinking and ear-wiggling Pip, and reactions to every discovery (sparkles, hops, a fusion burst, sun-waking glow, fireworks, a celebration banner). |
| **Vibe** (`vibe-prototype/`, branch `benchmark/vibe-20261108`) | Mobile joystick (replaces Perplexity's arrow pad; Perplexity's turn and hop buttons stay), procedural water shader (recolored, with a distance fade into the sunset), the particle-pool idea (rewritten as soft fading points), and the visible chamber repulsion idea (nuclei jiggle faster when hot, sit closer when squeezed, and bounce apart on a failed try). |
| **Claude Code** | Combined the three, wrote the new scenery, characters, music and reactions, compact phone-landscape layout, see-through trees when they block Pip, and the regression suite. |

### What was left out of Vibe, and why

- **Temperature and density sliders with an IGNITE button.** The sliders unlock at a fixed "ready" level, which suggests a sharp ignition point. Perplexity's Science text says, correctly, that there's no magic on/off threshold. The slider panel also covers much of the screen. Perplexity's consoles stay, with Vibe's visible repulsion added to the chamber.
- **"You made a star / ignite" wording and the one-step 4-protons claim.** Perplexity's careful framing stays: a sped-up model of a reaction chain, not four protons colliding at once.
- **Emoji-based HUD.** Emoji depend on the device's fonts. The hybrid uses text and small built-in icons.

## Build and test

From the repository root:

```bash
node star-nursery-hybrid/build.mjs
```

```bash
node star-nursery-hybrid/qa-hybrid.mjs
```

The build embeds the repository's Three.js r158 (`squish-cosmos-site/play/three.min.js`) into the HTML, the same way Perplexity's build does. `index.html` is the readable source.

To also measure Perplexity's original in the same browser for comparison, build it first (`node perplexity-prototype/build.mjs`) and run the suite with `PERF_COMPARE=1`. `ONLY=B,G` runs only the named sections. Playwright must be importable (in the cloud container: `ln -s /opt/node-tools/node_modules/playwright node_modules/playwright`).

The suite writes `qa/results.json` (committed) and screenshots (`qa/*.png`, not committed).

### What the suite covers

- **A.** Every check from Perplexity's `qa.mjs`, ported. Two were changed on purpose: sound now starts on, and the on-screen movement check drives the joystick instead of the removed arrow pad.
- **B.** Movement and camera: walk 4.4 and Shift 7 units/s, diagonal not faster, camera rests 13 units away, no per-frame jumps while turning or walking, eases onto new angles, zoom.
- **C.** Clicking nearby objects, and the "walk closer" message for far ones.
- **D.** Touch on emulated iPhone 13, iPad Mini and iPhone 13 landscape: joystick walks, a second finger turns the view at the same time, release stops, analog half speed, turn and hop buttons, action button, 44 px targets, no overlaps.
- **E.** Collection rules: one H at a time, map tokens, chamber slots.
- **F.** Fusion: cold, cool-but-dense and hot-but-loose tries bounce without fusing; only hot + dense + four H fuses; Science names the proton–proton chain, neutrinos, tunneling, no threshold and rest mass, and calls the scenery storybook; no "four protons collide" or "ignite" wording.
- **G.** Music and mute: starts on the Start tap, music toggle, M key, mute stops scheduling, silent start creates no audio, screen-reader labels.
- **H.** Two complete playthroughs with restart in between (New experiment, then Play again).
- **I.** HUD contrast (at least 4.5:1) and text size (at least 12 px) at desktop, small phone and landscape phone sizes; no overlaps or clipping; aria-live; named buttons; Tab trapped in help; gentle motion; Escape.
- **J.** No network requests, and no JavaScript, console or resource errors across every page in the run.
- **K.** Performance: game-logic cost per frame and draw calls (80 or fewer), plus a same-browser comparison with Perplexity.
- **L.** The tree and bush fade still reveals Pip on desktop and phones.

## Performance pass (SC HYBRID OPTv1)

One bounded pass on branch `claude/star-nursery-hybrid-opt-v1`, starting from `2b7c9b9`. Movement, camera, controls, science, fusion rules, music and the look were left as they were.

What changed in `index.html`:

- **`bake()` merges static parts of one object into a single draw.** Each part keeps its colour as a vertex colour, so the shading is unchanged. It's used for the island (top, rim, underside, paths and the 12 path rings), the chamber (base, rims, arch, slots), the console bases, the four nucleus ground rings, helium, the energy lights, and each character's face. Bodies that change colour (nuclei, sun) and parts that animate (Pip's and friends' eyes, ears, antenna and wings) stay separate. Eyes are merged around a pivot, so blinking still works.
- **Scenery batches use one instanced draw per shape**, with each tree, bush or flower colour stored per instance. The tree and bush see-through fade is kept: they share one fading material.
- **Flower stems and centres share one instanced draw.** Petals keep their own colours.
- **The sun's 12 rays are one instanced draw** and still pulse one by one.
- **Small rings (under 1 unit) use 32 segments around instead of 96**, and identical rings share one geometry.
- **The sky and sea draw after the solid scenery**, so the depth test skips pixels the island already covers. The output is identical.

Measured in the same headless Chromium with software WebGL. Medians of 3 alternating runs; full-frame time includes finishing the drawing.

| | Draw calls | Triangles | FPS (desktop / phone) | Full frame, ms (desktop / phone) |
|---|---|---|---|---|
| Before (`2b7c9b9`) | 125 | 155,940 | 8.4 / 13.6 | 180 / 87 |
| After | 62 | 131,380 | 9.0 / 14.6 | 165 / 81 |
| Perplexity's original | 76 | – | 10.3 / 16.0 | 117 / 57 |

Phone draw calls went from 62 to 34. Software rendering is limited by pixel fill, not draw calls, so a real GPU should benefit relatively more from halving the draw calls. That needs Jason's hardware to confirm.

**Visual check:** 14 identical game states (desktop, iPhone 13 and landscape: start, low sunset view, tree fade on and off, fusion, helium, sun awake, celebration) were captured with animation frames frozen and randomness seeded. Before and after differ in at most 0.04% of pixels per view: hairline edges of the small rings and flower centres. See `qa/opt-v1/before-after-sheet.png` and `qa/opt-v1/pixel-diff.json`. Two "before" captures differ from each other by up to 0.037% (sparkle noise).

**Tests:** the suite gained section **L**, which stands Pip behind a rim tree on desktop, iPhone 13 and landscape. It checks that the tree dissolves over Pip (87–88% of those pixels change) and that nothing else changes. It was also run against a copy with the fade disabled, and it failed as it should. Section K's draw-call limit is now 80 (it was 140). `GAME_FILE=path` runs the suite against another copy of the game. Result: 223/223.

## Custody

- Started from `integration/perplexity-source-20261108` at `2ca4a209a19e8d478c62da5154f4142a5c5fbdcd`.
- Vibe's code was read from `benchmark/vibe-20261108` (`6efea72`) and adapted, with credit in the file header.
- Perplexity's `perplexity-prototype/` files are unchanged. Its own `qa.mjs` still passes 45/45 on its own build (recorded in `qa/perplexity-baseline-results.json`).
- Nothing on `main`, the live game (`squish-cosmos-site/`), saves, lessons or the benchmark branches was changed.

## Science background

NASA, “Stars,” https://imagine.gsfc.nasa.gov/science/objects/stars1.html, and US Department of Energy, “DOE Explains…Nuclear Fusion Reactions,” https://www.energy.gov/science/doe-explainsnuclear-fusion-reactions (Perplexity's sources, unchanged).
