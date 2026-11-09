# Squish Cosmos: The Little Star Nursery

An independent initial playable prototype for Jason Moon's coding benchmark.

## Play

Open `Squish-Cosmos-Perplexity.html` in Chrome, Edge, or Firefox. It is a single offline file, so no installation, server, account, credits, or hosting are needed to play. WebGL and hardware acceleration must be available.

Move with W A S D, turn with left/right arrows or drag the view, and use E to pick up or interact nearby. Space hops, Shift moves faster, and X safely sets down a carried hydrogen nucleus. The yellow action button is an alternative to E. Touch movement buttons appear on narrow screens.

Carry the four pink H nuclei into the central chamber. Try the chamber, experiment with heat and density, and try again. After fusion, walk through the three golden energy lights to wake the little sun. Controls and Science buttons explain the experiment without blocking normal exploration.

## Build

Run `node perplexity-prototype/build.mjs` from the repository root. The build embeds the original benchmark's bundled Three.js library into the portable HTML. The authored `index.html` references that library in its original repository location for development; the portable HTML has no external dependencies.

## Scientific scope

The net lesson is four hydrogen nuclei becoming one helium-4 nucleus plus released energy. Real proton–proton fusion is a chain of reactions involving intermediate nuclei, proton-to-neutron conversion, positrons and neutrinos. The game explicitly identifies its switches, colors, timing and energy pickups as simplifications. It does not depict a literal simultaneous four-proton reaction or a sharp physical ignition threshold.

Background reading: NASA, “Stars,” https://imagine.gsfc.nasa.gov/science/objects/stars1.html and US Department of Energy, “DOE Explains…Nuclear Fusion Reactions,” https://www.energy.gov/science/doe-explainsnuclear-fusion-reactions.

## Custody

Starting commit: `97b9fc76825acae04de94c1f530fbac0229ccdb0`.

Branch: `benchmark/perplexity-20261108`.

Only the exact baseline was fetched. No competing benchmark code was read. New game implementation is confined to `perplexity-prototype/`; original files remain unchanged.
