#!/usr/bin/env bash
# From the Linux app directory, pass an absolute path to the AppImage.
set -euo pipefail
test "$(id -u)" != 0
unset WAYLAND_DISPLAY PULSE_SERVER DBUS_SESSION_BUS_ADDRESS GNOME_KEYRING_CONTROL P2PCHAT_AGAIN
scratch=$(mktemp -d /tmp/yapyard-ring.XXXXXXXX)
export HOME="$scratch"
trap 'rm -rf -- "$scratch"' EXIT
export XDG_RUNTIME_DIR="$HOME/run" XDG_CONFIG_HOME="$HOME/config" XDG_DATA_HOME="$HOME/data" XDG_CACHE_HOME="$HOME/cache"
mkdir -m 700 "$XDG_RUNTIME_DIR"
export XDG_CURRENT_DESKTOP=GNOME XDG_SESSION_TYPE=x11 LIBGL_ALWAYS_SOFTWARE=1 P2PCHAT_UNSEEN=1 YAP_TEST_RING=isolated
xvfb-run -a dbus-run-session -- bash -ec '
  head -c 32 /dev/urandom | base64 | gnome-keyring-daemon --unlock --components=secrets >/dev/null
  gnome-keyring-daemon --start --components=secrets >/dev/null
  printf test | secret-tool store --label=YapyardTest scope isolated
  test "$(secret-tool lookup scope isolated)" = test
  echo "GNOME Secret Service ready"
  node test/linux-keyring.mjs "$1" -
' bash "$1"
