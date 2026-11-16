# SQUISH-COSMOS HANDOFFv30: moving the work to a local Claude Code chat

**To the new conversation:** begin your first reply with `Received by: [your actual AI/service name]`, then read this whole file before doing anything. The handoff is from the cloud Claude Code session that built WORLDv11 and WORLDv12, written Nov 16, 2026. Nothing below asks you to build anything yet. Confirm the setup (section 5), then wait for Jason's next instruction.

---

## 1. What we are building

**Squish Cosmos** is an astrophysics learning game Jason Moon is making for his 13-year-old daughter, who wants a PhD in astrophysics and loves squishy pets and ultra-rare rewards. It works like Adopt Me:
- You walk a space world with your pet.
- You earn stardust and hatch pets by passing an **Egg Exam**. A better score gives rarer pets.
- The rarest pet is the **Cuddle Fox**, the prize for beating the Orbit 8 boss.
- The lessons climb from middle-school level (Orbit 1) to PhD-level ideas (Orbit 8): 8 orbits and 55 lessons in all.

There are two things in the repository:

| | What it is | Where | State |
|---|---|---|---|
| **The original game** | A 2D game in one HTML file: lessons, missions, eggs, pets, bosses, saves | `squish-cosmos-site/` (the Netlify deploy folder); the game is `squish-cosmos-site/play/index.html` | v7.1, on GitHub `main` (`97b9fc7`). Not deployed: the live site https://squishcosmos.netlify.app runs an older version (ask Jason which). |
| **The 3D world** (current focus) | The same game remade as a walkable 3D world (three.js), using the original's lessons, questions, creatures, rules and art, copied by build scripts and checked against the original | `prototype/world/` | **WORLDv12 BEST4**, branch `claude/world-prototype`, commit **`3f22d36`** (Nov 15). Not merged, not deployed. |

The long-term question, which is **Jason's decision**, is whether the 3D world becomes "the game". That would need a tested plan for moving real saves (see section 7).

## 2. Who is who, and how Jason works

- **Jason Moon** is the owner. He is not a programmer, and he uses **Windows**. His daughter plays on **iPhone first**, iPad second.
- **The team:**
  - **GPT (ChatGPT/Codex)** writes specs, reviews, and **publishes playtest builds** to a private test site.
  - **Perplexity** does research.
  - **Vibe** does independent reviews.
  - **Claude Code** is the main builder.
- **Talking to Jason:**
  - Plain words and click-by-click steps for anything he must do.
  - Do the work the prompt asks for; don't stop at a plan.
  - Make small, verifiable fixes yourself.
  - If he asks *why*, answer; don't start building.
  - Don't spend credits on unrequested extra work or long test reruns. Ask before a big rerun.
  - Don't publish artifact links unless he asks.
- **His workflow rules** (the `jason-moon-game-workflow` skill, which he installed in Claude Code; load it if it is available):
  - **Starting a reply:** begin a received handoff with `Received by: ...`.
  - **Ending a handoff:** end every handoff with the actual transfer, either one copyable prompt or one package. If there is nothing to transfer, say "Nothing to copy or download". Then finish with two short lines:
    - the project code and revision, for example `SQUISH-COSMOS BUILDv31`;
    - `This goes to [recipient]` (to Jason, name Jason).
  - **Revision numbers:** each new outgoing handoff advances the revision by one. The last ones were:
    - `REVIEWv25` (to GPT);
    - `REVIEWv26` (to Jason);
    - `BUILDv27` (to Jason);
    - `PUBLISHv28` and `PUBLISHv29` (to GPT; v29 replaced v28);
    - this file, `HANDOFFv30`.

    The next one is **v31**.
- **Commit and push** only within Jason's authority. Never force-push. Do not open new pull requests unless asked; draft PR #17 already exists for the world branch.

## 3. Where everything is

**GitHub:** `https://github.com/moonj74-glitch/squish-cosmos` (private). Jason's GitHub login is needed to clone and push.

| Branch | What | Use it? |
|---|---|---|
| `claude/world-prototype` | **The 3D world build line.** Draft PR #17 into `main`. Includes GPT's ring main map. | **Yes, work here.** |
| `main` | The original 2D game, v7.1 (+ the security PRs #1–#15). | Only for the 2D game. |
| `codex/world-visual-polish`, `codex/home-performance-repair` | GPT's ring map (`ebe851a`), already contained in `claude/world-prototype`. | No (superseded). |
| `vibe/pixel-camera-world-3a9a8b` (open draft PR #16) | Vibe's pixel camera idea (an earlier version was tried and removed). | No. |
| `benchmark/vibe-20261108`, `integration/perplexity-source-20261108`, `claude/star-nursery-hybrid-v1`, `claude/star-nursery-hybrid-opt-v1`, `gpt/worldv5-solar-walk-c1`, `security/*`, `fix/*` | Other sessions' work and the merged security fixes. The cloud session did not review the first four. | Don't merge anything without checking it first. |

**Not on GitHub, on purpose** (keep it that way): `docs/` (the design packet `v7-design-packet.md`, receipts, family likeness images, promo material) and `claude/`. They are in the repo ZIPs Jason received earlier. If a task needs the design packet, ask Jason for the ZIP. Don't ask him to re-send anything already in the current conversation.

**Gone with the cloud container:** its scratch folder, including the frozen-copy test runner and the playtest ZIPs. Jason downloaded the playtest ZIPs from the chat:
- `SC WORLDv11 PLAYTEST - 3D World.zip`
- `SC WORLDv12 PLAYTEST - 3D World.zip`

A playtest ZIP is just the 13 game files of `prototype/world/` in a folder named `squish-cosmos-world` (section 6).

**Project memory in the repo (read these):**
- `CLAUDE.md` is long. The section **"Current 3D world build: WORLDv12 BEST4"** at the end is the up-to-date technical reference: function names, save fields, test results. It also covers the 2D game in full.
- `prototype/world/FEATURES.md` is the feature inventory: what is in the 3D world and what is still missing from the original.
- `prototype/world/README.md` is the history of each build, controls, and **the iPhone playtest steps**.
- `prototype/world/INTEGRATION.md` explains how the original game's content is copied in, how saves work, and what changed per build.

## 4. Where we are in the process

**Done in the 3D world** (all tested in Chromium emulation; see `FEATURES.md`):
- **Curriculum:** all 55 lessons with their original slide pictures, 2D labs and narration, 244 mission questions and 165 transfer checks, all copied unchanged.
- **Stations:** 55 physical stations, 46 of them hands-on experiment benches.
- **Collecting:**
  - 99 original creatures and 8 eggs, with Egg Exams and the original odds;
  - outfits, the Fusion Core and the Nova Lab;
  - pet needs and ages.
- **Bosses and rewards:**
  - 8 bosses in the original first-person 3D arena, or the Classic battle;
  - 22 scientist cards and the graduation diploma.
- **Settings and safety:** music, the Save Code, offline play.
- **GPT's ring main map:** eight orbit entrances around one big neighbourhood.
- **WORLDv11 BEST1–3 (Nov 13):**
  - freeze protection and a device report;
  - the Follow camera and a ☰ menu on phones;
  - an always-visible gold "next step" arrow;
  - riding pets, squishing pets and a Home room;
  - station cards with big buttons; "do the experiment first";
  - each orbit with its own sky and landmark;
  - footstep sounds.
- **WORLDv12 BEST4 (Nov 15):**
  - Daily Star free egg;
  - pet chat with the original lines;
  - six wild critters on the main map;
  - Home Screen app icon and full-screen launch;
  - backup reminder;
  - vibration.

**Last full test run** (Nov 15, on `1fbac9a`, the same game files as `3f22d36`): **1,054 of 1,055 checks passed** across 15 suites. The one failure was a test reading a timer late; the fixed check then passed (27/27). All four generated files matched the original game. No file in `prototype/world/` contains the child's name. This was Chromium with software graphics and emulated iPhones only: **never Safari, a real iPhone or a real graphics chip.**

**Waiting right now:**
1. **GPT publishes WORLDv12 to the private playtest site.** Jason has the prompt `SQUISH-COSMOS PUBLISHv29`, which lists the 13 files and their SHA-256 hashes. The site is https://squish-cosmos-navv2-playtest.leanclover2.chatgpt.site/, and it still shows GPT's older build until then.
2. **Jason's real-iPhone playtest** (steps in `prototype/world/README.md`, "iPhone playtest"). Expect feedback about speed, tapping, camera, clarity of the next step, critters and chat. Fix what he reports; reproduce first.
3. **Jason's decisions:**
   - the **boss cast** (`BOSS_CAST` stays empty until he picks; family likenesses need his separate approval);
   - **his own music** for scenes;
   - **whether the 3D world becomes the game**, which needs an approved, tested save-migration plan.

**Ideas not built yet:**
- From the original, not yet ported: station modules and galaxy places (`MODS`, `LOCS`), constellations and comets, player profiles and PIN (the world has one save per browser).
- Splitting the large `index.html` (about 315 KB) into modules.
- The guide deliberately doesn't point to Daily Star eggs, so learning stays the main path.
- Earlier engagement ideas: progressive hints, a light story arc across the orbits, an equation-symbols track.

## 5. Setting up on Jason's Windows computer

The new chat should walk Jason through this one step at a time, and check each step's result before the next.

1. **Install the tools** (once):
   - Git for Windows: https://git-scm.com.
   - Node.js 22 LTS: https://nodejs.org.
2. **Get the code:** in a folder Jason chooses (for example `C:\Users\<him>\Projects`):
   ```
   git clone https://github.com/moonj74-glitch/squish-cosmos.git
   cd squish-cosmos
   git checkout claude/world-prototype
   git log --oneline -1        (expect 3f22d36 or newer)
   ```
3. **Install the test browser** (only the tests need it; the game itself has no dependencies):
   ```
   npm install
   npx playwright install chromium
   ```
   Playwright is pinned to 1.56.1 in `package.json`.
4. **Play it:** double-click `prototype\world\index.html`; it opens straight from disk in Chrome or Edge. Offline support and the Home Screen app only work over https or localhost. To test those locally:
   ```
   npx http-server prototype/world -p 8080
   ```
   then open http://localhost:8080.
5. **Run the tests:**
   - All suites, one at a time: `npm run test:world`. It takes about an hour in a cloud container, probably less on a real computer.
   - One suite: `node tools/run-world-tests.js best`.

   The tests save screenshots into `prototype/world/screenshots/`, so `git status` shows them as changed. Either commit them or undo them with `git checkout -- prototype/world/screenshots`.

## 6. Rules the code must keep (3D world)

- **Generated files (never hand-edit):** `curriculum.js`, `legacy.js`, `arena.js`, `lessons.js` and `speech.js` are made from the original game by `tools/build-world-*.js`. Rebuild them instead; `--check` verifies them. To change lesson text, change the source data for the original game (`tools/v7-content.json` via the packet and overrides), never the copies. `benches.js` is hand-written (46 experiment benches).
- **Comments inside a line:** `index.html` keeps many statements on one line, so a `//` comment mid-line silently switches off the code after it. This happened twice. Use `/* */` for comments inside a line. `test-world-best.js` has a static check for this.
- **Saves:**
  - The world saves only under the browser key `sqcw1.proto` (plus `sqcw1.proto.bak` after a Save Code restore).
  - It never reads or writes the original game's `sqc2.*` or `squishCosmos.*` saves.
  - Every save field is validated on load, and older saves must keep loading.
  - Save Codes start `SQW1:`.
- **Privacy:**
  - No file in `prototype/world/` may contain the child's name. Check with a case-insensitive search before every delivery.
  - `BOSS_CAST` stays empty; the build scripts fail otherwise.
  - Family/crew characters are left out.
- **Test mode:**
  - Adding `#wtest` to the address exposes `window.__w` and uses the old High camera. `#wtest-fresh` ignores the stored save; `-adv` (`#wtest-adv`, `#wtest-fresh-adv`) gives the player's Follow camera.
  - In test mode the Daily Star, backup reminder, iPhone tip, automatic chat and critters do not start by themselves; tests call them.
- **Running tests:** run browser suites **one at a time**. Tests must wait on game state, not fixed sleeps.
- **Offline cache:** `sw.js` is network-first. Bump its `CACHE` name (now `sqc-world-v12-1`) and its file list whenever files are added or changed.
- **Holds:**
  - No merge into `main`.
  - No deploy to Netlify, and no change to the original game's live site.
  - No migration of real saves.
  - Multiplayer and Roblox are discussion only.

  Each of these needs Jason's explicit approval.

## 7. Delivering a playtest build

1. Run the full suite (`npm run test:world`), fix anything real, rerun only what was affected, and commit and push the branch.
2. Make a ZIP with exactly these files, from the committed source, inside a folder named `squish-cosmos-world`:
   - `index.html`, `three.min.js`, `curriculum.js`, `legacy.js`
   - `benches.js`, `arena.js`, `lessons.js`, `speech.js`
   - `sw.js`, `manifest.webmanifest`
   - `icon-180.png`, `icon-192.png`, `icon-512.png`

   Name it `SC WORLDv<N> PLAYTEST - 3D World.zip`. Unzip it again, compare every file's hash with the repository, and open it from disk once.
3. Give Jason the ZIP (to try on Windows) and, if he wants it on his iPhone, a `PUBLISH` prompt for GPT. `PUBLISHv29` is the model to follow: the exact commit, the 13 files and their SHA-256 hashes, the destination, the holds, the checks after publishing, and the iPhone steps. GPT publishes; Claude Code does not.

## 8. What to say when you start

Reply with:
1. `Received by: …`;
2. a short confirmation that you read this file and which commit you see;
3. anything in the setup (section 5) that Jason needs to do, step by step;
4. "Nothing to copy or download" if there is no transfer yet;
5. the two closing lines:
   ```
   SQUISH-COSMOS HANDOFFv30 received
   This goes to Jason
   ```

SQUISH-COSMOS HANDOFFv30
This goes to Claude Code (a new local chat on Jason's computer)
