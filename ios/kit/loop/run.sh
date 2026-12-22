#!/usr/bin/env bash
# bash kit/loop/run.sh (on a Mac, PHONE = the simulator): the trial of the call's own sound beside another app that plays.
cd "$(dirname "$0")/../.."; mkdir -p out; look() { cat "$(xcrun simctl get_app_container "$PHONE" test.yapyard.music data)/Documents/music.json"; echo; }
xcrun simctl install "$PHONE" loop.app; xcrun simctl install "$PHONE" music.app; xcrun simctl privacy "$PHONE" grant microphone test.yapyard.loop
for m in tone real rude; do xcrun simctl terminate "$PHONE" test.yapyard.music 2>/dev/null; echo "##### $m"; xcrun simctl launch --console-pty --terminate-running-process "$PHONE" test.yapyard.loop $m > out/loop-$m.log 2>&1 < /dev/null & L=$!
  sleep 14; xcrun simctl launch --terminate-running-process "$PHONE" test.yapyard.music > /dev/null; sleep 25; look | tee out/music-$m.json; xcrun simctl terminate "$PHONE" test.yapyard.music; xcrun simctl terminate "$PHONE" test.yapyard.loop; kill $L 2>/dev/null
  grep -a "LOOP" out/loop-$m.log | cut -c1-260 | awk 'NR<16 || NR%4==0'; grep -aiE "error|fatal|crash" out/loop-$m.log | grep -v LOOP | head -8 | cut -c1-300; done
