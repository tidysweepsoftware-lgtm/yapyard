#!/usr/bin/env bash
# bash ios/kit/to-github.sh "message": copies the iPhone project into the public yapyard repository (folder ios) and pushes it. That starts the build on GitHub's Mac.
set -e; cd "$(dirname "$0")/../.."; P=release/github-source; [ -n "$1" ]
git -C $P fetch -q; git -C $P merge -q --ff-only origin/main
rm -rf $P/ios; mkdir -p $P/ios $P/.github/workflows
(cd ios && tar cf - --exclude=./node_modules --exclude=./.git --exclude=./.github --exclude=./LICENSE --exclude=./ios/App/App/public --exclude=./ios/App/CapApp-SPM/symlinks .) | tar xf - -C $P/ios
for d in noise sounds; do (cd $P/$d && find . -type f) | while read -r f; do cmp -s "$P/$d/$f" "$P/ios/www/$d/$f" && rm "$P/ios/www/$d/$f"; done; done # the build takes these from the main folders
cp ios/.github/workflows/build.yml $P/.github/workflows/iphone.yml
cp ios/.github/workflows/loop.yml $P/.github/workflows/iphone-loop.yml
git -C $P add -A ios .github; ! git -C $P diff --cached --name-only | grep -iE '\.(key|jks|env|p12|mobileprovision)$|node_modules/'
git -C $P diff --cached --stat | tail -3
git -C $P -c user.name="TidySweep Software" -c user.email="tidysweepsoftware-lgtm@users.noreply.github.com" commit -q -m "$1" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
git -C $P push -q origin main; git -C $P log --oneline -1
