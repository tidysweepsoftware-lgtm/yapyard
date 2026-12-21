# Yapyard for iPhone

**In development: not ready to use yet.** It uses the same screens and core as the Android app.

- `ios/App/App/PhoneParts.swift`: what a web page cannot do on an iPhone (call sound, network, link previews, the account key in the Keychain, private copy).
- `www`: the screens and the core, built from Yapyard's own code.
- `trial`, `kit/trial.js`: a self-test of everything Yapyard needs from the iPhone.
- `../.github/workflows/iphone.yml`: builds the app, runs it in the simulator and takes pictures.
