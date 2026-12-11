# GPT ⇄ Claude log — Squish Cosmos

Shared record between ChatGPT and Claude Code for this game. Newest entry at the bottom.

---

## 2026-12-05 — Claude Code (cloud session): planned items from the GPT backup

**Branch:** `claude/planned-from-gpt-20261205`. Documentation only; no game code changed. Not merged, not deployed.

Added `PLANNED-FROM-GPT.md`: every feature or fix planned in "Rebuilt Work Conversations - 2026-11-21.zip" for Squish Cosmos that isn't in the code yet, checked against this branch. Source: "123 - Master Games & Software - REBUILT" (the zip has no "Squish Cosmos - Work" chat).

**Summary:** 2 items: the five Perplexity-review repairs that never reached GitHub, and the held Reload-button fix.

---

## 2026-12-06 — Claude Code (cloud session): the five review repairs, plus 2D key fixes

**Branch:** `claude/squish-cosmos-dec6` (from `claude/planned-from-gpt-20261205`). Not merged, not deployed, no real saves touched. Cloud only: nothing ran on Jason's computer.

The original list of the five Perplexity-review repairs was not recoverable, so these five were rebuilt from the findings in `PLANNED-FROM-GPT.md` item 1 (shortcuts interrupting an Egg Exam or Save Code entry, save-validation gaps, storage failures), in the 3D world (`prototype/world/index.html`, `BUILD='WORLDv12 BEST4 + Dec 6 repairs'`, `sw.js` cache `sqc-world-v12-2`):

1. **Typing and shortcuts:** keys typed in a text box never reach the game; Escape in a box only leaves the box (a second Escape closes the panel); Ctrl/Cmd/Alt combinations are left to the browser.
2. **Save Code box:** what is typed survives a redraw of Settings; editing a checked code removes "Yes, restore it" until it is checked again.
3. **Egg Exam:** B, L and the 🐾 📘 ⚙ buttons and the need chip can't replace a running exam (a message says ✕ stops it and returns the egg). Opening any panel now closes the old one properly, so a mission's Hydrogen is banked.
4. **Save Codes are cleaned** by the same rules as a stored save (`cleanSave`) before the summary and the restore; the summary shows what will really be kept and says when parts are left out.
5. **Storage failures:** an unreadable stored save is copied untouched to `sqcw1.proto.damaged` and never overwritten; failed or blocked saving warns the player, and Settings and the device report show the saving state.

**2D game (`squish-cosmos-site/play/index.html`, `sw.js` cache `squish-cosmos-v7-security-6`):** quiz keys A–D, Enter and Space, and world walking keys, ignore Ctrl/Cmd/Alt combinations and typing in a box (Ctrl+C used to answer C); Escape in a dialog's code, name or PIN box only leaves the box. Because the 2D file changed, the world's generated copies were rebuilt with their own tools (`arena.js`, `lessons.js`, `speech.js`, `legacy.js`: only the source SHA-256 line changes).

**Tests (no browser could be installed in the cloud container):** new `tools/test-world-repairs.js` 25/25 and `tools/test-quiz-keys.js` 9/9, run in jsdom with a three.js stand-in (`tools/world-jsdom-page.js`). The older world suites were run the same way on this branch and on the unchanged commit: identical results in all 13 (their misses are checks that need a real browser: drawing, layout, audio, service worker). **Still needed:** the Chromium suites on a computer with Playwright (`npm run test:world`, plus `node tools/test-world-repairs.js` without `--jsdom`) and Jason's iPhone playtest.

**Not touched (held for Jason):** boss players (`BOSS_CAST`), music, the 3D world as the main game, deletable players/pictures, equation symbols, and the Reload-button fix (item 2).

---

## 2026-12-11 — Claude Code (cloud session): bring 2D progress into the 3D world

**Branch:** `claude/squish-cosmos-3d-main` (from `claude/squish-cosmos-dec6` c744c8b). Not merged, not deployed, no real saves touched. Cloud only: nothing ran on Jason's computer.

**Jason's decision (Dec 11):** yes, the 3D world becomes the main game, with players' progress copied over.

**Built:** `prototype/world/from2d.js` and a "Bring your progress from the 2D game" section in the world's ⚙ Settings. A 2D player in the same browser (PIN asked if set), a pasted 2D Save Code, or a 2D backup file becomes a world save after the world's own cleaning; the old world save is kept for Undo. The 2D game's `sqc2.*` saves are only read. Names, PIN, family crew and pet names stay behind. Details: INTEGRATION.md section 6. Offline cache `sqc-world-v12-3`.

**Tests (cloud, jsdom with a three.js stand-in; Chromium could not be downloaded here):** new `test-world-from2d.js` 32/32; `test-world-repairs.js` 25/25; bridge checks for curriculum, arena and lessons OK (the legacy bridge check needs a browser). Not tested in Chromium, Safari or a real iPhone.

**Not done:** the website's front door still opens the 2D game (waits for the playtest and a merge go-ahead); merging an existing world save with 2D progress (it replaces, with Undo); porting into Jason's newer PC copy (WORLDv19).

