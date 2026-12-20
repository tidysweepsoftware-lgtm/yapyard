unset WAYLAND_DISPLAY PULSE_SERVER; export XDG_RUNTIME_DIR=/tmp/xrt; mkdir -p -m 700 $XDG_RUNTIME_DIR; export XDG_SESSION_TYPE=x11 P2PCHAT_UNSEEN=1 LIBGL_ALWAYS_SOFTWARE=1
export EXE=$(ls /home/tester/yapyard-dev/dist/*.AppImage); Xvfb :77 -screen 0 1600x1000x24 >/dev/null 2>&1 & X=$!; export DISPLAY=:77; sleep 1
for t in "$@"; do echo "== $t"; timeout 280 node test/$t.mjs ${EXE:--} /home/tester/lx/shots/$t 2>&1 | grep -vE "^$|DevTools|safeStorage" | tail -${TAIL:-40} | cut -c1-500; done; kill $X
