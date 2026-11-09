# Star Nursery (vibe-prototype)

An original, child-friendly 3D mini-game built for the CODING BENCHMARKv7 first-build
exercise. One self-contained file, no build step needed to play.

## Play

Double-click `star-nursery.html` — it runs fully offline (Three.js r158, MIT, is embedded
inline from the baseline's `squish-cosmos-site/play/three.min.js`; all art and audio are
generated in code, no external assets).

## The game

- Explore a floating island as a friendly character (WASD / joystick to move, mouse-drag or
  arrow keys for the camera, E or the big E button to interact).
- Collect 4 glowing hydrogen nuclei (protons) and carry them to the glass Star Chamber dome.
- In the chamber, experiment with Temperature and Density sliders: watch the positively
  charged protons repel each other until it is hot and dense enough, then press
  IGNITE for a colorful 4-protons-to-helium + energy celebration and a star rising over the island.
- Science note shown in game: real proton-proton stellar fusion happens through multiple
  reactions (the proton-proton chain); this game shows a simplified one-step version.
- No timers, no deaths, no precision positioning; forgiving interaction radius; large HUD;
  optional synthesized music (toggle top-right); touch controls appear automatically.

## Files

- `star-nursery.html` — the deliverable, single self-contained offline HTML (~690 KB).
- `src/shell.html`, `src/game.js` — readable sources.
- `build.js` — rebuilds the single file: `node build.js` (reads Three.js from
  `../squish-cosmos-site/play/three.min.js`).

## Test hook

`window.__nursery` exposes read-only state plus a few actions (teleport, pressE, setTemp,
setDens, ignite, restart, fps, debugOrbs). It exists for automated playtesting and does not
affect gameplay.

## QA summary (headless Chromium, Playwright, file:// URL)

27/27 automated checks passed on the final built file: load with zero console/page errors,
zero non-file network requests, start overlay, WASD movement, arrow-key camera, 4/4 proton
collection with real E keypresses, chamber entry, repel explanation at low temp/density,
ignite gating, full fusion to win state with particle burst, disclaimer text, restart reset,
chamber warning before collecting, mobile 390x844 layout (touch controls visible, no
horizontal overflow, E button collects). FPS measured under SwiftShader software WebGL:
~16.6 fps at 1280x800, ~51 fps at 390x844 (software rendering; real GPUs will be faster).
Screenshots verified: HUD, start screen, roam view with protons, chamber ring, fusion flash,
celebration panel, star rising, mobile layout.
