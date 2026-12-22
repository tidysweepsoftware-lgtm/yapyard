#!/usr/bin/env bash
# bash kit/music/build.sh: makes music.app for the simulator, the app that plays sound beside a call in the tests (on a Mac).
set -e; cd "$(dirname "$0")/../.."; rm -rf music.app; mkdir music.app
xcrun -sdk iphonesimulator swiftc -O -target arm64-apple-ios16.4-simulator -o music.app/Music kit/music/main.swift
echo '{"CFBundleIdentifier":"test.yapyard.music","CFBundleExecutable":"Music","CFBundleName":"Music","CFBundlePackageType":"APPL","CFBundleVersion":"1","CFBundleShortVersionString":"1.0","MinimumOSVersion":"16.4","UIDeviceFamily":[1],"UILaunchScreen":{},"UIBackgroundModes":["audio"],"CFBundleSupportedPlatforms":["iPhoneSimulator"]}' > music.app/Info.plist
plutil -convert binary1 music.app/Info.plist; codesign -f -s - music.app
