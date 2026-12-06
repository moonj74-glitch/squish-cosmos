# Planned from GPT: Squish Cosmos

Read on 2026-12-05 by Claude Code (cloud session) from "Rebuilt Work Conversations - 2026-11-21.zip" (Dropbox `/Rebuild Backups`, SHA-256 `2cc2703896304c85c7cef7e1f70bbce9935e2df5a332b4f993062430973229f9`).

**What the zip holds for this game.** The zip has no "Squish Cosmos - Work" conversation. It holds rebuilt *master* conversations; the game items below come from "123 - Master Games & Software - REBUILT" (original ID `01a14f46-6c9a-78b1-a10f-d18a29fa1296`, file `01a14f46-.../Preserved source 1b513285f313.txt`; 34 recovered messages, partial history). They are GPT's historical reports and plans from November 2026, not new build authority. Nothing below was built in this pass.

**Compared against:** branch `claude/world-prototype` at `816e230` (the newest branch in this repo on 2026-12-05). This file and the log pointer are the only changes.

**Update, Dec 6, 2026:** item 1 is built on `claude/squish-cosmos-dec6` as five repairs rebuilt from these findings (the original list was not recovered); see the Dec 6 entry in `GPT-CLAUDE-LOG.md`. Item 2 is still held for Jason.

## Planned but not in the code

| # | Item (GPT source) | What the code shows | Left to do |
|---|---|---|---|
| 1 | **Five approved repairs from the Perplexity code review** (Nov 12; review used 135.61 existing credits). Findings: keyboard shortcuts that can interrupt an Egg Exam or Save Code entry; save-validation gaps; storage-failure handling. GPT reported the five repairs passing 19 focused test groups in an *isolated local candidate*. | No branch pushed after Nov 12 carries them. `main` (v7.1) still has the overlay `keydown` handler (`squish-cosmos-site/play/index.html` ~line 1579) that turns **Escape** into a click on the overlay's cancel/quit button with no check for a focused text field. The Save Code paste box (`#loadcode`) sits in that overlay, so Escape while typing a code closes it. The exam half of the finding isn't visible in this handler (`cquit` is "Stop stargazing"), so it needs the review text. The full list of the five repairs, the diff and the raw tests are not in the zip. | Recover the local candidate (or the Cosmos Work chat's list of the five repairs) and bring the repairs into a branch; at minimum, guard the overlay Escape/Tab shortcuts while an input or exam is active, and add a regression test. |
| 2 | **Reload button disabled after a startup failure** (proposed sixth repair, Nov 12). | Blocked by automatic approval review as outside the five approved repairs; never applied. No approval reply recovered. I found no startup-failure screen with a Reload button in v7.1 `play/index.html`; the world prototype's `#ctxReload` is for a lost graphics context, not a failed start. | Needs Jason's go/no-go. If yes: make the startup-failure Reload button usable and add focused retry tests. |

## Already in the code

- Save validation, blocked-storage warning and two-tab save protection exist in v6.2/v7.x (`CLAUDE.md`, tests `test-v5-saves.js`, `test-v62-saves.js`). Whether they cover the specific review findings can't be judged without the review text.

## Not in the zip

Any plan that lived only in this game's own "- Work" chat is not in this backup. If that chat still exists, its open items should be added here.
