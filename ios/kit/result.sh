#!/usr/bin/env bash
# bash ios/kit/result.sh <folder> [run number]: waits for that build, or the newest, on GitHub's Macs, fetches what it made into <folder> and says how it went.
main() {
  R=tidysweepsoftware-lgtm/yapyard; I=${2:-$(gh run list -R $R -w iphone.yml -L 1 --json databaseId -q ".[0].databaseId")}; rm -rf "$1"; mkdir -p "$1"; echo "run $I"
  gh run watch "$I" -R $R --interval 15 > /dev/null 2>&1; gh run view "$I" -R $R --json conclusion,jobs -q '.conclusion, (.jobs[]|.name as $n|.steps[]|select(.name|test("Build|Self|Start|Get|Wait|PC$|Finger"))|select(.conclusion!="skipped")|[$n,.name,.conclusion,.startedAt[11:19],.completedAt[11:19]]|@tsv)'
  for a in iphone test-pc test-fingers; do gh run download "$I" -R $R -n $a -D "$1"; done; ls "$1"; cat "$1/trial.txt" "$1/test.txt" 2>/dev/null
  grep -hE "^/.*(error|PhoneParts.swift.*warning):" "$1"/build-*.log | sed 's/^.*ios\/App\///' | sort -u | head -30
  grep -ah "CALL " "$1/phone.log" 2>/dev/null | uniq -c | head -150
  grep -hE "TOUCH [^t]|TouchTests.swift.*error|TEST (FAILED|SUCC)" "$1/touch.log" 2>/dev/null | cut -c1-400 | sort -u | head
}
main "$@"; exit
