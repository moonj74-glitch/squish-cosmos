#!/bin/bash
# Runs every test suite once, one at a time (in parallel they slow each other and timing checks can fail),
# against the current game file, and prints one summary line per suite plus the SHA-256 of the files tested.
# Logs go to tools/out/runs/<tag>_<suite>.txt.   Usage: tools/run-all.sh [tag]
cd "$(dirname "$0")" || exit 1
TAG=${1:-run}; mkdir -p out/runs
echo "game  $(sha256sum ../squish-cosmos-site/play/index.html | cut -c1-64)"
echo "sw    $(sha256sum ../squish-cosmos-site/play/sw.js | cut -c1-64)"
echo "land  $(sha256sum ../squish-cosmos-site/index.html | cut -c1-64)"
node build-v7-data.js --check || exit 1
if [ -f ../docs/v7-design-packet.md ]; then node packet-to-fixture.js --check || exit 1; else echo "fixture: docs/v7-design-packet.md is not in this checkout (GitHub keeps docs/ out), so tools/v7-content.json is used as committed"; fi
for t in test-v7-content test-v7-engine test-v7-numerics test-v7-progress test-v7-lessons test-v7-devices \
         test-v62-saves test-v62-probe test-v62-devices test-v6-lessons test-v6-evidence test-v4-saves-voice-quiz test-regression \
         test-arena-chest-pilot test-v5-fixes test-v5-saves test-touch-and-cast test-v4-ghost-tap test-juice test-offline test-first-minutes; do
  s=$(date +%s)
  if [ "$t" = test-v7-lessons ]; then ALL=1 VERBOSE=1 timeout 3600 node $t.js > out/runs/${TAG}_$t.txt 2>&1; rc=$?
  else VERBOSE=1 timeout 3600 node $t.js > out/runs/${TAG}_$t.txt 2>&1; rc=$?; fi
  p=$(grep -c "^PASS" out/runs/${TAG}_$t.txt); f=$(grep -c "^FAIL" out/runs/${TAG}_$t.txt)
  echo "$t rc=$rc $(( $(date +%s)-s ))s pass=$p fail=$f | $(tail -1 out/runs/${TAG}_$t.txt | cut -c1-120)"
done
echo "game  $(sha256sum ../squish-cosmos-site/play/index.html | cut -c1-64)   (unchanged during the run if it matches the first line)"
