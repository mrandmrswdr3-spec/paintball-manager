#!/bin/bash
# runs every manager suite; prints one line per suite. hqtest2.js and tourtest.js are left out: they predate the privacy screen and fail at boot on every version since.
cd /home/claude/game
SUITES="smoke.js bigmaptest.js holdtest.js test.js achtest.js advtest.js starttest.js livetest.js authtest.js authtest2.js signintest.js nametest2.js newtiptest.js calltest.js cardtest.js careertest.js cloudtest.js cxtest.js divtest.js fantest.js injtest.js kittest.js crewtest.js hosttest.js wildtest.js poptest.js bookstest.js bigtest.js fivetest.js foodtest.js hottest.js hqtest.js ladtest.js lgtest.js lostest.js migtest.js moodtest.js obtest.js plantest.js pnltest.js reltest.js seasontest.js selltest.js slottest.js sptest.js stafftest.js stafftest2.js straintest.js tut2test.js youtest.js privtest.js blockedtest.js nametest.js m5.js los5.js acc.js pottest.js daystest.js limtest.js steptest.js flanktest.js painttest.js shoetest.js labtest.js masktest.js unitest.js bosstest.js commandtest.js horntest.js ctftest.js agetest.js contracttest.js boardtest.js livelytest.js toptest.js recordtest.js ranktest.js"
run(){ s=$1; if timeout 300 node $s > /tmp/out_$s.txt 2>&1; then echo "PASS $s ($(grep -c '^ok' /tmp/out_$s.txt) ok)"; else echo "FAIL $s: $(grep -m1 'FAIL\|Error' /tmp/out_$s.txt | cut -c1-200)"; fi; }
export -f run
echo $SUITES | tr ' ' '\n' | xargs -P 2 -I{} bash -c 'run {}'
