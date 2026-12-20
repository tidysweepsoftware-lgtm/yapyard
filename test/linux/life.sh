cd /home/tester/yapyard-dev; AI=$(ls dist/*.AppImage); for bar in ${1:-no yes}; do
export HOME=/tmp/wh-$bar; rm -rf $HOME; mkdir -p $HOME/shots; export SWAYSOCK=$(ls $XDG_RUNTIME_DIR/sway-ipc.*.sock | head -1)
echo "== tray: $bar"; if [ $bar = yes ]; then printf 'bar {\n  position top\n}\n' >> /tmp/sway.conf; swaymsg reload >/dev/null; sleep 2; fi; busctl --user get-property org.kde.StatusNotifierWatcher /StatusNotifierWatcher org.kde.StatusNotifierWatcher IsStatusNotifierHostRegistered 2>&1 | cut -c1-60
timeout 150 node test/linux-life.mjs $AI $HOME/shots; mkdir -p /home/tester/lx/out; cp $HOME/shots/*.png /home/tester/lx/out/ ; done
