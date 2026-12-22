#!/usr/bin/env bash
# bash ios/kit/result.sh <folder>: waits for the newest build on GitHub's Mac, fetches what it made into <folder> and says how it went.
R=tidysweepsoftware-lgtm/yapyard; I=$(gh run list -R $R -w iphone.yml -L 1 --json databaseId -q '.[0].databaseId'); rm -rf "$1"; mkdir -p "$1"
gh run watch "$I" -R $R --interval 15 > /dev/null 2>&1; gh run view "$I" -R $R --json conclusion,jobs -q '.conclusion, (.jobs[].steps[]|select(.name|test("Build|Self|Wait|PC$"))|[.name,.conclusion]|@tsv)'
for a in simulator iphone; do gh run download "$I" -R $R -n $a -D "$1"; done; ls -la "$1"; cat "$1/trial.txt" "$1/test.txt" 2>/dev/null
grep -hE "^/.*(error|PhoneParts.swift.*warning):" "$1"/build-*.log | sed 's/^.*ios\/App\///' | sort -u | head -30
